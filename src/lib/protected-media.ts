"use client";

// Protected Watch media via the films Worker.
//
// A native <video src> cannot send an Authorization header, so:
//  - video: POST /sign with the Firebase ID token -> short-lived
//    HMAC-signed URL (4 h, bound to one key + uid). The hook re-signs
//    30 minutes before expiry; watch-room only swaps the src when the
//    video is paused or after a playback error, so a film in progress
//    is never interrupted by a refresh (the old URL keeps working
//    until its expiry, well past any single film).
//  - subtitles: fetched directly with the Bearer header into a blob
//    URL. No signed subtitle link ever exists.
//
// Stored playlist values may be a bare key ("Attack On TItan/ep1.mp4"),
// a legacy public R2 URL, or a Worker URL - the key is extracted
// either way, so no Firestore migration is needed.

import { useCallback, useEffect, useRef, useState } from "react";
import { getAuthInstance } from "@/lib/firebase";

const WORKER_BASE = (process.env.NEXT_PUBLIC_FILMS_WORKER_URL || "").replace(/\/+$/, "");
const REFRESH_BEFORE_MS = 30 * 60 * 1000;

export function mediaKeyFromStored(stored: string): string | null {
  if (!stored) return null;
  const trimmed = stored.trim();
  if (!/^https?:\/\//i.test(trimmed)) return trimmed.replace(/^\/+/, "");
  try {
    const path = decodeURIComponent(new URL(trimmed).pathname.replace(/^\/+/, ""));
    return path || null;
  } catch {
    return null;
  }
}

async function bearerToken(): Promise<string | null> {
  const user = getAuthInstance()?.currentUser;
  if (!user) return null;
  // getIdToken() auto-refreshes the 1-hour Firebase token.
  return user.getIdToken();
}

export type SignedMedia = { url: string; exp: number } | null;

export function useSignedVideoUrl(stored: string) {
  const [signed, setSigned] = useState<SignedMedia>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sign = useCallback(async (): Promise<SignedMedia> => {
    const key = mediaKeyFromStored(stored);
    if (!key || !WORKER_BASE) return null;
    const token = await bearerToken();
    if (!token) return null;
    const res = await fetch(`${WORKER_BASE}/sign`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { url: string; exp: number };
    setSigned(data);
    return data;
  }, [stored]);

  useEffect(() => {
    let cancelled = false;
    setSigned(null);
    if (!stored) return;
    sign().catch(() => {});
    return () => {
      cancelled = true;
      if (timer.current) clearTimeout(timer.current);
      void cancelled;
    };
  }, [sign, stored]);

  // Schedule a re-sign before expiry. The new URL lands in state;
  // watch-room decides when to actually swap the <video> src.
  useEffect(() => {
    if (!signed) return;
    const ms = signed.exp * 1000 - Date.now() - REFRESH_BEFORE_MS;
    if (ms <= 0) return;
    timer.current = setTimeout(() => sign().catch(() => {}), ms);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [signed, sign]);

  return { signed, resign: sign };
}

export function useSubtitleBlobUrl(stored: string): string | null {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    setSrc(null);
    const key = mediaKeyFromStored(stored);
    if (!key || !WORKER_BASE) return;
    (async () => {
      const token = await bearerToken();
      if (!token) return;
      const res = await fetch(
        `${WORKER_BASE}/${key.split("/").map(encodeURIComponent).join("/")}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!res.ok || cancelled) return;
      objectUrl = URL.createObjectURL(await res.blob());
      if (!cancelled) setSrc(objectUrl);
    })().catch(() => {});
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [stored]);
  return src;
}
