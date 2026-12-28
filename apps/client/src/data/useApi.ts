/**
 * Reads a screen's data from the API, falling back to the demo data in `mock.ts`
 * when the build has no server configured or the request fails.
 *
 *   const { data: coaches, live } = useApiResource(() => captains.list(), mock.coaches);
 *
 * The screen keeps working offline; `live` tells the UI whether what it shows
 * came from the server.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { isApiConfigured } from './api';
import { t } from '../i18n';

export function useApiResource<T>(load: () => Promise<T>, fallback: T, deps: unknown[] = []) {
  const [data, setData] = useState<T>(fallback);
  const [loading, setLoading] = useState(isApiConfigured);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;
  const loadRef = useRef(load);
  loadRef.current = load;

  const run = useCallback(async () => {
    if (!isApiConfigured) {
      setData(fallbackRef.current);
      setLoading(false);
      setLive(false);
      return;
    }
    setLoading(true);
    try {
      const result = await loadRef.current();
      setData(result);
      setError(null);
      setLive(true);
    } catch (err) {
      setData(fallbackRef.current);
      setError(err instanceof Error ? err.message : t('حصل خطأ'));
      setLive(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, loading, error, live, refresh: run };
}

/** For write actions: exposes a busy flag and the last error message. */
export function useApiAction<Args extends unknown[], Result>(action: (...args: Args) => Promise<Result>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (...args: Args): Promise<Result | null> => {
      setBusy(true);
      setError(null);
      try {
        return await action(...args);
      } catch (err) {
        setError(err instanceof Error ? err.message : t('حصل خطأ'));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [action]
  );

  return { run, busy, error };
}
