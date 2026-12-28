/**
 * Google sign-in.
 *
 * The app only obtains a Google ID token. It is sent to our API, which verifies
 * it against Google's keys and returns our own access/refresh tokens — so a
 * user id can never be forged on the client.
 *
 * Requires EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (the Web client id from Google Cloud
 * Console). The Android client id is registered in the console against this
 * app's package name and the SHA-1 of the keystore EAS signs the APK with; a
 * mismatched fingerprint is why Google sign-in fails only in release builds.
 */

import { Platform } from 'react-native';
import { t } from '../i18n';

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';

export const isGoogleConfigured = WEB_CLIENT_ID.length > 0;

type SignInResult = { idToken: string } | { cancelled: true } | { error: string };

function loadModule(): any | null {
  try {
    // Required lazily so a build without the native module still starts.
    return require('@react-native-google-signin/google-signin');
  } catch {
    return null;
  }
}

let configured = false;

function configure(mod: any) {
  if (configured) return;
  mod.GoogleSignin.configure({
    webClientId: WEB_CLIENT_ID,
    offlineAccess: false,
    scopes: ['profile', 'email'],
  });
  configured = true;
}

/** Opens the native Google account picker and returns the ID token. */
export async function signInWithGoogle(): Promise<SignInResult> {
  if (!isGoogleConfigured) return { error: t('تسجيل الدخول بجوجل مش متظبط في النسخة دي') };

  const mod = loadModule();
  if (!mod?.GoogleSignin) return { error: t('وحدة جوجل مش متاحة في النسخة دي') };

  try {
    configure(mod);
    if (Platform.OS === 'android') {
      await mod.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    // v12 returns { idToken }, v13+ returns { type, data: { idToken } }.
    const response: any = await mod.GoogleSignin.signIn();
    if (response?.type === 'cancelled') return { cancelled: true };
    const idToken = response?.data?.idToken ?? response?.idToken ?? null;
    if (!idToken) return { error: t('جوجل مارجعش توكن صالح') };
    return { idToken };
  } catch (err: any) {
    if (err?.code === mod.statusCodes?.SIGN_IN_CANCELLED) return { cancelled: true };
    if (err?.code === mod.statusCodes?.IN_PROGRESS) return { error: t('في عملية تسجيل دخول شغالة بالفعل') };
    if (err?.code === mod.statusCodes?.PLAY_SERVICES_NOT_AVAILABLE) {
      return { error: t('خدمات جوجل بلاي مش متاحة على الجهاز') };
    }
    return { error: err?.message ?? t('فشل تسجيل الدخول بجوجل') };
  }
}

export async function signOutGoogle() {
  const mod = loadModule();
  try {
    await mod?.GoogleSignin?.signOut?.();
  } catch {
    /* nothing to sign out of */
  }
}
