"use client";

import { useEffect } from "react";

/**
 * Registers the service worker in production so Petal opens without internet,
 * and asks the browser to keep Petal's data instead of clearing it when space runs low.
 */
export default function ServiceWorker() {
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {
      // The browser decides; Petal still works if it says no.
    });
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Not fatal: the app still works online.
    });
  }, []);
  return null;
}
