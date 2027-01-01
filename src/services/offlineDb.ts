/**
 * IndexedDB persistence & LRU object-URL manager for Noor-ul-Quran offline storage.
 * Replaces fragile CacheStorage + localStorage metadata with durable structured storage.
 */

export type OfflineAssetCategory =
  | "data"
  | "verse_audio"
  | "translation_audio"
  | "word_audio";

export interface OfflineAssetRecord {
  key: string;
  category: OfflineAssetCategory;
  chapterId: number;
  subKey: string;
  size: number;
  mimeType: string;
  blob: Blob;
  updatedAt: number;
}

export interface OfflineSurahMeta {
  chapterId: number;
  hasText: boolean;
  textTranslationIds: number[];
  verseAudioReciters: number[];
  translationAudioVoices: string[];
  hasWordAudio: boolean;
  totalBytes: number;
  updatedAt: number;
}

export interface DownloadJobOptions {
  reciterId: number;
  includeData: boolean;
  includeVerseAudio: boolean;
  includeTranslationAudio: boolean;
  includeWordAudio: boolean;
  urduTranslationId?: number;
  translationAudioVoice?: string;
}

export interface DownloadJobRecord {
  id: string;
  taskTitle: string;
  chapterIds: number[];
  completedChapterIds: number[];
  options: DownloadJobOptions;
  totalBytes: number;
  status: "active" | "paused";
  createdAt: number;
  updatedAt: number;
}

export interface OfflineStorageBreakdown {
  dataBytes: number;
  verseAudioBytes: number;
  translationAudioBytes: number;
  wordAudioBytes: number;
  totalBytes: number;
  assetCount: number;
}

const DB_NAME = "noor-quran-offline-db";
const DB_VERSION = 1;
const STORE_ASSETS = "assets";
const STORE_META = "surah_meta";
const STORE_JOBS = "jobs";
const MAX_OBJECT_URLS = 40;

class OfflineDbClient {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private persistRequested = false;
  private objectUrlCache = new Map<string, string>();

  public async requestPersistentStorage(): Promise<void> {
    if (this.persistRequested || typeof navigator === "undefined") return;
    this.persistRequested = true;
    try {
      if (navigator.storage?.persist) {
        await navigator.storage.persist();
      }
    } catch {
      // Ignore unsupported environments
    }
  }

  public getOrCreateObjectUrl(cacheKey: string, blob: Blob): string {
    const existing = this.objectUrlCache.get(cacheKey);
    if (existing) {
      // Refresh LRU position
      this.objectUrlCache.delete(cacheKey);
      this.objectUrlCache.set(cacheKey, existing);
      return existing;
    }

    const url = URL.createObjectURL(blob);
    this.objectUrlCache.set(cacheKey, url);

    if (this.objectUrlCache.size > MAX_OBJECT_URLS) {
      const oldestKey = this.objectUrlCache.keys().next().value;
      if (oldestKey) {
        const oldestUrl = this.objectUrlCache.get(oldestKey);
        this.objectUrlCache.delete(oldestKey);
        if (oldestUrl) {
          URL.revokeObjectURL(oldestUrl);
        }
      }
    }

    return url;
  }

  public revokeAllObjectUrls(): void {
    this.objectUrlCache.forEach((url) => URL.revokeObjectURL(url));
    this.objectUrlCache.clear();
  }

  private open(): Promise<IDBDatabase | null> {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      return Promise.resolve(null);
    }
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_ASSETS)) {
            const assets = db.createObjectStore(STORE_ASSETS, { keyPath: "key" });
            assets.createIndex("chapterId", "chapterId", { unique: false });
            assets.createIndex("category", "category", { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_META)) {
            db.createObjectStore(STORE_META, { keyPath: "chapterId" });
          }
          if (!db.objectStoreNames.contains(STORE_JOBS)) {
            db.createObjectStore(STORE_JOBS, { keyPath: "id" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  private txPromise<T>(
    db: IDBDatabase,
    storeNames: string | string[],
    mode: IDBTransactionMode,
    fn: (tx: IDBTransaction) => IDBRequest<T>
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeNames, mode);
      const req = fn(tx);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  // --- Assets ---

  public async getAsset(key: string): Promise<OfflineAssetRecord | null> {
    const db = await this.open();
    if (!db) return null;
    try {
      const res = await this.txPromise<OfflineAssetRecord | undefined>(
        db,
        STORE_ASSETS,
        "readonly",
        (tx) => tx.objectStore(STORE_ASSETS).get(key)
      );
      return res ?? null;
    } catch {
      return null;
    }
  }

  public async hasAsset(key: string): Promise<boolean> {
    const db = await this.open();
    if (!db) return false;
    try {
      const count = await this.txPromise<number>(db, STORE_ASSETS, "readonly", (tx) =>
        tx.objectStore(STORE_ASSETS).count(key)
      );
      return count > 0;
    } catch {
      return false;
    }
  }

  public async putAsset(record: OfflineAssetRecord): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await this.requestPersistentStorage();
    await this.txPromise(db, STORE_ASSETS, "readwrite", (tx) =>
      tx.objectStore(STORE_ASSETS).put(record)
    );
  }

  public async deleteAssetsByChapter(
    chapterId: number,
    categories?: OfflineAssetCategory[]
  ): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSETS, "readwrite");
      const index = tx.objectStore(STORE_ASSETS).index("chapterId");
      const req = index.openCursor(IDBKeyRange.only(chapterId));
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const val = cursor.value as OfflineAssetRecord;
        if (!categories || categories.includes(val.category)) {
          this.objectUrlCache.delete(val.key);
          cursor.delete();
        }
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async deleteAssetsByCategories(categories: OfflineAssetCategory[]): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSETS, "readwrite");
      const store = tx.objectStore(STORE_ASSETS);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const val = cursor.value as OfflineAssetRecord;
        if (categories.includes(val.category)) {
          this.objectUrlCache.delete(val.key);
          cursor.delete();
        }
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async clearAllAssets(): Promise<void> {
    const db = await this.open();
    if (!db) return;
    this.revokeAllObjectUrls();
    await this.txPromise(db, STORE_ASSETS, "readwrite", (tx) =>
      tx.objectStore(STORE_ASSETS).clear()
    );
  }

  public async getBreakdown(): Promise<OfflineStorageBreakdown> {
    const empty: OfflineStorageBreakdown = {
      dataBytes: 0,
      verseAudioBytes: 0,
      translationAudioBytes: 0,
      wordAudioBytes: 0,
      totalBytes: 0,
      assetCount: 0,
    };
    const db = await this.open();
    if (!db) return empty;

    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS, "readonly");
      const req = tx.objectStore(STORE_ASSETS).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          empty.totalBytes =
            empty.dataBytes +
            empty.verseAudioBytes +
            empty.translationAudioBytes +
            empty.wordAudioBytes;
          resolve(empty);
          return;
        }
        const val = cursor.value as OfflineAssetRecord;
        const size = val.size || val.blob?.size || 0;
        empty.assetCount += 1;
        switch (val.category) {
          case "data":
            empty.dataBytes += size;
            break;
          case "verse_audio":
            empty.verseAudioBytes += size;
            break;
          case "translation_audio":
            empty.translationAudioBytes += size;
            break;
          case "word_audio":
            empty.wordAudioBytes += size;
            break;
        }
        cursor.continue();
      };
      req.onerror = () => resolve(empty);
    });
  }

  // --- Surah Metadata ---

  public async getAllSurahMeta(): Promise<Record<number, OfflineSurahMeta>> {
    const db = await this.open();
    if (!db) return {};
    try {
      const list = await this.txPromise<OfflineSurahMeta[]>(
        db,
        STORE_META,
        "readonly",
        (tx) => tx.objectStore(STORE_META).getAll()
      );
      const map: Record<number, OfflineSurahMeta> = {};
      for (const item of list || []) {
        map[item.chapterId] = item;
      }
      return map;
    } catch {
      return {};
    }
  }

  public async putSurahMeta(meta: OfflineSurahMeta): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await this.txPromise(db, STORE_META, "readwrite", (tx) =>
      tx.objectStore(STORE_META).put(meta)
    );
  }

  public async deleteSurahMeta(chapterId: number): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await this.txPromise(db, STORE_META, "readwrite", (tx) =>
      tx.objectStore(STORE_META).delete(chapterId)
    );
  }

  public async clearAllSurahMeta(): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await this.txPromise(db, STORE_META, "readwrite", (tx) =>
      tx.objectStore(STORE_META).clear()
    );
  }

  // --- Resumable Jobs ---

  public async getLatestJob(): Promise<DownloadJobRecord | null> {
    const db = await this.open();
    if (!db) return null;
    try {
      const jobs = await this.txPromise<DownloadJobRecord[]>(
        db,
        STORE_JOBS,
        "readonly",
        (tx) => tx.objectStore(STORE_JOBS).getAll()
      );
      if (!jobs || jobs.length === 0) return null;
      jobs.sort((a, b) => b.updatedAt - a.updatedAt);
      return jobs[0];
    } catch {
      return null;
    }
  }

  public async putJob(job: DownloadJobRecord): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await this.txPromise(db, STORE_JOBS, "readwrite", (tx) =>
      tx.objectStore(STORE_JOBS).put(job)
    );
  }

  public async deleteJob(id: string): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await this.txPromise(db, STORE_JOBS, "readwrite", (tx) =>
      tx.objectStore(STORE_JOBS).delete(id)
    );
  }

  public async clearAllJobs(): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await this.txPromise(db, STORE_JOBS, "readwrite", (tx) =>
      tx.objectStore(STORE_JOBS).clear()
    );
  }
}

export const offlineDb = new OfflineDbClient();
