"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  GitFork,
  Languages,
  Search,
  Volume2,
  X,
  Sparkles,
  ExternalLink,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type {
  DictionaryLetter,
  DictionaryRoot,
  DictionaryWord,
} from "@/types/dictionary";

type DictionaryTab = "words" | "roots" | "letters";
type PosFilter = "all" | "ism" | "fil" | "harf";

const PAGE_SIZE = 48;

function stripArabicDiacritics(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[ٱأإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim();
}

export function QuranDictionaryBrowser() {
  const [activeTab, setActiveTab] = useState<DictionaryTab>("words");
  const [searchQuery, setSearchQuery] = useState("");
  const [posFilter, setPosFilter] = useState<PosFilter>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [letters, setLetters] = useState<DictionaryLetter[]>([]);
  const [words, setWords] = useState<DictionaryWord[]>([]);
  const [roots, setRoots] = useState<DictionaryRoot[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedRoot, setSelectedRoot] = useState<DictionaryRoot | null>(null);
  const [selectedLetter, setSelectedLetter] = useState<DictionaryLetter | null>(null);
  const [selectedWord, setSelectedWord] = useState<DictionaryWord | null>(null);
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadDictionaries() {
      setLoading(true);
      setError(null);
      try {
        const [lettersRes, wordsRes, rootsRes] = await Promise.all([
          fetch("/data/dictionary/letters.json"),
          fetch("/data/dictionary/words.json"),
          fetch("/data/dictionary/roots.json"),
        ]);

        if (!lettersRes.ok || !wordsRes.ok || !rootsRes.ok) {
          throw new Error("Dictionary datasets not found. Run the dictionary builder script first.");
        }

        const [lettersData, wordsData, rootsData] = await Promise.all([
          lettersRes.json(),
          wordsRes.json(),
          rootsRes.json(),
        ]);

        if (!cancelled) {
          setLetters(lettersData.letters || []);
          setWords(wordsData.words || []);
          setRoots(rootsData.roots || []);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || "Failed to load Quranic dictionary data.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDictionaries();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeTab, searchQuery, posFilter]);

  const rootLookupMap = useMemo(() => {
    const map = new Map<string, DictionaryRoot>();
    for (const r of roots) {
      map.set(r.root, r);
    }
    return map;
  }, [roots]);

  const playAudio = (url?: string) => {
    if (!url) return;
    try {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingAudioUrl(url);
      audio.onended = () => setPlayingAudioUrl(null);
      audio.onerror = () => setPlayingAudioUrl(null);
      audio.play().catch(() => setPlayingAudioUrl(null));
    } catch {
      setPlayingAudioUrl(null);
    }
  };

  const openRootByKey = (rootKey: string) => {
    const found = rootLookupMap.get(rootKey);
    if (found) setSelectedRoot(found);
  };

  const normalizedQuery = stripArabicDiacritics(searchQuery.toLowerCase());

  const filteredWords = useMemo(() => {
    return words.filter((w) => {
      if (posFilter !== "all" && w.posCategory !== posFilter) return false;
      if (!normalizedQuery) return true;
      return (
        w.bareText.includes(normalizedQuery) ||
        w.textUthmani.includes(searchQuery.trim()) ||
        stripArabicDiacritics(w.root).includes(normalizedQuery) ||
        w.translationEn.toLowerCase().includes(normalizedQuery) ||
        w.transliteration.toLowerCase().includes(normalizedQuery) ||
        w.additionalMeanings.some((m) => m.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [words, posFilter, normalizedQuery, searchQuery]);

  const filteredRoots = useMemo(() => {
    if (!normalizedQuery) return roots;
    return roots.filter(
      (r) =>
        r.bareRoot.includes(normalizedQuery) ||
        r.root.includes(searchQuery.trim()) ||
        r.coreMeanings.some((m) => m.toLowerCase().includes(normalizedQuery)) ||
        r.derivedWords.some(
          (dw) =>
            dw.translationEn.toLowerCase().includes(normalizedQuery) ||
            stripArabicDiacritics(dw.lemma).includes(normalizedQuery)
        )
    );
  }, [roots, normalizedQuery, searchQuery]);

  const filteredLetters = useMemo(() => {
    if (!normalizedQuery) return letters;
    return letters.filter(
      (l) =>
        l.letter.includes(searchQuery.trim()) ||
        l.name.toLowerCase().includes(normalizedQuery) ||
        l.transliteration.toLowerCase().includes(normalizedQuery) ||
        l.makhrajEnglish.toLowerCase().includes(normalizedQuery)
    );
  }, [letters, normalizedQuery, searchQuery]);

  const visibleWords = filteredWords.slice(0, visibleCount);
  const visibleRoots = filteredRoots.slice(0, visibleCount);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-6">
      {/* Header */}
      <div className="p-5 sm:p-7 rounded-3xl bg-gradient-to-br from-emerald-600/15 via-teal-600/5 to-transparent border border-emerald-500/25 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Complete Quranic Linguistic Reference</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--foreground)]">
              Quranic Dictionary &amp; Root Explorer
            </h1>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] mt-1 max-w-2xl">
              Explore every word in the Noble Quran, trace its triliteral root and all derived words, and study all 28 Arabic letters with exact Quran-wide frequencies.
            </p>
          </div>
          {!loading && !error && (
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="px-3 py-1.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                {words.length.toLocaleString()} Words
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                {roots.length.toLocaleString()} Roots
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                {letters.length} Letters
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs + Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="p-1 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] flex items-center gap-1 self-start">
          <button
            type="button"
            onClick={() => setActiveTab("words")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "words"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Words</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("roots")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "roots"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
            }`}
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Roots &amp; Derivatives</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("letters")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "letters"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>Letters (28)</span>
          </button>
        </div>

        <div className="flex flex-1 max-w-xl items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--muted-foreground)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === "words"
                  ? "Search Arabic word, root, transliteration, or English meaning..."
                  : activeTab === "roots"
                  ? "Search Arabic root (e.g. رحم) or meaning (e.g. mercy)..."
                  : "Search letter name, sound, or Makhraj..."
              }
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* POS Filter for Words Tab */}
      {activeTab === "words" && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: "All Parts of Speech" },
              { id: "ism", label: "Nouns & Adjectives (اسم)" },
              { id: "fil", label: "Verbs (فعل)" },
              { id: "harf", label: "Particles (حرف)" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPosFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                posFilter === f.id
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                  : "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Loading / Error States */}
      {loading && (
        <div className="p-12 rounded-3xl bg-[var(--surface-raised)] border border-[var(--card-border)] flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
          <p className="text-sm font-medium text-[var(--muted-foreground)]">
            Loading Quranic dictionary datasets...
          </p>
        </div>
      )}

      {error && !loading && (
        <div className="p-8 rounded-3xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-sm">Unable to load dictionary data</p>
            <p className="text-xs opacity-90">{error}</p>
          </div>
        </div>
      )}

      {/* WORDS TAB */}
      {!loading && !error && activeTab === "words" && (
        <div className="space-y-4">
          <p className="text-xs text-[var(--muted-foreground)]">
            Showing {visibleWords.length.toLocaleString()} of {filteredWords.length.toLocaleString()} matching words
          </p>

          {filteredWords.length === 0 ? (
            <div className="p-10 rounded-3xl bg-[var(--surface-raised)] border border-[var(--card-border)] text-center text-sm text-[var(--muted-foreground)]">
              No words matched your search. Try searching without diacritics or by English meaning.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {visibleWords.map((word) => (
                <div
                  key={word.id}
                  className="p-4 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] hover:border-emerald-500/40 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-2xl font-arabic text-[var(--foreground)] leading-relaxed" dir="rtl">
                          {word.textUthmani}
                        </p>
                        {word.transliteration && (
                          <p className="text-xs text-[var(--muted-foreground)] italic">
                            {word.transliteration}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {word.audioUrl && (
                          <button
                            type="button"
                            onClick={() => playAudio(word.audioUrl)}
                            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                              playingAudioUrl === word.audioUrl
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-emerald-600 dark:hover:text-emerald-400"
                            }`}
                            aria-label={`Play pronunciation for ${word.transliteration || word.textUthmani}`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm font-bold text-[var(--foreground)]">
                      {word.translationEn || "—"}
                    </p>
                    {word.additionalMeanings.length > 0 && (
                      <p className="text-xs text-[var(--muted-foreground)] line-clamp-1">
                        Also: {word.additionalMeanings.join(" • ")}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] font-semibold text-[var(--foreground)]">
                        {word.posLabelEn}
                        {word.verbForm ? ` (${word.verbForm})` : ""}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold">
                        {word.frequency}×
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {word.inflections && word.inflections.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedWord(word)}
                          className="px-2 py-1 rounded-lg bg-[var(--surface-card)] hover:bg-[var(--hover-bg)] border border-[var(--border-subtle)] text-[var(--foreground)] font-semibold cursor-pointer transition-colors"
                          title="View tenses, subjects, and inflected forms"
                        >
                          Forms ({word.inflections.length})
                        </button>
                      )}
                      {word.root && (
                        <button
                          type="button"
                          onClick={() => openRootByKey(word.root)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-bold cursor-pointer transition-colors"
                          title="View root & all derived words"
                        >
                          <GitFork className="w-3 h-3" />
                          <span dir="rtl">{word.rootSpaced}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {visibleCount < filteredWords.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-2xl bg-[var(--surface-raised)] hover:bg-[var(--hover-bg)] border border-[var(--card-border)] text-xs font-bold text-[var(--foreground)] cursor-pointer transition-all"
              >
                Load More Words ({(filteredWords.length - visibleCount).toLocaleString()} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* ROOTS & DERIVATIVES TAB */}
      {!loading && !error && activeTab === "roots" && (
        <div className="space-y-4">
          <p className="text-xs text-[var(--muted-foreground)]">
            Showing {visibleRoots.length.toLocaleString()} of {filteredRoots.length.toLocaleString()} Quranic roots
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {visibleRoots.map((rootEntry) => (
              <button
                key={rootEntry.root}
                type="button"
                onClick={() => setSelectedRoot(rootEntry)}
                className="text-left p-4 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] hover:border-emerald-500/50 transition-all flex flex-col justify-between gap-3 cursor-pointer group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-2xl font-arabic font-bold text-emerald-600 dark:text-emerald-400"
                      dir="rtl"
                    >
                      {rootEntry.rootSpaced}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      {rootEntry.totalOccurrences.toLocaleString()}× in Quran
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[var(--foreground)] line-clamp-2">
                    {rootEntry.coreMeanings.join(" • ") || "Derived Quranic forms"}
                  </p>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span>{rootEntry.derivedCount} derived word forms</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 group-hover:underline">
                    Explore family →
                  </span>
                </div>
              </button>
            ))}
          </div>

          {visibleCount < filteredRoots.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-2xl bg-[var(--surface-raised)] hover:bg-[var(--hover-bg)] border border-[var(--card-border)] text-xs font-bold text-[var(--foreground)] cursor-pointer transition-all"
              >
                Load More Roots ({(filteredRoots.length - visibleCount).toLocaleString()} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* LETTERS TAB */}
      {!loading && !error && activeTab === "letters" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredLetters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedLetter(item)}
              className="text-left p-4 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] hover:border-emerald-500/50 transition-all flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-mono text-[var(--muted-foreground)]">
                    #{item.order}
                  </span>
                  <h3 className="text-base font-bold text-[var(--foreground)]">
                    {item.name} ({item.transliteration})
                  </h3>
                  <p className="text-xs text-[var(--muted-foreground)]">{item.makhrajEnglish}</p>
                </div>
                <span className="text-4xl font-arabic text-emerald-600 dark:text-emerald-400 leading-none">
                  {item.letter}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1 text-center py-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm font-arabic" dir="rtl">
                <div>
                  <div className="text-[10px] font-sans text-[var(--muted-foreground)]">Iso</div>
                  {item.forms.isolated}
                </div>
                <div>
                  <div className="text-[10px] font-sans text-[var(--muted-foreground)]">Init</div>
                  {item.forms.initial}
                </div>
                <div>
                  <div className="text-[10px] font-sans text-[var(--muted-foreground)]">Med</div>
                  {item.forms.medial}
                </div>
                <div>
                  <div className="text-[10px] font-sans text-[var(--muted-foreground)]">Fin</div>
                  {item.forms.final}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                <span className="font-semibold text-[var(--foreground)]">
                  {item.frequencyInQuran.toLocaleString()}× ({item.percentageOfQuran}%)
                </span>
                <span>{item.surahCount}/114 surahs</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* ROOT & DERIVED WORDS MODAL */}
      {selectedRoot && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelectedRoot(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] overflow-hidden rounded-3xl bg-[var(--background)] border border-[var(--card-border)] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <span
                    className="text-3xl font-arabic font-bold text-emerald-600 dark:text-emerald-400"
                    dir="rtl"
                  >
                    {selectedRoot.rootSpaced}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    {selectedRoot.totalOccurrences.toLocaleString()} total occurrences
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--muted-foreground)] mt-1">
                  Core meanings: {selectedRoot.coreMeanings.join(" • ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoot(null)}
                className="p-2 rounded-xl hover:bg-[var(--hover-bg)] text-[var(--muted-foreground)] cursor-pointer"
                aria-label="Close root modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                Derived Words in the Quran ({selectedRoot.derivedCount})
              </p>

              <div className="space-y-2.5">
                {selectedRoot.derivedWords.map((dw) => (
                  <div
                    key={dw.id}
                    className="p-3.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-arabic text-[var(--foreground)]" dir="rtl">
                        {dw.textUthmani}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[var(--foreground)]">
                          {dw.translationEn || "—"}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {dw.transliteration} • {dw.posLabelEn}
                          {dw.verbForm ? ` (Form ${dw.verbForm})` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                        {dw.frequency}×
                      </span>
                      {dw.sampleVerses[0] && (
                        <Link
                          href={`/surah/${dw.sampleVerses[0].split(":")[0]}?ayah=${dw.sampleVerses[0].split(":")[1]}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-bold"
                        >
                          <span>{dw.sampleVerses[0]}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                      {dw.audioUrl && (
                        <button
                          type="button"
                          onClick={() => playAudio(dw.audioUrl)}
                          className="p-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-emerald-600 cursor-pointer"
                          aria-label="Play audio"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LETTER DETAIL MODAL */}
      {selectedLetter && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelectedLetter(null)}
        >
          <div
            className="w-full max-w-xl rounded-3xl bg-[var(--background)] border border-[var(--card-border)] shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="text-5xl font-arabic text-emerald-600 dark:text-emerald-400">
                  {selectedLetter.letter}
                </span>
                <div>
                  <h2 className="text-xl font-black text-[var(--foreground)]">
                    {selectedLetter.name} ({selectedLetter.nameArabic})
                  </h2>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {selectedLetter.makhrajEnglish} • {selectedLetter.frequencyInQuran.toLocaleString()} occurrences ({selectedLetter.percentageOfQuran}%)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLetter(null)}
                className="p-2 rounded-xl hover:bg-[var(--hover-bg)] text-[var(--muted-foreground)] cursor-pointer"
                aria-label="Close letter modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedLetter.makhrajDescription && (
              <p className="text-xs sm:text-sm text-[var(--foreground)] bg-[var(--surface-raised)] p-3.5 rounded-2xl border border-[var(--card-border)]">
                {selectedLetter.makhrajDescription}
              </p>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                Sample Quranic Verses
              </p>
              {selectedLetter.sampleAyahs.map((ayah) => (
                <div
                  key={ayah.verseKey}
                  className="p-3 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] space-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                    <span>
                      {ayah.surahName} ({ayah.verseKey})
                    </span>
                  </div>
                  <p className="text-lg font-arabic text-right text-[var(--foreground)]" dir="rtl">
                    {ayah.arabicText}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">{ayah.englishText}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* WORD FORMS & CONJUGATIONS MODAL */}
      {selectedWord && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelectedWord(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] overflow-hidden rounded-3xl bg-[var(--background)] border border-[var(--card-border)] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-3xl font-arabic font-bold text-[var(--foreground)]" dir="rtl">
                    {selectedWord.lemma || selectedWord.textUthmani}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    {selectedWord.posLabelEn}
                    {selectedWord.verbForm ? ` • Form ${selectedWord.verbForm}` : ""}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    {selectedWord.frequency.toLocaleString()}× in Quran
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--muted-foreground)] mt-1">
                  {selectedWord.translationEn}
                  {selectedWord.root ? ` • Root: ${selectedWord.rootSpaced}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWord(null)}
                className="p-2 rounded-xl hover:bg-[var(--hover-bg)] text-[var(--muted-foreground)] cursor-pointer"
                aria-label="Close forms modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              {(() => {
                const groups = new Map<string, NonNullable<DictionaryWord["inflections"]>>();
                for (const inf of selectedWord.inflections || []) {
                  const groupKey = inf.tense || "Grammatical Forms";
                  const arr = groups.get(groupKey) || [];
                  arr.push(inf);
                  groups.set(groupKey, arr);
                }
                return Array.from(groups.entries()).map(([tenseGroup, items]) => (
                  <div key={tenseGroup} className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {tenseGroup} ({items.length})
                    </p>
                    <div className="space-y-2">
                      {items.map((inf, idx) => (
                        <div
                          key={`${inf.textUthmani}-${idx}`}
                          className="p-3 rounded-2xl bg-[var(--surface-raised)] border border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-2xl font-arabic text-[var(--foreground)]" dir="rtl">
                              {inf.textUthmani}
                            </span>
                            <div>
                              <p className="text-xs sm:text-sm font-bold text-[var(--foreground)]">
                                {inf.translationEn || "—"}
                              </p>
                              <p className="text-[11px] text-[var(--muted-foreground)]">
                                {[inf.personLabel, inf.voice].filter(Boolean).join(" • ") || "Base form"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                              {inf.frequency}×
                            </span>
                            {inf.sampleVerse && (
                              <Link
                                href={`/surah/${inf.sampleVerse.split(":")[0]}?ayah=${inf.sampleVerse.split(":")[1]}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-bold"
                              >
                                <span>{inf.sampleVerse}</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            )}
                            {inf.audioUrl && (
                              <button
                                type="button"
                                onClick={() => playAudio(inf.audioUrl)}
                                className="p-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-emerald-600 cursor-pointer"
                                aria-label="Play form audio"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
