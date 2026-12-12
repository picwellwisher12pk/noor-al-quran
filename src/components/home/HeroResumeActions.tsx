"use client";

import React from "react";
import Link from "next/link";
import { useBookmarks } from "@/context/BookmarksContext";
import { useAudio } from "@/context/AudioContext";
import { useLanguage } from "@/context/LanguageContext";
import { BookOpen, Play, Pause, History } from "lucide-react";

export function HeroResumeActions() {
  const { lastRead } = useBookmarks();
  const { isPlaying, currentChapterId, currentVerseKey, playSurah, togglePlayPause } = useAudio();
  const { isUrdu } = useLanguage();

  const targetChapterId = lastRead?.chapterId ?? 1;
  const targetAyah = lastRead?.verseNumber ?? 1;
  const targetChapterName = lastRead?.chapterName ?? "Al-Fatihah";
  const targetHref = lastRead
    ? `/surah/${targetChapterId}?ayah=${targetAyah}`
    : "/surah/1";

  const isPlayingFromResume =
    isPlaying &&
    currentChapterId === targetChapterId &&
    currentVerseKey === `${targetChapterId}:${targetAyah}`;

  const handleRecite = () => {
    if (isPlayingFromResume) {
      togglePlayPause();
    } else {
      void playSurah(targetChapterId, targetAyah);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2.5 w-full">
      {lastRead && (
        <div className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
          <History className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>
            {isUrdu
              ? `آخری مقام: سورۃ ${targetChapterName} • آیت ${targetAyah}`
              : `Last stopped: Surah ${targetChapterName} • Ayah ${targetAyah}`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:flex sm:flex-row items-stretch sm:items-center sm:justify-center gap-2.5 w-full sm:w-auto">
        <Link
          href={targetHref}
          className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs sm:text-sm transition-all shadow-md shadow-emerald-950/30 flex items-center gap-2 active:scale-95"
        >
          <BookOpen className="h-4 w-4 text-emerald-100" />
          <span>
            {lastRead
              ? isUrdu
                ? `تلاوت جاری رکھیں (${targetChapterName} : ${targetAyah})`
                : `Resume Reading (${targetChapterName} : ${targetAyah})`
              : isUrdu
              ? "قرآنِ پاک کی تلاوت شروع کریں"
              : "Start Reading (Al-Fatihah)"}
          </span>
        </Link>

        <button
          type="button"
          onClick={handleRecite}
          className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-[var(--foreground)] font-semibold text-xs sm:text-sm transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
        >
          {isPlayingFromResume ? (
            <Pause className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          )}
          <span>
            {isPlayingFromResume
              ? isUrdu
                ? "تلاوت روکیں"
                : "Pause Recitation"
              : lastRead
              ? isUrdu
                ? `آیت ${targetAyah} سے سنیں`
                : `Recite from Ayah ${targetAyah}`
              : isUrdu
              ? "سورۃ الفاتحہ سنیں"
              : "Recite Al-Fatihah"}
          </span>
        </button>
      </div>
    </div>
  );
}
