import {
  CalculationMethodId,
  CalculationMethodInfo,
  DailyPrayerTimes,
  PrayerLocation,
  PrayerSettings,
} from "@/types/prayer";

export const CALCULATION_METHODS: Record<CalculationMethodId, CalculationMethodInfo> = {
  karachi: {
    id: "karachi",
    nameEn: "University of Islamic Sciences, Karachi",
    nameUr: "جامعۃ العلوم الاسلامیہ، کراچی (پاکستان و برصغیر)",
    regionEn: "Pakistan, India, Bangladesh, Afghanistan",
    fajrAngle: 18,
    ishaAngle: 18,
  },
  mwl: {
    id: "mwl",
    nameEn: "Muslim World League (MWL)",
    nameUr: "رابطہ عالمِ اسلامی (MWL)",
    regionEn: "Europe, Far East, Parts of US",
    fajrAngle: 18,
    ishaAngle: 17,
  },
  isna: {
    id: "isna",
    nameEn: "ISNA (North America)",
    nameUr: "اسلامک سوسائٹی آف نارتھ امریکہ (ISNA)",
    regionEn: "United States, Canada",
    fajrAngle: 15,
    ishaAngle: 15,
  },
  umm_al_qura: {
    id: "umm_al_qura",
    nameEn: "Umm al-Qura University, Makkah",
    nameUr: "جامعہ ام القریٰ، مکہ مکرمہ",
    regionEn: "Saudi Arabia",
    fajrAngle: 18.5,
    ishaMinutesAfterMaghrib: 90,
  },
  egypt: {
    id: "egypt",
    nameEn: "Egyptian General Authority",
    nameUr: "مصری جنرل اتھارٹی",
    regionEn: "Egypt, Africa, Syria, Lebanon",
    fajrAngle: 19.5,
    ishaAngle: 17.5,
  },
  tehran: {
    id: "tehran",
    nameEn: "Institute of Geophysics, Tehran",
    nameUr: "انسٹی ٹیوٹ آف جیو فزکس، تہران",
    regionEn: "Iran, Some Shia Communities",
    fajrAngle: 17.7,
    ishaAngle: 14,
    maghribAngle: 4.5,
  },
  custom: {
    id: "custom",
    nameEn: "Custom Angles",
    nameUr: "اپنی مرضی کے زاویے (کسٹم)",
    regionEn: "User-defined Fajr & Isha angles",
    fajrAngle: 18,
    ishaAngle: 18,
  },
};

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  method: "karachi",
  asrMethod: "hanafi",
  customFajrAngle: 18,
  customIshaAngle: 18,
  zawalBufferMinutes: 10,
  dhuhrSafetyMinutes: 2,
  ishraqOffsetMinutes: 15,
  sunsetMakruhMinutes: 10,
  highLatitudeRule: "angle_based",
  timeFormat: "12h",
  showBothAsr: true,
  adjustments: {
    fajr: 0,
    sunrise: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  },
};

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

const sinD = (d: number) => Math.sin(d * D2R);
const cosD = (d: number) => Math.cos(d * D2R);
const tanD = (d: number) => Math.tan(d * D2R);
const arcsinD = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) * R2D;
const arccosD = (x: number) => Math.acos(Math.max(-1, Math.min(1, x))) * R2D;
const arccotD = (x: number) => Math.atan(1 / x) * R2D;
const arctan2D = (y: number, x: number) => Math.atan2(y, x) * R2D;

function fixAngle(a: number): number {
  const res = a - 360 * Math.floor(a / 360);
  return res < 0 ? res + 360 : res;
}

function fixHour(h: number): number {
  const res = h - 24 * Math.floor(h / 24);
  return res < 0 ? res + 24 : res;
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

interface SunPosition {
  declination: number;
  equationOfTime: number; // in hours
}

function sunPosition(jd: number): SunPosition {
  const d = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const l = fixAngle(q + 1.915 * sinD(g) + 0.02 * sinD(2 * g));
  const e = 23.439 - 0.00000036 * d;
  const ra = fixAngle(arctan2D(cosD(e) * sinD(l), cosD(l))) / 15;
  const declination = arcsinD(sinD(e) * sinD(l));
  let eqt = q / 15 - ra;
  if (eqt > 12) eqt -= 24;
  if (eqt < -12) eqt += 24;
  return { declination, equationOfTime: eqt };
}

function midDay(jdBase: number, dayFractionHours: number, longitude: number, tzHours: number): number {
  const { equationOfTime } = sunPosition(jdBase + dayFractionHours / 24 - tzHours / 24);
  return fixHour(12 + tzHours - longitude / 15 - equationOfTime);
}

function sunAngleTime(
  jdBase: number,
  dayFractionHours: number,
  latitude: number,
  longitude: number,
  tzHours: number,
  angle: number,
  direction: "ccw" | "cw"
): number | null {
  const jd = jdBase + dayFractionHours / 24 - tzHours / 24;
  const { declination } = sunPosition(jd);
  const noon = midDay(jdBase, dayFractionHours, longitude, tzHours);

  const cosHa =
    (sinD(angle) - sinD(latitude) * sinD(declination)) /
    (cosD(latitude) * cosD(declination));

  if (cosHa < -1 || cosHa > 1) {
    return null;
  }

  const ha = arccosD(cosHa) / 15;
  return noon + (direction === "ccw" ? -ha : ha);
}

function asrTime(
  jdBase: number,
  dayFractionHours: number,
  latitude: number,
  longitude: number,
  tzHours: number,
  shadowFactor: 1 | 2
): number | null {
  const jd = jdBase + dayFractionHours / 24 - tzHours / 24;
  const { declination } = sunPosition(jd);
  const angle = arccotD(shadowFactor + tanD(Math.abs(latitude - declination)));
  return sunAngleTime(jdBase, dayFractionHours, latitude, longitude, tzHours, angle, "cw");
}

/**
 * Resolves the timezone offset (in minutes) for a specific calendar date.
 * Uses the location's IANA timezone when available so DST shifts (e.g. London/New York)
 * are reflected accurately across the 365-day timetable.
 */
export function resolveTimezoneOffsetMinutes(
  location: PrayerLocation,
  year: number,
  month: number,
  day: number
): number {
  if (!location.ianaTimezone) {
    return location.timezoneOffsetMinutes;
  }
  try {
    const utcNoon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: location.ianaTimezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(utcNoon);

    const getPart = (type: string) => {
      const val = Number(parts.find((p) => p.type === type)?.value ?? 0);
      return Number.isFinite(val) ? val : 0;
    };

    const tzHour = getPart("hour") === 24 ? 0 : getPart("hour");
    const tzAsUtc = Date.UTC(
      getPart("year"),
      getPart("month") - 1,
      getPart("day"),
      tzHour,
      getPart("minute"),
      getPart("second")
    );
    return Math.round((tzAsUtc - utcNoon.getTime()) / 60000);
  } catch {
    return location.timezoneOffsetMinutes;
  }
}

function hoursToEpochMs(
  year: number,
  month: number,
  day: number,
  localHours: number,
  tzOffsetMinutes: number
): number {
  const midnightUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  return Math.round(midnightUtc + (localHours * 60 - tzOffsetMinutes) * 60_000);
}

function formatHijriForDate(dateUtcNoon: Date, isUrdu: boolean): string {
  try {
    const locale = isUrdu ? "ur-PK-u-ca-islamic-umalqura" : "en-US-u-ca-islamic-umalqura";
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(dateUtcNoon);
  } catch {
    return "";
  }
}

function formatWeekday(dateUtcNoon: Date, isUrdu: boolean): string {
  try {
    return new Intl.DateTimeFormat(isUrdu ? "ur-PK" : "en-US", {
      weekday: "short",
      timeZone: "UTC",
    }).format(dateUtcNoon);
  } catch {
    return "";
  }
}

function timeDiffHours(t1: number, t2: number): number {
  return fixHour(t2 - t1);
}

function nightPortion(angle: number, rule: PrayerSettings["highLatitudeRule"]): number {
  if (rule === "middle_of_night") return 0.5;
  if (rule === "one_seventh") return 1 / 7;
  if (rule === "angle_based") return angle / 60;
  return 0;
}

export function calculateDailyPrayerTimes(
  year: number,
  month: number,
  day: number,
  location: PrayerLocation,
  settings: PrayerSettings
): DailyPrayerTimes {
  const tzOffsetMinutes = resolveTimezoneOffsetMinutes(location, year, month, day);
  const tzHours = tzOffsetMinutes / 60;
  const jd = julianDate(year, month, day);
  const methodInfo = CALCULATION_METHODS[settings.method];

  const fajrAngle =
    settings.method === "custom" ? settings.customFajrAngle : methodInfo.fajrAngle;
  const ishaAngle =
    settings.method === "custom"
      ? settings.customIshaAngle
      : methodInfo.ishaAngle ?? 17;

  // Initial pass estimates (local hours)
  let fajrH = 5;
  let sunriseH = 6;
  let noonH = 12;
  let asrShafiH = 15;
  let asrHanafiH = 16;
  let sunsetH = 18;
  let ishaH = 19.5;

  // 2-pass iterative refinement for sub-minute accuracy
  for (let pass = 0; pass < 2; pass++) {
    noonH = midDay(jd, noonH, location.longitude, tzHours);

    const sr = sunAngleTime(jd, sunriseH, location.latitude, location.longitude, tzHours, -0.833, "ccw");
    if (sr !== null) sunriseH = sr;

    const ss = sunAngleTime(jd, sunsetH, location.latitude, location.longitude, tzHours, -0.833, "cw");
    if (ss !== null) sunsetH = ss;

    const fj = sunAngleTime(jd, fajrH, location.latitude, location.longitude, tzHours, -fajrAngle, "ccw");
    if (fj !== null) {
      fajrH = fj;
    } else if (settings.highLatitudeRule !== "none") {
      const night = timeDiffHours(sunsetH, sunriseH);
      fajrH = sunriseH - nightPortion(fajrAngle, settings.highLatitudeRule) * night;
    }

    const aShafi = asrTime(jd, asrShafiH, location.latitude, location.longitude, tzHours, 1);
    if (aShafi !== null) asrShafiH = aShafi;

    const aHanafi = asrTime(jd, asrHanafiH, location.latitude, location.longitude, tzHours, 2);
    if (aHanafi !== null) asrHanafiH = aHanafi;

    if (methodInfo.ishaMinutesAfterMaghrib) {
      ishaH = sunsetH + methodInfo.ishaMinutesAfterMaghrib / 60;
    } else {
      const ish = sunAngleTime(jd, ishaH, location.latitude, location.longitude, tzHours, -ishaAngle, "cw");
      if (ish !== null) {
        ishaH = ish;
      } else if (settings.highLatitudeRule !== "none") {
        const night = timeDiffHours(sunsetH, sunriseH);
        ishaH = sunsetH + nightPortion(ishaAngle, settings.highLatitudeRule) * night;
      }
    }
  }

  // Maghrib (with optional angle for Tehran)
  let maghribH = sunsetH;
  if (methodInfo.maghribAngle) {
    const mg = sunAngleTime(jd, sunsetH, location.latitude, location.longitude, tzHours, -methodInfo.maghribAngle, "cw");
    if (mg !== null) maghribH = mg;
  }

  // Apply user ihtiyat / minute adjustments
  const adj = settings.adjustments;
  const fajrFinalH = fajrH + adj.fajr / 60;
  const sunriseFinalH = sunriseH + adj.sunrise / 60;
  const solarNoonFinalH = noonH;
  const dhuhrFinalH = noonH + (settings.dhuhrSafetyMinutes + adj.dhuhr) / 60;
  const asrShafiFinalH = asrShafiH + adj.asr / 60;
  const asrHanafiFinalH = asrHanafiH + adj.asr / 60;
  const sunsetFinalH = sunsetH;
  const maghribFinalH = maghribH + adj.maghrib / 60;
  const ishaFinalH = ishaH + adj.isha / 60;

  const fajrMs = hoursToEpochMs(year, month, day, fajrFinalH, tzOffsetMinutes);
  const imsakMs = fajrMs - 10 * 60_000;
  const sunriseMs = hoursToEpochMs(year, month, day, sunriseFinalH, tzOffsetMinutes);
  const ishraqMs = sunriseMs + settings.ishraqOffsetMinutes * 60_000;
  const solarNoonMs = hoursToEpochMs(year, month, day, solarNoonFinalH, tzOffsetMinutes);
  const zawalStartMs = solarNoonMs - settings.zawalBufferMinutes * 60_000;
  const dhuhrMs = hoursToEpochMs(year, month, day, dhuhrFinalH, tzOffsetMinutes);

  // Duha / Chasht midpoint between sunrise and solar noon (approx 1/3 after sunrise)
  const duhaMs = Math.round(sunriseMs + (solarNoonMs - sunriseMs) * 0.35);

  const asrShafiMs = hoursToEpochMs(year, month, day, asrShafiFinalH, tzOffsetMinutes);
  const asrHanafiMs = hoursToEpochMs(year, month, day, asrHanafiFinalH, tzOffsetMinutes);
  const asrActiveMs = settings.asrMethod === "hanafi" ? asrHanafiMs : asrShafiMs;

  const sunsetMs = hoursToEpochMs(year, month, day, sunsetFinalH, tzOffsetMinutes);
  const maghribMs = hoursToEpochMs(year, month, day, maghribFinalH, tzOffsetMinutes);
  const ishaMs = hoursToEpochMs(year, month, day, ishaFinalH, tzOffsetMinutes);

  // Night duration from sunset to next day's Fajr
  const nextFajrMs = fajrMs + 24 * 3600_000;
  const nightDurationMs = nextFajrMs - sunsetMs;
  const midnightMs = Math.round(sunsetMs + nightDurationMs / 2);
  const lastThirdNightMs = Math.round(nextFajrMs - nightDurationMs / 3);

  const dateUtcNoon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");

  return {
    year,
    month,
    day,
    dateKey: `${year}-${mm}-${dd}`,
    weekdayEn: formatWeekday(dateUtcNoon, false),
    weekdayUr: formatWeekday(dateUtcNoon, true),
    hijriEn: formatHijriForDate(dateUtcNoon, false),
    hijriUr: formatHijriForDate(dateUtcNoon, true),
    timezoneOffsetMinutes: tzOffsetMinutes,
    imsakMs,
    fajrMs,
    sunriseMs,
    ishraqMs,
    duhaMs,
    zawalStartMs,
    solarNoonMs,
    dhuhrMs,
    asrShafiMs,
    asrHanafiMs,
    asrActiveMs,
    sunsetMs,
    maghribMs,
    ishaMs,
    midnightMs,
    lastThirdNightMs,
    makruhWindows: [
      {
        id: "sunrise",
        labelEn: "Sunrise Makruh (Tulu-e-Aftab)",
        labelUr: "مکروہ وقت (طلوعِ آفتاب)",
        startMs: sunriseMs,
        endMs: ishraqMs,
      },
      {
        id: "zawal",
        labelEn: "Zawal Makruh (Solar Zenith)",
        labelUr: "مکروہ وقت (زوالِ آفتاب)",
        startMs: zawalStartMs,
        endMs: solarNoonMs,
      },
      {
        id: "sunset",
        labelEn: "Sunset Makruh (Ghuroob-e-Aftab)",
        labelUr: "مکروہ وقت (غروبِ آفتاب)",
        startMs: sunsetMs - settings.sunsetMakruhMinutes * 60_000,
        endMs: sunsetMs,
      },
    ],
  };
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function generateYearlyPrayerTimes(
  year: number,
  location: PrayerLocation,
  settings: PrayerSettings
): DailyPrayerTimes[] {
  const days: DailyPrayerTimes[] = [];
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= daysInMonth[m - 1]; d++) {
      days.push(calculateDailyPrayerTimes(year, m, d, location, settings));
    }
  }
  return days;
}

/**
 * Formats an epoch-ms timestamp in the target location's timezone offset
 * (independent of the user's OS/browser timezone).
 */
export function formatPrayerTime(
  epochMs: number,
  timezoneOffsetMinutes: number,
  format: "12h" | "24h"
): string {
  if (!Number.isFinite(epochMs)) return "--:--";
  const shifted = new Date(epochMs + timezoneOffsetMinutes * 60_000);
  const hours24 = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  const mm = String(minutes).padStart(2, "0");

  if (format === "24h") {
    return `${String(hours24).padStart(2, "0")}:${mm}`;
  }

  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${mm} ${period}`;
}

export function formatCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return "00:00:00";
  const totalSec = Math.floor(remainingMs / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function getLocationDateParts(
  nowMs: number,
  timezoneOffsetMinutes: number
): { year: number; month: number; day: number; dateKey: string } {
  const shifted = new Date(nowMs + timezoneOffsetMinutes * 60_000);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  return {
    year,
    month,
    day,
    dateKey: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
  };
}
