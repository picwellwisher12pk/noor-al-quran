"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Modal } from "@/components/common/Modal";
import { useDesktopWorkspace } from "@/context/DesktopWorkspaceContext";
import { useAudio } from "@/context/AudioContext";
import { useReadingPreferences } from "@/context/ReadingPreferencesContext";
import {
  offlineStorage,
  DownloadProgress,
  OfflineSurahMeta,
  OfflineStorageBreakdown,
  DownloadJobRecord,
  formatBytes,
  estimateSurahBytes,
  estimateFullQuranBytes,
} from "@/services/offlineStorage";
import {
  Download,
  CloudDownload,
  HardDrive,
  Trash2,
  Pause,
  Play,
  XCircle,
  Loader2,
  Search,
  Check,
  Layers,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface DownloadManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DownloadManagerModal({ isOpen, onClose }: DownloadManagerModalProps) {
  const { chapters, juzs, activeChapterId } = useDesktopWorkspace();
  const { currentReciter, reciters, setReciter } = useAudio();
  const { prefs } = useReadingPreferences();

  const [activeTab, setActiveTab] = useState<"current" | "catalog" | "juz" | "full">("current");
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress>(offlineStorage.getProgress());
  const [offlineMeta, setOfflineMeta] = useState<Record<number, OfflineSurahMeta>>({});
  const [storageUsage, setStorageUsage] = useState<{ usageMB: number; quotaMB: number }>({ usageMB: 0, quotaMB: 0 });
  const [breakdown, setBreakdown] = useState<OfflineStorageBreakdown>({
    dataBytes: 0,
    verseAudioBytes: 0,
    translationAudioBytes: 0,
    wordAudioBytes: 0,
    totalBytes: 0,
    assetCount: 0,
  });
  const [pendingJob, setPendingJob] = useState<DownloadJobRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedChapters, setSelectedChapters] = useState<number[]>([]);
  const [showStorageDetails, setShowStorageDetails] = useState(false);

  // Download options (Word-by-Word is opt-in to avoid downloading 77k+ small files unexpectedly)
  const [includeData, setIncludeData] = useState(true);
  const [includeVerseAudio, setIncludeVerseAudio] = useState(true);
  const [includeTranslationAudio, setIncludeTranslationAudio] = useState(
    Boolean(prefs.playTranslationAudio)
  );
  const [includeWordAudio, setIncludeWordAudio] = useState(false);

  // App-based confirm dialog state for clearing cache
  const [showClearConfirm, setShowClearConfirm] = useState<"audio" | "all" | null>(null);

  const refreshStorageInfo = async () => {
    const [meta, stats, bd, pending] = await Promise.all([
      offlineStorage.loadOfflineMeta(),
      offlineStorage.getStorageUsage(),
      offlineStorage.getStorageBreakdown(),
      offlineStorage.getPendingJob(),
    ]);
    setOfflineMeta(meta);
    setStorageUsage(stats);
    setBreakdown(bd);
    setPendingJob(pending);
  };

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      void refreshStorageInfo();
    });
    const unsubscribe = offlineStorage.subscribe((prog) => {
      setDownloadProgress(prog);
      if (prog.status === "completed" || prog.status === "idle") {
        refreshStorageInfo();
      }
    });
    return () => unsubscribe();
  }, [isOpen]);

  const activeChapter = chapters.find((c) => c.id === activeChapterId) || chapters[0] || {
    id: 1,
    name_simple: "Al-Fatihah",
    name_arabic: "الفاتحة",
    verses_count: 7,
  };

  const activeMeta = offlineMeta[activeChapter.id];
  const isDownloading = downloadProgress.status === "downloading" || downloadProgress.status === "paused";
  const activeReciterId = currentReciter?.id || prefs.selectedReciterId || 7;

  const currentEst = estimateSurahBytes(activeChapter.id, {
    includeData,
    includeVerseAudio,
    includeTranslationAudio,
    includeWordAudio,
  });

  const fullEst = estimateFullQuranBytes({
    includeData,
    includeVerseAudio,
    includeTranslationAudio,
    includeWordAudio,
  });

  const downloadOpts = {
    reciterId: activeReciterId,
    includeData,
    includeVerseAudio,
    includeTranslationAudio,
    includeWordAudio,
    urduTranslationId: prefs.selectedUrduTranslationId,
    translationAudioVoice:
      prefs.showUrduTranslation || !prefs.showTranslation
        ? prefs.urduTranslationAudioVoice || "urdu_shamshad_ali_khan_46kbps"
        : prefs.englishTranslationAudioVoice || "Sahih_Intnl_Ibrahim_Walk_192kbps",
  };

  const handleDownloadActiveSurah = async () => {
    try {
      await offlineStorage.downloadSurah(activeChapter.id, downloadOpts);
    } catch (e) {
      console.error("Failed to start download:", e);
    }
  };

  const handleDownloadSpecificSurah = async (chapterId: number) => {
    try {
      await offlineStorage.downloadSurah(chapterId, downloadOpts);
    } catch (e) {
      console.error("Failed to start download:", e);
    }
  };

  const handleDownloadSelectedBatch = async () => {
    if (selectedChapters.length === 0) return;
    const sorted = [...selectedChapters].sort((a, b) => a - b);
    try {
      await offlineStorage.downloadChaptersBatch(
        sorted,
        `Downloading ${sorted.length} Selected Surah${sorted.length > 1 ? "s" : ""}`,
        downloadOpts
      );
      setSelectedChapters([]);
    } catch (e) {
      console.error("Failed batch download:", e);
    }
  };

  const handleDownloadJuz = async (juzNumber: number, chapterIds: number[]) => {
    try {
      await offlineStorage.downloadChaptersBatch(
        chapterIds,
        `Downloading Juz ${juzNumber}`,
        downloadOpts
      );
    } catch (e) {
      console.error("Failed Juz download:", e);
    }
  };

  const handleDeleteSurah = async (chapterId: number) => {
    await offlineStorage.deleteSurah(chapterId);
    await refreshStorageInfo();
  };

  const handleDownloadFullQuran = async () => {
    try {
      await offlineStorage.downloadFullQuran(downloadOpts);
    } catch (e) {
      console.error("Failed full Quran download:", e);
    }
  };

  const handleConfirmClear = async () => {
    if (showClearConfirm === "audio") {
      await offlineStorage.clearAudioOnly();
    } else if (showClearConfirm === "all") {
      await offlineStorage.clearAll();
    }
    setShowClearConfirm(null);
    await refreshStorageInfo();
  };

  const toggleSelectChapter = (chapterId: number) => {
    setSelectedChapters((prev) =>
      prev.includes(chapterId) ? prev.filter((id) => id !== chapterId) : [...prev, chapterId]
    );
  };

  const filteredChapters = chapters.filter(
    (c) =>
      c.name_simple.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.name_arabic.includes(searchQuery) ||
      String(c.id).includes(searchQuery)
  );

  // Deduplicate Juz 1..30 and map chapter IDs
  const uniqueJuzs = useMemo(() => {
    const seen = new Set<number>();
    return juzs
      .filter((j) => {
        if (seen.has(j.juz_number)) return false;
        seen.add(j.juz_number);
        return true;
      })
      .sort((a, b) => a.juz_number - b.juz_number)
      .map((j) => {
        const chapterIds = Object.keys(j.verse_mapping || {})
          .map(Number)
          .filter((n) => !Number.isNaN(n))
          .sort((a, b) => a - b);
        const estBytes = chapterIds.reduce(
          (sum, id) =>
            sum +
            estimateSurahBytes(id, {
              includeData,
              includeVerseAudio,
              includeTranslationAudio,
              includeWordAudio,
            }).totalBytes,
          0
        );
        const readyCount = chapterIds.filter(
          (id) =>
            offlineMeta[id]?.hasText &&
            (!includeVerseAudio || offlineMeta[id]?.verseAudioReciters?.includes(activeReciterId))
        ).length;
        return {
          juzNumber: j.juz_number,
          chapterIds,
          estBytes,
          readyCount,
        };
      });
  }, [
    juzs,
    includeData,
    includeVerseAudio,
    includeTranslationAudio,
    includeWordAudio,
    offlineMeta,
    activeReciterId,
  ]);

  const progressPercent =
    downloadProgress.totalItems > 0
      ? Math.min(100, Math.round((downloadProgress.completedItems / downloadProgress.totalItems) * 100))
      : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-2">
          <CloudDownload className="h-5 w-5 text-[var(--primary)]" />
          <span>Offline Storage &amp; Downloads Manager</span>
        </div>
      }
    >
      <div className="space-y-2.5">
        {/* Compact Storage Summary Bar */}
        <div className="px-3 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <HardDrive className="h-4 w-4 text-[var(--primary)] shrink-0" />
              <div className="text-xs font-semibold text-[var(--foreground)] truncate">
                <span className="text-[var(--primary)] font-mono">{storageUsage.usageMB} MB</span>
                <span className="text-[var(--muted-foreground)] font-normal">
                  {" "}used
                  {storageUsage.quotaMB > 0
                    ? ` · ~${Math.round(storageUsage.quotaMB / 1024)} GB free`
                    : ""}
                </span>
              </div>
              {breakdown.totalBytes > 0 && (
                <button
                  type="button"
                  onClick={() => setShowStorageDetails((v) => !v)}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                >
                  <span>Details</span>
                  {showStorageDetails ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowClearConfirm("audio")}
                className="px-2 py-1 rounded-lg text-[11px] font-medium bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
              >
                Clear Audio
              </button>
              <button
                type="button"
                onClick={() => setShowClearConfirm("all")}
                className="px-2 py-1 rounded-lg text-[11px] font-medium bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
              >
                Delete All
              </button>
            </div>
          </div>

          {/* Collapsible Per-Category Storage Breakdown */}
          {showStorageDetails && breakdown.totalBytes > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-[var(--border-subtle)] text-[11px]">
              <div className="px-2 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[var(--muted-foreground)]">Text</span>
                <span className="font-mono font-semibold text-[var(--foreground)]">
                  {formatBytes(breakdown.dataBytes)}
                </span>
              </div>
              <div className="px-2 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[var(--muted-foreground)]">Arabic</span>
                <span className="font-mono font-semibold text-[var(--foreground)]">
                  {formatBytes(breakdown.verseAudioBytes)}
                </span>
              </div>
              <div className="px-2 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[var(--muted-foreground)]">Translation</span>
                <span className="font-mono font-semibold text-[var(--foreground)]">
                  {formatBytes(breakdown.translationAudioBytes)}
                </span>
              </div>
              <div className="px-2 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[var(--muted-foreground)]">Words</span>
                <span className="font-mono font-semibold text-[var(--foreground)]">
                  {formatBytes(breakdown.wordAudioBytes)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Resumable Interrupted Download Banner */}
        {pendingJob && !isDownloading && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs">
              <div className="font-semibold text-amber-700 dark:text-amber-300">
                Interrupted Download: {pendingJob.taskTitle}
              </div>
              <div className="text-[11px] text-[var(--muted-foreground)]">
                {pendingJob.completedChapterIds.length} of {pendingJob.chapterIds.length} Surahs completed
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => offlineStorage.resumePendingJob(pendingJob)}
                className="px-3 py-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary)]/85 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="h-3 w-3" /> Resume
              </button>
              <button
                type="button"
                onClick={async () => {
                  await offlineStorage.dismissPendingJob(pendingJob.id);
                  setPendingJob(null);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] text-xs cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Live Active Download Monitor Card */}
        {isDownloading && (
          <div className="p-4 rounded-xl bg-[var(--primary)]/10 border border-[var(--primary)]/30 ring-1 ring-[var(--primary)]/20 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Loader2 className="h-4 w-4 text-[var(--primary)] animate-spin shrink-0" />
                <span className="text-xs font-semibold text-[var(--primary)] truncate">
                  {downloadProgress.taskTitle}
                </span>
              </div>
              <span className="font-mono text-xs font-bold text-[var(--primary)] shrink-0">
                {formatBytes(downloadProgress.totalBytes)}
                {downloadProgress.estimatedTotalBytes ? ` / ~${formatBytes(downloadProgress.estimatedTotalBytes)}` : ""} ({progressPercent}%)
              </span>
            </div>

            <div className="w-full h-0.5 rounded-full bg-[var(--surface-raised)] overflow-hidden">
              <div
                className="h-full bg-[var(--primary)] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
              <span className="truncate max-w-[320px] text-[var(--foreground)] font-medium">
                {downloadProgress.currentItemName || "Downloading audio & text..."}
              </span>
              <span className="font-mono text-[10px]">
                {downloadProgress.completedItems} / {downloadProgress.totalItems}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-[var(--border-subtle)]">
              {downloadProgress.status === "paused" ? (
                <button
                  type="button"
                  onClick={() => offlineStorage.resume()}
                  className="px-3 py-1 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary)]/80 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Play className="h-3 w-3" /> Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => offlineStorage.pause()}
                  className="px-3 py-1 rounded-lg bg-[var(--surface-card)] hover:bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--foreground)] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Pause className="h-3 w-3 text-amber-500" /> Pause
                </button>
              )}
              <button
                type="button"
                onClick={() => offlineStorage.cancel()}
                className="px-3 py-1 rounded-lg bg-[var(--surface-card)] hover:bg-rose-500/15 border border-[var(--border-subtle)] text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <XCircle className="h-3 w-3 text-rose-600 dark:text-rose-400" /> Cancel
              </button>
            </div>
          </div>
        )}

        {/* Compact Package Chips + Reciter Bar */}
        <div className="px-3 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {[
              { label: "Text & Trans", checked: includeData, toggle: () => setIncludeData((v) => !v) },
              { label: "Arabic Audio", checked: includeVerseAudio, toggle: () => setIncludeVerseAudio((v) => !v) },
              { label: "Trans Audio", checked: includeTranslationAudio, toggle: () => setIncludeTranslationAudio((v) => !v) },
              { label: "Word Audio", checked: includeWordAudio, toggle: () => setIncludeWordAudio((v) => !v) },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.toggle}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-medium transition-colors cursor-pointer ${
                  item.checked
                    ? "bg-[var(--primary)]/12 border-[var(--primary)]/40 text-[var(--primary)]"
                    : "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                <Check className={`h-3 w-3 ${item.checked ? "opacity-100" : "opacity-25"}`} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {reciters.length > 0 && (
            <select
              id="dl-reciter-select"
              aria-label="Audio Reciter"
              value={activeReciterId}
              onChange={(e) => {
                const found = reciters.find((r) => r.id === Number(e.target.value));
                if (found) setReciter(found);
              }}
              disabled={isDownloading}
              className="px-2 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] max-w-[200px]"
            >
              {reciters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.reciter_name} {r.style ? `(${r.style})` : ""}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-[var(--border-subtle)] text-xs overflow-x-auto">
          {[
            { id: "current" as const, label: `Current Surah (${activeChapter.id})` },
            { id: "catalog" as const, label: "Surah Catalog (1–114)" },
            { id: "juz" as const, label: "By Juz (1–30)" },
            { id: "full" as const, label: "Full Quran" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-3.5 font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "border-[var(--primary)] text-[var(--primary)]"
                  : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Current Surah */}
        {activeTab === "current" && (
          <div className="p-4 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[var(--foreground)]">
                  Surah {activeChapter.id}. {activeChapter.name_simple}
                </h3>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {activeChapter.verses_count} Ayahs &bull; {activeChapter.revelation_place || "makkah"}
                </p>
              </div>
              <div className="text-right">
                <span className="font-arabic text-2xl text-[var(--primary)] font-semibold" dir="rtl">
                  {activeChapter.name_arabic}
                </span>
                <span className="text-[11px] font-mono text-[var(--primary)] block mt-0.5">
                  Package Size: ~{formatBytes(currentEst.totalBytes)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                <span className="text-[var(--muted-foreground)] block">Text &amp; Translations:</span>
                <span className={activeMeta?.hasText ? "text-[var(--primary)] font-semibold font-mono" : "text-[var(--muted-foreground)] font-mono"}>
                  {activeMeta?.hasText ? `✓ Ready (~${formatBytes(currentEst.textBytes)})` : `~${formatBytes(currentEst.textBytes)}`}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                <span className="text-[var(--muted-foreground)] block">Verse Recitation:</span>
                <span
                  className={
                    activeMeta?.verseAudioReciters?.includes(activeReciterId)
                      ? "text-[var(--primary)] font-semibold font-mono"
                      : "text-[var(--muted-foreground)] font-mono"
                  }
                >
                  {activeMeta?.verseAudioReciters?.includes(activeReciterId)
                    ? `✓ Ready (~${formatBytes(currentEst.verseAudioBytes)})`
                    : `~${formatBytes(currentEst.verseAudioBytes)}`}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                <span className="text-[var(--muted-foreground)] block">Word Audios:</span>
                <span className={activeMeta?.hasWordAudio ? "text-[var(--primary)] font-semibold font-mono" : "text-[var(--muted-foreground)] font-mono"}>
                  {activeMeta?.hasWordAudio
                    ? `✓ Ready (~${formatBytes(currentEst.wordAudioBytes)})`
                    : `~${formatBytes(currentEst.wordAudioBytes)}`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadActiveSurah}
                disabled={isDownloading}
                className="flex-1 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary)]/80 disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>
                  {activeMeta?.totalBytes
                    ? `Re-download Surah ${activeChapter.name_simple} (${formatBytes(activeMeta.totalBytes)} on disk)`
                    : `Download Surah ${activeChapter.name_simple} (~${formatBytes(currentEst.totalBytes)})`}
                </span>
              </button>
              {activeMeta?.totalBytes ? (
                <button
                  type="button"
                  onClick={() => handleDeleteSurah(activeChapter.id)}
                  disabled={isDownloading}
                  className="p-2.5 rounded-xl bg-[var(--surface-card)] hover:bg-rose-500/15 border border-[var(--border-subtle)] text-rose-600 dark:text-rose-400 cursor-pointer transition-colors"
                  title="Delete offline data for this Surah"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        )}

        {/* Tab 2: Surah Catalog List (with Multi-Select Batch + Per-Surah Delete) */}
        {activeTab === "catalog" && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                <input
                  type="text"
                  placeholder="Search Surah by name or number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              {selectedChapters.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadSelectedBatch}
                  disabled={isDownloading}
                  className="px-3.5 py-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary)]/85 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Selected ({selectedChapters.length})</span>
                </button>
              )}
            </div>

            <div className="max-h-[380px] sm:max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
              {filteredChapters.map((ch) => {
                const meta = offlineMeta[ch.id];
                const isDownloaded = meta?.hasText && meta?.verseAudioReciters?.includes(activeReciterId);
                const isChecked = selectedChapters.includes(ch.id);
                const chEst = estimateSurahBytes(ch.id, {
                  includeData,
                  includeVerseAudio,
                  includeWordAudio,
                });

                return (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs hover:border-[var(--primary)]/40 transition-colors gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectChapter(ch.id)}
                        disabled={isDownloading}
                        aria-label={`Select Surah ${ch.name_simple}`}
                        className="accent-[var(--primary)] rounded cursor-pointer"
                      />
                      <span className="w-7 h-7 rounded-lg bg-[var(--surface-card)] flex items-center justify-center font-mono text-[11px] text-[var(--primary)] font-semibold shrink-0">
                        {ch.id}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--foreground)] flex items-center gap-2 truncate">
                          <span>{ch.name_simple}</span>
                          <span className="font-arabic text-sm text-[var(--primary)]" dir="rtl">
                            {ch.name_arabic}
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--muted-foreground)] flex items-center gap-2">
                          <span>{ch.verses_count} Ayahs</span>
                          <span>&bull;</span>
                          <span className="font-mono">
                            {meta?.totalBytes
                              ? `On disk: ${formatBytes(meta.totalBytes)}`
                              : `Est: ~${formatBytes(chEst.totalBytes)}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isDownloaded ? (
                        <>
                          <span className="px-2.5 py-1 rounded-md bg-[var(--primary)]/10 border border-[var(--primary)]/30 text-[10px] text-[var(--primary)] font-semibold flex items-center gap-1 font-mono">
                            <Check className="h-3 w-3" /> Ready
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteSurah(ch.id)}
                            disabled={isDownloading}
                            className="p-1.5 rounded-lg bg-[var(--surface-card)] hover:bg-rose-500/15 border border-[var(--border-subtle)] text-rose-600 dark:text-rose-400 cursor-pointer"
                            title={`Delete Surah ${ch.name_simple}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDownloadSpecificSurah(ch.id)}
                          disabled={isDownloading}
                          className="px-2.5 py-1 rounded-lg bg-[var(--surface-card)] hover:bg-[var(--primary)] hover:text-white border border-[var(--border-subtle)] text-[11px] text-[var(--muted-foreground)] transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Download className="h-3 w-3" />
                          <span>~{formatBytes(chEst.totalBytes)}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: By Juz (1–30) */}
        {activeTab === "juz" && (
          <div className="max-h-[380px] sm:max-h-[420px] overflow-y-auto space-y-2 pr-1">
            {uniqueJuzs.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--muted-foreground)]">
                Loading Juz catalog...
              </div>
            ) : (
              uniqueJuzs.map((j) => {
                const isReady = j.chapterIds.length > 0 && j.readyCount === j.chapterIds.length;
                return (
                  <div
                    key={j.juzNumber}
                    className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[var(--primary)]/10 border border-[var(--primary)]/20 flex items-center justify-center font-mono text-xs font-bold text-[var(--primary)] shrink-0">
                        {j.juzNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--foreground)] flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-[var(--primary)]" />
                          <span>Juz {j.juzNumber}</span>
                          {j.juzNumber === 30 && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                              Amma
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--muted-foreground)] truncate">
                          Surahs {j.chapterIds[0]}–{j.chapterIds[j.chapterIds.length - 1]} ({j.readyCount}/{j.chapterIds.length} ready) &bull; ~{formatBytes(j.estBytes)}
                        </div>
                      </div>
                    </div>

                    {isReady ? (
                      <span className="px-2.5 py-1 rounded-md bg-[var(--primary)]/10 border border-[var(--primary)]/30 text-[10px] text-[var(--primary)] font-semibold flex items-center gap-1 shrink-0">
                        <Check className="h-3 w-3" /> Ready
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownloadJuz(j.juzNumber, j.chapterIds)}
                        disabled={isDownloading}
                        className="px-3 py-1.5 rounded-lg bg-[var(--surface-card)] hover:bg-[var(--primary)] hover:text-white border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--foreground)] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <Download className="h-3 w-3" />
                        <span>Download Juz</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 4: Full Quran */}
        {activeTab === "full" && (
          <div className="p-4 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--primary)]/10 border border-[var(--primary)]/30 flex items-center justify-center text-[var(--primary)] mx-auto">
              <CloudDownload className="h-6 w-6" />
            </div>

            <div>
              <h3 className="font-bold text-sm text-[var(--foreground)]">
                Pre-download Entire Noble Quran (114 Surahs)
              </h3>
              <p className="text-xs text-[var(--muted-foreground)] max-w-md mx-auto mt-1 leading-relaxed">
                Download all 6,236 verses, authentic Arabic text, English &amp; Urdu translations,
                and recitation audio directly to local storage.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] max-w-md mx-auto text-left text-[11px] space-y-1.5">
              <div className="flex justify-between font-semibold text-xs border-b border-[var(--border-subtle)] pb-1.5">
                <span className="text-[var(--foreground)]">Total Package Download:</span>
                <span className="text-[var(--primary)] font-mono">~{formatBytes(fullEst.totalBytes)}</span>
              </div>
              <div className="flex justify-between text-[var(--muted-foreground)]">
                <span>Verse Recitations ({currentReciter?.reciter_name || "Mishari Rashid"}):</span>
                <span className="font-mono">~{formatBytes(fullEst.verseAudioBytes)}</span>
              </div>
              <div className="flex justify-between text-[var(--muted-foreground)]">
                <span>Word-by-Word Pronunciation Audio:</span>
                <span className="font-mono">~{formatBytes(fullEst.wordAudioBytes)}</span>
              </div>
              <div className="flex justify-between text-[var(--muted-foreground)]">
                <span>Uthmani Text &amp; Translations:</span>
                <span className="font-mono">~{formatBytes(fullEst.textBytes)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadFullQuran}
              disabled={isDownloading}
              className="px-6 py-3 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary)]/80 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Start Complete 114-Surah Download (~{formatBytes(fullEst.totalBytes)})</span>
            </button>
          </div>
        )}

        {/* Clear Confirmation Sub-Modal (Theme-compatible) */}
        {showClearConfirm && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/35 space-y-2.5">
            <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
              {showClearConfirm === "audio"
                ? "Are you sure you want to delete all cached audio files?"
                : "Are you sure you want to delete all offline data (text, translations, and audio)?"}
            </div>
            <p className="text-[11px] text-rose-700/80 dark:text-rose-200/80">
              This will free up disk space. You can re-download anytime.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Yes, Delete
              </button>
              <button
                type="button"
                onClick={() => setShowClearConfirm(null)}
                className="px-3 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--foreground)] text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
