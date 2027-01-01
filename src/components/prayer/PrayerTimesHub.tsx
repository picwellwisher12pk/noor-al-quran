"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  MapPin,
  Clock,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  AlertTriangle,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Navigation,
  Sparkles,
} from "lucide-react";
import { PRAYER_CITY_PRESETS } from "@/data/prayerCities";
import {
  CALCULATION_METHODS,
  calculateDailyPrayerTimes,
  formatCountdown,
  formatPrayerTime,
  getLocationDateParts,
} from "@/services/prayerTimesEngine";
import {
  loadPrayerLocation,
  loadPrayerSettings,
  savePrayerLocation,
  savePrayerSettings,
} from "@/services/prayerStorage";
import { AsrJuristicMethod, PrayerLocation, PrayerSettings } from "@/types/prayer";
import { useLanguage } from "@/context/LanguageContext";
import { LocationSetupModal } from "./LocationSetupModal";
import { PrayerSettingsModal } from "./PrayerSettingsModal";
import { AnnualTimetable } from "./AnnualTimetable";

const QUICK_CITY_IDS = [
  "lahore-pk",
  "islamabad-pk",
  "karachi-pk",
  "makkah-sa",
  "london-gb",
  "new-york-us",
];

function shiftCalendarDate(
  year: number,
  month: number,
  day: number,
  deltaDays: number
): { year: number; month: number; day: number; dateKey: string } {
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays, 12, 0, 0));
  const y = dt.getUTCFullYear();
  const m = dt.getUTCMonth() + 1;
  const d = dt.getUTCDate();
  return {
    year: y,
    month: m,
    day: d,
    dateKey: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
  };
}

const emptySubscribe = () => () => {};

export function PrayerTimesHub() {
  const { isUrdu } = useLanguage();
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [location, setLocation] = useState<PrayerLocation | null>(() => loadPrayerLocation());
  const [settings, setSettings] = useState<PrayerSettings>(() => loadPrayerSettings());

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeView, setActiveView] = useState<"daily" | "yearly">("daily");
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Selected date in location's calendar (defaults to today once location is loaded)
  const [selectedDate, setSelectedDate] = useState<{
    year: number;
    month: number;
    day: number;
    dateKey: string;
  }>(() => {
    const savedLoc = loadPrayerLocation();
    return getLocationDateParts(
      Date.now(),
      savedLoc ? savedLoc.timezoneOffsetMinutes : -new Date().getTimezoneOffset()
    );
  });

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleSelectLocation = (loc: PrayerLocation) => {
    setLocation(loc);
    savePrayerLocation(loc);
    setSelectedDate(getLocationDateParts(Date.now(), loc.timezoneOffsetMinutes));
  };

  const handleUpdateSettings = (next: PrayerSettings) => {
    setSettings(next);
    savePrayerSettings(next);
  };

  const handleAsrChange = (asrMethod: AsrJuristicMethod) => {
    handleUpdateSettings({ ...settings, asrMethod });
  };

  const todayParts = useMemo(() => {
    const tz = location ? location.timezoneOffsetMinutes : -new Date().getTimezoneOffset();
    return getLocationDateParts(nowMs, tz);
  }, [nowMs, location]);

  const dailyTimes = useMemo(() => {
    if (!location) return null;
    return calculateDailyPrayerTimes(
      selectedDate.year,
      selectedDate.month,
      selectedDate.day,
      location,
      settings
    );
  }, [location, selectedDate, settings]);

  const todayTimes = useMemo(() => {
    if (!location) return null;
    return calculateDailyPrayerTimes(
      todayParts.year,
      todayParts.month,
      todayParts.day,
      location,
      settings
    );
  }, [location, todayParts, settings]);

  // Determine next prayer & active makruh window for Today
  const liveStatus = useMemo(() => {
    if (!todayTimes) return null;

    const checkpoints = [
      { key: "fajr", labelEn: "Fajr", labelUr: "فجر", ms: todayTimes.fajrMs },
      { key: "sunrise", labelEn: "Sunrise", labelUr: "طلوعِ آفتاب", ms: todayTimes.sunriseMs },
      { key: "dhuhr", labelEn: "Dhuhr", labelUr: "ظہر", ms: todayTimes.dhuhrMs },
      { key: "asr", labelEn: "Asr", labelUr: "عصر", ms: todayTimes.asrActiveMs },
      { key: "maghrib", labelEn: "Maghrib", labelUr: "مغرب", ms: todayTimes.maghribMs },
      { key: "isha", labelEn: "Isha", labelUr: "عشاء", ms: todayTimes.ishaMs },
    ];

    let next = checkpoints.find((c) => c.ms > nowMs);
    if (!next && location) {
      const tomorrow = shiftCalendarDate(todayParts.year, todayParts.month, todayParts.day, 1);
      const tmrTimes = calculateDailyPrayerTimes(
        tomorrow.year,
        tomorrow.month,
        tomorrow.day,
        location,
        settings
      );
      next = { key: "fajr", labelEn: "Fajr", labelUr: "فجر", ms: tmrTimes.fajrMs };
    }

    const activeMakruh = todayTimes.makruhWindows.find(
      (w) => nowMs >= w.startMs && nowMs <= w.endMs
    );

    const spanStart = todayTimes.fajrMs;
    const spanEnd = todayTimes.ishaMs;
    const dayProgress =
      spanEnd > spanStart
        ? Math.max(0, Math.min(100, ((nowMs - spanStart) / (spanEnd - spanStart)) * 100))
        : 0;

    return {
      next,
      remainingMs: next ? Math.max(0, next.ms - nowMs) : 0,
      activeMakruh: activeMakruh || null,
      dayProgress,
    };
  }, [todayTimes, nowMs, location, todayParts, settings]);

  if (!hydrated) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="h-40 rounded-3xl bg-[var(--surface-card)] border border-[var(--border-subtle)] animate-pulse" />
      </div>
    );
  }

  // Empty / First-time Location Setup State (No fake/hardcoded coordinates shown as detected)
  if (!location || !dailyTimes) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        <div className="rounded-3xl bg-[var(--surface-card)] border border-[var(--card-border)] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)] flex items-center justify-center shrink-0">
              <Clock className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--foreground)]">
                {isUrdu ? "اوقاتِ نماز و اوقاتِ زوال" : "Prayer Timings & Solar Schedule"}
              </h1>
              <p className="text-sm text-[var(--muted-foreground)]">
                {isUrdu
                  ? "درست اوقاتِ نماز (حنفی و شافعی)، طلوع و غروبِ آفتاب، وقتِ زوال اور پورے سال کا کیلنڈر دیکھنے کے لیے اپنا شہر یا مقام منتخب کریں۔"
                  : "Choose your city or detect your GPS coordinates to compute exact Hanafi & Shafi'i prayer times, sunrise, sunset, zawal, and a 365-day annual timetable."}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[var(--primary)] text-white font-semibold text-sm hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Navigation className="h-4 w-4" />
              <span>{isUrdu ? "مقام یا GPS منتخب کریں" : "Select City or Detect GPS"}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              {isUrdu ? "فوری انتخاب" : "Quick Select Popular Cities"}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {QUICK_CITY_IDS.map((id) => {
                const city = PRAYER_CITY_PRESETS.find((c) => c.id === id);
                if (!city) return null;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => handleSelectLocation(city)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] hover:border-[var(--primary)]/40 hover:bg-[var(--hover-bg)] text-left transition-all cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--foreground)] truncate">
                        {isUrdu && city.nameUr ? city.nameUr : city.name}
                      </div>
                      <div className="text-[10px] text-[var(--muted-foreground)] truncate">
                        {isUrdu && city.countryUr ? city.countryUr : city.country}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <LocationSetupModal
          isOpen={isLocationModalOpen}
          onClose={() => setIsLocationModalOpen(false)}
          currentLocation={location}
          onSelectLocation={handleSelectLocation}
        />
      </div>
    );
  }

  const fmt = (ms: number) =>
    formatPrayerTime(ms, dailyTimes.timezoneOffsetMinutes, settings.timeFormat);
  const isViewingToday = selectedDate.dateKey === todayParts.dateKey;
  const methodInfo = CALCULATION_METHODS[settings.method];

  const primaryPrayers = [
    {
      id: "fajr",
      nameEn: "Fajr",
      nameUr: "فجر",
      subEn: "Dawn",
      subUr: "صبحِ صادق",
      ms: dailyTimes.fajrMs,
      icon: Sunrise,
      isNext: isViewingToday && liveStatus?.next?.key === "fajr",
    },
    {
      id: "sunrise",
      nameEn: "Sunrise",
      nameUr: "طلوعِ آفتاب",
      subEn: "Tulu-e-Aftab",
      subUr: "مکروہ وقت شروع",
      ms: dailyTimes.sunriseMs,
      icon: Sun,
      isSolar: true,
      isNext: isViewingToday && liveStatus?.next?.key === "sunrise",
    },
    {
      id: "zawal",
      nameEn: "Zawal",
      nameUr: "وقتِ زوال",
      subEn: `${fmt(dailyTimes.zawalStartMs)} – ${fmt(dailyTimes.solarNoonMs)}`,
      subUr: `${fmt(dailyTimes.zawalStartMs)} تا ${fmt(dailyTimes.solarNoonMs)}`,
      ms: dailyTimes.solarNoonMs,
      icon: AlertTriangle,
      isWarning: true,
    },
    {
      id: "dhuhr",
      nameEn: "Dhuhr",
      nameUr: "ظہر",
      subEn: "After Zawal",
      subUr: "زوال کے بعد",
      ms: dailyTimes.dhuhrMs,
      icon: Sun,
      isNext: isViewingToday && liveStatus?.next?.key === "dhuhr",
    },
    {
      id: "asr",
      nameEn: settings.asrMethod === "hanafi" ? "Asr (Hanafi)" : "Asr (Shafi'i)",
      nameUr: settings.asrMethod === "hanafi" ? "عصر (حنفی)" : "عصر (شافعی)",
      subEn: settings.showBothAsr
        ? `${settings.asrMethod === "hanafi" ? "Shafi'i" : "Hanafi"}: ${fmt(
            settings.asrMethod === "hanafi" ? dailyTimes.asrShafiMs : dailyTimes.asrHanafiMs
          )}`
        : settings.asrMethod === "hanafi"
          ? "2× Shadow"
          : "1× Shadow",
      subUr: settings.showBothAsr
        ? `${settings.asrMethod === "hanafi" ? "شافعی" : "حنفی"}: ${fmt(
            settings.asrMethod === "hanafi" ? dailyTimes.asrShafiMs : dailyTimes.asrHanafiMs
          )}`
        : settings.asrMethod === "hanafi"
          ? "مثلِ ثانی"
          : "مثلِ اول",
      ms: dailyTimes.asrActiveMs,
      icon: Sun,
      isNext: isViewingToday && liveStatus?.next?.key === "asr",
    },
    {
      id: "maghrib",
      nameEn: "Sunset / Maghrib",
      nameUr: "غروب / مغرب",
      subEn: "Ghuroob-e-Aftab",
      subUr: "غروبِ آفتاب",
      ms: dailyTimes.maghribMs,
      icon: Sunset,
      isNext: isViewingToday && liveStatus?.next?.key === "maghrib",
    },
    {
      id: "isha",
      nameEn: "Isha",
      nameUr: "عشاء",
      subEn: "Nightfall",
      subUr: "نمازِ عشاء",
      ms: dailyTimes.ishaMs,
      icon: Moon,
      isNext: isViewingToday && liveStatus?.next?.key === "isha",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 pb-20 md:pb-8">
      {/* Header Controls: Location + Madhhab + Format + Settings */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setIsLocationModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--primary)]/50 transition-all cursor-pointer"
          >
            <MapPin className="h-4 w-4 text-[var(--primary)] shrink-0" />
            <div className="text-left">
              <div className="text-sm font-bold text-[var(--foreground)] leading-tight">
                {isUrdu && location.nameUr ? location.nameUr : location.name}
              </div>
              <div className="text-[10px] font-mono text-[var(--muted-foreground)]">
                {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}° ·{" "}
                {isUrdu ? methodInfo.nameUr.split(" ")[0] : methodInfo.id.toUpperCase()}
              </div>
            </div>
          </button>

          {/* Madhhab Quick Switcher: Hanafi vs Shafi'i */}
          <div
            className="inline-flex p-1 rounded-2xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)]"
            role="group"
            aria-label="Asr Juristic Method"
          >
            <button
              type="button"
              onClick={() => handleAsrChange("hanafi")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                settings.asrMethod === "hanafi"
                  ? "bg-[var(--primary)] text-white shadow-sm"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {isUrdu ? "حنفی" : "Hanafi"}
            </button>
            <button
              type="button"
              onClick={() => handleAsrChange("shafi")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                settings.asrMethod === "shafi"
                  ? "bg-[var(--primary)] text-white shadow-sm"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {isUrdu ? "شافعی" : "Shafi'i"}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* View Tabs: Daily vs Full Year */}
          <div className="inline-flex p-1 rounded-2xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setActiveView("daily")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeView === "daily"
                  ? "bg-[var(--surface-raised)] text-[var(--foreground)] shadow-sm"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{isUrdu ? "آج کے اوقات" : "Daily"}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("yearly")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeView === "yearly"
                  ? "bg-[var(--surface-raised)] text-[var(--foreground)] shadow-sm"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              <span>{isUrdu ? "پورا سال (365)" : "Full Year (365)"}</span>
            </button>
          </div>

          {/* 12h / 24h Toggle */}
          <button
            type="button"
            onClick={() =>
              handleUpdateSettings({
                ...settings,
                timeFormat: settings.timeFormat === "12h" ? "24h" : "12h",
              })
            }
            className="px-3 py-2 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-mono font-semibold text-[var(--foreground)] hover:border-[var(--primary)]/40 cursor-pointer"
          >
            {settings.timeFormat === "12h" ? "12H" : "24H"}
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => setIsSettingsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--foreground)] hover:border-[var(--primary)]/40 cursor-pointer"
            title={isUrdu ? "حساب کی ترتیبات" : "Calculation Settings"}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span className="hidden sm:inline">{isUrdu ? "ترتیبات" : "Method"}</span>
          </button>
        </div>
      </div>

      {/* Live Countdown & Makruh Alert Banner */}
      {liveStatus && (
        <div className="rounded-3xl bg-[var(--surface-card)] border border-[var(--card-border)] p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isUrdu ? "اگلی نماز" : "Next Prayer"}</span>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-bold text-[var(--foreground)]">
                  {liveStatus.next
                    ? isUrdu
                      ? liveStatus.next.labelUr
                      : liveStatus.next.labelEn
                    : "--"}
                </span>
                {liveStatus.next && (
                  <span className="text-lg sm:text-xl font-mono font-semibold text-[var(--primary)]">
                    {formatPrayerTime(
                      liveStatus.next.ms,
                      todayTimes!.timezoneOffsetMinutes,
                      settings.timeFormat
                    )}
                  </span>
                )}
              </div>
              <div className="text-xs text-[var(--muted-foreground)]">
                {isUrdu ? todayTimes!.hijriUr : todayTimes!.hijriEn} ·{" "}
                {todayTimes!.dateKey}
              </div>
            </div>

            <div className="flex flex-col sm:items-end justify-center px-4 py-3 rounded-2xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)]">
              <span className="text-[11px] text-[var(--muted-foreground)]">
                {isUrdu ? "باقی وقت" : "Time Remaining"}
              </span>
              <span className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-[var(--foreground)]">
                {formatCountdown(liveStatus.remainingMs)}
              </span>
            </div>
          </div>

          {/* Active Makruh / Zawal Warning */}
          {liveStatus.activeMakruh && (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[var(--warning)]/15 border border-[var(--warning)]/40 text-xs font-medium text-[var(--foreground)]">
              <AlertTriangle className="h-4 w-4 text-[var(--warning)] shrink-0" />
              <span>
                {isUrdu
                  ? `اس وقت ${liveStatus.activeMakruh.labelUr} جاری ہے — نفل نماز سے اجتناب کریں۔`
                  : `${liveStatus.activeMakruh.labelEn} is active right now — avoid voluntary prayers until it ends.`}
              </span>
            </div>
          )}

          {/* Daylight Progress Bar */}
          <div className="space-y-1.5">
            <div className="h-0.5 w-full rounded-full bg-[var(--surface-sunken)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all duration-500"
                style={{ width: `${liveStatus.dayProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-[var(--muted-foreground)]">
              <span>{isUrdu ? "فجر" : "Fajr"} {formatPrayerTime(todayTimes!.fajrMs, todayTimes!.timezoneOffsetMinutes, settings.timeFormat)}</span>
              <span>{isUrdu ? "زوال" : "Zawal"} {formatPrayerTime(todayTimes!.solarNoonMs, todayTimes!.timezoneOffsetMinutes, settings.timeFormat)}</span>
              <span>{isUrdu ? "عشاء" : "Isha"} {formatPrayerTime(todayTimes!.ishaMs, todayTimes!.timezoneOffsetMinutes, settings.timeFormat)}</span>
            </div>
          </div>
        </div>
      )}

      {activeView === "daily" ? (
        <div className="space-y-5">
          {/* Date Picker Bar for Any Day of Any Year */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSelectedDate((d) => shiftCalendarDate(d.year, d.month, d.day, -1))
                }
                className="p-1.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] hover:bg-[var(--hover-bg)] cursor-pointer"
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4 text-[var(--foreground)]" />
              </button>
              <input
                type="date"
                value={selectedDate.dateKey}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  const [y, m, d] = val.split("-").map(Number);
                  if (y && m && d) {
                    setSelectedDate({ year: y, month: m, day: d, dateKey: val });
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-xs font-mono font-semibold text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
              />
              <button
                type="button"
                onClick={() =>
                  setSelectedDate((d) => shiftCalendarDate(d.year, d.month, d.day, 1))
                }
                className="p-1.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] hover:bg-[var(--hover-bg)] cursor-pointer"
                aria-label="Next day"
              >
                <ChevronRight className="h-4 w-4 text-[var(--foreground)]" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--muted-foreground)]">
                {isUrdu ? dailyTimes.weekdayUr : dailyTimes.weekdayEn} ·{" "}
                {isUrdu ? dailyTimes.hijriUr : dailyTimes.hijriEn}
              </span>
              {!isViewingToday && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayParts)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--primary)]/15 text-[var(--primary)] text-xs font-semibold cursor-pointer"
                >
                  {isUrdu ? "آج" : "Today"}
                </button>
              )}
            </div>
          </div>

          {/* Primary Prayers + Sunrise + Zawal + Sunset Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {primaryPrayers.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    item.isNext
                      ? "bg-[var(--primary)]/12 border-[var(--primary)] shadow-sm"
                      : item.isWarning
                        ? "bg-[var(--warning)]/8 border-[var(--warning)]/35"
                        : "bg-[var(--surface-card)] border-[var(--border-subtle)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`h-4 w-4 ${
                          item.isWarning
                            ? "text-[var(--warning)]"
                            : item.isNext
                              ? "text-[var(--primary)]"
                              : "text-[var(--muted-foreground)]"
                        }`}
                      />
                      <span className="text-sm font-bold text-[var(--foreground)]">
                        {isUrdu ? item.nameUr : item.nameEn}
                      </span>
                    </div>
                    {item.isNext && (
                      <span className="px-2 py-0.5 rounded-full bg-[var(--primary)] text-white text-[10px] font-semibold">
                        {isUrdu ? "اگلی" : "Next"}
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-mono font-bold text-[var(--foreground)]">
                    {fmt(item.ms)}
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)] mt-1">
                    {isUrdu ? item.subUr : item.subEn}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sunnah, Night & Prohibited (Makruh) Windows */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Sunnah & Night */}
            <div className="rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 space-y-3">
              <h2 className="text-sm font-bold text-[var(--foreground)]">
                {isUrdu ? "نوافل اور رات کے اوقات" : "Sunnah & Night Timings"}
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { en: "Imsak (Sahur End)", ur: "امساک (سحری ختم)", ms: dailyTimes.imsakMs },
                  { en: "Ishraq", ur: "اشراق", ms: dailyTimes.ishraqMs },
                  { en: "Duha (Chasht)", ur: "چاشت (ضحیٰ)", ms: dailyTimes.duhaMs },
                  { en: "Solar Noon (Istiwa)", ur: "نصف النہار (استواء)", ms: dailyTimes.solarNoonMs },
                  { en: "Islamic Midnight", ur: "نصفِ شب", ms: dailyTimes.midnightMs },
                  { en: "Tahajjud (Last 3rd)", ur: "تہجد (آخری تہائی)", ms: dailyTimes.lastThirdNightMs },
                ].map((row) => (
                  <div
                    key={row.en}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)]"
                  >
                    <span className="text-xs text-[var(--muted-foreground)] truncate">
                      {isUrdu ? row.ur : row.en}
                    </span>
                    <span className="text-xs font-mono font-semibold text-[var(--foreground)] shrink-0">
                      {fmt(row.ms)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Makruh / Prohibited Windows */}
            <div className="rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 space-y-3">
              <h2 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />
                <span>{isUrdu ? "مکروہ اوقات (نماز ممنوع)" : "Prohibited (Makruh) Windows"}</span>
              </h2>
              <div className="space-y-2">
                {dailyTimes.makruhWindows.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[var(--warning)]/8 border border-[var(--warning)]/25"
                  >
                    <span className="text-xs font-medium text-[var(--foreground)]">
                      {isUrdu ? w.labelUr : w.labelEn}
                    </span>
                    <span className="text-xs font-mono font-semibold text-[var(--foreground)] shrink-0">
                      {fmt(w.startMs)} – {fmt(w.endMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <AnnualTimetable
          location={location}
          settings={settings}
          todayDateKey={todayParts.dateKey}
          initialYear={selectedDate.year}
          initialMonth={selectedDate.month}
        />
      )}

      <LocationSetupModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        currentLocation={location}
        onSelectLocation={handleSelectLocation}
      />

      <PrayerSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        onChange={handleUpdateSettings}
      />
    </div>
  );
}
