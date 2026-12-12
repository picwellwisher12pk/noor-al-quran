"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/common/Modal";
import { Verse } from "@/types/quran";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { useAudio } from "@/context/AudioContext";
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
  copyVerseImageToClipboard,
  DirectShareTarget,
  openDirectAppShare,
  saveVerseImageFile,
  shareVerseImageNatively,
  shareVerseTextNatively,
} from "@/services/verseShareService";
import {
  Image as ImageIcon,
  FileText,
  Share2,
  Copy,
  Download,
  Check,
  AlertCircle,
  Loader2,
  Smartphone,
  Monitor,
  Square,
  MessageCircle,
  Send,
  Mail,
} from "lucide-react";

interface ShareVerseModalProps {
  isOpen: boolean;
  onClose: () => void;
  verse: Verse | null;
  chapterName: string;
  chapterArabic?: string;
}

type ShareMode = "image" | "text";

const SHARE_PREFS_STORAGE_KEY = "naq_share_modal_prefs_v1";

interface PersistedSharePrefs {
  mode?: ShareMode;
  includeTextWithImage?: boolean;
  aspectRatioId?: ShareAspectRatioId;
  themeId?: ShareCardThemeId;
  contentOptions?: Partial<VerseShareContentOptions>;
}

function loadPersistedSharePrefs(): PersistedSharePrefs {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SHARE_PREFS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function savePersistedSharePrefs(prefs: PersistedSharePrefs): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SHARE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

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
  const { language, isUrdu } = useLanguage();
  const { resolvedMode } = useTheme();
  const {
    isPlaying,
    isPlayingTranslation,
    togglePlayPause,
    toggleTranslationPlayPause,
  } = useAudio();
  const isMobile = useIsMobile();

  // Pause active verse/translation playback when opening the Share Studio
  useEffect(() => {
    if (isPlaying) {
      togglePlayPause();
    }
    if (isPlayingTranslation) {
      toggleTranslationPlayPause();
    }
    // Only pause on modal mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const translations = useMemo(
    () => extractVerseTranslations(verse, prefs.selectedUrduTranslationId),
    [verse, prefs.selectedUrduTranslationId]
  );

  const initialSaved = useMemo(() => loadPersistedSharePrefs(), []);

  const [mode, setMode] = useState<ShareMode>(() =>
    initialSaved.mode === "text" || initialSaved.mode === "image" ? initialSaved.mode : "image"
  );
  const [includeTextWithImage, setIncludeTextWithImage] = useState<boolean>(() =>
    typeof initialSaved.includeTextWithImage === "boolean"
      ? initialSaved.includeTextWithImage
      : false
  );
  // Portrait (4:5) previews crisply on phones without tiny 9:16 letterboxing, while Story (9:16) is 1 tap away
  const [aspectRatioId, setAspectRatioId] = useState<ShareAspectRatioId>(() => {
    const saved = initialSaved.aspectRatioId;
    if (saved && SHARE_ASPECT_RATIOS.some((r) => r.id === saved)) return saved;
    return isMobile ? "portrait" : "square";
  });
  const [themeId, setThemeId] = useState<ShareCardThemeId>(() => {
    const saved = initialSaved.themeId;
    if (saved && SHARE_CARD_THEMES.some((t) => t.id === saved)) return saved;
    return resolvedMode === "light" ? "emerald-light" : "midnight-dark";
  });
  const [contentOptions, setContentOptions] = useState<VerseShareContentOptions>(() => {
    const savedContent = initialSaved.contentOptions;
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
      includeArabic:
        typeof savedContent?.includeArabic === "boolean" ? savedContent.includeArabic : true,
      includeEnglish:
        typeof savedContent?.includeEnglish === "boolean"
          ? savedContent.includeEnglish
          : preferEnglish || (!preferUrdu && hasEnglish && language !== "urdu"),
      includeUrdu:
        typeof savedContent?.includeUrdu === "boolean"
          ? savedContent.includeUrdu
          : preferUrdu || (!preferEnglish && hasUrdu && language === "urdu"),
      includeReference:
        typeof savedContent?.includeReference === "boolean" ? savedContent.includeReference : true,
      includeWatermark:
        typeof savedContent?.includeWatermark === "boolean" ? savedContent.includeWatermark : true,
      arabicScript:
        savedContent?.arabicScript === "indopak" || savedContent?.arabicScript === "uthmani"
          ? savedContent.arabicScript
          : prefs.quranScript || "uthmani",
    };
  });

  // Persist share studio settings across sessions on both desktop and mobile
  useEffect(() => {
    savePersistedSharePrefs({
      mode,
      includeTextWithImage,
      aspectRatioId,
      themeId,
      contentOptions,
    });
  }, [mode, includeTextWithImage, aspectRatioId, themeId, contentOptions]);

  const [renderState, setRenderState] = useState<{
    key: string;
    image: GeneratedVerseImage | null;
    error: string | null;
  }>({ key: "", image: null, error: null });

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyAction, setBusyAction] = useState<"save" | "copy" | "share" | null>(null);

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

  const isGenerating = mode === "image" && renderState.key !== currentRenderKey;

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
      if (!nextValue && activeContentCount <= 1) {
        return prev;
      }
      return { ...prev, [key]: nextValue };
    });
  };

  const showTempFeedback = (ok: boolean, text: string) => {
    if (!text) return;
    setFeedback({ ok, text });
    setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  };

  const shareTitle = `Surah ${chapterName} (${verse.verse_key})`;
  const getFileName = () => {
    const safeKey = verse.verse_key.replace(":", "-");
    return `noor-ul-quran-${safeKey}-${aspectRatioId}.png`;
  };

  const handleCopyText = async () => {
    if (!formattedText) return;
    setBusyAction("copy");
    try {
      const ok = await safeCopyToClipboard(formattedText);
      showTempFeedback(
        ok,
        ok ? (isUrdu ? "متن کاپی ہو گیا" : "Text copied to clipboard") : "Could not copy text"
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleNativeShareText = async () => {
    if (!formattedText) return;
    setBusyAction("share");
    try {
      const res = await shareVerseTextNatively(shareTitle, formattedText);
      if (!res.cancelled && res.message) {
        showTempFeedback(res.ok, res.message);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadImage = async () => {
    if (!generatedImage) return;
    setBusyAction("save");
    try {
      const res = await saveVerseImageFile(generatedImage, getFileName());
      showTempFeedback(res.ok, res.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyImage = async () => {
    if (!generatedImage) return;
    setBusyAction("copy");
    try {
      const res = await copyVerseImageToClipboard(generatedImage, getFileName());
      showTempFeedback(res.ok, res.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleNativeShareImage = async () => {
    if (!generatedImage) return;
    if (isPlaying) togglePlayPause();
    if (isPlayingTranslation) toggleTranslationPlayPause();
    setBusyAction("share");
    try {
      const caption = includeTextWithImage ? formattedText || shareTitle : "";
      const res = await shareVerseImageNatively(
        generatedImage,
        getFileName(),
        shareTitle,
        caption
      );
      if (!res.cancelled && res.message) {
        showTempFeedback(res.ok, res.message);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDirectApp = async (target: DirectShareTarget) => {
    if (!formattedText) return;
    await openDirectAppShare(target, formattedText, shareTitle);
  };

  const activePreset =
    SHARE_ASPECT_RATIOS.find((r) => r.id === aspectRatioId) || SHARE_ASPECT_RATIOS[1];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="3xl"
      title={
        <div className="flex items-center justify-between gap-2 pr-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--primary)]/15 text-[var(--primary)] shrink-0">
              <Share2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-[var(--foreground)] leading-tight truncate">
                {isUrdu ? "آیت شیئر اسٹوڈیو" : "Share Verse"}
              </div>
              <div className="text-[11px] sm:text-xs text-[var(--muted-foreground)] font-normal truncate">
                Surah {chapterName} • Ayah {verse.verse_key}
              </div>
            </div>
          </div>

          {/* Compact Mode Switcher right in Header so Mobile gets immediate Preview */}
          <div className="inline-flex rounded-xl p-0.5 bg-[var(--surface-sunken)] border border-[var(--card-border)] shrink-0">
            <button
              type="button"
              onClick={() => setMode("image")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                mode === "image"
                  ? "bg-[var(--primary)] text-white shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{isUrdu ? "تصویر" : "Image"}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("text")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                mode === "text"
                  ? "bg-[var(--primary)] text-white shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isUrdu ? "متن" : "Text"}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Honest Status / Feedback Banner */}
        {feedback && (
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border animate-in fade-in ${
              feedback.ok
                ? "text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 border-emerald-500/30"
                : "text-amber-800 dark:text-amber-300 bg-amber-500/12 border-amber-500/35"
            }`}
          >
            {feedback.ok ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Mobile-First Grid: Preview & Primary Actions FIRST on mobile (order-1), Right column on desktop (md:order-2) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Preview & Actions Column (Top on Mobile, Right on Desktop) */}
          <div className="order-1 md:order-2 md:col-span-7 flex flex-col gap-3">
            {mode === "image" ? (
              <>
                {/* Live Card Preview Box */}
                <div className="relative rounded-2xl border border-[var(--card-border)] bg-[var(--surface-sunken)] p-2.5 sm:p-3 flex items-center justify-center min-h-[190px] sm:min-h-[260px] max-h-[250px] sm:max-h-[400px] overflow-hidden">
                  {isGenerating && !generatedImage && (
                    <div className="flex flex-col items-center gap-2 text-xs text-[var(--muted-foreground)]">
                      <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
                      <span>{isUrdu ? "کارڈ تیار ہو رہا ہے..." : "Rendering card..."}</span>
                    </div>
                  )}
                  {generationError && (
                    <div className="text-xs text-[var(--destructive)] text-center px-4">
                      {generationError}
                    </div>
                  )}
                  {generatedImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={generatedImage.dataUrl}
                      alt={`Surah ${chapterName} ${verse.verse_key}`}
                      className={`max-h-[225px] sm:max-h-[370px] max-w-full w-auto h-auto rounded-xl shadow-lg object-contain transition-opacity ${
                        isGenerating ? "opacity-60" : "opacity-100"
                      }`}
                    />
                  )}
                  {generatedImage && (
                    <span className="absolute bottom-2 right-2.5 px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-mono backdrop-blur-xs">
                      {generatedImage.width}×{generatedImage.height}
                    </span>
                  )}
                </div>

                {/* Image Share Payload Option: Image Only vs Image + Text */}
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] px-3 py-2">
                  <span className="text-[11px] font-semibold text-[var(--muted-foreground)]">
                    {isUrdu ? "شیئر میں شامل کریں:" : "Include when sharing:"}
                  </span>
                  <div className="inline-flex rounded-lg bg-[var(--surface-card)] p-0.5 border border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setIncludeTextWithImage(false)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                        !includeTextWithImage
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {isUrdu ? "صرف تصویر" : "Image only"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIncludeTextWithImage(true)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                        includeTextWithImage
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {isUrdu ? "تصویر + متن" : "Image + Text"}
                    </button>
                  </div>
                </div>

                {/* Primary Image Actions — Full-width 3-button thumb bar on mobile */}
                <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center sm:justify-end gap-2">
                  <button
                    type="button"
                    disabled={!generatedImage || isGenerating || busyAction !== null}
                    onClick={handleNativeShareImage}
                    className="col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 transition-all active:scale-95 cursor-pointer shadow-sm sm:order-3"
                  >
                    {busyAction === "share" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isUrdu ? "تصویر شیئر کریں" : "Share Image"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!generatedImage || isGenerating || busyAction !== null}
                    onClick={handleDownloadImage}
                    className="col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50 transition-all active:scale-95 cursor-pointer sm:order-2"
                  >
                    {busyAction === "save" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{isUrdu ? "محفوظ کریں" : "Save PNG"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!generatedImage || isGenerating || busyAction !== null}
                    onClick={handleCopyImage}
                    className="col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50 transition-all active:scale-95 cursor-pointer sm:order-1"
                  >
                    {busyAction === "copy" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{isUrdu ? "کاپی" : "Copy"}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--surface-raised)] p-3.5 sm:p-4 min-h-[180px] max-h-[260px] sm:max-h-[360px] overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-[var(--foreground)] select-text">
                    {formattedText}
                  </pre>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center sm:justify-end gap-2">
                  <button
                    type="button"
                    disabled={!formattedText || busyAction !== null}
                    onClick={handleCopyText}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50 transition-all active:scale-95 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{isUrdu ? "متن کاپی کریں" : "Copy Text"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!formattedText || busyAction !== null}
                    onClick={handleNativeShareText}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 transition-all active:scale-95 cursor-pointer shadow-sm"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{isUrdu ? "ایپس میں شیئر کریں" : "Share to Apps"}</span>
                  </button>
                </div>
              </>
            )}

            {/* Direct App Targets (Text Mode only — URLs can only share text) */}
            {mode === "text" && (
              <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] px-3 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-[var(--muted-foreground)]">
                  {isUrdu ? "براہِ راست بھیجیں:" : "Send text via:"}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleDirectApp("whatsapp")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectApp("telegram")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/12 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-500/25 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Telegram</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectApp("x")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] text-[var(--foreground)] border border-[var(--border-subtle)] text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <span>𝕏</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectApp("email")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] text-[var(--foreground)] border border-[var(--border-subtle)] text-[11px] font-semibold transition-colors cursor-pointer"
                    aria-label="Share via Email"
                  >
                    <Mail className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Customization Controls Column (Below preview on Mobile, Left column on Desktop) */}
          <div className="order-2 md:order-1 md:col-span-5 space-y-3">
            {/* Image Theme & Aspect Ratio first when in Image Mode */}
            {mode === "image" && (
              <>
                {/* Card Theme Swatches */}
                <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] p-3 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                    {isUrdu ? "کارڈ کا انداز" : "Card Theme"}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SHARE_CARD_THEMES.map((t) => {
                      const active = t.id === themeId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemeId(t.id)}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? "border-emerald-500 bg-emerald-500/12 text-[var(--foreground)] ring-1 ring-emerald-500/40"
                              : "border-[var(--card-border)] bg-[var(--surface-card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${t.bgTop}, ${t.accentColor})`,
                            }}
                          />
                          <span className="text-xs font-semibold truncate">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Aspect Ratio Pills (Horizontal swipe on mobile, 2-col grid on desktop) */}
                <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                      {isUrdu ? "سائز اور تناسب" : "Card Size"}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--muted-foreground)]">
                      {activePreset.width}×{activePreset.height}
                    </span>
                  </div>
                  <div className="flex md:grid md:grid-cols-2 gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {SHARE_ASPECT_RATIOS.map((preset) => {
                      const active = preset.id === aspectRatioId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAspectRatioId(preset.id)}
                          className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-left transition-all shrink-0 cursor-pointer ${
                            active
                              ? "border-emerald-500 bg-emerald-500/12 text-[var(--foreground)] ring-1 ring-emerald-500/40"
                              : "border-[var(--card-border)] bg-[var(--surface-card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                          }`}
                        >
                          {preset.deviceHint === "mobile" ? (
                            <Smartphone className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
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
              </>
            )}

            {/* Compact Content Chip Selector */}
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] p-3 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                {isUrdu ? "شامل مواد" : "Include in Share"}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    key: "includeArabic" as const,
                    label: isUrdu ? "عربی آیت" : "Arabic",
                    active: contentOptions.includeArabic,
                    enabled: true,
                  },
                  {
                    key: "includeUrdu" as const,
                    label: isUrdu ? "اردو ترجمہ" : "Urdu",
                    active: contentOptions.includeUrdu && Boolean(translations.urduText),
                    enabled: Boolean(translations.urduText),
                  },
                  {
                    key: "includeEnglish" as const,
                    label: isUrdu ? "انگریزی ترجمہ" : "English",
                    active: contentOptions.includeEnglish && Boolean(translations.englishText),
                    enabled: Boolean(translations.englishText),
                  },
                ].map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    disabled={!chip.enabled}
                    onClick={() => toggleOption(chip.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      chip.active
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-[var(--surface-card)] text-[var(--foreground)] border-[var(--border-subtle)] hover:border-emerald-500/40"
                    }`}
                  >
                    {chip.active && <Check className="w-3.5 h-3.5" />}
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>

              {verse.text_indopak && contentOptions.includeArabic && (
                <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[var(--muted-foreground)]">
                  <span>{isUrdu ? "رسم الخط:" : "Arabic Script:"}</span>
                  <div className="inline-flex rounded-lg border border-[var(--card-border)] bg-[var(--surface-card)] overflow-hidden p-0.5">
                    {(["uthmani", "indopak"] as const).map((script) => (
                      <button
                        key={script}
                        type="button"
                        onClick={() =>
                          setContentOptions((p) => ({ ...p, arabicScript: script }))
                        }
                        className={`px-2.5 py-1 rounded-md text-[11px] capitalize cursor-pointer transition-colors ${
                          contentOptions.arabicScript === script
                            ? "bg-emerald-600 text-white font-semibold"
                            : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                        }`}
                      >
                        {script === "indopak" ? "Indo-Pak" : "Uthmani"}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-[var(--foreground)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={contentOptions.includeReference}
                    onChange={(e) =>
                      setContentOptions((p) => ({ ...p, includeReference: e.target.checked }))
                    }
                    className="h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                  />
                  <span>{isUrdu ? "حوالہ" : "Surah & Ayah"}</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[var(--foreground)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={contentOptions.includeWatermark}
                    onChange={(e) =>
                      setContentOptions((p) => ({ ...p, includeWatermark: e.target.checked }))
                    }
                    className="h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                  />
                  <span>{isUrdu ? "ایپ کا نام" : "App Credit"}</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
