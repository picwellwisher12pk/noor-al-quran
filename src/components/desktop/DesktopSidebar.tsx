"use client";

import React, { useState, useEffect } from "react";
import { useDesktopWorkspace, SidebarTab } from "@/context/DesktopWorkspaceContext";
import { useBookmarks } from "@/context/BookmarksContext";
import { useKhatmah } from "@/context/KhatmahContext";
import { useReadingActivity } from "@/context/ReadingActivityContext";
import {
  BookOpen,
  Layers,
  Bookmark,
  Search,
  CheckCircle2,
  ChevronRight,
  Flame,
  Compass,
  PanelLeftClose,
  GraduationCap,
  CalendarDays,
  History,
  Target,
  LayoutDashboard,
  Gamepad2,
  Sparkles,
  BookMarked,
  ShieldAlert,
  Settings,
  Download,
  Info,
  LifeBuoy,
  BookHeart,
  Repeat,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { getSurahUrduMeta } from "@/data/surahNamesUrdu";
import { useLearningStore } from "@/store/useLearningStore";

export function DesktopSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const isReadingPage = pathname === "/app" || pathname.startsWith("/surah");
  const isLearnRoute = pathname.startsWith("/learn");
  const isCalendarRoute = pathname.startsWith("/calendar");

  const {
    isLeftSidebarOpen,
    setLeftSidebarOpen,
    toggleLeftSidebar,
    activeSidebarTab,
    setActiveSidebarTab,
    chapters,
    juzs,
    loadingMeta,
    activeChapterId,
    setActiveChapterId,
    openSettingsModal,
    setIsAboutOpen,
    setIsSupportOpen,
  } = useDesktopWorkspace();

  const { bookmarks, lastRead, removeBookmark } = useBookmarks();
  const { plan, targetInfo } = useKhatmah();
  const { currentStreak } = useReadingActivity();
  const { isUrdu } = useLanguage();
  const { getWeakWords, toggleReviewVault } = useLearningStore();
  const weakWords = getWeakWords();

  const [searchQuery, setSearchQuery] = useState("");
  const [revelationFilter, setRevelationFilter] = useState<"all" | "makkah" | "madinah">("all");

  // Automatically collapse the Quran chapters drawer when navigating to Learn or Calendar
  useEffect(() => {
    if (!isReadingPage) {
      setLeftSidebarOpen(false);
    }
  }, [pathname, isReadingPage, setLeftSidebarOpen]);

  const handleTabClick = (tab: SidebarTab) => {
    if (!isReadingPage) {
      // If outside the Quran reader (e.g. on Learn or Calendar), clicking a reader tab
      // navigates directly to the Quran reading canvas and opens that drawer tab there
      setActiveSidebarTab(tab);
      setLeftSidebarOpen(true);
      router.push("/app");
      return;
    }

    if (activeSidebarTab === tab && isLeftSidebarOpen) {
      setLeftSidebarOpen(false);
    } else {
      setActiveSidebarTab(tab);
      setLeftSidebarOpen(true);
    }
  };

  // Filter Surahs
  const filteredChapters = chapters.filter((c) => {
    const matchesSearch =
      c.name_simple.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.name_arabic.includes(searchQuery) ||
      c.id.toString() === searchQuery.trim();

    const matchesRev =
      revelationFilter === "all" || c.revelation_place.toLowerCase() === revelationFilter;

    return matchesSearch && matchesRev;
  });

  return (
    <aside
      className={`hidden md:flex h-full flex-none bg-[var(--surface-raised)] border-r border-[var(--border-subtle)] select-none z-30 transition-all duration-200 overflow-hidden ${
        isReadingPage && isLeftSidebarOpen ? "w-80" : "w-12"
      }`}
    >
      {/* 1. Leftmost Mini Activity Dock (48px / w-12) */}
      <div className="w-12 h-full flex-none flex flex-col items-center py-3 bg-[var(--surface-sunken)] border-r border-[var(--border-subtle)] space-y-2">
        {/* ================= TOP: 3 MAJOR APP PILLARS ================= */}
        <div className="flex flex-col items-center space-y-2">
          {/* 1. Major Pillar: Quran Reader */}
          <button
            type="button"
            onClick={() => {
              if (isReadingPage) {
                toggleLeftSidebar();
              } else {
                router.push("/app");
              }
            }}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              isReadingPage
                ? "bg-[var(--primary)] text-white shadow-sm shadow-[var(--primary)]/30"
                : "text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:bg-[var(--surface-card)]"
            }`}
            title={isUrdu ? "تلاوتِ قرآن" : "Noble Quran Reader (تلاوت)"}
          >
            <BookOpen className="h-4 w-4" />
          </button>

          {/* 2. Major Pillar: Learn Quranic Arabic */}
          <Link
            href="/learn"
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              isLearnRoute
                ? "bg-[var(--primary)] text-white shadow-sm shadow-[var(--primary)]/30"
                : "text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:bg-[var(--surface-card)]"
            }`}
            title={isUrdu ? "تعلیم القرآن (الفاظ و قواعد)" : "Learn Quranic Arabic (Words, Grammar & Games)"}
          >
            <GraduationCap className="h-4 w-4" />
          </Link>

          {/* 3. Major Pillar: Daily Istiqamah & Calendar */}
          <Link
            href="/calendar"
            className={`relative p-2 rounded-xl transition-all cursor-pointer ${
              isCalendarRoute
                ? "bg-amber-600 text-white shadow-sm shadow-amber-600/30"
                : "text-[var(--muted-foreground)] hover:text-amber-500 hover:bg-[var(--surface-card)]"
            }`}
            title={
              currentStreak > 0
                ? (isUrdu ? `تسلسل تلاوت (${currentStreak} دن)` : `Reading Streak & Calendar (${currentStreak} Days)`)
                : (isUrdu ? "کیلنڈر و تسلسل" : "Reading Streak & Calendar")
            }
          >
            <Flame className={`h-4 w-4 ${currentStreak > 0 ? "text-amber-400 fill-amber-400/30" : ""}`} />
            {currentStreak > 0 && !isCalendarRoute && (
              <span className="absolute top-1 right-1 flex h-2 w-2">
                <span className="inline-flex rounded-full h-2 w-2 bg-amber-400 shadow-sm" />
              </span>
            )}
          </Link>
        </div>

        {/* Subtle Section Divider */}
        <div className="w-6 h-[1px] bg-[var(--border-subtle)] my-1 shrink-0" />

        {/* ================= CONTEXTUAL SUB-TOOLS ================= */}
        {/* Sub-tools for Quran Reader */}
        {isReadingPage && (
          <div className="flex flex-col items-center space-y-2">
            {/* Unified Quran Directory (Surahs & Juz) */}
            <button
              type="button"
              onClick={() => {
                if (isLeftSidebarOpen && (activeSidebarTab === "surahs" || activeSidebarTab === "juz")) {
                  setLeftSidebarOpen(false);
                } else {
                  setActiveSidebarTab(activeSidebarTab === "juz" ? "juz" : "surahs");
                  setLeftSidebarOpen(true);
                }
              }}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                (activeSidebarTab === "surahs" || activeSidebarTab === "juz") && isLeftSidebarOpen
                  ? "bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? "فہرستِ قرآن (سورتیں اور پارے)" : "Quran Directory (114 Surahs & 30 Juz)"}
            >
              <Layers className="h-4 w-4" />
            </button>

            {/* Bookmarks & Saved Verses */}
            <button
              type="button"
              onClick={() => handleTabClick("bookmarks")}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                activeSidebarTab === "bookmarks" && isLeftSidebarOpen
                  ? "bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? `محفوظ آیات (${bookmarks.length})` : `Bookmarks & Saved Verses (${bookmarks.length})`}
            >
              <Bookmark className="h-4 w-4" />
            </button>

            {/* Khatmah Sunnah Goal */}
            <button
              type="button"
              onClick={() => handleTabClick("khatmah")}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                activeSidebarTab === "khatmah" && isLeftSidebarOpen
                  ? "bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? "منصوبہ ختمِ قرآن (سنت کے مطابق)" : "Khatmah Sunnah Goal (7-day minimum pacing)"}
            >
              <Target className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Sub-tools for Learn Quranic Arabic */}
        {isLearnRoute && (
          <div className="flex flex-col items-center space-y-2">
            <Link
              href="/learn/sirat"
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                pathname.startsWith("/learn/sirat")
                  ? "bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? "صراطِ نور (سیکھنے کا راستہ)" : "My Path (Sirat Al-Noor Skill Tree)"}
            >
              <Compass className="h-4 w-4" />
            </Link>

            <Link
              href="/learn/flashcards"
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                pathname.startsWith("/learn/flashcards")
                  ? "bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? "مشقی فلیش کارڈز" : "Practice Flashcards"}
            >
              <Layers className="h-4 w-4" />
            </Link>

            <Link
              href="/learn/arcade"
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                pathname.startsWith("/learn/arcade")
                  ? "bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? "قرآنی گیمز آرکیڈ" : "Mini Games Arcade"}
            >
              <Gamepad2 className="h-4 w-4" />
            </Link>

            <Link
              href="/learn/word-bank"
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                pathname.startsWith("/learn/word-bank")
                  ? "bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? "ذخیرہ الفاظ" : "Word Explorer & Vocabulary"}
            >
              <Sparkles className="h-4 w-4" />
            </Link>

            <Link
              href="/learn/grammar"
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                pathname.startsWith("/learn/grammar")
                  ? "bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? "قواعد و صرف" : "Grammar & Verbs"}
            >
              <BookMarked className="h-4 w-4" />
            </Link>

            {/* SRS Review Vault button */}
            <button
              type="button"
              onClick={() => toggleReviewVault(true)}
              className={`relative p-2 rounded-xl transition-all cursor-pointer ${
                weakWords.length > 0
                  ? "text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
              }`}
              title={isUrdu ? `دہرائی کا خزانہ (${weakWords.length} الفاظ)` : `SRS Review Vault (${weakWords.length} words due)`}
            >
              <ShieldAlert className="h-4 w-4" />
              {weakWords.length > 0 && (
                <span className="absolute -top-1 -right-1 px-1 py-0.2 rounded-full text-[9px] font-mono font-bold bg-amber-500 text-slate-950 leading-none shadow-sm">
                  {weakWords.length}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Sub-tools for Calendar / History */}
        {isCalendarRoute && lastRead && (
          <div className="flex flex-col items-center space-y-2">
            <Link
              href={`/surah/${lastRead.chapterId}?ayah=${lastRead.verseNumber}`}
              className="p-2 rounded-xl text-[var(--primary)] hover:bg-[var(--primary)]/15 transition-all cursor-pointer"
              title={`${isUrdu ? "جاری رکھیں:" : "Resume Reading:"} ${lastRead.chapterName} (${lastRead.verseNumber})`}
            >
              <History className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Bottom Anchor: Secondary Tools & App Navigation */}
        <div className="mt-auto pt-2 flex flex-col items-center space-y-2 border-t border-[var(--border-subtle)] w-full">
          {/* Secondary: Prayer Timings */}
          <Link
            href="/prayer-times"
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              pathname.startsWith("/prayer-times")
                ? "bg-[var(--primary)] text-white shadow-sm shadow-[var(--primary)]/30"
                : "text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:bg-[var(--surface-card)]"
            }`}
            title={isUrdu ? "اوقاتِ نماز" : "Prayer Timings (Hanafi & Shafi'i)"}
          >
            <Clock className="h-4 w-4" />
          </Link>

          {/* Secondary: Masnoon Duain */}
          <Link
            href="/duas"
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              pathname.startsWith("/duas")
                ? "bg-[var(--primary)] text-white shadow-sm shadow-[var(--primary)]/30"
                : "text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:bg-[var(--surface-card)]"
            }`}
            title={isUrdu ? "مسنون دعائیں" : "Masnoon Duain (Supplications)"}
          >
            <BookHeart className="h-4 w-4" />
          </Link>

          {/* Secondary: Tasbeeh Counter */}
          <Link
            href="/tasbeeh"
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              pathname.startsWith("/tasbeeh")
                ? "bg-[var(--primary)] text-white shadow-sm shadow-[var(--primary)]/30"
                : "text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:bg-[var(--surface-card)]"
            }`}
            title={isUrdu ? "تسبیح کاؤنٹر" : "Tasbeeh Counter"}
          >
            <Repeat className="h-4 w-4" />
          </Link>

          {/* Download & Releases Hub */}
          <Link
            href="/"
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              pathname === "/" || pathname === "/download" || pathname === "/home"
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                : "text-[var(--muted-foreground)] hover:text-emerald-500 hover:bg-[var(--surface-card)]"
            }`}
            title={isUrdu ? "مرکزی صفحہ اور ڈاؤنلوڈ" : "Home & Downloads Hub"}
          >
            <Download className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={() => setIsSupportOpen(true)}
            className="p-2 rounded-xl text-[var(--muted-foreground)] hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
            title={isUrdu ? "سپورٹ اور تاثرات" : "Support & Feedback"}
            aria-label="Support & Feedback"
          >
            <LifeBuoy className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsAboutOpen(true)}
            className="p-2 rounded-xl text-[var(--muted-foreground)] hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
            title={isUrdu ? "تعارف، کریڈٹس اور صدقہ جاریہ" : "About, Credits & Sadaqah Jariyah"}
            aria-label="About Noor Al-Quran"
          >
            <Info className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => openSettingsModal("navigation")}
            className="p-2 rounded-xl text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors cursor-pointer"
            title={isUrdu ? "ایپ سیٹنگز اور مینو" : "App Navigation & Settings"}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 2. Explorer Panel Content (268px) - Strictly restricted to Quran Reading pages */}
      {isReadingPage && isLeftSidebarOpen && (
        <div className="w-68 flex-1 h-full flex flex-col overflow-hidden">
          {/* Tab Header & Search */}
          <div className="p-3 border-b border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
                {activeSidebarTab === "surahs" && (isUrdu ? "سورتیں (السور)" : "Surahs (السور)")}
                {activeSidebarTab === "juz" && (isUrdu ? "پارے (الأجزاء)" : "Juz (الأجزاء)")}
                {activeSidebarTab === "khatmah" && (isUrdu ? "منصوبہ ختمِ قرآن" : "Khatmah Goal (الختمة)")}
                {activeSidebarTab === "bookmarks" && (isUrdu ? "محفوظ نشانات" : "Bookmarks (العلامات)")}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-card)] text-[var(--muted-foreground)]">
                  {activeSidebarTab === "surahs" && `${filteredChapters.length}/114`}
                  {activeSidebarTab === "juz" && (isUrdu ? "30 پارے" : "30 Parts")}
                  {activeSidebarTab === "bookmarks" && (isUrdu ? `${bookmarks.length} محفوظ` : `${bookmarks.length} Saved`)}
                </span>
                <button
                  type="button"
                  onClick={toggleLeftSidebar}
                  className="p-1 rounded text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)]"
                  title="Collapse Sidebar (Ctrl+B)"
                >
                  <PanelLeftClose className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Segmented Switcher for Surahs vs Juz */}
            {(activeSidebarTab === "surahs" || activeSidebarTab === "juz") && (
              <div className="flex rounded-lg bg-[var(--surface-sunken)] p-0.5 border border-[var(--border-subtle)] text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setActiveSidebarTab("surahs")}
                  className={`flex-1 py-1 rounded-md text-center transition-all cursor-pointer ${
                    activeSidebarTab === "surahs"
                      ? "bg-[var(--primary)] text-white font-semibold shadow-xs"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {isUrdu ? "سورتیں (114)" : "Surahs (114)"}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSidebarTab("juz")}
                  className={`flex-1 py-1 rounded-md text-center transition-all cursor-pointer ${
                    activeSidebarTab === "juz"
                      ? "bg-[var(--primary)] text-white font-semibold shadow-xs"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {isUrdu ? "پارے (30)" : "Juz (30)"}
                </button>
              </div>
            )}

            {/* Quick Filter Input (Surahs view) */}
            {activeSidebarTab === "surahs" && (
              <div className="space-y-1.5">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                  <input
                    type="text"
                    placeholder="Filter Surah name or number..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1 text-xs rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>

                {/* Filter Chips */}
                <div className="flex items-center gap-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setRevelationFilter("all")}
                    className={`px-2 py-0.5 rounded-md transition-colors ${
                      revelationFilter === "all"
                        ? "bg-[var(--primary)]/15 text-[var(--primary)] font-semibold border border-[var(--primary)]/30"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--surface-card)]"
                    }`}
                  >
                    All (114)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevelationFilter("makkah")}
                    className={`px-2 py-0.5 rounded-md transition-colors ${
                      revelationFilter === "makkah"
                        ? "bg-[var(--primary)]/15 text-[var(--primary)] font-semibold border border-[var(--primary)]/30"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--surface-card)]"
                    }`}
                  >
                    Makki (86)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevelationFilter("madinah")}
                    className={`px-2 py-0.5 rounded-md transition-colors ${
                      revelationFilter === "madinah"
                        ? "bg-[var(--primary)]/15 text-[var(--primary)] font-semibold border border-[var(--primary)]/30"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--surface-card)]"
                    }`}
                  >
                    Madani (28)
                  </button>
                </div>
                {/* Quick Resume Reading Pill */}
                {lastRead && (
                  <Link
                    href={`/surah/${lastRead.chapterId}?ayah=${lastRead.verseNumber}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--primary)]/10 border border-[var(--primary)]/30 hover:border-[var(--primary)]/60 transition-colors text-[11px] group"
                  >
                    <div className="flex items-center gap-1.5 min-w-0 text-[var(--primary)] font-semibold">
                      <History className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
                      <span className="truncate">
                        {isUrdu ? "جاری رکھیں:" : "Resume:"} {lastRead.chapterName} ({lastRead.verseNumber})
                      </span>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Tab Body (Scrollable) */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {/* TAB 1: SURAHS LIST */}
            {activeSidebarTab === "surahs" && (
              loadingMeta ? (
                <div className="p-4 text-center text-xs text-[var(--muted-foreground)] animate-pulse">
                  Loading Surah catalogue...
                </div>
              ) : filteredChapters.length === 0 ? (
                <div className="p-4 text-center text-xs text-[var(--muted-foreground)]">
                  No matching Surahs found.
                </div>
              ) : (
                filteredChapters.map((chap) => {
                  const isActive = chap.id === activeChapterId;
                  return (
                    <Link
                      key={chap.id}
                      href={`/surah/${chap.id}`}
                      onClick={() => setActiveChapterId(chap.id)}
                      className={`flex items-center justify-between p-2 rounded-xl transition-all group ${
                        isActive
                          ? "bg-[var(--primary)]/15 border border-[var(--primary)]/30 text-[var(--foreground)] font-semibold shadow-sm"
                          : "hover:bg-[var(--surface-card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-mono flex-shrink-0 ${
                            isActive
                              ? "bg-[var(--primary)] text-white font-bold"
                              : "bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--muted-foreground)]"
                          }`}
                        >
                          {chap.id}
                        </span>
                        <div className="truncate">
                          <div className="text-xs truncate font-medium text-[var(--foreground)] flex items-center gap-1.5">
                            <span>{chap.name_simple}</span>
                            <span className="text-[11px] font-urdu text-[var(--primary)]">
                              {getSurahUrduMeta(chap.id).name_urdu_short}
                            </span>
                          </div>
                          <div className="text-[10px] text-[var(--muted-foreground)] truncate">
                            {chap.verses_count} Ayahs • {chap.translated_name.name} ({getSurahUrduMeta(chap.id).meaning_urdu})
                          </div>
                        </div>
                      </div>

                      <div className="font-arabic text-sm text-[var(--primary)] font-bold flex-shrink-0 ml-1" dir="rtl">
                        {chap.name_arabic}
                      </div>
                    </Link>
                  );
                })
              )
            )}

            {/* TAB 2: JUZ LIST */}
            {activeSidebarTab === "juz" && (
              <div className="space-y-1">
                {Array.from({ length: 30 }, (_, i) => i + 1).map((juzNum) => {
                  return (
                    <div
                      key={juzNum}
                      className="p-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--primary)]/40 transition-colors flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 font-mono text-[11px] font-bold flex items-center justify-center">
                          {juzNum}
                        </span>
                        <div>
                          <span className="font-medium text-[var(--foreground)] block">
                            Juz {juzNum} (الجزء {juzNum})
                          </span>
                          <span className="text-[10px] text-[var(--muted-foreground)]">
                            Siparah / Para {juzNum}
                          </span>
                        </div>
                      </div>

                      <Link
                        href={`/surah/1?juz=${juzNum}`}
                        className="text-[10px] px-2 py-0.5 rounded bg-[var(--primary)]/15 hover:bg-[var(--primary)] hover:text-white text-[var(--primary)] font-medium transition-colors"
                      >
                        Read
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 3: KHATMAH SUNNAH GOAL */}
            {activeSidebarTab === "khatmah" && (
              <div className="space-y-3 p-1">
                <div className="p-3 rounded-xl bg-gradient-to-br from-[var(--primary)]/15 via-[var(--primary)]/5 to-transparent border border-[var(--primary)]/30 text-xs space-y-2">
                  <div className="flex items-center gap-1.5 text-[var(--primary)] font-bold text-xs">
                    <Target className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Sunnah 7-Day Minimum Pacing</span>
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed">
                    Strictly aligned with Sahih al-Bukhari 5052: &ldquo;Read the Quran in a month, or in seven days, and do not read it in less than three.&rdquo;
                  </p>

                  {plan && (
                    <div className="pt-2 border-t border-[var(--primary)]/20 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-[var(--muted-foreground)] block">Current Pace:</span>
                        <span className="font-bold text-[var(--primary)]">{plan.targetDays} Days Khatmah</span>
                      </div>
                      {targetInfo && (
                        <div className="text-right">
                          <span className="text-[10px] text-[var(--muted-foreground)] block">Daily Target:</span>
                          <span className="font-bold text-amber-800 dark:text-amber-300">{targetInfo.dailyQuota} Ayahs / Day</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Progress Summary */}
                {targetInfo && (
                  <div className="p-3 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--muted-foreground)] font-medium">Overall Completion:</span>
                      <span className="font-mono font-bold text-[var(--primary)]">
                        {targetInfo.percentageCompleted.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--surface-raised)] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[var(--primary)] to-amber-400 rounded-full transition-all duration-500"
                        style={{ width: `${targetInfo.percentageCompleted}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--muted-foreground)]">
                      <span>Day {targetInfo.dayNumber} of {targetInfo.totalDays}</span>
                      <span className="capitalize">{targetInfo.paceStatus.replace("_", " ")}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: BOOKMARKS */}
            {activeSidebarTab === "bookmarks" && (
              <div className="space-y-2">
                {lastRead && (
                  <div className="p-2.5 rounded-xl bg-[var(--primary)]/10 border border-[var(--primary)]/30 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-[10px] text-[var(--primary)] font-semibold">
                      <span className="flex items-center gap-1">
                        <History className="h-3 w-3" />
                        {isUrdu ? "آخری تلاوت" : "Last Read"}
                      </span>
                      <span className="text-[var(--muted-foreground)] font-normal">
                        {new Date(lastRead.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="font-bold text-[var(--foreground)]">
                      Surah {lastRead.chapterName} • Ayah {lastRead.verseNumber}
                    </div>
                    <Link
                      href={`/surah/${lastRead.chapterId}?ayah=${lastRead.verseNumber}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)] hover:underline"
                    >
                      {isUrdu ? "تلاوت جاری رکھیں" : "Resume Reading"}
                      <ChevronRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}

                {bookmarks.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[var(--muted-foreground)] space-y-1">
                    <Bookmark className="h-5 w-5 mx-auto text-[var(--primary)]/60 mb-1" />
                    <p className="font-medium text-[var(--foreground)]">No Bookmarks Saved</p>
                    <p className="text-[10px]">Click the bookmark ribbon on any Ayah to save it here.</p>
                  </div>
                ) : (
                  bookmarks.map((bm) => (
                    <div
                      key={bm.verse_key}
                      className="p-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--primary)]/40 transition-colors space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/surah/${bm.chapter_id}?ayah=${bm.verse_number}`}
                          className="font-bold text-[var(--primary)] hover:underline"
                        >
                          Surah {bm.chapter_name} • Ayah {bm.verse_number}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeBookmark(bm.verse_key)}
                          className="text-[10px] text-rose-400 hover:text-rose-300"
                        >
                          Remove
                        </button>
                      </div>
                      {(bm.text_indopak || bm.text_uthmani) && (
                        <div className="font-arabic text-sm text-[var(--foreground)] truncate" dir="rtl">
                          {bm.text_indopak || bm.text_uthmani}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

