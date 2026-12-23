"use client";

import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState } from "react";

// Holds each /me read for the session, so moving between tabs shows the last answer at once and refreshes it underneath, as the desktop's live pages do.
const CacheContext = createContext(null);

export function ResourceCacheProvider({ children }) {
  const cache = useRef(new Map());
  return createElement(CacheContext.Provider, { value: cache.current }, children);
}

// The desktop's pages fall back to a 60 s poll when nothing pushes a change; the web has no push, so this is its only refresh.
export const REFRESH_MS = 60_000;

/**
 * One backend read with its loading and error state. `error` is the backend's message when it answered with a failure, so the page can say what went wrong instead of showing an empty list that reads as "nothing happened".
 * @param {string|null} key  cache key; null skips the read (e.g. nothing selected yet)
 * @param {() => Promise<{success: boolean, data: any, error?: string, message?: string}>} load
 */
export function useResource(key, load, { refreshMs = REFRESH_MS } = {}) {
  const cache = useContext(CacheContext);
  const cached = key && cache ? cache.get(key) : undefined;
  const [state, setState] = useState(() => ({ data: cached ?? null, error: null, loading: cached === undefined && key !== null }));
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(async () => {
    if (!key) return;
    try {
      const res = await loadRef.current();
      if (res?.success) {
        cache?.set(key, res.data);
        setState({ data: res.data, error: null, loading: false });
      } else {
        setState((s) => ({ ...s, error: res?.error || res?.message || "The server did not answer.", loading: false }));
      }
    } catch {
      setState((s) => ({ ...s, error: "Couldn't reach HireDue. Check your connection and try again.", loading: false }));
    }
  }, [key, cache]);

  useEffect(() => {
    if (!key) return undefined;
    const hit = cache?.get(key);
    setState({ data: hit ?? null, error: null, loading: hit === undefined });
    reload();
    if (!refreshMs) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") reload();
    }, refreshMs);
    return () => clearInterval(timer);
  }, [key, reload, refreshMs, cache]);

  return { ...state, reload };
}
