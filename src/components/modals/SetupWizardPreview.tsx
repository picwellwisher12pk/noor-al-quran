"use client";

import React from "react";
import {
  Play,
  Square,
  Volume2,
  Sparkles,
  BookOpen,
  Palette,
  Info,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useLanguage } from "@/context/LanguageContext";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { useAudio } from "@/context/AudioContext";
import { useDesktopWorkspace } from "@/context/DesktopWorkspaceContext";
import { AVAILABLE_TRANSLATIONS } from "@/services/quranApi";
import type { ArabicFontFamily, UrduFontFamily } from "@/types/quran";

export const ARABIC_FONT_CLASS_MAP: Record<ArabicFontFamily, string> = {
  amiri: "font-arabic-amiri",
  "amiri-quran": "font-arabic-amiri-quran",
  "noto-naskh-arabic": "font-arabic-noto-naskh",
  lateef: "font-arabic-lateef",
  scheherazade: "font-arabic-scheherazade",
  "noto-sans-arabic": "font-arabic-noto",
  cairo: "font-arabic-cairo",
  nastaliq: "font-arabic-nastaliq",
};

export const URDU_FONT_CLASS_MAP: Record<UrduFontFamily, string> = {
  nastaliq: "font-urdu-nastaliq",
  "noto-sans-arabic": "font-urdu-noto",
  scheherazade: "font-urdu-scheherazade",
  amiri: "font-urdu-amiri",
};

const PREVIEW_WORDS = [
  { arUthmani: "ٱلْحَمْدُ", arIndopak: "اَلۡحَمۡدُ", tr: "Al-ḥamdu", en: "All praise", ur: "سب تعریف" },
  { arUthmani: "لِلَّهِ", arIndopak: "لِلّٰهِ", tr: "lillāhi", en: "is for Allah", ur: "اللہ کے لیے" },
  { arUthmani: "رَبِّ", arIndopak: "رَبِّ", tr: "Rabbi", en: "Lord", ur: "رب" },
  { arUthmani: "ٱلْعَـٰلَمِينَ", arIndopak: "الۡعٰلَمِيۡنَ", tr: "l-ʿālamīn", en: "of the worlds", ur: "تمام جہانوں کا" },
];

export function SetupWizardPreview({
  compactMobile = false,
}: {
  compactMobile?: boolean;
}) {
  const { themeStyle, themeMode, resolvedMode } = useTheme();
  const { language } = useLanguage();
  const { prefs } = useReadingPreferences();
  const {
    currentReciter,
    isPlaying,
    currentVerseKey,
    playVerse,
    stopAudio,
    playbackRate,
  } = useAudio();
  const { readingMode } = useDesktopWorkspace();

  const isIndopak = prefs.quranScript === "indopak";
  const arabicFontClass =
    ARABIC_FONT_CLASS_MAP[prefs.arabicFont] || "font-arabic-amiri";
  const urduFontClass =
    URDU_FONT_CLASS_MAP[prefs.urduFont || "nastaliq"] || "font-urdu-nastaliq";

  const selectedUrduEdition = AVAILABLE_TRANSLATIONS.find(
    (t) => t.id === prefs.selectedUrduTranslationId && t.language === "urdu"
  );

  const isPreviewPlaying = isPlaying && currentVerseKey === "1:1";

  const verse1Arabic = isIndopak
    ? "بِسۡمِ اللهِ الرَّحۡمٰنِ الرَّحِيۡمِ"
    : "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";
  const verse2Arabic = isIndopak
    ? "اَلۡحَمۡدُ لِلّٰهِ رَبِّ الۡعٰلَمِيۡنَ"
    : "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ";

  return (
    <div className="h-full flex flex-col rounded-2xl bg-[var(--surface-card)] border border-[var(--card-border)] overflow-hidden shadow-inner">
      {/* Preview Header */}
      <div className="px-3.5 sm:px-4 py-2 sm:py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-raised)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <BookOpen className="w-3.5 h-3.5" />
          </span>
          <div>
            <div className="text-xs font-bold text-[var(--foreground)]">
              Live Reader Preview
            </div>
            {!compactMobile && (
              <div className="text-[10px] text-[var(--muted-foreground)]">
                Surah Al-Fatihah (1:1–1:2) • Updates in real time
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--foreground)] capitalize">
            <Palette className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            {themeStyle} • {resolvedMode}
            {themeMode === "system" ? " (auto)" : ""}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--foreground)] capitalize">
            {readingMode}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
            {isIndopak ? "Indo-Pak" : "Uthmani"}
          </span>
        </div>
      </div>

      {/* Preview Body */}
      <div className={`flex-1 overflow-y-auto space-y-3 bg-[var(--background)] ${compactMobile ? "p-2.5" : "p-4 sm:p-5 space-y-4"}`}>
        {/* Mushaf Mode Preview */}
        {readingMode === "mushaf" ? (
          <div className="p-5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] space-y-4">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <span>Mushaf Page View</span>
              <span>
                {prefs.arabicFont} • {prefs.arabicFontSize}px
              </span>
            </div>

            <div
              className={`text-center text-[var(--foreground)] leading-[2.3] ${arabicFontClass}`}
              style={{ fontSize: `${prefs.arabicFontSize}px` }}
              dir="rtl"
            >
              <span>{verse1Arabic}</span>
              <span className="mx-2 text-emerald-600 dark:text-emerald-400 text-[0.75em]">
                ﴿١﴾
              </span>
              <span>{verse2Arabic}</span>
              <span className="mx-2 text-emerald-600 dark:text-emerald-400 text-[0.75em]">
                ﴿٢﴾
              </span>
              {prefs.showStopSignsHelp && (
                <span
                  title="Waqf Stop Sign Helper Active"
                  className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-sans font-bold align-middle mx-1"
                >
                  مـ
                </span>
              )}
            </div>

            {(prefs.showTranslation || prefs.showUrduTranslation) && (
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                {prefs.showTranslation && (
                  <p
                    className="text-[var(--foreground)] leading-relaxed"
                    style={{ fontSize: `${prefs.englishFontSize}px` }}
                  >
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-1.5">
                      1:2
                    </span>
                    [All] praise is [due] to Allah, Lord of the worlds.
                  </p>
                )}
                {prefs.showUrduTranslation && (
                  <p
                    className={`text-right text-[var(--foreground)] leading-relaxed ${urduFontClass}`}
                    style={{ fontSize: `${prefs.urduFontSize}px` }}
                    dir="rtl"
                  >
                    سب تعریفیں اللہ کے لیے ہیں جو تمام جہانوں کا پروردگار ہے۔
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Standard / Compact Verse Cards */
          <div className="space-y-3">
            {/* Verse 1:1 */}
            <div
              className={`rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] ${
                readingMode === "compact" ? "p-3 space-y-1.5" : "p-4 space-y-2.5"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  1:1
                </span>
                <span className="text-[10px] text-[var(--muted-foreground)] font-mono">
                  {prefs.arabicFont} • {prefs.arabicFontSize}px
                </span>
              </div>

              <p
                className={`text-right text-[var(--foreground)] leading-loose ${arabicFontClass}`}
                style={{ fontSize: `${prefs.arabicFontSize}px` }}
                dir="rtl"
              >
                {verse1Arabic}
              </p>

              {prefs.showTransliteration && (
                <p className="text-xs italic text-[var(--muted-foreground)]">
                  Bismi llāhi r-raḥmāni r-raḥīm
                </p>
              )}

              {prefs.showTranslation && (
                <p
                  className="text-[var(--foreground)] leading-relaxed"
                  style={{ fontSize: `${prefs.englishFontSize}px` }}
                >
                  In the name of Allah, the Entirely Merciful, the Especially Merciful.
                </p>
              )}

              {prefs.showUrduTranslation && (
                <p
                  className={`text-right text-[var(--foreground)] leading-relaxed ${urduFontClass}`}
                  style={{ fontSize: `${prefs.urduFontSize}px` }}
                  dir="rtl"
                >
                  شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے۔
                </p>
              )}
            </div>

            {/* Verse 1:2 (with Word-by-Word & Waqf preview) */}
            {!compactMobile && (
            <div
              className={`rounded-2xl bg-[var(--surface-raised)] border border-emerald-500/35 ${
                readingMode === "compact" ? "p-3 space-y-2" : "p-4 space-y-3"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                    1:2
                  </span>
                  {prefs.showWordByWord && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                      <Sparkles className="w-2.5 h-2.5" />
                      Word-by-Word
                    </span>
                  )}
                </div>

                {prefs.showStopSignsHelp && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] font-semibold">
                    <Info className="w-2.5 h-2.5" />
                    Waqf: ج / ط
                  </span>
                )}
              </div>

              {prefs.showWordByWord ? (
                <div className="flex flex-wrap gap-2 justify-end" dir="rtl">
                  {PREVIEW_WORDS.map((w) => (
                    <div
                      key={w.arUthmani}
                      className="px-2.5 py-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-center min-w-[72px]"
                    >
                      <div
                        className={`text-[var(--foreground)] leading-snug ${arabicFontClass}`}
                        style={{
                          fontSize: `${Math.min(prefs.arabicFontSize, 36)}px`,
                        }}
                      >
                        {isIndopak ? w.arIndopak : w.arUthmani}
                      </div>
                      {prefs.showTransliteration && (
                        <div
                          className="text-[10px] text-[var(--muted-foreground)] italic mt-0.5"
                          dir="ltr"
                        >
                          {w.tr}
                        </div>
                      )}
                      {(language === "english" || language === "bilingual" || prefs.showTranslation) && (
                        <div
                          className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5"
                          dir="ltr"
                        >
                          {w.en}
                        </div>
                      )}
                      {(language === "urdu" || language === "bilingual" || prefs.showUrduTranslation) && (
                        <div
                          className={`text-[11px] font-semibold text-[var(--foreground)] mt-0.5 ${urduFontClass}`}
                          dir="rtl"
                        >
                          {w.ur}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p
                  className={`text-right text-[var(--foreground)] leading-loose ${arabicFontClass}`}
                  style={{ fontSize: `${prefs.arabicFontSize}px` }}
                  dir="rtl"
                >
                  {verse2Arabic}
                </p>
              )}

              {prefs.showTransliteration && !prefs.showWordByWord && (
                <p className="text-xs italic text-[var(--muted-foreground)]">
                  Al-ḥamdu lillāhi rabbil-ʿālamīn
                </p>
              )}

              {prefs.showTranslation && (
                <p
                  className="text-[var(--foreground)] leading-relaxed"
                  style={{ fontSize: `${prefs.englishFontSize}px` }}
                >
                  [All] praise is [due] to Allah, Lord of the worlds.
                </p>
              )}

              {prefs.showUrduTranslation && (
                <div className="space-y-0.5">
                  <p
                    className={`text-right text-[var(--foreground)] leading-relaxed ${urduFontClass}`}
                    style={{ fontSize: `${prefs.urduFontSize}px` }}
                    dir="rtl"
                  >
                    سب تعریفیں اللہ کے لیے ہیں جو تمام جہانوں کا پروردگار ہے۔
                  </p>
                  {selectedUrduEdition && (
                    <p className="text-right text-[10px] text-[var(--muted-foreground)]">
                      Urdu: {selectedUrduEdition.name} ({prefs.urduFont || "nastaliq"}, {prefs.urduFontSize}px)
                    </p>
                  )}
                </div>
              )}

              {!prefs.showTranslation && !prefs.showUrduTranslation && (
                <p className="text-[11px] italic text-[var(--muted-foreground)]">
                  Translations hidden — Arabic-only reading mode.
                </p>
              )}
            </div>
            )}
          </div>
        )}
      </div>

      {/* Preview Footer: Audio & Reciter Status */}
      {!compactMobile && (
      <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--surface-raised)] flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--foreground)] truncate">
              {currentReciter?.reciter_name || prefs.selectedReciterName}
            </div>
            <div className="text-[10px] text-[var(--muted-foreground)]">
              Speed: {playbackRate}× •{" "}
              {prefs.playTranslationAudio
                ? "Translation audio ON"
                : "Arabic recitation only"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            isPreviewPlaying ? stopAudio() : playVerse(1, "1:1")
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-all shrink-0"
        >
          {isPreviewPlaying ? (
            <>
              <Square className="w-3 h-3" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3" />
              <span>Listen 1:1</span>
            </>
          )}
        </button>
      </div>
      )}
    </div>
  );
}
