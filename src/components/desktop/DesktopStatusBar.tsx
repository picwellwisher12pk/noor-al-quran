"use client";

import React, { useMemo } from "react";
import { usePathname } from "next/navigation";
import { useDesktopWorkspace } from "@/context/DesktopWorkspaceContext";
import { useLanguage } from "@/context/LanguageContext";
import { useReadingActivity } from "@/context/ReadingActivityContext";
import { APP_CONFIG } from "@/config/version";
import { useLearningStore } from "@/store/useLearningStore";
import { MASNOON_DUAS } from "@/data/masnoonDuas";
import {
  BookOpen,
  Flame,
  Zap,
  Heart,
  CalendarDays,
  GraduationCap,
  BookHeart,
  Repeat,
  Compass,
  MoonStar,
  Clock,
} from "lucide-react";

function getFormattedHijriDate(isUrdu: boolean): string {
  try {
    const locale = isUrdu ? "ur-PK-u-ca-islamic-umalqura" : "en-US-u-ca-islamic-umalqura";
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  } catch {
    return "";
  }
}

export function DesktopStatusBar() {
  const pathname = usePathname() || "/";
  const { chapters, activeChapterId, activeAyahNumber, setIsAboutOpen } = useDesktopWorkspace();
  const { isUrdu } = useLanguage();
  const { currentStreak: readingStreak } = useReadingActivity();
  const {
    totalXP,
    currentStreak: learnStreak,
    getHeartCount,
  } = useLearningStore();

  const currentHearts = getHeartCount();
  const activeChapter = chapters.find((c) => c.id === activeChapterId);
  const hijriDate = useMemo(() => getFormattedHijriDate(isUrdu), [isUrdu]);

  const isReadingRoute = pathname === "/app" || pathname.startsWith("/surah");
  const isLearnRoute = pathname.startsWith("/learn");
  const isCalendarRoute = pathname.startsWith("/calendar");
  const isDuasRoute = pathname.startsWith("/duas");
  const isTasbeehRoute = pathname.startsWith("/tasbeeh");
  const isPrayerRoute = pathname.startsWith("/prayer-times");

  const getLearnSectionLabel = () => {
    if (pathname.startsWith("/learn/sirat")) return isUrdu ? "صراطِ نور روڈ میپ" : "Sirat Path Roadmap";
    if (pathname.startsWith("/learn/flashcards")) return isUrdu ? "فلیش کارڈز مشق" : "Spaced Practice Cards";
    if (pathname.startsWith("/learn/arcade")) return isUrdu ? "قرآنی منی گیمز" : "Quranic Mini Games";
    if (pathname.startsWith("/learn/word-bank")) return isUrdu ? "ذخیرہ الفاظ" : "Vocabulary Explorer";
    if (pathname.startsWith("/learn/grammar")) return isUrdu ? "قواعد و صرف" : "Grammar & Verbs Studio";
    if (pathname.startsWith("/learn/dictionary")) return isUrdu ? "قرآنی لغت" : "Quran Dictionary";
    return isUrdu ? "تعلیم القرآن" : "Learning Hub";
  };

  return (
    <footer className="hidden md:flex h-7 w-full flex-none items-center justify-between px-3 bg-[var(--surface-sunken)] border-t border-[var(--border-subtle)] select-none z-40 text-[11px] text-[var(--muted-foreground)] font-mono">
      {/* Left: Context-Aware Section Details */}
      <div className="flex items-center gap-2.5 min-w-0">
        {isReadingRoute ? (
          <>
            <div className="flex items-center gap-1.5 text-[var(--foreground)] min-w-0">
              <BookOpen className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
              <span className="font-semibold truncate">
                {activeChapter
                  ? `${activeChapter.id}. ${activeChapter.name_simple}`
                  : "1. Al-Fatihah"}
              </span>
              <span className="shrink-0">: Ayah {activeAyahNumber || 1}</span>
            </div>

            <span className="text-[var(--border-subtle)]">|</span>

            <div className="hidden sm:flex items-center gap-2 capitalize shrink-0">
              <span>{activeChapter?.revelation_place || "makkah"}</span>
              <span>•</span>
              <span>{activeChapter?.verses_count || 7} Verses</span>
            </div>
          </>
        ) : isLearnRoute ? (
          <>
            <div className="flex items-center gap-1.5 text-[var(--foreground)]">
              <GraduationCap className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
              <span className="font-semibold">{getLearnSectionLabel()}</span>
            </div>
            <span className="text-[var(--border-subtle)]">|</span>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--foreground)] font-semibold">
                <Zap className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                {totalXP.toLocaleString()} XP
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--foreground)] font-semibold">
                <Heart className="h-3 w-3 text-rose-600 dark:text-rose-400 fill-rose-600 dark:fill-rose-400" />
                {currentHearts}/5
              </span>
              {learnStreak > 0 && (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                  <Flame className="h-3 w-3" />
                  {learnStreak}d
                </span>
              )}
            </div>
          </>
        ) : isCalendarRoute ? (
          <div className="flex items-center gap-1.5 text-[var(--foreground)]">
            <CalendarDays className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
            <span className="font-semibold">
              {isUrdu ? "مطالعہ کیلنڈر اور تسلسل" : "Reading Calendar & Consistency"}
            </span>
          </div>
        ) : isDuasRoute ? (
          <div className="flex items-center gap-1.5 text-[var(--foreground)]">
            <BookHeart className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
            <span className="font-semibold">
              {isUrdu
                ? `مسنون دعائیں • ${MASNOON_DUAS.length} مستند دعائیں`
                : `Masnoon Duain • ${MASNOON_DUAS.length} Authentic Supplications`}
            </span>
          </div>
        ) : isPrayerRoute ? (
          <div className="flex items-center gap-1.5 text-[var(--foreground)]">
            <Clock className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
            <span className="font-semibold">
              {isUrdu ? "اوقاتِ نماز • حنفی و شافعی" : "Prayer Timings • Hanafi & Shafi'i"}
            </span>
          </div>
        ) : isTasbeehRoute ? (
          <div className="flex items-center gap-1.5 text-[var(--foreground)]">
            <Repeat className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
            <span className="font-semibold">
              {isUrdu ? "تسبیح کاؤنٹر • ذکرِ الٰہی" : "Tasbeeh Counter • Digital Dhikr"}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[var(--foreground)]">
            <Compass className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
            <span className="font-semibold">{isUrdu ? "نور القرآن" : APP_CONFIG.name}</span>
            <span className="text-[var(--muted-foreground)]">•</span>
            <span className="text-[var(--muted-foreground)]">
              {isUrdu ? "114 سورتیں • 6,236 آیات" : "114 Surahs • 6,236 Ayahs"}
            </span>
          </div>
        )}
      </div>

      {/* Right: Hijri Date, Reading Streak & App Version */}
      <div className="flex items-center gap-3 shrink-0">
        {hijriDate && (
          <div
            className="hidden sm:flex items-center gap-1.5 text-[var(--foreground)]"
            title="Current Islamic (Hijri) Date"
          >
            <MoonStar className="h-3 w-3 text-[var(--primary)]" />
            <span>{hijriDate}</span>
          </div>
        )}

        {readingStreak > 0 && (
          <>
            <span className="hidden sm:inline text-[var(--border-subtle)]">|</span>
            <span
              className="flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold"
              title="Daily Reading Streak"
            >
              <Flame className="h-3 w-3" />
              <span>{readingStreak}d Streak</span>
            </span>
          </>
        )}

        <span className="text-[var(--border-subtle)]">|</span>

        {/* App Version (Click to open About & Sadaqah Jariyah) */}
        <button
          type="button"
          onClick={() => setIsAboutOpen(true)}
          className="font-semibold text-[var(--primary)] hover:underline cursor-pointer"
          title="About Noor Al-Quran • Credits & Sadaqah Jariyah"
        >
          v{APP_CONFIG.version}
        </button>
      </div>
    </footer>
  );
}
