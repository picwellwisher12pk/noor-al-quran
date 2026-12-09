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
import { useGoogleAuth } from "@/context/GoogleAuthContext";
import {
  useDesktopWorkspace,
  ReadingLayoutMode,
} from "@/context/DesktopWorkspaceContext";
import { AVAILABLE_TRANSLATIONS } from "@/services/quranApi";
import { SetupWizardPreview } from "@/components/modals/SetupWizardPreview";
import type {
  ThemeMode,
  ThemeStyle,
  QuranScriptType,
  ArabicFontFamily,
  UrduFontFamily,
} from "@/types/quran";

export const SETUP_WIZARD_STORAGE_KEY = "naq_setup_wizard_completed_v1";

interface SetupWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDownloadManager: () => void;
}

type UsageGoal = "reading" | "learning" | "listening";

const STEP_LABELS = [
  "Goal & Layout",
  "Theme",
  "Fonts & Translation",
  "Audio & Reciter",
  "Finish",
];
const TOTAL_STEPS = STEP_LABELS.length;

const ARABIC_FONTS: {
  id: ArabicFontFamily;
  label: string;
  sample: string;
  fontClass: string;
}[] = [
  {
    id: "amiri",
    label: "Amiri (Medina Classical)",
    sample: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    fontClass: "font-arabic-amiri",
  },
  {
    id: "amiri-quran",
    label: "Amiri Quran (Uthmani Script)",
    sample: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    fontClass: "font-arabic-amiri-quran",
  },
  {
    id: "noto-naskh-arabic",
    label: "Noto Naskh (Standard Quranic)",
    sample: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    fontClass: "font-arabic-noto-naskh",
  },
  {
    id: "lateef",
    label: "Lateef (Easy South Asian)",
    sample: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    fontClass: "font-arabic-lateef",
  },
  {
    id: "scheherazade",
    label: "Scheherazade New (Classical)",
    sample: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    fontClass: "font-arabic-scheherazade",
  },
  {
    id: "noto-sans-arabic",
    label: "Noto Sans (Clean Modern)",
    sample: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    fontClass: "font-arabic-noto",
  },
  {
    id: "nastaliq",
    label: "Noto Nastaliq (Indo-Pak Script)",
    sample: "بِسۡمِ اللهِ الرَّحۡمٰنِ الرَّحِيۡمِ",
    fontClass: "font-arabic-nastaliq",
  },
];

const URDU_FONTS: {
  id: UrduFontFamily;
  label: string;
  sample: string;
  fontClass: string;
}[] = [
  {
    id: "nastaliq",
    label: "Noto Nastaliq (Classic Calligraphic)",
    sample: "شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے",
    fontClass: "font-urdu-nastaliq",
  },
  {
    id: "noto-sans-arabic",
    label: "Noto Sans (Modern Naskh)",
    sample: "شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے",
    fontClass: "font-urdu-noto",
  },
  {
    id: "scheherazade",
    label: "Scheherazade (Classical Script)",
    sample: "شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے",
    fontClass: "font-urdu-scheherazade",
  },
  {
    id: "amiri",
    label: "Amiri (Traditional Naskh)",
    sample: "شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے",
    fontClass: "font-urdu-amiri",
  },
];

export function SetupWizardModal({
  isOpen,
  onClose,
  onOpenDownloadManager,
}: SetupWizardModalProps) {
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState<UsageGoal>("learning");
  const [reciterSearch, setReciterSearch] = useState("");
  const [showMobilePreview, setShowMobilePreview] = useState(true);

  const { themeStyle, themeMode, setThemeStyle, setThemeMode } = useTheme();
  const { language, setLanguage } = useLanguage();
  const {
    prefs,
    updatePreferences,
    setQuranScript,
    setArabicFont,
    setUrduFont,
    setArabicFontSize,
    setEnglishFontSize,
    setUrduFontSize,
    setSelectedUrduTranslationId,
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
  const { user, isSignedIn, isSyncing, signInWithGoogle } = useGoogleAuth();
  const [cloudError, setCloudError] = useState<string | null>(null);

  const urduTranslations = useMemo(
    () => AVAILABLE_TRANSLATIONS.filter((t) => t.language === "urdu"),
    []
  );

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

  const applyGoalPreset = (selectedGoal: UsageGoal) => {
    setGoal(selectedGoal);
    if (selectedGoal === "reading") {
      setReadingMode("continuous");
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
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-5 pt-[var(--safe-top,0px)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-wizard-title"
    >
      <div className="w-full max-w-3xl lg:max-w-[96vw] xl:max-w-[1520px] h-[94dvh] sm:h-[92dvh] max-h-[94dvh] overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[var(--background)] border-t sm:border border-[var(--card-border)] shadow-2xl flex flex-col">
        {/* Header & Progress */}
        <div className="px-4 sm:px-7 pt-3.5 sm:pt-4 pb-3 border-b border-[var(--border-subtle)] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Step {step}/{TOTAL_STEPS}
                  <span className="sm:hidden"> • {STEP_LABELS[step - 1]}</span>
                </span>
              </div>

              {/* Clickable Step Pills on Desktop */}
              <div className="hidden md:flex items-center gap-1.5">
                {STEP_LABELS.map((label, idx) => {
                  const num = idx + 1;
                  const active = step === num;
                  const done = step > num;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setStep(num)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-emerald-600 text-white shadow-sm"
                          : done
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
                          : "bg-[var(--surface-raised)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {num}. {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Mobile Live Preview Collapse Toggle */}
              <button
                type="button"
                onClick={() => setShowMobilePreview((v) => !v)}
                className="lg:hidden px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--surface-raised)] border border-[var(--card-border)] text-[var(--foreground)] cursor-pointer"
              >
                {showMobilePreview ? "Hide Preview" : "Show Preview"}
              </button>

              <button
                type="button"
                onClick={() => completeWizard(false)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                aria-label="Skip setup wizard"
              >
                <span>Skip</span>
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tappable Step Dots on Mobile */}
          <div className="flex md:hidden items-center gap-1.5">
            {STEP_LABELS.map((label, idx) => {
              const num = idx + 1;
              const active = step === num;
              const done = step > num;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(num)}
                  aria-label={`Step ${num}: ${label}`}
                  className={`h-1.5 flex-1 rounded-full transition-all cursor-pointer ${
                    active
                      ? "bg-emerald-600"
                      : done
                      ? "bg-emerald-500/45"
                      : "bg-[var(--surface-card)]"
                  }`}
                />
              );
            })}
          </div>

          <div className="hidden md:block w-full h-1.5 rounded-full bg-[var(--surface-card)] overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
              style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>

        {/* Mobile Pinned Compact Live Preview (always visible while tweaking fonts/theme/layout) */}
        {showMobilePreview && (
          <div className="lg:hidden shrink-0 px-3 pt-2.5 pb-2 bg-[var(--surface-raised)]/50 border-b border-[var(--border-subtle)] max-h-[30dvh] overflow-y-auto">
            <SetupWizardPreview compactMobile />
          </div>
        )}

        {/* Main Body: 2-Column Split on Desktop (Controls Left + Persistent Live Preview Right) */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left Column: Wizard Step Controls */}
          <div className="lg:col-span-7 p-4 sm:p-7 lg:overflow-y-auto space-y-5">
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
                    Tell us how you prefer to read and learn—your live preview updates instantly.
                  </p>
                </div>

                {/* Cross-device Google Restore / Connect Banner */}
                <div className="p-3 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--foreground)]">
                      {isSignedIn && user
                        ? `Synced with ${user.email}`
                        : "Sync with Google Across Devices"}
                    </div>
                    <div className="text-[11px] text-[var(--muted-foreground)]">
                      {isSignedIn
                        ? "Your progress, bookmarks, notes, and settings are synced."
                        : "Restore your progress & settings from desktop or keep devices in sync."}
                    </div>
                    {cloudError && (
                      <div className="text-[11px] text-rose-500 mt-1">{cloudError}</div>
                    )}
                  </div>
                  {!isSignedIn && (
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={async () => {
                        setCloudError(null);
                        try {
                          await signInWithGoogle();
                        } catch (err: any) {
                          setCloudError(err?.message || "Could not connect Google");
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {isSyncing ? "Syncing..." : "Connect Google"}
                    </button>
                  )}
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
                        desc: "Clean verse cards with translation and smooth auto-scroll.",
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
                            {active && (
                              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            )}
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
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { id: "continuous" as ReadingLayoutMode, label: "Standard Cards", desc: "Spacious verse cards with clear spacing" },
                        { id: "compact" as ReadingLayoutMode, label: "Compact Stream", desc: "Dense list view for faster scrolling" },
                      ]
                    ).map((lay) => {
                      const active = readingMode === lay.id || (lay.id === "continuous" && readingMode === "mushaf");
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
                      Changes apply live across the app and preview panel so you can pick what feels easiest on your eyes.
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
                          className={`p-3.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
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
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          id: "hadith" as ThemeStyle,
                          label: "Hadith Warm",
                          desc: "Warm parchment & amber",
                          swatch: "bg-amber-600",
                        },
                        {
                          id: "emerald" as ThemeStyle,
                          label: "Emerald",
                          desc: "Deep forest & jade",
                          swatch: "bg-emerald-600",
                        },
                        {
                          id: "monochrome" as ThemeStyle,
                          label: "Monochrome",
                          desc: "Crisp neutral slate",
                          swatch: "bg-zinc-600",
                        },
                      ]
                    ).map((s) => {
                      const active = themeStyle === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setThemeStyle(s.id)}
                          className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all flex items-center gap-2.5 ${
                            active
                              ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                              : "bg-[var(--surface-raised)] border-[var(--card-border)] text-[var(--foreground)] hover:border-emerald-500/40"
                          }`}
                        >
                          <span className={`w-4 h-4 rounded-full shrink-0 ${s.swatch}`} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold">{s.label}</div>
                            <div className="text-[10px] opacity-75 truncate">{s.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: LANGUAGE, SCRIPT, ALL FONTS & TRANSLATIONS */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <Languages className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h2
                      id="setup-wizard-title"
                      className="text-xl font-black text-[var(--foreground)]"
                    >
                      Language, Script, Fonts &amp; Translations
                    </h2>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Every Arabic font, translation font, size, and toggle updates the live preview immediately.
                    </p>
                  </div>
                </div>

                {/* Language Preset & Arabic Script */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                      Primary Language Preset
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
                      Arabic Script Style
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

                {/* All Arabic Fonts */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                      Arabic Calligraphy Font ({ARABIC_FONTS.length} Fonts)
                    </span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {ARABIC_FONTS.find((f) => f.id === prefs.arabicFont)?.label || prefs.arabicFont}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ARABIC_FONTS.map((f) => {
                      const isSelected = prefs.arabicFont === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setArabicFont(f.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500"
                              : "border-[var(--card-border)] bg-[var(--surface-raised)] hover:border-emerald-500/40"
                          }`}
                        >
                          <div className="text-[11px] font-bold text-[var(--foreground)] mb-1 flex items-center justify-between gap-2">
                            <span>{f.label}</span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <div
                            className={`text-right text-base text-[var(--foreground)] ${f.fontClass}`}
                            dir="rtl"
                          >
                            {f.sample}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* All Urdu / Translation Fonts */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                      Urdu Translation Font ({URDU_FONTS.length} Fonts)
                    </span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {URDU_FONTS.find((f) => f.id === (prefs.urduFont || "nastaliq"))?.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {URDU_FONTS.map((f) => {
                      const isSelected = (prefs.urduFont || "nastaliq") === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setUrduFont(f.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500"
                              : "border-[var(--card-border)] bg-[var(--surface-raised)] hover:border-emerald-500/40"
                          }`}
                        >
                          <div className="text-[11px] font-bold text-[var(--foreground)] mb-1 flex items-center justify-between gap-2">
                            <span>{f.label}</span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <div
                            className={`text-right text-sm text-[var(--foreground)] ${f.fontClass}`}
                            dir="rtl"
                          >
                            {f.sample}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Size Sliders */}
                <div className="p-3.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-[var(--foreground)]">Arabic Font Size</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {prefs.arabicFontSize}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={54}
                      step={2}
                      value={prefs.arabicFontSize}
                      onChange={(e) => setArabicFontSize(Number(e.target.value))}
                      className="w-full accent-emerald-600 cursor-pointer"
                      aria-label="Arabic font size"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-[var(--foreground)]">English Translation Size</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          {prefs.englishFontSize}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={24}
                        step={1}
                        value={prefs.englishFontSize}
                        onChange={(e) => setEnglishFontSize(Number(e.target.value))}
                        className="w-full accent-emerald-600 cursor-pointer"
                        aria-label="English translation font size"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-[var(--foreground)]">Urdu Translation Size</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          {prefs.urduFontSize}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={14}
                        max={32}
                        step={1}
                        value={prefs.urduFontSize}
                        onChange={(e) => setUrduFontSize(Number(e.target.value))}
                        className="w-full accent-emerald-600 cursor-pointer"
                        aria-label="Urdu translation font size"
                      />
                    </div>
                  </div>
                </div>

                {/* Translation & Reading Aid Toggles */}
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Translations &amp; Reading Aids
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                      {
                        label: "English Translation",
                        checked: prefs.showTranslation,
                        onChange: (v: boolean) => updatePreferences({ showTranslation: v }),
                      },
                      {
                        label: "Urdu Translation",
                        checked: prefs.showUrduTranslation,
                        onChange: (v: boolean) => updatePreferences({ showUrduTranslation: v }),
                      },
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
                </div>

                {/* Urdu Translation Edition */}
                {prefs.showUrduTranslation && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="wizard-urdu-edition"
                      className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] block"
                    >
                      Urdu Translation Edition
                    </label>
                    <select
                      id="wizard-urdu-edition"
                      value={prefs.selectedUrduTranslationId}
                      onChange={(e) => setSelectedUrduTranslationId(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--card-border)] text-xs sm:text-sm text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                    >
                      {urduTranslations.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.author})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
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
                      Review your live preview on the right. Pre-download audio or translations for offline use if you&apos;d like.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Mode &amp; Layout:</span>
                    <span className="font-bold text-[var(--foreground)] capitalize text-right">
                      {prefs.quranStudyMode === "learn" ? "Study & Learn" : "Clean Reading"} • {readingMode}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Theme:</span>
                    <span className="font-bold text-[var(--foreground)] capitalize text-right">
                      {themeStyle} ({themeMode})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Arabic Script &amp; Font:</span>
                    <span className="font-bold text-[var(--foreground)] capitalize text-right">
                      {prefs.quranScript} • {prefs.arabicFont} ({prefs.arabicFontSize}px)
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Translations:</span>
                    <span className="font-bold text-[var(--foreground)] text-right">
                      {[
                        prefs.showTranslation && `English (${prefs.englishFontSize}px)`,
                        prefs.showUrduTranslation &&
                          `Urdu (${prefs.urduFont || "nastaliq"}, ${prefs.urduFontSize}px)`,
                      ]
                        .filter(Boolean)
                        .join(" • ") || "Arabic only"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Reading Aids:</span>
                    <span className="font-bold text-[var(--foreground)] text-right">
                      {[
                        prefs.showWordByWord && "Word-by-Word",
                        prefs.showTransliteration && "Transliteration",
                        prefs.showStopSignsHelp && "Waqf Help",
                      ]
                        .filter(Boolean)
                        .join(", ") || "Minimal"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Reciter &amp; Speed:</span>
                    <span className="font-bold text-[var(--foreground)] text-right">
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

          {/* Right Column: Persistent Live Preview (Desktop only; mobile uses pinned top preview) */}
          <div className="hidden lg:flex lg:col-span-5 p-6 bg-[var(--surface-raised)]/40 border-l border-[var(--border-subtle)] overflow-hidden flex-col min-h-0">
            <SetupWizardPreview />
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="px-4 sm:px-7 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0 pb-[max(0.75rem,var(--safe-bottom,0px))]">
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
