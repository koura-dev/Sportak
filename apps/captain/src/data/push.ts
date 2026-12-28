/**
 * Push notifications.
 *
 * The whole path is here: ask for permission, get the FCM device token,
 * register it with our API, forget it on logout, and route a tap to the screen
 * named in the notification data.
 *
 * Remote push needs a Firebase project (google-services.json at build time and
 * a service account on the server). Until that exists, registration reports
 * `unavailable` with the reason instead of pretending notifications work.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { api } from './api';

export type PushState = 'granted' | 'denied' | 'unavailable';

export type PushResult = { state: PushState; detail?: string };

async function deviceToken(): Promise<string | null> {
  const result: any = await Notifications.getDevicePushTokenAsync();
  const value = typeof result === 'string' ? result : result?.data;
  return typeof value === 'string' && value.length > 10 ? value : null;
}

/** Registers this device for pushes. Safe to call on every launch. */
export async function registerPush(): Promise<PushResult> {
  try {
    const current = await Notifications.getPermissionsAsync();
    let status = current.status;
    if (status !== 'granted') {
      const asked = await Notifications.requestPermissionsAsync();
      status = asked.status;
    }
    if (status !== 'granted') return { state: 'denied' };

    const token = await deviceToken();
    if (!token) return { state: 'unavailable', detail: 'no-device-token' };

    await api.post('/api/devices', { token, platform: Platform.OS });
    return { state: 'granted' };
  } catch (err: any) {
    // No Firebase config in the build, or the device has no Play services.
    return { state: 'unavailable', detail: err?.message ?? 'push-unavailable' };
  }
}

/** Removes this device's token, so a signed-out phone stops getting pushes. */
export async function unregisterPush(): Promise<void> {
  try {
    const token = await deviceToken();
    if (!token) return;
    await api.delete(`/api/devices?token=${encodeURIComponent(token)}`);
  } catch {
    // Nothing to do: the token dies with the session anyway.
  }
}

/** Routes a notification tap to the screen named in its data. */
export function useNotificationLinks(navigate: (screen: string, params?: any) => void) {
  useEffect(() => {
    let subscription: any;
    (async () => {
      try {
        subscription = Notifications.addNotificationResponseReceivedListener((response) => {
          const data: any = response?.notification?.request?.content?.data || {};
          const screen = data.screen || data.route;
          if (typeof screen === 'string' && screen) {
            try {
              navigate(screen, { id: data.id, chatId: data.id });
            } catch {
              // An unknown screen must not crash the app.
            }
          }
        });
      } catch {
        // Notifications module unavailable (web build or missing native module).
      }
    })();
    return () => subscription?.remove?.();
  }, [navigate]);
}
