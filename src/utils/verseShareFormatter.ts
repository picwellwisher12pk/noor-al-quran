import { Verse } from "@/types/quran";
import { AVAILABLE_TRANSLATIONS } from "@/services/quranApi";
import { normalizeIndoPakArabicText } from "@/utils/quranWaqfMarks";
import { getSurahUrduMeta } from "@/data/surahNamesUrdu";

export interface VerseShareContentOptions {
  includeArabic: boolean;
  includeEnglish: boolean;
  includeUrdu: boolean;
  includeReference: boolean;
  includeWatermark: boolean;
  arabicScript: "uthmani" | "indopak";
}

export interface ExtractedVerseTranslations {
  englishText: string;
  englishTranslator: string;
  urduText: string;
  urduTranslator: string;
}

export interface VerseSharePayload {
  verse: Verse;
  chapterName: string;
  chapterArabic?: string;
}

/**
 * Removes HTML tags (including footnote <sup> markers) and decodes common HTML entities
 * so shared text and generated images never show raw markup or stray footnote numbers.
 */
export function stripTranslationHtml(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Extracts and cleans English & Urdu translations from a Verse object,
 * matching the user's selected Urdu translation ID when available.
 */
export function extractVerseTranslations(
  verse: Verse,
  selectedUrduTranslationId: number
): ExtractedVerseTranslations {
  const translations = verse.translations || [];

  const urduEntry = translations.find(
    (t) =>
      t.resource_id === selectedUrduTranslationId ||
      [234, 97, 54, 158, 151].includes(t.resource_id) ||
      /[\u0600-\u06FF]/.test(t.text)
  );

  const englishEntry = translations.find(
    (t) => t !== urduEntry && /[a-zA-Z]/.test(t.text)
  );

  const urduMeta = urduEntry
    ? AVAILABLE_TRANSLATIONS.find((tr) => tr.id === urduEntry.resource_id)
    : undefined;
  const englishMeta = englishEntry
    ? AVAILABLE_TRANSLATIONS.find((tr) => tr.id === englishEntry.resource_id)
    : undefined;

  return {
    englishText: englishEntry ? stripTranslationHtml(englishEntry.text) : "",
    englishTranslator: englishMeta?.name || "English Translation",
    urduText: urduEntry ? stripTranslationHtml(urduEntry.text) : "",
    urduTranslator: urduMeta?.name || "اردو ترجمہ",
  };
}

/**
 * Resolves the Arabic text for sharing based on the chosen script.
 */
export function getShareArabicText(
  verse: Verse,
  script: "uthmani" | "indopak"
): string {
  if (script === "indopak" && verse.text_indopak) {
    return normalizeIndoPakArabicText(verse.text_indopak);
  }
  return verse.text_uthmani || "";
}

/**
 * Formats a verse and its selected translations into clean plain text
 * for clipboard copy or native text sharing.
 */
export function formatVerseShareText(
  payload: VerseSharePayload,
  translations: ExtractedVerseTranslations,
  options: VerseShareContentOptions
): string {
  const sections: string[] = [];

  if (options.includeArabic) {
    const arabic = getShareArabicText(payload.verse, options.arabicScript);
    if (arabic) sections.push(arabic);
  }

  if (options.includeUrdu && translations.urduText) {
    sections.push(translations.urduText);
  }

  if (options.includeEnglish && translations.englishText) {
    sections.push(`"${translations.englishText}"`);
  }

  if (options.includeReference) {
    const urduSurah = getSurahUrduMeta(payload.verse.chapter_id).name_urdu;
    const refParts = [`Surah ${payload.chapterName} (${payload.verse.verse_key})`];
    if (payload.chapterArabic && options.includeArabic) {
      refParts.push(payload.chapterArabic);
    } else if (options.includeUrdu && urduSurah) {
      refParts.push(urduSurah);
    }
    sections.push(`— ${refParts.join(" • ")}`);
  }

  if (options.includeWatermark) {
    sections.push("Shared via Noor-ul-Quran");
  }

  return sections.join("\n");
}
