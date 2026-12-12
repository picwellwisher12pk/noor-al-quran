"use client";

import React, { useState } from "react";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { useAudio } from "@/context/AudioContext";
import { useLanguage } from "@/context/LanguageContext";
import { useDesktopWorkspace } from "@/context/DesktopWorkspaceContext";
import {
  ArrowLeft,
  Play,
  Pause,
  ChevronDown,
  BookOpen,
  GraduationCap,
  Menu,
} from "lucide-react";
import Link from "next/link";
import { Verse } from "@/types/quran";

interface MobileReaderBarProps {
  chapterId: number;
  chapterName: string;
  chapterArabic: string;
  totalAyahs: number;
  verses?: Verse[];
  onJumpToAyah?: (num: number) => void;
}

export function MobileReaderBar({
  chapterId,
  chapterName,
  chapterArabic,
  totalAyahs,
  verses,
  onJumpToAyah,
}: MobileReaderBarProps) {
  const isMobile = useIsMobile();
  const { prefs, setQuranStudyMode } = useReadingPreferences();
  const { isPlaying, playSurah, togglePlayPause, currentChapterId } = useAudio();
  const { isUrdu } = useLanguage();
  const {
    setIsMobileSurahDrawerOpen,
    setIsMobileMenuOpen,
  } = useDesktopWorkspace();

  const [isJumpOpen, setIsJumpOpen] = useState(false);
  const [ayahInput, setAyahInput] = useState("");

  const isThisChapterPlaying = isPlaying && currentChapterId === chapterId;
  const studyMode = prefs.quranStudyMode || "read";

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(ayahInput, 10);
    if (!isNaN(num) && num >= 1 && num <= totalAyahs) {
      onJumpToAyah?.(num);
      setAyahInput("");
      setIsJumpOpen(false);
    }
  };

  const handlePlayPause = () => {
    if (isThisChapterPlaying) {
      togglePlayPause();
    } else {
      playSurah(chapterId, 1, verses);
    }
  };

  return (
    <header
      className="md:hidden w-full flex-none bg-[var(--surface-raised)] border-b border-[var(--border-subtle)] text-[var(--foreground)] z-30 select-none shadow-xs pt-[var(--safe-top,0px)]"
      dir={isUrdu ? "rtl" : "ltr"}
    >
      <div className="h-12 px-2.5 flex items-center justify-between gap-1">
        {/* Left: Back Arrow + Tappable Surah Dropdown */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {/* Back to Home Button */}
          <Link
            href="/app"
            aria-label="Back to Surahs"
            className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors active:scale-95 shrink-0"
          >
            <ArrowLeft className={`h-4 w-4 ${isUrdu ? "rotate-180" : ""}`} />
          </Link>

          {/* Surah Dropdown Trigger (opens Surahs Drawer) */}
          <button
            type="button"
            onClick={() => setIsMobileSurahDrawerOpen(true)}
            aria-label="Select Surah"
            title={isUrdu ? "سورت منتخب کریں" : "Switch Surah"}
            className="flex items-center gap-1.5 min-w-0 px-1.5 py-1 rounded-lg hover:bg-[var(--surface-card)] active:scale-97 transition-all cursor-pointer"
          >
            <span className="flex items-center justify-center h-6 min-w-[24px] px-1.5 rounded-md bg-[var(--primary)]/15 border border-[var(--primary)]/30 text-[var(--primary)] font-mono font-bold text-[11px] shrink-0">
              {chapterId}
            </span>
            <span
              className={`font-bold text-xs sm:text-sm text-[var(--foreground)] truncate ${
                isUrdu ? "font-arabic" : ""
              }`}
            >
              {isUrdu ? chapterArabic : chapterName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--muted-foreground)] shrink-0" />
          </button>
        </div>

        {/* Right: Quick Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          {/* Jump to Ayah Form / Button */}
          {isJumpOpen ? (
            <form onSubmit={handleJump} className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={totalAyahs}
                value={ayahInput}
                onChange={(e) => setAyahInput(e.target.value)}
                placeholder={`1-${totalAyahs}`}
                autoFocus
                className="w-14 px-1.5 py-0.5 text-base sm:text-xs rounded bg-[var(--surface-card)] border border-[var(--primary)] text-[var(--foreground)] focus:outline-none font-mono text-center"
              />
              <button
                type="submit"
                className="px-2 py-1 rounded bg-[var(--primary)] text-white text-[10px] font-bold"
              >
                Go
              </button>
              <button
                type="button"
                onClick={() => setIsJumpOpen(false)}
                className="px-1.5 py-1 text-xs text-[var(--muted-foreground)]"
              >
                ✕
              </button>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIsJumpOpen(true)}
                title={`Jump to Ayah (1-${totalAyahs})`}
                className="px-2 py-1 rounded-md text-[11px] font-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors"
              >
                Ayah
              </button>

              {/* Read / Learn (Word-by-Word) Mode Toggle */}
              <button
                type="button"
                onClick={() => setQuranStudyMode(studyMode === "read" ? "learn" : "read")}
                className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  studyMode === "learn"
                    ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                    : "bg-[var(--primary)]/12 border-[var(--primary)]/30 text-[var(--primary)]"
                }`}
                title={
                  studyMode === "read"
                    ? "Switch to Learn Mode (Word-by-word)"
                    : "Switch to Reading Mode"
                }
              >
                {studyMode === "learn" ? (
                  <>
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>{isUrdu ? "تعلیم" : "Learn"}</span>
                  </>
                ) : (
                  <>
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{isUrdu ? "تلاوت" : "Read"}</span>
                  </>
                )}
              </button>
            </>
          )}

          {/* Recite Whole Surah Button */}
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label={isThisChapterPlaying ? "Pause Surah" : "Play Surah"}
            className={`p-1.5 rounded-lg transition-all active:scale-95 ${
              isThisChapterPlaying
                ? "bg-[var(--primary)] text-white shadow-xs"
                : "text-[var(--primary)] hover:bg-[var(--primary)]/15"
            }`}
          >
            {isThisChapterPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </button>

          {/* App Menu Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open App Menu"
            className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors active:scale-95 cursor-pointer"
            title="App Menu & Resources"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
