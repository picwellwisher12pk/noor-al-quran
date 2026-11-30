import posthog from "posthog-js";
import { APP_CONFIG } from "@/config/version";
import { detectAppPlatform } from "@/services/supportService";

const ANALYTICS_STORAGE_KEY = "naq_analytics_enabled";
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() || "";
const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";

let initialized = false;

/**
 * Returns true when PostHog public project key is configured.
 */
export function isPostHogConfigured(): boolean {
  return Boolean(POSTHOG_KEY);
}

/**
 * Reads whether anonymous analytics is enabled by the user.
 * Respects browser Do-Not-Track when no explicit preference is saved.
 */
export function isAnalyticsEnabled(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const saved = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (saved === "false") return false;
    if (saved === "true") return true;
  } catch {
    // Ignore storage access errors in restricted environments
  }

  if (typeof navigator !== "undefined" && navigator.doNotTrack === "1") {
    return false;
  }

  return true;
}

/**
 * Initializes PostHog once on the client with privacy-preserving defaults.
 */
export function initAnalytics(): void {
  if (typeof window === "undefined" || initialized || !isPostHogConfigured()) {
    return;
  }

  const enabled = isAnalyticsEnabled();

  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    persistence: "localStorage",
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    person_profiles: "identified_only",
    opt_out_capturing_by_default: !enabled,
    loaded: (ph) => {
      ph.register({
        app_version: APP_CONFIG.version,
        platform: detectAppPlatform(),
      });
    },
  });

  initialized = true;
}

/**
 * Persists the user's analytics preference and updates PostHog capturing state.
 */
export function setAnalyticsEnabled(enabled: boolean): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem(ANALYTICS_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage access errors
  }

  if (!isPostHogConfigured()) {
    return;
  }

  if (!initialized) {
    initAnalytics();
  }

  if (enabled) {
    posthog.opt_in_capturing();
    posthog.capture("analytics_opted_in");
  } else {
    posthog.opt_out_capturing();
  }
}

/**
 * Captures an anonymous product event if analytics is configured and enabled.
 */
export function trackEvent(
  eventName: string,
  properties?: Record<string, string | number | boolean>
): void {
  if (
    typeof window === "undefined" ||
    !isPostHogConfigured() ||
    !isAnalyticsEnabled()
  ) {
    return;
  }

  if (!initialized) {
    initAnalytics();
  }

  posthog.capture(eventName, properties);
}
