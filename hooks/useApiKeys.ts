"use client";

import { useCallback, useEffect, useState } from "react";
import type { ProviderId } from "@/lib/types";

const KEYS_STORAGE = "pr:keys";
const BASE_URLS_STORAGE = "pr:baseUrls";

type KeyMap = Partial<Record<ProviderId, string>>;
type BaseUrlMap = Partial<Record<ProviderId, string>>;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface UseApiKeysReturn {
  keys: KeyMap;
  baseUrls: BaseUrlMap;
  hydrated: boolean;
  setKey: (provider: ProviderId, value: string) => void;
  getKey: (provider: ProviderId) => string | undefined;
  setBaseUrl: (provider: ProviderId, value: string) => void;
  getBaseUrl: (provider: ProviderId) => string | undefined;
}

export function useApiKeys(): UseApiKeysReturn {
  const [keys, setKeys] = useState<KeyMap>({});
  const [baseUrls, setBaseUrls] = useState<BaseUrlMap>({});
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on mount (SSR-safe)
  useEffect(() => {
    if (typeof window === "undefined") return;
    setKeys(safeParse<KeyMap>(window.localStorage.getItem(KEYS_STORAGE), {}));
    setBaseUrls(
      safeParse<BaseUrlMap>(
        window.localStorage.getItem(BASE_URLS_STORAGE),
        {}
      )
    );
    setHydrated(true);
  }, []);

  const setKey = useCallback((provider: ProviderId, value: string) => {
    setKeys((prev) => {
      const next: KeyMap = { ...prev, [provider]: value };
      if (!value) delete next[provider];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(KEYS_STORAGE, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const getKey = useCallback(
    (provider: ProviderId) => keys[provider],
    [keys]
  );

  const setBaseUrl = useCallback((provider: ProviderId, value: string) => {
    setBaseUrls((prev) => {
      const next: BaseUrlMap = { ...prev, [provider]: value };
      if (!value) delete next[provider];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(BASE_URLS_STORAGE, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const getBaseUrl = useCallback(
    (provider: ProviderId) => baseUrls[provider],
    [baseUrls]
  );

  return {
    keys,
    baseUrls,
    hydrated,
    setKey,
    getKey,
    setBaseUrl,
    getBaseUrl,
  };
}
