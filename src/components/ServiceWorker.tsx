"use client";

import { useEffect } from "react";

/** Registers the service worker in production so Petal opens without internet. */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Not fatal: the app still works online.
    });
  }, []);
  return null;
}
