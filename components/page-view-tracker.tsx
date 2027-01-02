"use client";

import { useEffect } from "react";

const TTL_MS = 30 * 60 * 1000;
const BACKOFF_MS = 10 * 60 * 1000;
const BACKOFF_KEY = "pv:retry-at";
const pending = new Set<string>();
let retryAt = 0;

async function track(key: string, body: string) {
  pending.add(key);
  try {
    // Keepalive fetch lets us detect a rejected write during navigation.
    const response = await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout?.(5000),
    });
    if (response.status !== 204) throw new Error("Tracking unavailable");
    localStorage.setItem(key, String(Date.now()));
  } catch {
    retryAt = Date.now() + BACKOFF_MS;
    try {
      localStorage.setItem(BACKOFF_KEY, String(retryAt));
    } catch {
      // Storage is restricted. Keep the in-memory cooldown for this tab.
    }
  } finally {
    pending.delete(key);
  }
}

export function PageViewTracker({
  slug,
  locale,
  pageType,
}: {
  slug: string;
  locale: string;
  pageType: string;
}) {
  useEffect(() => {
    if (
      process.env.NEXT_PUBLIC_SKIP_CUSTOM_VIEWS === "1" ||
      navigator.doNotTrack === "1" ||
      ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl)
    ) return;
    const key = `pv:${locale}:${pageType}:${slug}`;
    const now = Date.now();
    if (pending.has(key) || now < retryAt) return;
    try {
      if (now < Number(localStorage.getItem(BACKOFF_KEY))) return;
      if (now - Number(localStorage.getItem(key)) < TTL_MS) return;
    } catch {
      // Respect browsers that block storage.
      return;
    }
    void track(key, JSON.stringify({ slug, locale, pageType }));
  }, [slug, locale, pageType]);

  return null;
}
