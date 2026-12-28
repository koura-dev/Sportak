/**
 * Sportak API client.
 *
 * One server value ships in the build: EXPO_PUBLIC_API_URL. No database URL and
 * no secret ever reaches the app. When the variable is empty the app runs on the
 * demo data in `mock.ts`, so a build without a server still works offline.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { t } from '../i18n';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
export const isApiConfigured = API_BASE_URL.length > 0;

const ACCESS_KEY = 'sportak.auth.access';
const REFRESH_KEY = 'sportak.auth.refresh';

let accessToken: string | null = null;
let refreshToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
// SPORTAK FIX: Share one refresh operation so concurrent 401s cannot rotate
// the same refresh token multiple times and accidentally invalidate the session.
let refreshPromise: Promise<boolean> | null = null;

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export async function loadSession(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
  if (accessToken) return { accessToken, refreshToken };
  try {
    const [access, refresh] = await Promise.all([AsyncStorage.getItem(ACCESS_KEY), AsyncStorage.getItem(REFRESH_KEY)]);
    accessToken = access;
    refreshToken = refresh;
  } catch {
    /* storage unavailable: stay signed out */
  }
  return { accessToken, refreshToken };
}

export async function saveSession(tokens: { accessToken: string; refreshToken: string }) {
  accessToken = tokens.accessToken;
  refreshToken = tokens.refreshToken;
  try {
    await AsyncStorage.multiSet([
      [ACCESS_KEY, tokens.accessToken],
      [REFRESH_KEY, tokens.refreshToken],
    ]);
  } catch {
    /* ignore */
  }
}

export async function clearSession() {
  accessToken = null;
  refreshToken = null;
  try {
    await AsyncStorage.multiRemove([ACCESS_KEY, REFRESH_KEY]);
  } catch {
    /* ignore */
  }
}

export const getAccessToken = () => accessToken;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
};

async function send(path: string, options: RequestOptions, token: string | null) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  const text = await response.text();
  let payload: any = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }
  return { response, payload };
}

async function refreshTokens(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  if (!refreshToken) return false;

  const pending = (async () => {
    try {
      const { response, payload } = await send('/api/auth/refresh', { method: 'POST', body: { refreshToken } }, null);
      if (!response.ok || !payload?.tokens) {
        await clearSession();
        return false;
      }
      await saveSession(payload.tokens);
      return true;
    } catch {
      return false;
    }
  })();

  refreshPromise = pending;
  try {
    return await pending;
  } finally {
    if (refreshPromise === pending) refreshPromise = null;
  }
}

/** Calls the API, refreshing the access token once when it has expired. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!isApiConfigured) {
    throw new ApiError(0, 'not_configured', t('مفيش سيرفر متظبط، التطبيق شغال على البيانات التجريبية'));
  }

  const useAuth = options.auth !== false;
  if (useAuth) await loadSession();

  let { response, payload } = await send(path, options, useAuth ? accessToken : null);

  if (response.status === 401 && useAuth && (await refreshTokens())) {
    ({ response, payload } = await send(path, options, accessToken));
  }

  if (response.status === 401 && useAuth) {
    await clearSession();
    unauthorizedHandler?.();
  }

  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(response.status, error?.code ?? 'http_error', error?.message ?? `HTTP ${response.status}`);
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) => request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};
