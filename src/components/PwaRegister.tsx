"use client";

import { useEffect } from "react";

/** Registers the service worker that lets the site install as a web app. */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Installing is optional; the site works without it.
    });
  }, []);
  return null;
}
