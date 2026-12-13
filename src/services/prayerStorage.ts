import { DEFAULT_PRAYER_SETTINGS } from "@/services/prayerTimesEngine";
import { PrayerLocation, PrayerSettings } from "@/types/prayer";

const PRAYER_LOCATION_KEY = "naq_prayer_location_v1";
const PRAYER_SETTINGS_KEY = "naq_prayer_settings_v1";

export function loadPrayerLocation(): PrayerLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PRAYER_LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PrayerLocation>;
    if (
      typeof parsed.name !== "string" ||
      typeof parsed.latitude !== "number" ||
      typeof parsed.longitude !== "number" ||
      typeof parsed.timezoneOffsetMinutes !== "number"
    ) {
      return null;
    }
    return {
      id: parsed.id,
      name: parsed.name,
      nameUr: parsed.nameUr,
      country: parsed.country || "",
      countryUr: parsed.countryUr,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      timezoneOffsetMinutes: parsed.timezoneOffsetMinutes,
      ianaTimezone: parsed.ianaTimezone,
      source: parsed.source || "preset",
    };
  } catch {
    return null;
  }
}

export function savePrayerLocation(location: PrayerLocation): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PRAYER_LOCATION_KEY, JSON.stringify(location));
    window.dispatchEvent(new Event("naq:local-data-changed"));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPrayerSettings(): PrayerSettings {
  if (typeof window === "undefined") return DEFAULT_PRAYER_SETTINGS;
  try {
    const raw = localStorage.getItem(PRAYER_SETTINGS_KEY);
    if (!raw) return DEFAULT_PRAYER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PrayerSettings>;
    return {
      ...DEFAULT_PRAYER_SETTINGS,
      ...parsed,
      adjustments: {
        ...DEFAULT_PRAYER_SETTINGS.adjustments,
        ...(parsed.adjustments || {}),
      },
    };
  } catch {
    return DEFAULT_PRAYER_SETTINGS;
  }
}

export function savePrayerSettings(settings: PrayerSettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PRAYER_SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event("naq:local-data-changed"));
  } catch {
    // Ignore storage quota errors
  }
}
