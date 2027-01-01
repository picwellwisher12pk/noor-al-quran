"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBookmarks } from "@/context/BookmarksContext";
import { useAudio } from "@/context/AudioContext";
import { useLanguage } from "@/context/LanguageContext";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { fetchVersesByChapter } from "@/services/quranApi";
import { getSurahUrduMeta } from "@/data/surahNamesUrdu";
import { BookOpen, Play, History } from "lucide-react";

export function HeroResumeActions() {
  const router = useRouter();
  const { lastRead } = useBookmarks();
  const { preloadVerseAudio } = useAudio();
  const { isUrdu } = useLanguage();
  const { prefs } = useReadingPreferences();

  const prefetchedTextKeyRef = useRef<string | null>(null);
  const prefetchedAudioKeyRef = useRef<string | null>(null);

  const targetChapterId = Number(lastRead?.chapterId ?? 1);
  const targetAyah = lastRead?.verseNumber ?? 1;
  const targetChapterName = isUrdu
    ? getSurahUrduMeta(targetChapterId).name_urdu_short
    : (lastRead?.chapterName ?? "Al-Fatihah");
  const targetHref = lastRead
    ? `/surah/${targetChapterId}?ayah=${targetAyah}`
    : "/surah/1";
  const listenHref = lastRead
    ? `/surah/${targetChapterId}?ayah=${targetAyah}&autoplay=1`
    : "/surah/1?ayah=1&autoplay=1";

  // Preload Arabic + translation text and route when cursor hovers over this section
  const handlePreloadText = () => {
    const textKey = `${targetChapterId}:${targetAyah}:${prefs.selectedUrduTranslationId}`;
    if (prefetchedTextKeyRef.current === textKey) return;
    prefetchedTextKeyRef.current = textKey;

    router.prefetch(targetHref);
    const neededPage = Math.max(1, Math.ceil(targetAyah / 50));
    for (let p = 1; p <= neededPage; p++) {
      fetchVersesByChapter(targetChapterId, p, 50, 20, prefs.selectedUrduTranslationId).catch(() => {});
    }
  };

  // Preload audio ONLY when cursor hovers over the Listen button
  const handlePreloadAudio = () => {
    const audioKey = `${targetChapterId}:${targetAyah}`;
    if (prefetchedAudioKeyRef.current === audioKey) return;
    prefetchedAudioKeyRef.current = audioKey;

    void preloadVerseAudio(targetChapterId, targetAyah);
  };

  const handleListenAndNavigate = () => {
    router.push(listenHref);
  };

  return (
    <div
      onMouseEnter={handlePreloadText}
      className="inline-flex flex-col items-center gap-3 px-4 py-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]/60 shadow-sm w-full sm:w-auto"
      dir={isUrdu ? "rtl" : "ltr"}
    >
      <div className={`inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] ${isUrdu ? "font-urdu" : ""}`}>
        <History className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>
          {lastRead
            ? isUrdu
              ? `آخری مقام: سورۃ ${targetChapterName} • آیت ${targetAyah}`
              : `Last stopped: Surah ${targetChapterName} • Ayah ${targetAyah}`
            : isUrdu
            ? "آغاز: سورۃ الفاتحہ • آیت 1"
            : "Start: Surah Al-Fatihah • Ayah 1"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:flex sm:flex-row items-stretch sm:items-center sm:justify-center gap-2.5 w-full sm:w-auto">
        <Link
          href={targetHref}
          className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs sm:text-sm transition-all shadow-md shadow-emerald-950/30 flex items-center gap-2 active:scale-95"
        >
          <BookOpen className="h-4 w-4 text-emerald-100" />
          <span>
            {lastRead
              ? isUrdu
                ? "تلاوت جاری رکھیں"
                : "Continue Reading"
              : isUrdu
              ? "تلاوت شروع کریں"
              : "Start Reading"}
          </span>
        </Link>

        <button
          type="button"
          onMouseEnter={handlePreloadAudio}
          onClick={handleListenAndNavigate}
          className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-[var(--foreground)] font-semibold text-xs sm:text-sm transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
        >
          <Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>
            {lastRead
              ? isUrdu
                ? "یہاں سے سنیں"
                : "Listen from Here"
              : isUrdu
              ? "تلاوت سنیں"
              : "Listen"}
          </span>
        </button>
      </div>
    </div>
  );
}
