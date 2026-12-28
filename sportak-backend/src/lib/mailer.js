'use strict';

/**
 * Transactional email through Resend's HTTP API (free tier).
 *
 * RESEND_API_KEY unset → sending is a no-op and the caller still succeeds, so a
 * deployment without email configured keeps working.
 */

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

function isConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

async function send({ to, subject, html, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, reason: 'not_configured' };

  const from = process.env.MAIL_FROM || 'Sportak <onboarding@resend.dev>';
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('[mailer] resend rejected the message', res.status, body?.message || '');
      return { sent: false, reason: body?.message || `status ${res.status}` };
    }
    return { sent: true, id: body?.id };
  } catch (err) {
    console.error('[mailer] send failed', err.message);
    return { sent: false, reason: err.message };
  }
}

function verificationEmail({ name, link }) {
  const safeName = String(name || '').slice(0, 60);
  return {
    subject: 'أكد إيميلك على سبورتاك',
    text: `أهلاً ${safeName}،\n\nأكد إيميلك من الرابط ده:\n${link}\n\nالرابط صالح 24 ساعة.`,
    html: `<div dir="rtl" style="font-family:system-ui,sans-serif;line-height:1.7">
      <h2>أهلاً ${safeName}</h2>
      <p>اضغط على الزرار ده عشان تأكد إيميلك على سبورتاك.</p>
      <p><a href="${link}" style="display:inline-block;background:#F97316;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none">تأكيد الإيميل</a></p>
      <p style="color:#666;font-size:13px">لو مش انت اللي عملت الحساب، تجاهل الرسالة. الرابط صالح 24 ساعة.</p>
    </div>`,
  };
}

function resetEmail({ name, link, code, minutes }) {
  const safeName = String(name || '').slice(0, 60);
  return {
    subject: 'إعادة تعيين كلمة السر على سبورتاك',
    text: `أهلاً ${safeName}،\n\nعشان تحدد كلمة سر جديدة افتح الرابط ده:\n${link}\n\nأو افتح التطبيق واختار «نسيت كلمة السر» واكتب الكود ده:\n${code}\n\nالكود صالح ${minutes} دقيقة ولمرة واحدة. لو مش انت اللي طلبت، تجاهل الرسالة.`,
    html: `<div dir="rtl" style="font-family:system-ui,sans-serif;line-height:1.7">
      <h2>أهلاً ${safeName}</h2>
      <p>عشان تحدد كلمة سر جديدة اضغط على الزرار ده.</p>
      <p><a href="${link}" style="display:inline-block;background:#F97316;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none">كلمة سر جديدة</a></p>
      <p>أو افتح التطبيق، اختار «نسيت كلمة السر»، واكتب الكود: <b style="font-size:18px;letter-spacing:2px">${code}</b></p>
      <p style="color:#666;font-size:13px">الكود صالح ${minutes} دقيقة ولمرة واحدة. لو مش انت اللي طلبت، تجاهل الرسالة.</p>
    </div>`,
  };
}

module.exports = { isConfigured, send, verificationEmail, resetEmail };
