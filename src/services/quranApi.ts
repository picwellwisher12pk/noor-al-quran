import { Chapter, Verse, Reciter, Juz, Tafsir, SearchResultItem, Word } from "@/types/quran";
import { offlineStorage } from "./offlineStorage";
import { isValidVerseKey, sanitizeSearchQuery } from "@/utils/security";
import { normalizeIndoPakArabicText } from "@/utils/quranWaqfMarks";

const BASE_URL = "https://api.quran.com/api/v4";
export const AUDIO_CDN_URL = "https://verses.quran.com";
export const WBW_CDN_URL = "https://audio.qurancdn.com";

/** Resilient fetch with exponential backoff retry for transient network/API hiccups */
async function resilientFetch(url: string, retries = 3, delayMs = 1000): Promise<Response> {
  let lastError: any;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
        return res;
      }
      if (i < retries - 1) {
        await new Promise((r) => setTimeout(r, delayMs * Math.pow(1.5, i)));
      }
    } catch (err: any) {
      lastError = err;
      if (i < retries - 1) {
        await new Promise((r) => setTimeout(r, delayMs * Math.pow(1.5, i)));
      }
    }
  }
  throw lastError || new Error(`Failed to fetch ${url} after ${retries} attempts`);
}

// In-memory cache for chapters & reciters
let cachedChapters: Chapter[] | null = null;
let cachedReciters: Reciter[] | null = null;
let cachedJuzs: Juz[] | null = null;
const chapterVersesCache = new Map<string, { verses: Verse[]; pagination: { total_records: number; total_pages: number; current_page: number } }>();

export interface TafsirOption {
  id: number;
  name: string;
  author: string;
  language: "english" | "urdu" | "arabic";
  slug: string;
}

export const AVAILABLE_TAFSIRS: TafsirOption[] = [
  // English
  { id: 169, name: "Ibn Kathir (Abridged)", author: "Hafiz Ibn Kathir", language: "english", slug: "en-ibn-kathir" },
  { id: 168, name: "Ma'arif al-Qur'an", author: "Mufti Muhammad Shafi", language: "english", slug: "en-maarif" },
  { id: 817, name: "Tazkirul Quran", author: "Maulana Wahiduddin Khan", language: "english", slug: "en-tazkir" },
  // Urdu
  { id: 160, name: "تفسیر ابن کثیر (اردو)", author: "حافظ ابن کثیر", language: "urdu", slug: "ur-ibn-kathir" },
  { id: 159, name: "بیان القرآن", author: "ڈاکٹر اسرار احمد", language: "urdu", slug: "ur-bayan-ul-quran" },
  { id: 157, name: "فی ظلال القرآن", author: "سید قطب", language: "urdu", slug: "ur-fi-zilal" },
  { id: 818, name: "تذکیر القرآن", author: "مولانا وحید الدین خان", language: "urdu", slug: "ur-tazkir" },
  // Arabic
  { id: 16, name: "التفسير الميسر", author: "المیسر", language: "arabic", slug: "ar-muyassar" },
  { id: 14, name: "تفسير ابن كثير", author: "ابن كثير", language: "arabic", slug: "ar-ibn-kathir" },
  { id: 15, name: "تفسير الطبري", author: "الطبري", language: "arabic", slug: "ar-tabari" },
  { id: 91, name: "تيسير الكريم الرحمن (السعدي)", author: "السعدي", language: "arabic", slug: "ar-saadi" },
  { id: 90, name: "تفسير القرطبي", author: "القرطبي", language: "arabic", slug: "ar-qurtubi" },
];

/**
 * Determines whether the specified Tafsir commentary is Right-to-Left (Urdu/Arabic).
 */
export function isRtlTafsir(tafsirId: number): boolean {
  const option = AVAILABLE_TAFSIRS.find((t) => t.id === tafsirId);
  return option ? option.language === "urdu" || option.language === "arabic" : false;
}

/**
 * Returns the TafsirOption metadata for a given tafsirId.
 */
export function getTafsirOption(tafsirId: number): TafsirOption {
  return AVAILABLE_TAFSIRS.find((t) => t.id === tafsirId) || AVAILABLE_TAFSIRS[0];
}

export interface TranslationOption {
  id: number;
  name: string;
  author: string;
  language: "english" | "urdu";
}

export const AVAILABLE_TRANSLATIONS: TranslationOption[] = [
  // English
  { id: 20, name: "Saheeh International", author: "Saheeh International", language: "english" },
  { id: 85, name: "Abdel Haleem", author: "M.A.S. Abdel Haleem", language: "english" },
  { id: 84, name: "Mufti Taqi Usmani", author: "Taqi Usmani", language: "english" },
  // Urdu
  { id: 234, name: "فاتح محمد جالندھری", author: "Fatah Muhammad Jalandhari", language: "urdu" },
  { id: 97, name: "تفہیم القرآن (مودودی)", author: "Syed Abul Ala Maududi", language: "urdu" },
  { id: 54, name: "مولانا محمد جوناگڑھی", author: "Maulana Muhammad Junagarhi", language: "urdu" },
  { id: 158, name: "بیان القرآن (ڈاکٹر اسرار احمد)", author: "Dr. Israr Ahmad", language: "urdu" },
  { id: 151, name: "شیخ الہند محمود الحسن", author: "Shaykh al-Hind Mahmud al-Hasan", language: "urdu" },
];

export async function fetchChapters(): Promise<Chapter[]> {
  if (cachedChapters && cachedChapters.length > 0) {
    return cachedChapters;
  }
  try {
    const [resEn, resUr] = await Promise.all([
      resilientFetch(`${BASE_URL}/chapters?language=en`),
      resilientFetch(`${BASE_URL}/chapters?language=ur`).catch(() => null),
    ]);
    if (!resEn.ok) throw new Error(`Failed to fetch chapters: ${resEn.statusText}`);
    const dataEn = await resEn.json();
    const chaptersList = (dataEn.chapters || []) as Chapter[];

    if (resUr && resUr.ok) {
      try {
        const dataUr = await resUr.json();
        const urduMap = new Map<number, { language_name: string; name: string }>();
        for (const c of dataUr.chapters || []) {
          urduMap.set(c.id, c.translated_name);
        }
        for (const chap of chaptersList) {
          if (urduMap.has(chap.id)) {
            chap.translated_name_urdu = urduMap.get(chap.id);
          }
        }
      } catch (e) {
        console.warn("Failed to parse Urdu chapter translations:", e);
      }
    }

    cachedChapters = chaptersList;
    return cachedChapters;
  } catch (err) {
    console.error("fetchChapters error:", err);
    throw err;
  }
}

export async function fetchChapter(chapterId: number | string): Promise<Chapter | null> {
  const chapters = await fetchChapters();
  return chapters.find((c) => c.id === Number(chapterId)) || null;
}

export async function fetchVersesByChapter(
  chapterId: number | string,
  page = 1,
  perPage = 50,
  englishTranslationId = 20, // Saheeh International
  urduTranslationId = 234 // Fatah Muhammad Jalandhari
): Promise<{ verses: Verse[]; pagination: { total_records: number; total_pages: number; current_page: number } }> {
  try {
    const cacheKey = `${chapterId}_${page}_${perPage}_${englishTranslationId}_${urduTranslationId}`;
    if (chapterVersesCache.has(cacheKey)) {
      return chapterVersesCache.get(cacheKey)!;
    }

    // Check if Surah data is available in offline storage first
    if (typeof window !== "undefined") {
      try {
        const cached = await offlineStorage.getCachedSurahVerses(Number(chapterId));
        if (cached && cached.length > 0) {
          const start = (page - 1) * perPage;
          const pagedVerses = cached.slice(start, start + perPage).map((v) => ({
            ...v,
            text_indopak: v.text_indopak ? normalizeIndoPakArabicText(v.text_indopak) : v.text_indopak,
            words: v.words?.map((w) => ({
              ...w,
              text_indopak: w.text_indopak ? normalizeIndoPakArabicText(w.text_indopak) : w.text_indopak,
            })),
          }));
          if (pagedVerses.length > 0) {
            return {
              verses: pagedVerses,
              pagination: {
                total_records: cached.length,
                total_pages: Math.ceil(cached.length / perPage),
                current_page: page,
              },
            };
          }
        }
      } catch {
        // Fall back to live network fetch
      }
    }

    const paramsEn = new URLSearchParams({
      language: "en",
      words: "true",
      translations: String(englishTranslationId),
      fields: "text_uthmani,text_indopak,chapter_id,verse_number,verse_key,juz_number,hizb_number,rub_el_hizb_number,page_number,sajdah_number",
      word_fields: "verse_key,verse_id,page_number,location,text_uthmani,text_indopak,audio_url",
      page: String(page),
      per_page: String(perPage),
    });

    const paramsUr = new URLSearchParams({
      language: "ur",
      words: "true",
      translations: String(urduTranslationId),
      page: String(page),
      per_page: String(perPage),
    });

    // Concurrently fetch English verses & Uthmani text along with Urdu translations in parallel!
    const [resEn, resUr] = await Promise.all([
      resilientFetch(`${BASE_URL}/verses/by_chapter/${chapterId}?${paramsEn.toString()}`),
      resilientFetch(`${BASE_URL}/verses/by_chapter/${chapterId}?${paramsUr.toString()}`, 2, 600).catch((urErr) => {
        console.warn(`Urdu translation fetch fallback for Surah ${chapterId}:`, urErr);
        return null;
      }),
    ]);

    if (!resEn || !resEn.ok) throw new Error(`Failed to fetch verses: ${resEn?.statusText || "Network error"}`);
    const dataEn = await resEn.json();

    let dataUr: any = { verses: [] };
    if (resUr && resUr.ok) {
      try {
        dataUr = await resUr.json();
      } catch {}
    }

    // Merge Urdu translations into each verse
    const urduMap = new Map<string, any>();
    for (const v of dataUr.verses || []) {
      if (v.translations && v.translations[0]) {
        urduMap.set(v.verse_key, v.translations[0]);
      }
    }

    const mergedVerses: Verse[] = (dataEn.verses || []).map((v: Verse, vIdx: number) => {
      const urduTranslation = urduMap.get(v.verse_key);
      const translations = [...(v.translations || [])];
      if (urduTranslation) {
        translations.push(urduTranslation);
      }

      // Merge Urdu word-by-word glosses and auto-normalize Indo-Pak script PUA marks
      const urduVerseWords = dataUr.verses?.[vIdx]?.words;
      const mergedWords = (v.words || []).map((word: Word, wIdx: number) => {
        const urduWord = urduVerseWords?.[wIdx];
        return {
          ...word,
          text_indopak: word.text_indopak ? normalizeIndoPakArabicText(word.text_indopak) : word.text_indopak,
          translation_urdu: urduWord?.translation
            ? {
                text: urduWord.translation.text,
                language_name: "urdu",
              }
            : undefined,
        };
      });

      return {
        ...v,
        text_indopak: v.text_indopak ? normalizeIndoPakArabicText(v.text_indopak) : v.text_indopak,
        words: mergedWords,
        translations,
      };
    });

    const result = {
      verses: mergedVerses,
      pagination: dataEn.pagination || { total_records: 0, total_pages: 1, current_page: page },
    };
    chapterVersesCache.set(cacheKey, result);
    return result;
  } catch (err) {
    console.error("fetchVersesByChapter error:", err);
    throw err;
  }
}

export async function fetchReciters(): Promise<Reciter[]> {
  if (cachedReciters && cachedReciters.length > 0) {
    return cachedReciters;
  }
  try {
    const res = await fetch(`${BASE_URL}/resources/recitations?language=en`);
    if (!res.ok) throw new Error(`Failed to fetch reciters: ${res.statusText}`);
    const data = await res.json();
    cachedReciters = data.recitations || [];
    return cachedReciters as Reciter[];
  } catch (err) {
    console.error("fetchReciters error:", err);
    throw err;
  }
}

export async function fetchChapterAudio(reciterId: number, chapterId: number): Promise<string | null> {
  try {
    const res = await fetch(`${BASE_URL}/chapter_recitations/${reciterId}/${chapterId}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.audio_file?.audio_url || null;
  } catch (err) {
    console.error("fetchChapterAudio error:", err);
    return null;
  }
}

export async function fetchVerseAudioUrl(reciterId: number, verseKey: string): Promise<string | null> {
  if (!isValidVerseKey(verseKey)) return null;
  try {
    const res = await fetch(`${BASE_URL}/recitations/${reciterId}/by_ayah/${verseKey}`);
    if (!res.ok) return null;
    const data = await res.json();
    const relativeUrl = data.audio_files?.[0]?.url;
    if (!relativeUrl) return null;
    return relativeUrl.startsWith("http") ? relativeUrl : `${AUDIO_CDN_URL}/${relativeUrl}`;
  } catch (err) {
    console.error("fetchVerseAudioUrl error:", err);
    return null;
  }
}

export async function fetchJuzs(): Promise<Juz[]> {
  if (cachedJuzs && cachedJuzs.length > 0) {
    return cachedJuzs;
  }
  try {
    const res = await fetch(`${BASE_URL}/juzs`);
    if (!res.ok) throw new Error(`Failed to fetch juzs: ${res.statusText}`);
    const data = await res.json();
    const uniqueMap = new Map<number, Juz>();
    for (const j of data.juzs || []) {
      if (!uniqueMap.has(j.juz_number)) {
        uniqueMap.set(j.juz_number, j);
      }
    }
    cachedJuzs = Array.from(uniqueMap.values()).sort((a, b) => a.juz_number - b.juz_number);
    return cachedJuzs;
  } catch (err) {
    console.error("fetchJuzs error:", err);
    throw err;
  }
}

export async function fetchTafsirForAyah(
  tafsirId = 169,
  verseKey: string
): Promise<{ text: string; author: string; name: string } | null> {
  if (!isValidVerseKey(verseKey)) return null;
  try {
    const res = await fetch(`${BASE_URL}/tafsirs/${tafsirId}/by_ayah/${verseKey}`);
    if (!res.ok) return null;
    const data = await res.json();
    const matchedOption = AVAILABLE_TAFSIRS.find((t) => t.id === tafsirId);
    return {
      text: data.tafsir?.text || "No Tafsir text available for this ayah in the selected commentary.",
      author: data.tafsir?.author_name || matchedOption?.author || "Commentary Author",
      name: matchedOption?.name || "Tafsir",
    };
  } catch (err) {
    console.error("fetchTafsirForAyah error:", err);
    return null;
  }
}

export async function searchQuran(query: string, page = 1): Promise<{ results: SearchResultItem[]; total: number }> {
  const sanitized = sanitizeSearchQuery(query);
  if (!sanitized) return { results: [], total: 0 };
  try {
    const res = await fetch(
      `${BASE_URL}/search?q=${encodeURIComponent(sanitized)}&size=20&page=${page}&language=en`
    );
    if (!res.ok) throw new Error("Search failed");
    const data = await res.json();
    return {
      results: data.search?.results || [],
      total: data.search?.total_results || 0,
    };
  } catch (err) {
    console.error("searchQuran error:", err);
    return { results: [], total: 0 };
  }
}

/**
 * Returns the CDN audio URL for verse translations (Urdu / English) hosted on everyayah.com
 */
export function getTranslationAudioUrl(chapterId: number, verseNumber: number, voice: string): string {
  const padSurah = String(chapterId).padStart(3, "0");
  const padAyah = String(verseNumber).padStart(3, "0");

  if (voice.startsWith("urdu_")) {
    return `https://everyayah.com/data/translations/${voice}/${padSurah}${padAyah}.mp3`;
  }
  if (voice === "Sahih_Intnl_Ibrahim_Walk_192kbps") {
    return `https://everyayah.com/data/English/Sahih_Intnl_Ibrahim_Walk_192kbps/${padSurah}${padAyah}.mp3`;
  }
  return `https://everyayah.com/data/translations/${voice}/${padSurah}${padAyah}.mp3`;
}
