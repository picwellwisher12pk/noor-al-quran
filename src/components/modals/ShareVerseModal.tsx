"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/common/Modal";
import { Verse } from "@/types/quran";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { safeCopyToClipboard } from "@/utils/platform";
import {
  extractVerseTranslations,
  formatVerseShareText,
  VerseShareContentOptions,
} from "@/utils/verseShareFormatter";
import {
  generateVerseImage,
  GeneratedVerseImage,
  SHARE_ASPECT_RATIOS,
  SHARE_CARD_THEMES,
  ShareAspectRatioId,
  ShareCardThemeId,
} from "@/services/verseImageGenerator";
import {
  Image as ImageIcon,
  FileText,
  Share2,
  Copy,
  Download,
  Check,
  Loader2,
  Smartphone,
  Monitor,
  Square,
} from "lucide-react";

interface ShareVerseModalProps {
  isOpen: boolean;
  onClose: () => void;
  verse: Verse | null;
  chapterName: string;
  chapterArabic?: string;
}

type ShareMode = "image" | "text";

export function ShareVerseModal({
  isOpen,
  onClose,
  verse,
  chapterName,
  chapterArabic,
}: ShareVerseModalProps) {
  if (!isOpen || !verse) return null;

  return (
    <ShareVerseModalInner
      key={`${verse.verse_key}-${isOpen}`}
      isOpen={isOpen}
      onClose={onClose}
      verse={verse}
      chapterName={chapterName}
      chapterArabic={chapterArabic}
    />
  );
}

interface ShareVerseModalInnerProps {
  isOpen: boolean;
  onClose: () => void;
  verse: Verse;
  chapterName: string;
  chapterArabic?: string;
}

function ShareVerseModalInner({
  isOpen,
  onClose,
  verse,
  chapterName,
  chapterArabic,
}: ShareVerseModalInnerProps) {
  const { prefs } = useReadingPreferences();
  const { language } = useLanguage();
  const { resolvedMode } = useTheme();
  const isMobile = useIsMobile();

  const translations = useMemo(
    () => extractVerseTranslations(verse, prefs.selectedUrduTranslationId),
    [verse, prefs.selectedUrduTranslationId]
  );

  const [mode, setMode] = useState<ShareMode>("image");
  const [aspectRatioId, setAspectRatioId] = useState<ShareAspectRatioId>(() =>
    isMobile ? "story" : "desktop"
  );
  const [themeId, setThemeId] = useState<ShareCardThemeId>(() =>
    resolvedMode === "light" ? "emerald-light" : "midnight-dark"
  );
  const [contentOptions, setContentOptions] = useState<VerseShareContentOptions>(() => {
    const hasEnglish = Boolean(translations.englishText);
    const hasUrdu = Boolean(translations.urduText);

    const preferEnglish =
      language === "english"
        ? hasEnglish
        : language === "bilingual"
        ? prefs.showTranslation && hasEnglish
        : false;
    const preferUrdu =
      language === "urdu"
        ? hasUrdu
        : language === "bilingual"
        ? prefs.showUrduTranslation && hasUrdu
        : false;

    return {
      includeArabic: true,
      includeEnglish: preferEnglish || (!preferUrdu && hasEnglish && language !== "urdu"),
      includeUrdu: preferUrdu || (!preferEnglish && hasUrdu && language === "urdu"),
      includeReference: true,
      includeWatermark: true,
      arabicScript: prefs.quranScript || "uthmani",
    };
  });

  const [renderState, setRenderState] = useState<{
    key: string;
    image: GeneratedVerseImage | null;
    error: string | null;
  }>({ key: "", image: null, error: null });
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentRenderKey = useMemo(
    () =>
      JSON.stringify({
        verseKey: verse.verse_key,
        contentOptions,
        aspectRatioId,
        themeId,
        arabicFont: prefs.arabicFont,
        urduFont: prefs.urduFont,
      }),
    [verse.verse_key, contentOptions, aspectRatioId, themeId, prefs.arabicFont, prefs.urduFont]
  );

  const isGenerating =
    mode === "image" && renderState.key !== currentRenderKey;

  const formattedText = useMemo(
    () =>
      formatVerseShareText(
        { verse, chapterName, chapterArabic },
        translations,
        contentOptions
      ),
    [verse, chapterName, chapterArabic, translations, contentOptions]
  );

  // Generate high-res PNG preview whenever image options change
  useEffect(() => {
    if (!isOpen || mode !== "image") return;

    let cancelled = false;
    const targetKey = currentRenderKey;

    generateVerseImage({
      payload: { verse, chapterName, chapterArabic },
      translations,
      contentOptions,
      aspectRatioId,
      themeId,
      arabicFont: prefs.arabicFont,
      urduFont: prefs.urduFont,
    })
      .then((result) => {
        if (!cancelled) {
          setRenderState({ key: targetKey, image: result, error: null });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Verse image generation failed:", err);
          setRenderState({
            key: targetKey,
            image: null,
            error: "Could not render verse image. Please try again.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    mode,
    currentRenderKey,
    verse,
    chapterName,
    chapterArabic,
    translations,
    contentOptions,
    aspectRatioId,
    themeId,
    prefs.arabicFont,
    prefs.urduFont,
  ]);

  const generatedImage = renderState.image;
  const generationError = renderState.error;

  const activeContentCount =
    (contentOptions.includeArabic ? 1 : 0) +
    (contentOptions.includeEnglish && translations.englishText ? 1 : 0) +
    (contentOptions.includeUrdu && translations.urduText ? 1 : 0);

  const toggleOption = (key: "includeArabic" | "includeEnglish" | "includeUrdu") => {
    setContentOptions((prev) => {
      const nextValue = !prev[key];
      // Prevent disabling the last active verse/translation block
      if (!nextValue && activeContentCount <= 1) {
        return prev;
      }
      return { ...prev, [key]: nextValue };
    });
  };

  const showTempFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2400);
  };

  const handleCopyText = async () => {
    if (!formattedText) return;
    const ok = await safeCopyToClipboard(formattedText);
    if (ok) showTempFeedback("Text copied to clipboard");
  };

  const handleNativeShareText = async () => {
    if (!formattedText) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Surah ${chapterName} - Ayah ${verse.verse_key}`,
          text: formattedText,
          url: typeof window !== "undefined" ? window.location.href : undefined,
        });
        return;
      } catch {
        // User cancelled or share unsupported
      }
    }
    await handleCopyText();
  };

  const getFileName = () => {
    const safeKey = verse.verse_key.replace(":", "-");
    return `noor-ul-quran-${safeKey}-${aspectRatioId}.png`;
  };

  const handleDownloadImage = () => {
    if (!generatedImage) return;
    const link = document.createElement("a");
    link.href = generatedImage.dataUrl;
    link.download = getFileName();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showTempFeedback("Image downloaded");
  };

  const handleCopyImage = async () => {
    if (!generatedImage) return;
    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard?.write &&
        typeof ClipboardItem !== "undefined"
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": generatedImage.blob }),
        ]);
        showTempFeedback("Image copied to clipboard");
        return;
      }
    } catch (err) {
      console.warn("Clipboard image write unavailable:", err);
    }
    handleDownloadImage();
  };

  const handleNativeShareImage = async () => {
    if (!generatedImage) return;
    const file = new File([generatedImage.blob], getFileName(), { type: "image/png" });
    if (
      typeof navigator !== "undefined" &&
      navigator.share &&
      navigator.canShare?.({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: `Surah ${chapterName} (${verse.verse_key})`,
          text: formattedText || `Surah ${chapterName} (${verse.verse_key})`,
          files: [file],
        });
        return;
      } catch {
        return;
      }
    }
    handleDownloadImage();
  };

  const canShareImageFile =
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function";

  const activePreset =
    SHARE_ASPECT_RATIOS.find((r) => r.id === aspectRatioId) || SHARE_ASPECT_RATIOS[2];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="3xl"
      title={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <Share2 className="w-4 h-4" />
          </span>
          <div>
            <div className="text-base font-semibold text-[var(--foreground)] leading-tight">
              Share Verse
            </div>
            <div className="text-xs text-[var(--muted-foreground)] font-normal">
              Surah {chapterName} • Ayah {verse.verse_key}
            </div>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Mode Switcher */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex rounded-xl p-1 bg-[var(--surface-sunken,rgba(128,128,128,0.1))] border border-[var(--card-border)]">
            <button
              type="button"
              onClick={() => setMode("image")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "image"
                  ? "bg-[var(--primary)] text-white shadow-sm"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Image Card
            </button>
            <button
              type="button"
              onClick={() => setMode("text")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "text"
                  ? "bg-[var(--primary)] text-white shadow-sm"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Text
            </button>
          </div>

          {feedback && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full">
              <Check className="w-3.5 h-3.5" />
              {feedback}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Left Column: Controls */}
          <div className="md:col-span-5 space-y-4">
            {/* Content Selection */}
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] p-3.5 space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Include in Share
              </div>

              <label className="flex items-center justify-between gap-2 py-1 cursor-pointer">
                <span className="text-sm text-[var(--foreground)]">Arabic Verse</span>
                <input
                  type="checkbox"
                  checked={contentOptions.includeArabic}
                  onChange={() => toggleOption("includeArabic")}
                  className="h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                />
              </label>

              {verse.text_indopak && contentOptions.includeArabic && (
                <div className="flex items-center justify-between gap-2 pl-2 text-xs text-[var(--muted-foreground)]">
                  <span>Script</span>
                  <div className="inline-flex rounded-lg border border-[var(--card-border)] overflow-hidden">
                    {(["uthmani", "indopak"] as const).map((script) => (
                      <button
                        key={script}
                        type="button"
                        onClick={() =>
                          setContentOptions((p) => ({ ...p, arabicScript: script }))
                        }
                        className={`px-2 py-0.5 capitalize cursor-pointer ${
                          contentOptions.arabicScript === script
                            ? "bg-[var(--primary)]/15 text-[var(--primary)] font-semibold"
                            : "hover:bg-[var(--hover-bg)]"
                        }`}
                      >
                        {script}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label
                className={`flex items-center justify-between gap-2 py-1 ${
                  translations.englishText ? "cursor-pointer" : "opacity-50 cursor-not-allowed"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm text-[var(--foreground)]">English Translation</div>
                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {translations.englishText
                      ? translations.englishTranslator
                      : "Not loaded for this verse"}
                  </div>
                </div>
                <input
                  type="checkbox"
                  disabled={!translations.englishText}
                  checked={contentOptions.includeEnglish && Boolean(translations.englishText)}
                  onChange={() => toggleOption("includeEnglish")}
                  className="h-4 w-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                />
              </label>

              <label
                className={`flex items-center justify-between gap-2 py-1 ${
                  translations.urduText ? "cursor-pointer" : "opacity-50 cursor-not-allowed"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm text-[var(--foreground)]">Urdu Translation</div>
                  <div className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {translations.urduText
                      ? translations.urduTranslator
                      : "Not loaded for this verse"}
                  </div>
                </div>
                <input
                  type="checkbox"
                  disabled={!translations.urduText}
                  checked={contentOptions.includeUrdu && Boolean(translations.urduText)}
                  onChange={() => toggleOption("includeUrdu")}
                  className="h-4 w-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                />
              </label>

              <div className="pt-1 border-t border-[var(--card-border)] flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={contentOptions.includeReference}
                    onChange={(e) =>
                      setContentOptions((p) => ({ ...p, includeReference: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 accent-emerald-600 rounded cursor-pointer"
                  />
                  Surah & Ayah
                </label>
                <label className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={contentOptions.includeWatermark}
                    onChange={(e) =>
                      setContentOptions((p) => ({ ...p, includeWatermark: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 accent-emerald-600 rounded cursor-pointer"
                  />
                  App Credit
                </label>
              </div>
            </div>

            {/* Image Size & Theme Options */}
            {mode === "image" && (
              <>
                <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                      Size & Aspect Ratio
                    </span>
                    <span className="text-[11px] font-mono text-[var(--muted-foreground)]">
                      {activePreset.width}×{activePreset.height}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SHARE_ASPECT_RATIOS.map((preset) => {
                      const active = preset.id === aspectRatioId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAspectRatioId(preset.id)}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                            active
                              ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--foreground)]"
                              : "border-[var(--card-border)] text-[var(--muted-foreground)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]"
                          }`}
                        >
                          {preset.deviceHint === "mobile" ? (
                            <Smartphone className="w-3.5 h-3.5 shrink-0" />
                          ) : preset.deviceHint === "desktop" ? (
                            <Monitor className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">
                              {preset.shortLabel}
                            </div>
                            <div className="text-[10px] opacity-75 font-mono">
                              {preset.ratioLabel}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Card Theme
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SHARE_CARD_THEMES.map((t) => {
                      const active = t.id === themeId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemeId(t.id)}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                            active
                              ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--foreground)]"
                              : "border-[var(--card-border)] text-[var(--muted-foreground)] hover:bg-[var(--hover-bg)]"
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${t.bgTop}, ${t.accentColor})`,
                            }}
                          />
                          <span className="text-xs font-medium truncate">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Column: Live Preview & Actions */}
          <div className="md:col-span-7 flex flex-col gap-3.5">
            {mode === "image" ? (
              <>
                <div className="relative rounded-xl border border-[var(--card-border)] bg-black/5 dark:bg-black/30 p-3 flex items-center justify-center min-h-[260px] max-h-[420px] overflow-hidden">
                  {isGenerating && !generatedImage && (
                    <div className="flex flex-col items-center gap-2 text-xs text-[var(--muted-foreground)]">
                      <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
                      <span>Rendering card...</span>
                    </div>
                  )}
                  {generationError && (
                    <div className="text-xs text-red-500 text-center px-4">
                      {generationError}
                    </div>
                  )}
                  {generatedImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={generatedImage.dataUrl}
                      alt={`Surah ${chapterName} ${verse.verse_key}`}
                      className={`max-h-[380px] max-w-full w-auto h-auto rounded-lg shadow-lg object-contain transition-opacity ${
                        isGenerating ? "opacity-60" : "opacity-100"
                      }`}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={!generatedImage || isGenerating}
                    onClick={handleCopyImage}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Image
                  </button>
                  <button
                    type="button"
                    disabled={!generatedImage || isGenerating}
                    onClick={handleDownloadImage}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save PNG
                  </button>
                  {canShareImageFile && (
                    <button
                      type="button"
                      disabled={!generatedImage || isGenerating}
                      onClick={handleNativeShareImage}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share Image
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] p-4 min-h-[240px] max-h-[380px] overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--foreground)] select-all">
                    {formattedText}
                  </pre>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={!formattedText}
                    onClick={handleCopyText}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Text
                  </button>
                  <button
                    type="button"
                    disabled={!formattedText}
                    onClick={handleNativeShareText}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share Text
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
