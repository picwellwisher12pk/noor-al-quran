/**
 * Offline Storage & Download Service for Noor-ul-Quran
 * Manages durable caching and resumable pre-downloading of:
 * 1. Surah Data (Text, Translations, Words)
 * 2. Verse Audio files (per Reciter)
 * 3. Translation Audio files (per Voice)
 * 4. Word-by-Word Pronunciation Audio files
 *
 * Uses IndexedDB (offlineDb) with LRU object-URL management and legacy CacheStorage fallback.
 */

import { fetchVerseAudioUrl, fetchVersesByChapter, getTranslationAudioUrl, WBW_CDN_URL } from "./quranApi";
import { normalizeAudioUrl } from "@/utils/audioResolver";
import { CHAPTER_VERSE_COUNTS } from "@/utils/quranMeta";
import { normalizeIndoPakArabicText } from "@/utils/quranWaqfMarks";
import { Verse, Word } from "@/types/quran";
import {
  offlineDb,
  OfflineAssetCategory,
  OfflineSurahMeta,
  OfflineStorageBreakdown,
  DownloadJobOptions,
  DownloadJobRecord,
} from "./offlineDb";

export type { OfflineSurahMeta, OfflineStorageBreakdown, DownloadJobOptions, DownloadJobRecord };

export const AUDIO_CACHE_NAME = "noor-quran-audio-v1";
export const DATA_CACHE_NAME = "noor-quran-data-v1";
const METADATA_KEY = "noor_offline_surahs_meta";
const DOWNLOAD_CONCURRENCY = 4;

export interface DownloadOptions {
  reciterId: number;
  includeData?: boolean;
  includeVerseAudio?: boolean;
  includeTranslationAudio?: boolean;
  includeWordAudio?: boolean;
  urduTranslationId?: number;
  translationAudioVoice?: string;
}

export function formatBytes(bytes: number, decimals: number = 1): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const safeI = Math.min(i, sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, safeI)).toFixed(dm))} ${sizes[safeI]}`;
}

export function estimateSurahBytes(
  chapterId: number,
  options: {
    includeData?: boolean;
    includeVerseAudio?: boolean;
    includeTranslationAudio?: boolean;
    includeWordAudio?: boolean;
  }
): {
  textBytes: number;
  verseAudioBytes: number;
  translationAudioBytes: number;
  wordAudioBytes: number;
  totalBytes: number;
} {
  const ayahs = CHAPTER_VERSE_COUNTS[chapterId - 1] || 7;
  const textBytes = options.includeData ? Math.round(ayahs * 1800) : 0;
  const verseAudioBytes = options.includeVerseAudio ? Math.round(ayahs * 192000) : 0;
  const translationAudioBytes = options.includeTranslationAudio ? Math.round(ayahs * 140000) : 0;
  const wordAudioBytes = options.includeWordAudio ? Math.round(ayahs * 11 * 14000) : 0;
  return {
    textBytes,
    verseAudioBytes,
    translationAudioBytes,
    wordAudioBytes,
    totalBytes: textBytes + verseAudioBytes + translationAudioBytes + wordAudioBytes,
  };
}

export function estimateFullQuranBytes(options: {
  includeData?: boolean;
  includeVerseAudio?: boolean;
  includeTranslationAudio?: boolean;
  includeWordAudio?: boolean;
}): {
  textBytes: number;
  verseAudioBytes: number;
  translationAudioBytes: number;
  wordAudioBytes: number;
  totalBytes: number;
} {
  let textBytes = 0;
  let verseAudioBytes = 0;
  let translationAudioBytes = 0;
  let wordAudioBytes = 0;

  for (let c = 1; c <= 114; c++) {
    const s = estimateSurahBytes(c, options);
    textBytes += s.textBytes;
    verseAudioBytes += s.verseAudioBytes;
    translationAudioBytes += s.translationAudioBytes;
    wordAudioBytes += s.wordAudioBytes;
  }

  return {
    textBytes,
    verseAudioBytes,
    translationAudioBytes,
    wordAudioBytes,
    totalBytes: textBytes + verseAudioBytes + translationAudioBytes + wordAudioBytes,
  };
}

export interface DownloadProgress {
  status: "idle" | "downloading" | "paused" | "completed" | "error" | "cancelled";
  taskTitle: string;
  currentChapterId?: number;
  totalItems: number;
  completedItems: number;
  totalBytes: number;
  estimatedTotalBytes?: number;
  currentItemName?: string;
  currentItemBytes?: number;
  errorMessage?: string;
}

export type DownloadListener = (progress: DownloadProgress) => void;

function parseChapterIdFromKey(key: string): number {
  const match = key.match(/(\d+):\d+/);
  return match ? Number(match[1]) || 0 : 0;
}

class OfflineDownloadManager {
  private listeners: Set<DownloadListener> = new Set();
  private isPaused = false;
  private isCancelled = false;
  private metaCache: Record<number, OfflineSurahMeta> = {};
  private currentProgress: DownloadProgress = {
    status: "idle",
    taskTitle: "",
    totalItems: 0,
    completedItems: 0,
    totalBytes: 0,
  };

  public subscribe(listener: DownloadListener): () => void {
    this.listeners.add(listener);
    listener(this.currentProgress);
    return () => this.listeners.delete(listener);
  }

  private notify(updates: Partial<DownloadProgress>) {
    this.currentProgress = { ...this.currentProgress, ...updates };
    this.listeners.forEach((fn) => fn(this.currentProgress));
  }

  public getProgress(): DownloadProgress {
    return this.currentProgress;
  }

  public pause() {
    this.isPaused = true;
    this.notify({ status: "paused" });
  }

  public resume() {
    this.isPaused = false;
    this.notify({ status: "downloading" });
  }

  public cancel() {
    this.isCancelled = true;
    this.notify({ status: "cancelled", taskTitle: "Download cancelled" });
  }

  private async waitIfPaused(): Promise<boolean> {
    while (this.isPaused) {
      if (this.isCancelled) return false;
      await new Promise((r) => setTimeout(r, 200));
    }
    return !this.isCancelled;
  }

  // --- Metadata Management ---

  public getOfflineMeta(): Record<number, OfflineSurahMeta> {
    if (Object.keys(this.metaCache).length > 0) {
      return this.metaCache;
    }
    if (typeof window === "undefined") return {};
    try {
      const legacy = localStorage.getItem(METADATA_KEY);
      if (!legacy) return {};
      const parsed = JSON.parse(legacy) as Record<number, Partial<OfflineSurahMeta>>;
      const normalized: Record<number, OfflineSurahMeta> = {};
      for (const [k, v] of Object.entries(parsed)) {
        const chapId = Number(k);
        normalized[chapId] = {
          chapterId: chapId,
          hasText: Boolean(v.hasText),
          textTranslationIds: v.textTranslationIds || [],
          verseAudioReciters: v.verseAudioReciters || [],
          translationAudioVoices: v.translationAudioVoices || [],
          hasWordAudio: Boolean(v.hasWordAudio),
          totalBytes: v.totalBytes || 0,
          updatedAt: v.updatedAt || Date.now(),
        };
      }
      this.metaCache = normalized;
      return normalized;
    } catch {
      return {};
    }
  }

  public async loadOfflineMeta(): Promise<Record<number, OfflineSurahMeta>> {
    const dbMeta = await offlineDb.getAllSurahMeta();
    if (Object.keys(dbMeta).length > 0) {
      this.metaCache = dbMeta;
      return dbMeta;
    }
    // Migrate legacy localStorage metadata if present
    const legacy = this.getOfflineMeta();
    for (const meta of Object.values(legacy)) {
      await offlineDb.putSurahMeta(meta);
    }
    return legacy;
  }

  private async updateSurahMeta(
    chapterId: number,
    updater: (current: OfflineSurahMeta) => OfflineSurahMeta
  ): Promise<void> {
    const all = await this.loadOfflineMeta();
    const current: OfflineSurahMeta = all[chapterId] || {
      chapterId,
      hasText: false,
      textTranslationIds: [],
      verseAudioReciters: [],
      translationAudioVoices: [],
      hasWordAudio: false,
      totalBytes: 0,
      updatedAt: Date.now(),
    };
    const next = { ...updater(current), chapterId, updatedAt: Date.now() };
    this.metaCache[chapterId] = next;
    await offlineDb.putSurahMeta(next);
  }

  // --- Legacy CacheStorage Access (Fallback Read + Cleanup) ---

  public async getAudioCache(): Promise<Cache | null> {
    if (typeof window === "undefined" || !("caches" in window)) return null;
    return caches.open(AUDIO_CACHE_NAME);
  }

  public async getDataCache(): Promise<Cache | null> {
    if (typeof window === "undefined" || !("caches" in window)) return null;
    return caches.open(DATA_CACHE_NAME);
  }

  private async getCachedAudioUrl(requestKey: string): Promise<string | null> {
    const record = await offlineDb.getAsset(requestKey);
    if (record?.blob) {
      return offlineDb.getOrCreateObjectUrl(requestKey, record.blob);
    }

    // Legacy CacheStorage fallback
    const cache = await this.getAudioCache();
    if (!cache) return null;
    const match = await cache.match(requestKey);
    if (!match) return null;
    const blob = await match.blob();
    return offlineDb.getOrCreateObjectUrl(requestKey, blob);
  }

  private async cacheAudioBlob(
    requestKey: string,
    remoteUrl: string,
    category: OfflineAssetCategory,
    chapterId: number,
    subKey: string
  ): Promise<number> {
    if (!remoteUrl) return 0;
    if (await offlineDb.hasAsset(requestKey)) return 0;

    const res = await fetch(remoteUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching audio`);
    const blob = await res.blob();
    const size = blob.size;

    await offlineDb.putAsset({
      key: requestKey,
      category,
      chapterId,
      subKey,
      size,
      mimeType: blob.type || "audio/mpeg",
      blob,
      updatedAt: Date.now(),
    });
    return size;
  }

  public async getVerseAudioUrl(reciterId: number, verseKey: string): Promise<string | null> {
    return this.getCachedAudioUrl(`https://offline.noor-quran/audio/verse/${reciterId}/${verseKey}`);
  }

  public async cacheVerseAudio(reciterId: number, verseKey: string, remoteUrl: string): Promise<number> {
    const chapterId = parseChapterIdFromKey(verseKey);
    return this.cacheAudioBlob(
      `https://offline.noor-quran/audio/verse/${reciterId}/${verseKey}`,
      remoteUrl,
      "verse_audio",
      chapterId,
      `${reciterId}:${verseKey}`
    );
  }

  public async getTranslationAudioUrl(voice: string, verseKey: string): Promise<string | null> {
    if (!voice || !verseKey) return null;
    return this.getCachedAudioUrl(
      `https://offline.noor-quran/audio/translation/${encodeURIComponent(voice)}/${verseKey}`
    );
  }

  public async cacheTranslationAudio(voice: string, verseKey: string, remoteUrl: string): Promise<number> {
    if (!voice || !verseKey || !remoteUrl) return 0;
    const chapterId = parseChapterIdFromKey(verseKey);
    return this.cacheAudioBlob(
      `https://offline.noor-quran/audio/translation/${encodeURIComponent(voice)}/${verseKey}`,
      remoteUrl,
      "translation_audio",
      chapterId,
      `${voice}:${verseKey}`
    );
  }

  public async getWordAudioUrl(relativeAudioUrl: string): Promise<string | null> {
    if (!relativeAudioUrl) return null;
    const cleanPath = relativeAudioUrl.replace(/^\/+/, "");
    return this.getCachedAudioUrl(`https://offline.noor-quran/audio/word/${cleanPath}`);
  }

  public async cacheWordAudio(relativeAudioUrl: string, chapterIdHint?: number): Promise<number> {
    if (!relativeAudioUrl) return 0;
    const cleanPath = relativeAudioUrl.replace(/^\/+/, "");
    const requestKey = `https://offline.noor-quran/audio/word/${cleanPath}`;
    if (await offlineDb.hasAsset(requestKey)) return 0;

    const fullUrl =
      normalizeAudioUrl(relativeAudioUrl) ||
      (relativeAudioUrl.startsWith("http") ? relativeAudioUrl : `${WBW_CDN_URL}/${cleanPath}`);

    const res = await fetch(fullUrl);
    if (!res.ok) return 0;
    const blob = await res.blob();
    const size = blob.size;

    const derivedChapter =
      chapterIdHint || Number(cleanPath.match(/^wbw\/(\d+)_/)?.[1] || 0);

    await offlineDb.putAsset({
      key: requestKey,
      category: "word_audio",
      chapterId: derivedChapter,
      subKey: cleanPath,
      size,
      mimeType: blob.type || "audio/mpeg",
      blob,
      updatedAt: Date.now(),
    });
    return size;
  }

  public async cacheSurahVerses(chapterId: number, verses: Verse[]): Promise<number> {
    const requestKey = `https://offline.noor-quran/data/surah/${chapterId}`;
    const jsonString = JSON.stringify(verses);
    const blob = new Blob([jsonString], { type: "application/json" });
    await offlineDb.putAsset({
      key: requestKey,
      category: "data",
      chapterId,
      subKey: `surah:${chapterId}`,
      size: blob.size,
      mimeType: "application/json",
      blob,
      updatedAt: Date.now(),
    });
    return blob.size;
  }

  public async getCachedSurahVerses(chapterId: number): Promise<Verse[] | null> {
    let rawVerses: Verse[] | null = null;

    const record = await offlineDb.getAsset(`https://offline.noor-quran/data/surah/${chapterId}`);
    if (record?.blob) {
      try {
        rawVerses = JSON.parse(await record.blob.text()) as Verse[];
      } catch {
        rawVerses = null;
      }
    }

    if (!rawVerses) {
      const cache = await this.getDataCache();
      if (!cache) return null;
      const match = await cache.match(`https://offline.noor-quran/data/surah/${chapterId}`);
      if (!match) return null;
      try {
        rawVerses = (await match.json()) as Verse[];
      } catch {
        return null;
      }
    }

    return rawVerses.map((v) => ({
      ...v,
      text_indopak: v.text_indopak ? normalizeIndoPakArabicText(v.text_indopak) : v.text_indopak,
      words: (v.words || []).map((w) => ({
        ...w,
        text_indopak: w.text_indopak ? normalizeIndoPakArabicText(w.text_indopak) : w.text_indopak,
      })),
    }));
  }

  // --- Storage Usage & Cleanup ---

  public async getStorageBreakdown(): Promise<OfflineStorageBreakdown> {
    return offlineDb.getBreakdown();
  }

  public async getStorageUsage(): Promise<{ usageMB: number; quotaMB: number }> {
    const breakdown = await this.getStorageBreakdown();
    let quotaMB = 0;
    let usageBytes = breakdown.totalBytes;

    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        quotaMB = Math.round(((est.quota || 0) / (1024 * 1024)) * 10) / 10;
        if (usageBytes === 0 && est.usage) {
          usageBytes = est.usage;
        }
      } catch {
        // Ignore estimate error
      }
    }

    return {
      usageMB: Math.round((usageBytes / (1024 * 1024)) * 10) / 10,
      quotaMB,
    };
  }

  public async clearCategory(category: OfflineAssetCategory): Promise<void> {
    await offlineDb.deleteAssetsByCategories([category]);
    const all = await this.loadOfflineMeta();
    for (const meta of Object.values(all)) {
      if (category === "data") {
        meta.hasText = false;
        meta.textTranslationIds = [];
      } else if (category === "verse_audio") {
        meta.verseAudioReciters = [];
      } else if (category === "translation_audio") {
        meta.translationAudioVoices = [];
      } else if (category === "word_audio") {
        meta.hasWordAudio = false;
      }
      if (
        !meta.hasText &&
        meta.verseAudioReciters.length === 0 &&
        meta.translationAudioVoices.length === 0 &&
        !meta.hasWordAudio
      ) {
        delete this.metaCache[meta.chapterId];
        await offlineDb.deleteSurahMeta(meta.chapterId);
      } else {
        this.metaCache[meta.chapterId] = meta;
        await offlineDb.putSurahMeta(meta);
      }
    }
  }

  public async clearAudioOnly(): Promise<void> {
    await offlineDb.deleteAssetsByCategories(["verse_audio", "translation_audio", "word_audio"]);
    if (typeof window !== "undefined" && "caches" in window) {
      await caches.delete(AUDIO_CACHE_NAME);
    }
    const all = await this.loadOfflineMeta();
    for (const meta of Object.values(all)) {
      meta.verseAudioReciters = [];
      meta.translationAudioVoices = [];
      meta.hasWordAudio = false;
      if (!meta.hasText) {
        delete this.metaCache[meta.chapterId];
        await offlineDb.deleteSurahMeta(meta.chapterId);
      } else {
        this.metaCache[meta.chapterId] = meta;
        await offlineDb.putSurahMeta(meta);
      }
    }
  }

  public async clearAll(): Promise<void> {
    await offlineDb.clearAllAssets();
    await offlineDb.clearAllSurahMeta();
    await offlineDb.clearAllJobs();
    this.metaCache = {};
    if (typeof window !== "undefined") {
      if ("caches" in window) {
        await caches.delete(AUDIO_CACHE_NAME);
        await caches.delete(DATA_CACHE_NAME);
      }
      localStorage.removeItem(METADATA_KEY);
    }
  }

  public async deleteSurah(chapterId: number): Promise<void> {
    await offlineDb.deleteAssetsByChapter(chapterId);
    await offlineDb.deleteSurahMeta(chapterId);
    delete this.metaCache[chapterId];

    // Also clean legacy CacheStorage if any
    if (typeof window !== "undefined" && "caches" in window) {
      const [dataCache, audioCache] = await Promise.all([
        this.getDataCache(),
        this.getAudioCache(),
      ]);
      if (dataCache) {
        await dataCache.delete(`https://offline.noor-quran/data/surah/${chapterId}`);
      }
      if (audioCache) {
        const keys = await audioCache.keys();
        const suffixMatch = `/${chapterId}:`;
        await Promise.all(
          keys
            .filter(
              (req) =>
                (req.url.includes("/audio/verse/") || req.url.includes("/audio/translation/")) &&
                req.url.includes(suffixMatch)
            )
            .map((req) => audioCache.delete(req))
        );
      }
      const legacy = this.getOfflineMeta();
      delete legacy[chapterId];
      localStorage.setItem(METADATA_KEY, JSON.stringify(legacy));
    }
  }

  // --- Resumable Job Queue ---

  public async getPendingJob(): Promise<DownloadJobRecord | null> {
    return offlineDb.getLatestJob();
  }

  public async dismissPendingJob(jobId: string): Promise<void> {
    await offlineDb.deleteJob(jobId);
  }

  public async resumePendingJob(job: DownloadJobRecord): Promise<void> {
    const remaining = job.chapterIds.filter((id) => !job.completedChapterIds.includes(id));
    if (remaining.length === 0) {
      await offlineDb.deleteJob(job.id);
      return;
    }
    await this.runBatchJob(job, remaining);
  }

  // --- High-Level Download Operations ---

  public async downloadSurah(chapterId: number, options: DownloadOptions): Promise<void> {
    if (this.currentProgress.status === "downloading") {
      throw new Error("A download is already in progress");
    }
    this.isPaused = false;
    this.isCancelled = false;

    const job: DownloadJobRecord = {
      id: `surah-${chapterId}-${Date.now()}`,
      taskTitle: `Downloading Surah ${chapterId}`,
      chapterIds: [chapterId],
      completedChapterIds: [],
      options: {
        reciterId: options.reciterId,
        includeData: options.includeData ?? true,
        includeVerseAudio: options.includeVerseAudio ?? true,
        includeTranslationAudio: options.includeTranslationAudio ?? false,
        includeWordAudio: options.includeWordAudio ?? false,
        urduTranslationId: options.urduTranslationId,
        translationAudioVoice: options.translationAudioVoice,
      },
      totalBytes: 0,
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await offlineDb.putJob(job);

    await this.downloadSurahInternal(chapterId, job.options, false);
    if (!this.isCancelled) {
      await offlineDb.deleteJob(job.id);
    }
  }

  public async downloadChaptersBatch(
    chapterIds: number[],
    taskTitle: string,
    options: DownloadOptions
  ): Promise<void> {
    if (this.currentProgress.status === "downloading") {
      throw new Error("A download is already in progress");
    }
    if (chapterIds.length === 0) return;

    this.isPaused = false;
    this.isCancelled = false;

    const job: DownloadJobRecord = {
      id: `batch-${Date.now()}`,
      taskTitle,
      chapterIds,
      completedChapterIds: [],
      options: {
        reciterId: options.reciterId,
        includeData: options.includeData ?? true,
        includeVerseAudio: options.includeVerseAudio ?? true,
        includeTranslationAudio: options.includeTranslationAudio ?? false,
        includeWordAudio: options.includeWordAudio ?? false,
        urduTranslationId: options.urduTranslationId,
        translationAudioVoice: options.translationAudioVoice,
      },
      totalBytes: 0,
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await offlineDb.putJob(job);
    await this.runBatchJob(job, chapterIds);
  }

  private async runBatchJob(job: DownloadJobRecord, remainingChapters: number[]): Promise<void> {
    this.isPaused = false;
    this.isCancelled = false;

    const estTotalBytes = job.chapterIds.reduce(
      (sum, c) => sum + estimateSurahBytes(c, job.options).totalBytes,
      0
    );

    this.notify({
      status: "downloading",
      taskTitle: `${job.taskTitle} (~${formatBytes(estTotalBytes)})`,
      totalItems: job.chapterIds.length,
      completedItems: job.completedChapterIds.length,
      totalBytes: job.totalBytes,
      estimatedTotalBytes: estTotalBytes,
      currentItemName: "Preparing download queue...",
    });

    let totalBytesSum = job.totalBytes;

    for (let i = 0; i < remainingChapters.length; i++) {
      const c = remainingChapters[i];
      if (!(await this.waitIfPaused())) {
        job.status = "paused";
        job.updatedAt = Date.now();
        await offlineDb.putJob(job);
        return;
      }

      const overallIndex = job.completedChapterIds.length + 1;
      this.notify({
        taskTitle: `${job.taskTitle}: Surah ${c} (${overallIndex}/${job.chapterIds.length})`,
        currentChapterId: c,
        currentItemName: `Downloading Surah ${c}...`,
      });

      const surahBytes = await this.downloadSurahInternal(c, job.options, true);
      totalBytesSum += surahBytes;

      if (!this.isCancelled) {
        job.completedChapterIds.push(c);
        job.totalBytes = totalBytesSum;
        job.updatedAt = Date.now();
        await offlineDb.putJob(job);
      }

      this.notify({
        completedItems: job.completedChapterIds.length,
        totalBytes: totalBytesSum,
      });
    }

    if (!this.isCancelled) {
      await offlineDb.deleteJob(job.id);
      this.notify({
        status: "completed",
        taskTitle: `${job.taskTitle} complete (${formatBytes(totalBytesSum)})`,
        completedItems: job.chapterIds.length,
        totalItems: job.chapterIds.length,
        totalBytes: totalBytesSum,
        currentItemName: `100% Offline Ready (${formatBytes(totalBytesSum)} stored)`,
      });
    } else {
      await offlineDb.deleteJob(job.id);
    }
  }

  public async downloadFullQuran(options: DownloadOptions): Promise<void> {
    const allChapters = Array.from({ length: 114 }, (_, i) => i + 1);
    await this.downloadChaptersBatch(allChapters, "Downloading Complete Noble Quran", options);
  }

  private async downloadSurahInternal(
    chapterId: number,
    options: DownloadJobOptions,
    isBatchItem: boolean
  ): Promise<number> {
    const {
      reciterId = 7,
      includeData = true,
      includeVerseAudio = true,
      includeTranslationAudio = false,
      includeWordAudio = false,
      urduTranslationId = 234,
      translationAudioVoice = "urdu_shamshad_ali_khan_46kbps",
    } = options;

    const totalAyahs = CHAPTER_VERSE_COUNTS[chapterId - 1] || 7;
    const est = estimateSurahBytes(chapterId, options);
    const estimatedTotal =
      (includeData ? 1 : 0) +
      (includeVerseAudio ? totalAyahs : 0) +
      (includeTranslationAudio ? totalAyahs : 0) +
      (includeWordAudio ? totalAyahs * 11 : 0);

    if (!isBatchItem) {
      this.notify({
        status: "downloading",
        taskTitle: `Downloading Surah ${chapterId} (~${formatBytes(est.totalBytes)})`,
        currentChapterId: chapterId,
        totalItems: estimatedTotal,
        completedItems: 0,
        totalBytes: 0,
        estimatedTotalBytes: est.totalBytes,
        currentItemName: "Fetching Surah text & translations...",
      });
    }

    let completed = 0;
    let bytesSum = 0;
    let fetchedVerses: Verse[] = [];

    try {
      // 1. Fetch Surah text/translations (needed for data OR word-audio extraction)
      if (includeData || includeWordAudio) {
        if (!(await this.waitIfPaused())) return bytesSum;
        const totalPages = Math.ceil(totalAyahs / 50);
        for (let p = 1; p <= totalPages; p++) {
          if (!(await this.waitIfPaused())) return bytesSum;
          const res = await fetchVersesByChapter(chapterId, p, 50, 20, urduTranslationId);
          fetchedVerses = [...fetchedVerses, ...(res.verses || [])];
        }

        if (includeData) {
          const dataBytes = await this.cacheSurahVerses(chapterId, fetchedVerses);
          bytesSum += dataBytes;
          completed += 1;
          await this.updateSurahMeta(chapterId, (cur) => ({
            ...cur,
            hasText: true,
            textTranslationIds: Array.from(new Set([...cur.textTranslationIds, urduTranslationId])),
            totalBytes: cur.totalBytes + dataBytes,
          }));
          if (!isBatchItem) {
            this.notify({
              completedItems: completed,
              totalBytes: bytesSum,
              currentItemBytes: dataBytes,
              currentItemName: `Surah text & translations cached (${formatBytes(dataBytes)})`,
            });
          }
        }
      }

      // 2. Download Arabic Verse Recitation Audio (bounded concurrency)
      if (includeVerseAudio) {
        const ayahs = Array.from({ length: totalAyahs }, (_, idx) => idx + 1);
        for (let i = 0; i < ayahs.length; i += DOWNLOAD_CONCURRENCY) {
          if (!(await this.waitIfPaused())) return bytesSum;
          const batch = ayahs.slice(i, i + DOWNLOAD_CONCURRENCY);
          const sizes = await Promise.all(
            batch.map(async (ayahNum) => {
              const verseKey = `${chapterId}:${ayahNum}`;
              const audioUrl = await fetchVerseAudioUrl(reciterId, verseKey);
              if (!audioUrl) return 0;
              return this.cacheVerseAudio(reciterId, verseKey, audioUrl).catch(() => 0);
            })
          );
          const batchBytes = sizes.reduce((a, b) => a + b, 0);
          bytesSum += batchBytes;
          completed += batch.length;
          if (!isBatchItem) {
            this.notify({
              completedItems: completed,
              totalBytes: bytesSum,
              currentItemBytes: batchBytes,
              currentItemName: `Arabic Recitation ${chapterId}:${batch[batch.length - 1]}`,
            });
          }
        }
        await this.updateSurahMeta(chapterId, (cur) => ({
          ...cur,
          verseAudioReciters: Array.from(new Set([...cur.verseAudioReciters, reciterId])),
          totalBytes: cur.totalBytes + bytesSum,
        }));
      }

      // 3. Download Translation Audio (decoupled from Arabic verse audio)
      if (includeTranslationAudio && translationAudioVoice) {
        const ayahs = Array.from({ length: totalAyahs }, (_, idx) => idx + 1);
        for (let i = 0; i < ayahs.length; i += DOWNLOAD_CONCURRENCY) {
          if (!(await this.waitIfPaused())) return bytesSum;
          const batch = ayahs.slice(i, i + DOWNLOAD_CONCURRENCY);
          const sizes = await Promise.all(
            batch.map(async (ayahNum) => {
              const verseKey = `${chapterId}:${ayahNum}`;
              const trUrl = getTranslationAudioUrl(chapterId, ayahNum, translationAudioVoice);
              if (!trUrl) return 0;
              return this.cacheTranslationAudio(translationAudioVoice, verseKey, trUrl).catch(() => 0);
            })
          );
          const batchBytes = sizes.reduce((a, b) => a + b, 0);
          bytesSum += batchBytes;
          completed += batch.length;
          if (!isBatchItem) {
            this.notify({
              completedItems: completed,
              totalBytes: bytesSum,
              currentItemBytes: batchBytes,
              currentItemName: `Translation Audio ${chapterId}:${batch[batch.length - 1]}`,
            });
          }
        }
        await this.updateSurahMeta(chapterId, (cur) => ({
          ...cur,
          translationAudioVoices: Array.from(
            new Set([...cur.translationAudioVoices, translationAudioVoice])
          ),
        }));
      }

      // 4. Download Word-by-Word Pronunciation Audio (opt-in)
      if (includeWordAudio && fetchedVerses.length > 0) {
        const allWords: Word[] = [];
        fetchedVerses.forEach((v) => {
          (v.words || []).forEach((w) => {
            if (w.audio_url && !w.char_type_name?.includes("end")) {
              allWords.push(w);
            }
          });
        });

        if (!isBatchItem) {
          this.notify({ totalItems: completed + allWords.length });
        }

        for (let i = 0; i < allWords.length; i += DOWNLOAD_CONCURRENCY) {
          if (!(await this.waitIfPaused())) return bytesSum;
          const batch = allWords.slice(i, i + DOWNLOAD_CONCURRENCY);
          const sizes = await Promise.all(
            batch.map((word) =>
              this.cacheWordAudio(word.audio_url!, chapterId).catch(() => 0)
            )
          );
          const batchBytes = sizes.reduce((a, b) => a + b, 0);
          bytesSum += batchBytes;
          completed += batch.length;
          if (!isBatchItem) {
            this.notify({
              completedItems: completed,
              totalBytes: bytesSum,
              currentItemBytes: batchBytes,
              currentItemName: `Word: ${batch[0]?.text_uthmani || "Pronunciation"}`,
            });
          }
        }

        await this.updateSurahMeta(chapterId, (cur) => ({
          ...cur,
          hasWordAudio: true,
        }));
      }

      if (!isBatchItem) {
        this.notify({
          status: "completed",
          taskTitle: `Surah ${chapterId} downloaded (${formatBytes(bytesSum)})`,
          completedItems: this.currentProgress.totalItems,
          totalBytes: bytesSum,
          currentItemName: `100% Offline Ready (${formatBytes(bytesSum)} stored)`,
        });
      }
      return bytesSum;
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Download network error";
      console.error(`Download failed for Surah ${chapterId}:`, e);
      if (!isBatchItem) {
        this.notify({
          status: "error",
          taskTitle: `Failed to download Surah ${chapterId}`,
          errorMessage: message,
        });
      }
      return bytesSum;
    }
  }
}

export const offlineStorage = new OfflineDownloadManager();
