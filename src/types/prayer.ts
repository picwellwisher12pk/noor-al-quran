export type AsrJuristicMethod = "hanafi" | "shafi";

export type CalculationMethodId =
  | "karachi"
  | "mwl"
  | "isna"
  | "umm_al_qura"
  | "egypt"
  | "tehran"
  | "custom";

export type HighLatitudeRule =
  | "angle_based"
  | "middle_of_night"
  | "one_seventh"
  | "none";

export type TimeFormat = "12h" | "24h";

export type PrayerNameKey =
  | "imsak"
  | "fajr"
  | "sunrise"
  | "ishraq"
  | "duha"
  | "zawal"
  | "dhuhr"
  | "asr"
  | "sunset"
  | "maghrib"
  | "isha";

export interface PrayerAdjustments {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface PrayerLocation {
  id?: string;
  name: string;
  nameUr?: string;
  country: string;
  countryUr?: string;
  latitude: number;
  longitude: number;
  /** Offset from UTC in minutes (e.g. PKT = 300, Makkah = 180). */
  timezoneOffsetMinutes: number;
  /** Optional IANA timezone for automatic DST awareness if available. */
  ianaTimezone?: string;
  source: "preset" | "gps" | "manual";
}

export interface PrayerSettings {
  method: CalculationMethodId;
  asrMethod: AsrJuristicMethod;
  customFajrAngle: number;
  customIshaAngle: number;
  /** Minutes before solar noon when Zawal Makruh window begins (default 10). */
  zawalBufferMinutes: number;
  /** Minutes after solar noon when Dhuhr begins (default 2). */
  dhuhrSafetyMinutes: number;
  /** Minutes after sunrise when Ishraq begins / sunrise makruh ends (default 15). */
  ishraqOffsetMinutes: number;
  /** Minutes before sunset when sunset makruh window begins (default 10). */
  sunsetMakruhMinutes: number;
  highLatitudeRule: HighLatitudeRule;
  timeFormat: TimeFormat;
  showBothAsr: boolean;
  adjustments: PrayerAdjustments;
}

export interface MakruhWindow {
  id: "sunrise" | "zawal" | "sunset";
  labelEn: string;
  labelUr: string;
  startMs: number;
  endMs: number;
}

export interface DailyPrayerTimes {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  dateKey: string; // YYYY-MM-DD
  weekdayEn: string;
  weekdayUr: string;
  hijriEn: string;
  hijriUr: string;
  timezoneOffsetMinutes: number;
  /** Epoch milliseconds (UTC) for each event */
  imsakMs: number;
  fajrMs: number;
  sunriseMs: number;
  ishraqMs: number;
  duhaMs: number;
  zawalStartMs: number;
  solarNoonMs: number;
  dhuhrMs: number;
  asrShafiMs: number;
  asrHanafiMs: number;
  asrActiveMs: number;
  sunsetMs: number;
  maghribMs: number;
  ishaMs: number;
  midnightMs: number;
  lastThirdNightMs: number;
  makruhWindows: MakruhWindow[];
}

export interface CalculationMethodInfo {
  id: CalculationMethodId;
  nameEn: string;
  nameUr: string;
  regionEn: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutesAfterMaghrib?: number;
  maghribAngle?: number;
}
