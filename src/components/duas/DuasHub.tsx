"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  Heart,
  Copy,
  Check,
  Sparkles,
  BookHeart,
  Repeat,
  Eye,
  EyeOff,
  Play,
  Square,
  Loader2,
} from "lucide-react";
import { DUA_CATEGORIES, MASNOON_DUAS } from "@/data/masnoonDuas";
import { DuaCategory, MasnoonDua } from "@/types/duas";
import { useLanguage } from "@/context/LanguageContext";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import { useAudio } from "@/context/AudioContext";
import { fetchVerseAudioUrl } from "@/services/quranApi";
import { loadFavoriteDuaIds, saveFavoriteDuaIds } from "@/services/tasbeehStorage";

export function DuasHub() {
  const { isUrdu, isEnglish, isBilingual } = useLanguage();
  const { prefs } = useReadingPreferences();
  const { currentReciter, playbackRate } = useAudio();
  const showEnglish = prefs.showTranslation && (isEnglish || isBilingual);
  const showUrdu = prefs.showUrduTranslation && (isUrdu || isBilingual);
  const effectiveShowUrdu = showUrdu || (!showEnglish && isUrdu);
  const effectiveShowEnglish = showEnglish || (!showUrdu && !isUrdu);
  const [selectedCategory, setSelectedCategory] = useState<DuaCategory | "all" | "favorites">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [showTransliteration, setShowTransliteration] = useState(prefs.showTransliteration);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopDuaAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors
      }
    }
    setPlayingId(null);
    setLoadingAudioId(null);
  };

  useEffect(() => {
    return () => stopDuaAudio();
  }, []);

  const speakArabicDua = (dua: MasnoonDua) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setAudioNotice(
        isUrdu
          ? "اس ڈیوائس پر عربی آڈیو تلفظ دستیاب نہیں ہے۔"
          : "Arabic speech pronunciation is not supported on this device."
      );
      setPlayingId(null);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(dua.arabic);
      utter.lang = "ar-SA";
      utter.rate = 0.82;
      const voices = window.speechSynthesis.getVoices();
      const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
      if (arVoice) utter.voice = arVoice;

      utter.onend = () => setPlayingId((curr) => (curr === dua.id ? null : curr));
      utter.onerror = () => setPlayingId((curr) => (curr === dua.id ? null : curr));

      setPlayingId(dua.id);
      window.speechSynthesis.speak(utter);
    } catch {
      setPlayingId(null);
    }
  };

  const handleTogglePlay = async (dua: MasnoonDua) => {
    setAudioNotice(null);
    if (playingId === dua.id || loadingAudioId === dua.id) {
      stopDuaAudio();
      return;
    }

    stopDuaAudio();

    const playAudioUrl = async (url: string): Promise<boolean> => {
      const audio = new Audio(url);
      audio.playbackRate = playbackRate || 1;
      audioRef.current = audio;
      audio.onended = () => {
        setPlayingId((curr) => (curr === dua.id ? null : curr));
        audioRef.current = null;
      };
      audio.onerror = () => {
        setPlayingId(null);
        audioRef.current = null;
        speakArabicDua(dua);
      };
      await audio.play();
      setLoadingAudioId(null);
      setPlayingId(dua.id);
      return true;
    };

    // 1. Quranic dua: play verified Qari recitation
    if (dua.verseKey) {
      setLoadingAudioId(dua.id);
      try {
        const url = await fetchVerseAudioUrl(currentReciter?.id || 7, dua.verseKey);
        if (url) {
          await playAudioUrl(url);
          return;
        }
      } catch {
        // Fall through to audioUrl / offline TTS
      } finally {
        setLoadingAudioId((curr) => (curr === dua.id ? null : curr));
      }
    }

    // 2. Sunnah/Hadith dua: play verified human Hisn al-Muslim recording
    if (dua.audioUrl) {
      setLoadingAudioId(dua.id);
      try {
        await playAudioUrl(dua.audioUrl);
        return;
      } catch {
        // Fall through to offline TTS voice aid
      } finally {
        setLoadingAudioId((curr) => (curr === dua.id ? null : curr));
      }
    }

    // 3. Offline / unavailable fallback: TTS Voice Aid
    setAudioNotice(
      isUrdu
        ? "آف لائن / ریکارڈنگ دستیاب نہ ہونے کی وجہ سے وائس ایڈ (TTS) چلائی جا رہی ہے۔"
        : "Using offline Voice Aid (TTS) as recording is unavailable."
    );
    speakArabicDua(dua);
  };

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setFavoriteIds(loadFavoriteDuaIds());
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveFavoriteDuaIds(next);
      return next;
    });
  };

  const handleCopy = async (dua: MasnoonDua) => {
    const text = `${dua.titleEn}\n\n${dua.arabic}\n\n${dua.translationEn}\n${dua.translationUr}\n(${dua.reference})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(dua.id);
      setTimeout(() => setCopiedId((curr) => (curr === dua.id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  const filteredDuas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MASNOON_DUAS.filter((dua) => {
      if (selectedCategory === "favorites" && !favoriteIds.includes(dua.id)) {
        return false;
      }
      if (selectedCategory !== "all" && selectedCategory !== "favorites" && dua.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        dua.titleEn.toLowerCase().includes(q) ||
        dua.titleUr.includes(q) ||
        dua.arabic.includes(q) ||
        dua.transliteration.toLowerCase().includes(q) ||
        dua.translationEn.toLowerCase().includes(q) ||
        dua.translationUr.includes(q) ||
        dua.reference.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery, favoriteIds]);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 pb-28 space-y-6 text-[var(--foreground)]">
      {/* Header Banner + Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[var(--primary)]/15 border border-[var(--primary)]/30 text-[var(--primary)] flex items-center justify-center shrink-0">
            <BookHeart className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                {isUrdu ? "مسنون دعائیں" : "Masnoon Duain"}
              </h1>
              <span className="font-arabic text-base text-[var(--primary)] font-semibold" dir="rtl">
                أدعية مأثورة
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] mt-0.5">
              {isUrdu
                ? "قرآن و سنت کی مستند دعائیں مع ترجمہ و حوالہ"
                : "Authentic supplications from the Quran and Sunnah with translations and references."}
            </p>
          </div>
        </div>

        {/* Quick Switcher Pill */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-subtle)] self-start sm:self-center">
          <span className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs font-semibold shadow-xs">
            {isUrdu ? "دعائیں" : "Duain"}
          </span>
          <Link
            href="/tasbeeh"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-card)] transition-colors flex items-center gap-1.5"
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>{isUrdu ? "تسبیح" : "Tasbeeh"}</span>
          </Link>
        </div>
      </div>

      {/* Search & Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[var(--muted-foreground)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isUrdu
                ? "دعا تلاش کریں (عنوان، عربی، اردو یا حوالہ)..."
                : "Search duas by title, Arabic, translation, or reference..."
            }
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowTransliteration((v) => !v)}
          className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--foreground)] flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          {showTransliteration ? <Eye className="h-4 w-4 text-[var(--primary)]" /> : <EyeOff className="h-4 w-4 text-[var(--muted-foreground)]" />}
          <span>{isUrdu ? "تلفظ" : "Transliteration"}</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {DUA_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          const count =
            cat.id === "all"
              ? MASNOON_DUAS.length
              : cat.id === "favorites"
              ? favoriteIds.length
              : MASNOON_DUAS.filter((d) => d.category === cat.id).length;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? "bg-[var(--primary)] text-white border-[var(--primary)] shadow-xs"
                  : "bg-[var(--surface-raised)] text-[var(--muted-foreground)] border-[var(--border-subtle)] hover:text-[var(--foreground)] hover:border-[var(--primary)]/40"
              }`}
            >
              <span>{isUrdu ? cat.labelUr : cat.labelEn}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  isActive ? "bg-white/20 text-white" : "bg-[var(--surface-sunken)] text-[var(--muted-foreground)]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Duas List */}
      {audioNotice && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium">
          {audioNotice}
        </div>
      )}
      {filteredDuas.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-center space-y-2">
          <Sparkles className="h-7 w-7 text-[var(--muted-foreground)] mx-auto opacity-60" />
          <p className="text-sm font-semibold text-[var(--foreground)]">
            {selectedCategory === "favorites"
              ? isUrdu
                ? "ابھی تک کوئی دعا پسندیدہ میں شامل نہیں کی گئی۔"
                : "No favorite duas yet."
              : isUrdu
              ? "آپ کی تلاش کے مطابق کوئی دعا نہیں ملی۔"
              : "No supplications matched your search."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredDuas.map((dua) => {
            const isFav = favoriteIds.includes(dua.id);
            const isCopied = copiedId === dua.id;

            return (
              <article
                key={dua.id}
                className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-4 space-y-3 shadow-xs hover:border-[var(--primary)]/35 transition-colors"
              >
                {/* Card Top Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    {effectiveShowEnglish && (
                      <h2 className="text-sm font-bold text-[var(--foreground)]">
                        {dua.titleEn}
                      </h2>
                    )}
                    {effectiveShowUrdu && (
                      <p className="font-urdu text-sm font-semibold text-[var(--primary)]" dir="rtl">
                        {dua.titleUr}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {dua.recommendedCount && dua.recommendedCount > 1 && (
                      <span className="px-2 py-0.5 rounded-full bg-[var(--primary)]/12 border border-[var(--primary)]/25 text-[var(--primary)] text-[11px] font-bold font-mono">
                        {dua.recommendedCount}x
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTogglePlay(dua)}
                      aria-label={playingId === dua.id ? "Stop recitation" : "Listen to supplication"}
                      title={
                        playingId === dua.id
                          ? isUrdu
                            ? "بند کریں"
                            : "Stop"
                          : isUrdu
                          ? "سنیں (تلفظ)"
                          : "Listen (Pronunciation)"
                      }
                      className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                        playingId === dua.id || loadingAudioId === dua.id
                          ? "bg-[var(--primary)] border-[var(--primary)] text-white"
                          : "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--primary)] hover:border-[var(--primary)]/50"
                      }`}
                    >
                      {loadingAudioId === dua.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : playingId === dua.id ? (
                        <Square className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 ml-0.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(dua.id)}
                      aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
                      className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                        isFav
                          ? "bg-rose-500/12 border-rose-500/30 text-rose-500"
                          : "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-rose-500"
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? "fill-rose-500" : ""}`} />
                    </button>
                  </div>
                </div>

                {/* Arabic Supplication */}
                <div
                  className="p-3.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]"
                  dir="rtl"
                >
                  <p className="font-arabic text-xl sm:text-2xl leading-[2.0] text-[var(--foreground)] text-right">
                    {dua.arabic}
                  </p>
                </div>

                {/* Transliteration */}
                {showTransliteration && (
                  <p className="text-xs italic text-[var(--muted-foreground)] leading-relaxed">
                    {dua.transliteration}
                  </p>
                )}

                {/* Translations */}
                <div className="space-y-2 text-sm">
                  {effectiveShowEnglish && (
                    <p className="text-[var(--translation-color)] leading-relaxed">
                      {dua.translationEn}
                    </p>
                  )}
                  {effectiveShowUrdu && (
                    <p className="font-urdu text-[var(--urdu-color)] leading-loose text-right" dir="rtl">
                      {dua.translationUr}
                    </p>
                  )}
                </div>

                {/* Virtue note if present */}
                {(dua.virtueEn || dua.virtueUr) && (
                  <div className="px-3 py-2 rounded-xl bg-[var(--primary)]/8 border border-[var(--primary)]/20 text-xs text-[var(--muted-foreground)] space-y-1">
                    {effectiveShowEnglish && dua.virtueEn && <p>{dua.virtueEn}</p>}
                    {effectiveShowUrdu && dua.virtueUr && (
                      <p className="font-urdu text-right" dir="rtl">
                        {dua.virtueUr}
                      </p>
                    )}
                  </div>
                )}

                {/* Card Footer: Reference & Actions */}
                <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
                  <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[var(--surface-sunken)] text-[var(--muted-foreground)]">
                    {dua.reference}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(dua)}
                      className="px-3 py-1.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--foreground)] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span>{isUrdu ? "کاپی ہو گیا" : "Copied"}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                          <span>{isUrdu ? "کاپی" : "Copy"}</span>
                        </>
                      )}
                    </button>

                    <Link
                      href={`/tasbeeh?dua=${encodeURIComponent(dua.id)}`}
                      className="px-3 py-1.5 rounded-xl bg-[var(--primary)]/12 hover:bg-[var(--primary)]/20 border border-[var(--primary)]/30 text-xs font-semibold text-[var(--primary)] flex items-center gap-1.5 transition-colors"
                    >
                      <Repeat className="h-3.5 w-3.5" />
                      <span>{isUrdu ? "تسبیح میں گنیں" : "Count in Tasbeeh"}</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
