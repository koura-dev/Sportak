'use strict';

/**
 * Push notifications through Firebase Cloud Messaging (HTTP v1).
 *
 * The code path is complete: it reads the service-account JSON from
 * FCM_SERVICE_ACCOUNT (or GOOGLE_SERVICE_ACCOUNT_JSON), mints an OAuth token with
 * the firebase.messaging scope, and posts each message. Without those credentials
 * it reports `configured: false` and sends nothing, so the platform keeps working
 * on in-app notifications alone.
 */

const { query } = require('../db/pool');

function serviceAccount() {
  const raw = process.env.FCM_SERVICE_ACCOUNT || process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '';
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed.project_id || !parsed.client_email || !parsed.private_key) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

function isConfigured() {
  return Boolean(serviceAccount());
}

let cachedToken = { value: null, expiresAt: 0 };

async function accessToken(account) {
  if (cachedToken.value && Date.now() < cachedToken.expiresAt - 60_000) return cachedToken.value;
  const { GoogleAuth } = require('google-auth-library');
  const auth = new GoogleAuth({
    credentials: account,
    scopes: ['https://www.googleapis.com/auth/firebase.messaging'],
  });
  const client = await auth.getClient();
  const { access_token: token, expiry_date: expiry } = await client.getAccessToken();
  const result = token || null;
  cachedToken = { value: result, expiresAt: expiry || Date.now() + 3_300_000 };
  return result;
}

/** Sends one message to one device token. Returns true when FCM accepted it. */
async function sendToToken(account, token, title, body, data = {}) {
  const auth = await accessToken(account);
  if (!auth) return false;
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
    method: 'POST',
    headers: { authorization: `Bearer ${auth}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      message: {
        token,
        notification: { title, body },
        data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
        android: { priority: 'high' },
      },
    }),
  });
  if (res.status === 404 || res.status === 400) {
    // A dead token: drop it so we stop paying for it.
    const text = await res.text().catch(() => '');
    if (/UNREGISTERED|INVALID_ARGUMENT/.test(text)) {
      await query('DELETE FROM device_tokens WHERE token = $1', [token]).catch(() => {});
    }
    return false;
  }
  return res.ok;
}

/**
 * Best-effort push to every device a user has registered. Never throws: a push
 * that fails must not fail the notification that triggered it.
 */
async function pushToUser(userId, title, body, data = {}) {
  const account = serviceAccount();
  if (!account) return { configured: false, sent: 0, failed: 0 };
  try {
    const { rows } = await query('SELECT token FROM device_tokens WHERE user_id = $1', [userId]);
    let sent = 0;
    let failed = 0;
    for (const row of rows) {
      try {
        const ok = await sendToToken(account, row.token, title, body, data);
        if (ok) sent += 1;
        else failed += 1;
      } catch (err) {
        failed += 1;
        console.error('[push] send failed:', err.message);
      }
    }
    return { configured: true, sent, failed };
  } catch (err) {
    console.error('[push] lookup failed:', err.message);
    return { configured: true, sent: 0, failed: 0 };
  }
}

module.exports = { isConfigured, pushToUser, serviceAccount };
