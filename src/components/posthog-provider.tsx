"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

let initialized = false;

function ensureInitialized() {
  if (initialized || typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!key || !host) return;
  posthog.init(key, {
    api_host: host,
    capture_pageview: true,
    persistence: "localStorage+cookie",
  });
  initialized = true;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(ensureInitialized, []);

  return children;
}

export function captureEvent(
  event: string,
  properties?: Record<string, string | number | boolean>,
) {
  // A child's mount effect can run before the provider's effect.
  ensureInitialized();
  if (initialized) posthog.capture(event, properties);
}
