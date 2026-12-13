"use client";

import React, { useMemo, useState } from "react";
import { Download, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import {
  formatPrayerTime,
  generateYearlyPrayerTimes,
} from "@/services/prayerTimesEngine";
import { PrayerLocation, PrayerSettings } from "@/types/prayer";
import { useLanguage } from "@/context/LanguageContext";

const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_UR = [
  "جنوری",
  "فروری",
  "مارچ",
  "اپریل",
  "مئی",
  "جون",
  "جولائی",
  "اگست",
  "ستمبر",
  "اکتوبر",
  "نومبر",
  "دسمبر",
];

interface AnnualTimetableProps {
  location: PrayerLocation;
  settings: PrayerSettings;
  todayDateKey: string;
  initialYear: number;
  initialMonth: number;
}

export function AnnualTimetable({
  location,
  settings,
  todayDateKey,
  initialYear,
  initialMonth,
}: AnnualTimetableProps) {
  const { isUrdu } = useLanguage();
  const [year, setYear] = useState(initialYear);
  const [selectedMonth, setSelectedMonth] = useState<number | "all">(initialMonth);

  const yearlyData = useMemo(
    () => generateYearlyPrayerTimes(year, location, settings),
    [year, location, settings]
  );

  const visibleDays = useMemo(() => {
    if (selectedMonth === "all") return yearlyData;
    return yearlyData.filter((d) => d.month === selectedMonth);
  }, [yearlyData, selectedMonth]);

  const handleExportCsv = () => {
    const header = [
      "Date",
      "Day",
      "Hijri",
      "Fajr",
      "Sunrise",
      "ZawalStart",
      "SolarNoon",
      "Dhuhr",
      "Asr(Shafi)",
      "Asr(Hanafi)",
      "Sunset/Maghrib",
      "Isha",
    ].join(",");

    const rows = visibleDays.map((d) =>
      [
        d.dateKey,
        d.weekdayEn,
        `"${d.hijriEn}"`,
        formatPrayerTime(d.fajrMs, d.timezoneOffsetMinutes, settings.timeFormat),
        formatPrayerTime(d.sunriseMs, d.timezoneOffsetMinutes, settings.timeFormat),
        formatPrayerTime(d.zawalStartMs, d.timezoneOffsetMinutes, settings.timeFormat),
        formatPrayerTime(d.solarNoonMs, d.timezoneOffsetMinutes, settings.timeFormat),
        formatPrayerTime(d.dhuhrMs, d.timezoneOffsetMinutes, settings.timeFormat),
        formatPrayerTime(d.asrShafiMs, d.timezoneOffsetMinutes, settings.timeFormat),
        formatPrayerTime(d.asrHanafiMs, d.timezoneOffsetMinutes, settings.timeFormat),
        formatPrayerTime(d.maghribMs, d.timezoneOffsetMinutes, settings.timeFormat),
        formatPrayerTime(d.ishaMs, d.timezoneOffsetMinutes, settings.timeFormat),
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const scope = selectedMonth === "all" ? `${year}-full-year` : `${year}-${String(selectedMonth).padStart(2, "0")}`;
    a.download = `prayer-times-${location.name.toLowerCase().replace(/\s+/g, "-")}-${scope}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] p-1">
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
              aria-label="Previous year"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-sm font-bold font-mono text-[var(--foreground)]">
              {year}
            </span>
            <button
              type="button"
              onClick={() => setYear((y) => y + 1)}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
              aria-label="Next year"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setYear(initialYear);
              setSelectedMonth(initialMonth);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--foreground)] hover:border-[var(--primary)]/40 cursor-pointer"
          >
            <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>{isUrdu ? "آج کا مہینہ" : "Current Month"}</span>
          </button>

          <span className="text-xs text-[var(--muted-foreground)]">
            {visibleDays.length} {isUrdu ? "دن" : "days"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isUrdu ? "CSV ڈاؤنلوڈ کریں" : "Export CSV"}</span>
        </button>
      </div>

      {/* Month Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedMonth("all")}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
            selectedMonth === "all"
              ? "bg-[var(--primary)] text-white border-[var(--primary)]"
              : "bg-[var(--surface-card)] text-[var(--muted-foreground)] border-[var(--border-subtle)] hover:text-[var(--foreground)]"
          }`}
        >
          {isUrdu ? "پورا سال (365/366)" : `All Year (${yearlyData.length})`}
        </button>
        {MONTHS_EN.map((mName, idx) => {
          const monthNum = idx + 1;
          const active = selectedMonth === monthNum;
          return (
            <button
              key={mName}
              type="button"
              onClick={() => setSelectedMonth(monthNum)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                active
                  ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                  : "bg-[var(--surface-card)] text-[var(--muted-foreground)] border-[var(--border-subtle)] hover:text-[var(--foreground)]"
              }`}
            >
              {isUrdu ? MONTHS_UR[idx] : mName.slice(0, 3)}
            </button>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] overflow-hidden">
        <div className="max-h-[620px] overflow-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-[var(--surface-sunken)] border-b border-[var(--border-subtle)] text-[var(--muted-foreground)]">
              <tr>
                <th className="py-2.5 px-3 font-semibold">{isUrdu ? "تاریخ" : "Date"}</th>
                <th className="py-2.5 px-3 font-semibold">{isUrdu ? "ہجری" : "Hijri"}</th>
                <th className="py-2.5 px-2.5 font-semibold">{isUrdu ? "فجر" : "Fajr"}</th>
                <th className="py-2.5 px-2.5 font-semibold">{isUrdu ? "طلوع" : "Sunrise"}</th>
                <th className="py-2.5 px-2.5 font-semibold">{isUrdu ? "زوال" : "Zawal"}</th>
                <th className="py-2.5 px-2.5 font-semibold">{isUrdu ? "ظہر" : "Dhuhr"}</th>
                <th className="py-2.5 px-2.5 font-semibold">
                  {settings.asrMethod === "hanafi"
                    ? isUrdu
                      ? "عصر (حنفی)"
                      : "Asr (Hanafi)"
                    : isUrdu
                      ? "عصر (شافعی)"
                      : "Asr (Shafi'i)"}
                </th>
                <th className="py-2.5 px-2.5 font-semibold">{isUrdu ? "غروب/مغرب" : "Sunset/Maghrib"}</th>
                <th className="py-2.5 px-2.5 font-semibold">{isUrdu ? "عشاء" : "Isha"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {visibleDays.map((d) => {
                const isToday = d.dateKey === todayDateKey;
                const fmt = (ms: number) =>
                  formatPrayerTime(ms, d.timezoneOffsetMinutes, settings.timeFormat);
                return (
                  <tr
                    key={d.dateKey}
                    className={`transition-colors ${
                      isToday
                        ? "bg-[var(--primary)]/12 font-semibold text-[var(--foreground)]"
                        : "hover:bg-[var(--hover-bg)] text-[var(--foreground)]"
                    }`}
                  >
                    <td className="py-2 px-3 whitespace-nowrap font-mono">
                      <span>{d.dateKey}</span>
                      <span className="ml-1.5 text-[10px] text-[var(--muted-foreground)]">
                        {isUrdu ? d.weekdayUr : d.weekdayEn}
                      </span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap text-[11px] text-[var(--muted-foreground)]">
                      {isUrdu ? d.hijriUr : d.hijriEn}
                    </td>
                    <td className="py-2 px-2.5 font-mono whitespace-nowrap">{fmt(d.fajrMs)}</td>
                    <td className="py-2 px-2.5 font-mono whitespace-nowrap text-[var(--muted-foreground)]">
                      {fmt(d.sunriseMs)}
                    </td>
                    <td className="py-2 px-2.5 font-mono whitespace-nowrap text-[var(--warning)]">
                      {fmt(d.zawalStartMs)}
                    </td>
                    <td className="py-2 px-2.5 font-mono whitespace-nowrap">{fmt(d.dhuhrMs)}</td>
                    <td className="py-2 px-2.5 font-mono whitespace-nowrap text-[var(--primary)] font-semibold">
                      {fmt(d.asrActiveMs)}
                    </td>
                    <td className="py-2 px-2.5 font-mono whitespace-nowrap">{fmt(d.maghribMs)}</td>
                    <td className="py-2 px-2.5 font-mono whitespace-nowrap">{fmt(d.ishaMs)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards (Zero Horizontal Scroll) */}
      <div className="md:hidden space-y-2.5">
        {visibleDays.map((d) => {
          const isToday = d.dateKey === todayDateKey;
          const fmt = (ms: number) =>
            formatPrayerTime(ms, d.timezoneOffsetMinutes, settings.timeFormat);
          return (
            <div
              key={d.dateKey}
              className={`p-3 rounded-2xl border ${
                isToday
                  ? "bg-[var(--primary)]/10 border-[var(--primary)]/40"
                  : "bg-[var(--surface-card)] border-[var(--border-subtle)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold font-mono text-[var(--foreground)]">
                    {d.dateKey}
                  </span>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {isUrdu ? d.weekdayUr : d.weekdayEn}
                  </span>
                </div>
                <span className="text-[11px] text-[var(--muted-foreground)]">
                  {isUrdu ? d.hijriUr : d.hijriEn}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">{isUrdu ? "فجر" : "Fajr"}</div>
                  <div className="text-[11px] font-mono font-semibold text-[var(--foreground)]">{fmt(d.fajrMs)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">{isUrdu ? "طلوع" : "Sunrise"}</div>
                  <div className="text-[11px] font-mono text-[var(--muted-foreground)]">{fmt(d.sunriseMs)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--warning)]">{isUrdu ? "زوال" : "Zawal"}</div>
                  <div className="text-[11px] font-mono text-[var(--warning)]">{fmt(d.zawalStartMs)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">{isUrdu ? "ظہر" : "Dhuhr"}</div>
                  <div className="text-[11px] font-mono font-semibold text-[var(--foreground)]">{fmt(d.dhuhrMs)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--primary)]">
                    {settings.asrMethod === "hanafi"
                      ? isUrdu
                        ? "عصر حنفی"
                        : "Asr (H)"
                      : isUrdu
                        ? "عصر شافعی"
                        : "Asr (S)"}
                  </div>
                  <div className="text-[11px] font-mono font-semibold text-[var(--primary)]">{fmt(d.asrActiveMs)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">{isUrdu ? "مغرب" : "Maghrib"}</div>
                  <div className="text-[11px] font-mono font-semibold text-[var(--foreground)]">{fmt(d.maghribMs)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">{isUrdu ? "عشاء" : "Isha"}</div>
                  <div className="text-[11px] font-mono font-semibold text-[var(--foreground)]">{fmt(d.ishaMs)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">{isUrdu ? "تہجد" : "Tahajjud"}</div>
                  <div className="text-[11px] font-mono text-[var(--muted-foreground)]">{fmt(d.lastThirdNightMs)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
