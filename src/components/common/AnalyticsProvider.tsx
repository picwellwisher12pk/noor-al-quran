"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { initAnalytics, trackEvent } from "@/lib/analytics";

/**
 * Initializes privacy-first PostHog analytics and tracks high-level app launches
 * and top-level section navigation without logging reading content or query params.
 */
export function AnalyticsProvider() {
  const pathname = usePathname();
  const launchedRef = useRef(false);
  const lastTrackedSectionRef = useRef<string | null>(null);

  useEffect(() => {
    initAnalytics();
    if (!launchedRef.current) {
      launchedRef.current = true;
      trackEvent("app_launch");
    }
  }, []);

  useEffect(() => {
    if (!pathname) return;
    // Normalize to top-level route segment (e.g. "/surah", "/learn", "/")
    const segments = pathname.split("/").filter(Boolean);
    const section = segments.length > 0 ? `/${segments[0]}` : "/";

    if (lastTrackedSectionRef.current !== section) {
      lastTrackedSectionRef.current = section;
      trackEvent("section_viewed", { section });
    }
  }, [pathname]);

  return null;
}
