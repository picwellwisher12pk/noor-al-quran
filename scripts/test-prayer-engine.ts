import assert from "node:assert/strict";
import { PRAYER_CITY_PRESETS } from "../src/data/prayerCities";
import {
  calculateDailyPrayerTimes,
  DEFAULT_PRAYER_SETTINGS,
  formatPrayerTime,
  generateYearlyPrayerTimes,
} from "../src/services/prayerTimesEngine";

const lahore = PRAYER_CITY_PRESETS.find((c) => c.id === "lahore-pk")!;
const karachi = PRAYER_CITY_PRESETS.find((c) => c.id === "karachi-pk")!;
const london = PRAYER_CITY_PRESETS.find((c) => c.id === "london-gb")!;
const makkah = PRAYER_CITY_PRESETS.find((c) => c.id === "makkah-sa")!;

assert(lahore && karachi && london && makkah, "Expected core city presets to exist");

// 1. Verify chronological ordering & invariants for Lahore across winter & summer
for (const [m, d] of [
  [1, 15],
  [3, 21],
  [6, 21],
  [9, 22],
  [12, 13],
]) {
  const day = calculateDailyPrayerTimes(2026, m, d, lahore, DEFAULT_PRAYER_SETTINGS);
  assert(day.imsakMs < day.fajrMs, `Imsak < Fajr on ${day.dateKey}`);
  assert(day.fajrMs < day.sunriseMs, `Fajr < Sunrise on ${day.dateKey}`);
  assert(day.sunriseMs < day.ishraqMs, `Sunrise < Ishraq on ${day.dateKey}`);
  assert(day.ishraqMs < day.duhaMs, `Ishraq < Duha on ${day.dateKey}`);
  assert(day.duhaMs < day.zawalStartMs, `Duha < ZawalStart on ${day.dateKey}`);
  assert(day.zawalStartMs < day.solarNoonMs, `ZawalStart < SolarNoon on ${day.dateKey}`);
  assert(day.solarNoonMs < day.dhuhrMs, `SolarNoon < Dhuhr on ${day.dateKey}`);
  assert(day.dhuhrMs < day.asrShafiMs, `Dhuhr < Asr(Shafi) on ${day.dateKey}`);
  assert(day.asrShafiMs < day.asrHanafiMs, `Asr(Shafi) < Asr(Hanafi) on ${day.dateKey}`);
  assert(day.asrHanafiMs < day.sunsetMs, `Asr(Hanafi) < Sunset on ${day.dateKey}`);
  assert(day.sunsetMs <= day.maghribMs, `Sunset <= Maghrib on ${day.dateKey}`);
  assert(day.maghribMs < day.ishaMs, `Maghrib < Isha on ${day.dateKey}`);
  assert(day.ishaMs < day.midnightMs, `Isha < Midnight on ${day.dateKey}`);
  assert(day.midnightMs < day.lastThirdNightMs, `Midnight < LastThird on ${day.dateKey}`);
}

// 2. Verify Lahore vs Karachi difference (Lahore is ~7.35 deg east -> solar noon ~29 min earlier)
const lhrDec = calculateDailyPrayerTimes(2026, 12, 13, lahore, DEFAULT_PRAYER_SETTINGS);
const khiDec = calculateDailyPrayerTimes(2026, 12, 13, karachi, DEFAULT_PRAYER_SETTINGS);
const noonDiffMin = Math.round((khiDec.solarNoonMs - lhrDec.solarNoonMs) / 60_000);
assert(
  noonDiffMin >= 25 && noonDiffMin <= 34,
  `Expected Karachi solar noon ~29m after Lahore, got ${noonDiffMin}m`
);

// 3. Verify Hanafi vs Shafi'i toggle changes asrActiveMs
const shafiDay = calculateDailyPrayerTimes(2026, 12, 13, lahore, {
  ...DEFAULT_PRAYER_SETTINGS,
  asrMethod: "shafi",
});
assert.equal(shafiDay.asrActiveMs, shafiDay.asrShafiMs);
assert.equal(lhrDec.asrActiveMs, lhrDec.asrHanafiMs);

// 4. Verify London DST shift between January (UTC+0) and July (UTC+1)
const lonJan = calculateDailyPrayerTimes(2026, 1, 15, london, {
  ...DEFAULT_PRAYER_SETTINGS,
  method: "mwl",
});
const lonJul = calculateDailyPrayerTimes(2026, 7, 15, london, {
  ...DEFAULT_PRAYER_SETTINGS,
  method: "mwl",
});
assert.equal(lonJan.timezoneOffsetMinutes, 0);
assert.equal(lonJul.timezoneOffsetMinutes, 60);

// 5. Verify full-year generation (365 for 2026, 366 for 2024 & 2028)
const year2026 = generateYearlyPrayerTimes(2026, lahore, DEFAULT_PRAYER_SETTINGS);
const year2024 = generateYearlyPrayerTimes(2024, lahore, DEFAULT_PRAYER_SETTINGS);
assert.equal(year2026.length, 365);
assert.equal(year2024.length, 366);
assert(year2024.some((d) => d.dateKey === "2024-02-29"), "Leap day Feb 29 should exist in 2024");

for (const day of year2026) {
  assert(Number.isFinite(day.fajrMs) && Number.isFinite(day.ishaMs), `Finite times on ${day.dateKey}`);
  assert(day.fajrMs < day.sunriseMs && day.sunriseMs < day.solarNoonMs && day.solarNoonMs < day.sunsetMs && day.sunsetMs < day.ishaMs);
}

console.log(
  `Prayer Engine Tests Passed! Lahore 2026-12-13: Fajr ${formatPrayerTime(lhrDec.fajrMs, lhrDec.timezoneOffsetMinutes, "12h")}, Sunrise ${formatPrayerTime(lhrDec.sunriseMs, lhrDec.timezoneOffsetMinutes, "12h")}, Zawal ${formatPrayerTime(lhrDec.solarNoonMs, lhrDec.timezoneOffsetMinutes, "12h")}, Dhuhr ${formatPrayerTime(lhrDec.dhuhrMs, lhrDec.timezoneOffsetMinutes, "12h")}, Asr(Shafi) ${formatPrayerTime(lhrDec.asrShafiMs, lhrDec.timezoneOffsetMinutes, "12h")}, Asr(Hanafi) ${formatPrayerTime(lhrDec.asrHanafiMs, lhrDec.timezoneOffsetMinutes, "12h")}, Sunset/Maghrib ${formatPrayerTime(lhrDec.maghribMs, lhrDec.timezoneOffsetMinutes, "12h")}, Isha ${formatPrayerTime(lhrDec.ishaMs, lhrDec.timezoneOffsetMinutes, "12h")}`
);
