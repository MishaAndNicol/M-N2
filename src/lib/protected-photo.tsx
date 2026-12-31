"use client";

// Loads a diary photo through the Cloudflare Worker with the current
// Firebase ID token in the Authorization header, then shows it via a
// blob object URL. The token never appears in a URL, so it cannot leak
// into logs, history, or a copied link.
//
// NEXT_PUBLIC_PHOTOS_WORKER_URL example:
//   https://misha-nicol-photos.<account>.workers.dev
// Firestore `image` may be a bare key ("photos/misha.jpg") - preferred -
// or a legacy full public R2 URL; the key is extracted either way.

import { useEffect, useState } from "react";
import { getAuthInstance } from "@/lib/firebase";

const WORKER_BASE = (process.env.NEXT_PUBLIC_PHOTOS_WORKER_URL || "").replace(/\/+$/, "");

export function photoKeyFromImage(image: string): string | null {
  if (!image) return null;
  if (image.startsWith("photos/")) return image;
  try {
    const path = new URL(image).pathname.replace(/^\/+/, "");
    return path.startsWith("photos/") ? path : null;
  } catch {
    return null;
  }
}

export function useProtectedPhoto(image: string): string | null {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    const key = photoKeyFromImage(image);
    if (!key || !WORKER_BASE) {
      setSrc(null);
      return;
    }
    (async () => {
      const auth = getAuthInstance();
      const user = auth?.currentUser;
      if (!user) return;
      try {
        // getIdToken() refreshes automatically when the hour is up.
        const token = await user.getIdToken();
        const res = await fetch(`${WORKER_BASE}/${key}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const blob = await res.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      } catch {
        if (!cancelled) setSrc(null);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [image]);

  return src;
}

export function ProtectedPhoto({
  image,
  alt,
  className,
}: {
  image: string;
  alt: string;
  className?: string;
}) {
  const src = useProtectedPhoto(image);
  if (!src) {
    // Neutral placeholder while loading / if the fetch failed.
    return <div aria-label={alt} className={`${className || ""} bg-neutral-200 dark:bg-neutral-700`} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}
