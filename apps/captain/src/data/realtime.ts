/**
 * Realtime transport (Ably).
 *
 * The app never holds an Ably key. It asks our API for a token request
 * (`/api/realtime/token`); the API checks the caller's conversations and mints
 * a capability limited to them, so a client cannot subscribe to a channel it
 * does not belong to.
 *
 * Event names match the server's Socket.IO path exactly:
 *   message:new, conversation:updated, messages:read, typing
 */

import { request } from './api';

type Listener = (data: any) => void;

let realtime: any = null;
let pending: Promise<any | null> | null = null;

function loadAbly(): any | null {
  try {
    // Required lazily so a build without the native websocket still starts.
    // @ably/pubsub-device is the SDK Ably requires on end-user devices on an
    // MAU-billed account; the plain `ably` package is rejected there.
    return require('@ably/pubsub-device');
  } catch {
    return null;
  }
}

export const isRealtimeConfigured = () => loadAbly() !== null;

export async function getRealtime(): Promise<any | null> {
  if (realtime) return realtime;
  if (pending) return pending;

  pending = (async () => {
    const mod = loadAbly();
    if (!mod) return null;
    const create = mod.createClient ?? mod.default?.createClient;
    if (typeof create !== 'function') return null;
    const client = create({
      authCallback: async (_params: any, done: (err: any, tokenRequest: any) => void) => {
        try {
          const result = await request<{ tokenRequest: any }>('/api/realtime/token');
          done(null, result.tokenRequest);
        } catch (err: any) {
          done(err?.message ?? 'realtime auth failed', null);
        }
      },
      // React Native has no DOM; Ably's websocket transport works as-is.
      disconnectedRetryTimeout: 5000,
      suspendedRetryTimeout: 15000,
    });
    realtime = client;
    return client;
  })();

  try {
    return await pending;
  } finally {
    pending = null;
  }
}

export const conversationChannel = (conversationId: string) => `conversation:${conversationId}`;

/** Subscribe to one event; resolves to an unsubscribe function. */
export async function subscribe(channelName: string, event: string, listener: Listener): Promise<() => void> {
  const client = await getRealtime();
  if (!client) return () => {};
  const channel = client.channels.get(channelName);
  await channel.subscribe(event, listener);
  return () => {
    try {
      channel.unsubscribe(event, listener);
    } catch {
      /* channel already released */
    }
  };
}

export function closeRealtime() {
  try {
    realtime?.close?.();
  } catch {
    /* already closed */
  }
  realtime = null;
}
