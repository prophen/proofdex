"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

let initialized = false;

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
    if (!key || !host || initialized) return;
    posthog.init(key, {
      api_host: host,
      capture_pageview: true,
      persistence: "localStorage+cookie",
    });
    initialized = true;
  }, []);

  return children;
}

export function captureEvent(
  event: string,
  properties?: Record<string, string | number | boolean>,
) {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY || !process.env.NEXT_PUBLIC_POSTHOG_HOST) {
    return;
  }
  posthog.capture(event, properties);
}
