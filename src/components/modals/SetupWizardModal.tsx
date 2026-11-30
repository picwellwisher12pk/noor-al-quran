"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Sparkles,
  Headphones,
  Palette,
  Languages,
  Volume2,
  Download,
  Check,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Monitor,
  X,
  Play,
  Square,
  LayoutTemplate,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useLanguage, AppLanguage } from "@/context/LanguageContext";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { useAudio } from "@/context/AudioContext";
import {
  useDesktopWorkspace,
  ReadingLayoutMode,
} from "@/context/DesktopWorkspaceContext";
import type {
  ThemeMode,
  ThemeStyle,
  QuranScriptType,
  ArabicFontFamily,
} from "@/types/quran";

export const SETUP_WIZARD_STORAGE_KEY = "naq_setup_wizard_completed_v1";

interface SetupWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDownloadManager: () => void;
}

type UsageGoal = "reading" | "learning" | "listening";

const TOTAL_STEPS = 5;

const ARABIC_FONTS: { id: ArabicFontFamily; label: string; cssVar: string }[] = [
  { id: "amiri", label: "Amiri", cssVar: "var(--font-amiri), serif" },
  { id: "amiri-quran", label: "Amiri Quran", cssVar: "var(--font-amiri-quran), serif" },
  { id: "noto-naskh-arabic", label: "Noto Naskh", cssVar: "var(--font-noto-naskh-arabic), serif" },
  { id: "scheherazade", label: "Scheherazade", cssVar: "var(--font-scheherazade), serif" },
  { id: "lateef", label: "Lateef", cssVar: "var(--font-lateef), serif" },
];

const PREVIEW_WORDS = [
  { ar: "ٱلْحَمْدُ", tr: "Al-ḥamdu", en: "All praise", ur: "سب تعریف" },
  { ar: "لِلَّهِ", tr: "lillāhi", en: "is for Allah", ur: "اللہ کے لیے" },
  { ar: "رَبِّ", tr: "Rabbi", en: "Lord", ur: "رب" },
  { ar: "ٱلْعَـٰلَمِينَ", tr: "l-ʿālamīn", en: "of the worlds", ur: "تمام جہانوں کا" },
];

export function SetupWizardModal({
  isOpen,
  onClose,
  onOpenDownloadManager,
}: SetupWizardModalProps) {
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState<UsageGoal>("learning");
  const [reciterSearch, setReciterSearch] = useState("");

  const { themeStyle, themeMode, setThemeStyle, setThemeMode } = useTheme();
  const { language, setLanguage } = useLanguage();
  const {
    prefs,
    updatePreferences,
    setQuranScript,
    setArabicFont,
  } = useReadingPreferences();
  const {
    reciters,
    currentReciter,
    setReciter,
    isPlaying,
    currentVerseKey,
    playVerse,
    stopAudio,
    playbackRate,
    setPlaybackRate,
  } = useAudio();
  const { readingMode, setReadingMode } = useDesktopWorkspace();

  const filteredReciters = useMemo(() => {
    const q = reciterSearch.trim().toLowerCase();
    if (!q) return reciters.slice(0, 12);
    return reciters
      .filter(
        (r) =>
          r.reciter_name.toLowerCase().includes(q) ||
          (r.style && r.style.toLowerCase().includes(q))
      )
      .slice(0, 12);
  }, [reciters, reciterSearch]);

  if (!isOpen) return null;

  const activeFontCss =
    ARABIC_FONTS.find((f) => f.id === prefs.arabicFont)?.cssVar ||
    "var(--font-amiri), serif";

  const applyGoalPreset = (selectedGoal: UsageGoal) => {
    setGoal(selectedGoal);
    if (selectedGoal === "reading") {
      setReadingMode("mushaf");
      updatePreferences({
        quranStudyMode: "read",
        showWordByWord: false,
        showTransliteration: false,
        autoScroll: true,
      });
    } else if (selectedGoal === "learning") {
      setReadingMode("continuous");
      updatePreferences({
        quranStudyMode: "learn",
        showWordByWord: true,
        showTransliteration: true,
        showStopSignsHelp: true,
      });
    } else {
      setReadingMode("compact");
      updatePreferences({
        quranStudyMode: "read",
        showWordByWord: false,
        autoScroll: true,
      });
    }
  };

  const completeWizard = (openDownloads = false) => {
    if (isPlaying) stopAudio();
    try {
      localStorage.setItem(SETUP_WIZARD_STORAGE_KEY, "true");
    } catch {
      // Ignore storage errors
    }
    onClose();
    if (openDownloads) {
      onOpenDownloadManager();
    }
  };

  const isPreviewPlaying = isPlaying && currentVerseKey === "1:1";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-wizard-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-3xl bg-[var(--background)] border border-[var(--card-border)] shadow-2xl flex flex-col">
        {/* Header & Progress */}
        <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Quick Setup • Step {step} of {TOTAL_STEPS}
              </span>
            </div>
            <button
              type="button"
              onClick={() => completeWizard(false)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
              aria-label="Skip setup wizard"
            >
              <span>Skip</span>
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full h-1.5 rounded-full bg-[var(--surface-card)] overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
              style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>

        {/* Step Content */}
        <div className="p-5 sm:p-7 overflow-y-auto flex-1 space-y-5">
          {/* STEP 1: USAGE GOAL & LAYOUT */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2
                  id="setup-wizard-title"
                  className="text-xl sm:text-2xl font-black text-[var(--foreground)]"
                >
                  Welcome to Noor-ul-Quran
                </h2>
                <p className="text-xs sm:text-sm text-[var(--muted-foreground)] mt-1">
                  Tell us how you prefer to read and learn—we&apos;ll configure everything automatically.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Primary Goal
                </p>
                {(
                  [
                    {
                      id: "learning" as const,
                      title: "Study & Understand Deeper",
                      desc: "Enables word-by-word meanings, transliteration, Tajweed stop-sign help, and Tafsir.",
                      icon: Sparkles,
                    },
                    {
                      id: "reading" as const,
                      title: "Clean Daily Reading",
                      desc: "Distraction-free Mushaf layout with translation and smooth auto-scroll.",
                      icon: BookOpen,
                    },
                    {
                      id: "listening" as const,
                      title: "Listening & Memorization",
                      desc: "Compact verse cards synced to recitation with auto-scroll.",
                      icon: Headphones,
                    },
                  ]
                ).map((item) => {
                  const Icon = item.icon;
                  const active = goal === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => applyGoalPreset(item.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                        active
                          ? "bg-emerald-500/10 border-emerald-500/50 shadow-sm"
                          : "bg-[var(--surface-raised)] border-[var(--card-border)] hover:border-emerald-500/30"
                      }`}
                    >
                      <div
                        className={`p-2 rounded-xl shrink-0 ${
                          active
                            ? "bg-emerald-600 text-white"
                            : "bg-[var(--surface-card)] text-[var(--muted-foreground)]"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[var(--foreground)]">
                            {item.title}
                          </span>
                          {active && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                        </div>
                        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] flex items-center gap-1.5">
                  <LayoutTemplate className="w-3.5 h-3.5" />
                  <span>Reader Layout Style</span>
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: "continuous" as ReadingLayoutMode, label: "Standard", desc: "Spacious verse cards" },
                      { id: "compact" as ReadingLayoutMode, label: "Compact", desc: "Dense list view" },
                      { id: "mushaf" as ReadingLayoutMode, label: "Mushaf", desc: "Book-style Arabic" },
                    ]
                  ).map((lay) => {
                    const active = readingMode === lay.id;
                    return (
                      <button
                        key={lay.id}
                        type="button"
                        onClick={() => setReadingMode(lay.id)}
                        className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                          active
                            ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                            : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)]"
                        }`}
                      >
                        <div className="text-xs font-bold">{lay.label}</div>
                        <div className="text-[11px] opacity-80">{lay.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: THEME & APPEARANCE */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center gap-2.5">
                <Palette className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h2
                    id="setup-wizard-title"
                    className="text-xl font-black text-[var(--foreground)]"
                  >
                    Choose Your Look &amp; Theme
                  </h2>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Changes apply live so you can preview what feels easiest on your eyes.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Brightness Mode
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: "system" as ThemeMode, label: "System", icon: Monitor },
                      { id: "light" as ThemeMode, label: "Light", icon: Sun },
                      { id: "dark" as ThemeMode, label: "Dark", icon: Moon },
                    ]
                  ).map((m) => {
                    const Icon = m.icon;
                    const active = themeMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setThemeMode(m.id)}
                        className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                          active
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)] hover:border-emerald-500/40"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Color Palette
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: "hadith" as ThemeStyle, label: "Hadith Warm", swatch: "bg-amber-600" },
                      { id: "emerald" as ThemeStyle, label: "Emerald", swatch: "bg-emerald-600" },
                      { id: "monochrome" as ThemeStyle, label: "Monochrome", swatch: "bg-zinc-600" },
                    ]
                  ).map((s) => {
                    const active = themeStyle === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setThemeStyle(s.id)}
                        className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                          active
                            ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                            : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)] hover:border-emerald-500/40"
                        }`}
                      >
                        <span className={`w-3 h-3 rounded-full ${s.swatch}`} />
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Theme Preview */}
              <div className="p-4 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Live Theme Preview • Al-Fatihah 1:1
                </div>
                <p
                  className="text-2xl text-right text-[var(--foreground)] leading-loose"
                  style={{ fontFamily: activeFontCss }}
                  dir="rtl"
                >
                  بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  In the name of Allah, the Entirely Merciful, the Especially Merciful.
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: LANGUAGE, SCRIPT, TYPOGRAPHY & LIVE PREVIEW */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <Languages className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h2
                    id="setup-wizard-title"
                    className="text-xl font-black text-[var(--foreground)]"
                  >
                    Language, Script &amp; Typography
                  </h2>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Watch the live verse preview below update as you customize.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Language
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "bilingual" as AppLanguage, label: "Both" },
                        { id: "english" as AppLanguage, label: "English" },
                        { id: "urdu" as AppLanguage, label: "Urdu" },
                      ]
                    ).map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => setLanguage(lang.id)}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                          language === lang.id
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)]"
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Arabic Script
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "uthmani" as QuranScriptType, label: "Uthmani" },
                        { id: "indopak" as QuranScriptType, label: "Indo-Pak" },
                      ]
                    ).map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setQuranScript(sc.id)}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                          prefs.quranScript === sc.id
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)]"
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Font Family & Size */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Arabic Font &amp; Size
                  </span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {prefs.arabicFontSize}px
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ARABIC_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setArabicFont(f.id)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                        prefs.arabicFont === f.id
                          ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                          : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={22}
                  max={44}
                  step={2}
                  value={prefs.arabicFontSize}
                  onChange={(e) =>
                    updatePreferences({ arabicFontSize: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-600 cursor-pointer"
                  aria-label="Arabic font size"
                />
              </div>

              {/* Quick Reading Aid Toggles */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  {
                    label: "Word-by-Word",
                    checked: prefs.showWordByWord,
                    onChange: (v: boolean) => updatePreferences({ showWordByWord: v }),
                  },
                  {
                    label: "Transliteration",
                    checked: prefs.showTransliteration,
                    onChange: (v: boolean) => updatePreferences({ showTransliteration: v }),
                  },
                  {
                    label: "Waqf Stop Signs Help",
                    checked: Boolean(prefs.showStopSignsHelp),
                    onChange: (v: boolean) => updatePreferences({ showStopSignsHelp: v }),
                  },
                  {
                    label: "Auto-Scroll on Audio",
                    checked: prefs.autoScroll,
                    onChange: (v: boolean) => updatePreferences({ autoScroll: v }),
                  },
                ].map((t) => (
                  <label
                    key={t.label}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--card-border)] cursor-pointer"
                  >
                    <span className="font-semibold text-[var(--foreground)]">{t.label}</span>
                    <input
                      type="checkbox"
                      checked={t.checked}
                      onChange={(e) => t.onChange(e.target.checked)}
                      className="w-4 h-4 accent-emerald-600"
                    />
                  </label>
                ))}
              </div>

              {/* LIVE VERSE PREVIEW */}
              <div className="p-4 rounded-2xl bg-[var(--surface-raised)] border border-emerald-500/30 space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Live Reader Preview • Al-Fatihah 1:2 ({readingMode} layout)
                </div>

                {prefs.showWordByWord ? (
                  <div className="flex flex-wrap gap-2 justify-end" dir="rtl">
                    {PREVIEW_WORDS.map((w) => (
                      <div
                        key={w.ar}
                        className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-center"
                      >
                        <div
                          className="text-[var(--foreground)] leading-snug"
                          style={{
                            fontFamily: activeFontCss,
                            fontSize: `${Math.min(prefs.arabicFontSize, 34)}px`,
                          }}
                        >
                          {w.ar}
                        </div>
                        {prefs.showTransliteration && (
                          <div className="text-[10px] text-[var(--muted-foreground)] italic" dir="ltr">
                            {w.tr}
                          </div>
                        )}
                        <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400" dir="ltr">
                          {language === "urdu" ? w.ur : w.en}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p
                    className="text-right text-[var(--foreground)] leading-loose"
                    style={{
                      fontFamily: activeFontCss,
                      fontSize: `${prefs.arabicFontSize}px`,
                    }}
                    dir="rtl"
                  >
                    ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ
                  </p>
                )}

                {prefs.showTransliteration && !prefs.showWordByWord && (
                  <p className="text-xs italic text-[var(--muted-foreground)]">
                    Al-ḥamdu lillāhi rabbil-ʿālamīn
                  </p>
                )}

                {prefs.showTranslation && (
                  <p className="text-xs text-[var(--foreground)]">
                    [All] praise is [due] to Allah, Lord of the worlds.
                  </p>
                )}
                {prefs.showUrduTranslation && (
                  <p className="text-sm text-right text-[var(--foreground)]" dir="rtl">
                    سب تعریفیں اللہ کے لیے ہیں جو تمام جہانوں کا پروردگار ہے۔
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: PREFERRED RECITER & AUDIO PREVIEW */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h2
                      id="setup-wizard-title"
                      className="text-xl font-black text-[var(--foreground)]"
                    >
                      Reciter &amp; Audio Preview
                    </h2>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Selected:{" "}
                      <span className="font-semibold text-[var(--foreground)]">
                        {currentReciter?.reciter_name || prefs.selectedReciterName}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    isPreviewPlaying ? stopAudio() : playVerse(1, "1:1")
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-all shrink-0"
                >
                  {isPreviewPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>Stop Preview</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Test Audio (1:1)</span>
                    </>
                  )}
                </button>
              </div>

              <input
                type="text"
                value={reciterSearch}
                onChange={(e) => setReciterSearch(e.target.value)}
                placeholder="Filter reciters (e.g. Mishari, Sudais, Husary)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--card-border)] text-xs sm:text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-emerald-500"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {filteredReciters.length === 0 ? (
                  <p className="col-span-2 text-xs text-[var(--muted-foreground)] py-4 text-center">
                    {reciters.length === 0
                      ? "Reciters list is loading or offline — your default reciter is ready."
                      : "No reciters matched your filter."}
                  </p>
                ) : (
                  filteredReciters.map((r) => {
                    const active = (currentReciter?.id ?? prefs.selectedReciterId) === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setReciter(r)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          active
                            ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                            : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)] hover:border-emerald-500/40"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{r.reciter_name}</div>
                          {r.style && (
                            <div className="text-[10px] opacity-75">{r.style}</div>
                          )}
                        </div>
                        {active && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Playback Speed */}
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Recitation Speed
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[0.75, 1, 1.25, 1.5].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setPlaybackRate(rate)}
                      className={`py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                        playbackRate === rate
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)]"
                      }`}
                    >
                      {rate}×
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-[var(--foreground)]">
                    Play Translation Audio After Arabic
                  </div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">
                    Automatically speak English or Urdu translation after each verse.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.playTranslationAudio}
                  onChange={(e) =>
                    updatePreferences({ playTranslationAudio: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>
            </div>
          )}

          {/* STEP 5: OFFLINE DOWNLOADS & SUMMARY */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <Download className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h2
                    id="setup-wizard-title"
                    className="text-xl font-black text-[var(--foreground)]"
                  >
                    You&apos;re All Set!
                  </h2>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Your preferences are active. Pre-download audio or translations for offline use if you&apos;d like.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--muted-foreground)]">Mode &amp; Layout:</span>
                  <span className="font-bold text-[var(--foreground)] capitalize">
                    {prefs.quranStudyMode === "learn" ? "Study & Learn" : "Clean Reading"} • {readingMode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted-foreground)]">Theme:</span>
                  <span className="font-bold text-[var(--foreground)] capitalize">
                    {themeStyle} ({themeMode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted-foreground)]">Language &amp; Script:</span>
                  <span className="font-bold text-[var(--foreground)] capitalize">
                    {language} • {prefs.quranScript} ({prefs.arabicFont}, {prefs.arabicFontSize}px)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted-foreground)]">Reading Aids:</span>
                  <span className="font-bold text-[var(--foreground)]">
                    {[
                      prefs.showWordByWord && "Word-by-Word",
                      prefs.showTransliteration && "Transliteration",
                      prefs.showStopSignsHelp && "Waqf Help",
                    ]
                      .filter(Boolean)
                      .join(", ") || "Minimal"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted-foreground)]">Reciter &amp; Speed:</span>
                  <span className="font-bold text-[var(--foreground)]">
                    {currentReciter?.reciter_name || prefs.selectedReciterName} ({playbackRate}×)
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => completeWizard(true)}
                className="w-full p-4 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 flex items-center justify-between gap-3 cursor-pointer transition-all text-left"
              >
                <div className="flex items-center gap-3">
                  <Download className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-[var(--foreground)]">
                      Open Offline Download Manager
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)]">
                      Download surah recitations &amp; translations for offline travel or study.
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              </button>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-5 sm:px-7 py-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-bold text-[var(--foreground)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-[var(--hover-bg)]"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm cursor-pointer transition-all"
            >
              <span>Continue</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => completeWizard(false)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm cursor-pointer transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Finish &amp; Start</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
