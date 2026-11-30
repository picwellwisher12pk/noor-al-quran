/**
 * Expands QURAN_70_VOCABULARY from 78 hand-curated words to the full Top 375
 * highest-frequency Quranic words using authentic data from:
 * - public/data/dictionary/words.json (all 114 surahs + QAC morphology)
 * - src/data/quranVersesCorpus.json (6,236 ayahs with English & Urdu translations)
 */

import fs from "fs";
import path from "path";
import { QURAN_70_VOCABULARY, QuranVocabWord, PartOfSpeechType, QuranVocabCategory } from "../src/data/quranVocabularyData";

function stripDiacritics(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[ٱأإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim();
}

function mapCategory(pos: PartOfSpeechType, en: string): {
  category: QuranVocabCategory;
  categoryLabelEn: string;
  categoryLabelAr: string;
} {
  const lower = en.toLowerCase();
  if (pos === "verb") {
    return {
      category: "verbs",
      categoryLabelEn: "High-Frequency Verbs",
      categoryLabelAr: "الأفعال الأكثر تكراراً",
    };
  }
  if (pos === "particle" || pos === "preposition") {
    return {
      category: "particles_prepositions",
      categoryLabelEn: "Prepositions & Particles",
      categoryLabelAr: "حروف الجر والأدوات",
    };
  }
  if (pos === "pronoun" || pos === "demonstrative") {
    return {
      category: "pronouns_pointers",
      categoryLabelEn: "Pronouns & Demonstratives",
      categoryLabelAr: "الضمائر وأسماء الإشارة",
    };
  }
  if (/(lord|allah|god|mercy|merciful|reveal|book|prophet|messenger|believe|faith|guidance|pray|worship|sin|forgive)/.test(lower)) {
    return {
      category: "theology_faith",
      categoryLabelEn: "Divine Names & Revelation",
      categoryLabelAr: "أسماء الله الحسنى والوحي",
    };
  }
  if (/(paradise|garden|fire|hell|hereafter|resurrection|punishment|reward|eternal|judgment)/.test(lower)) {
    return {
      category: "hereafter",
      categoryLabelEn: "Hereafter, Paradise & Hell",
      categoryLabelAr: "الآخرة والجنة والنار",
    };
  }
  if (/(heaven|sky|earth|water|sun|moon|night|day|light|darkness|mountain|sea|tree|create)/.test(lower)) {
    return {
      category: "creation_nature",
      categoryLabelEn: "Cosmos, Heavens & Earth",
      categoryLabelAr: "الخلق والسماوات والأرض",
    };
  }
  if (/(time|before|after|until|when|where|between|upon|above|under|place)/.test(lower)) {
    return {
      category: "time_space",
      categoryLabelEn: "Time, Place & Relational",
      categoryLabelAr: "الزمان والمكان والعلاقات",
    };
  }
  return {
    category: "humanity_society",
    categoryLabelEn: "Humanity & Righteous Deeds",
    categoryLabelAr: "الإنسان والمؤمنون والأعمال",
  };
}

function mapPos(posCategory: "ism" | "fil" | "harf", posLabelEn: string): PartOfSpeechType {
  if (posCategory === "fil") return "verb";
  if (posCategory === "harf") {
    if (posLabelEn.toLowerCase().includes("preposition")) return "preposition";
    return "particle";
  }
  const lower = posLabelEn.toLowerCase();
  if (lower.includes("demonstrative")) return "demonstrative";
  if (lower.includes("pronoun")) return "pronoun";
  return "noun";
}

function main() {
  const wordsData = JSON.parse(fs.readFileSync(path.resolve("public/data/dictionary/words.json"), "utf8"));
  const corpus: Array<{
    surah_number: number;
    ayah_number: number;
    arabic_text: string;
    english_translation: string;
    urdu_translation: string;
    surah_name_arabic: string;
    surah_name_english: string;
  }> = JSON.parse(fs.readFileSync(path.resolve("src/data/quranVersesCorpus.json"), "utf8"));

  const verseMap = new Map<string, (typeof corpus)[number]>();
  for (const v of corpus) {
    verseMap.set(`${v.surah_number}:${v.ayah_number}`, v);
  }

  // Track existing bare Arabic words from the hand-curated base entries (exclude previous top375_ entries)
  const baseWords = QURAN_70_VOCABULARY.filter((w) => !w.id.startsWith("top375_"));
  const existingBare = new Set<string>();
  for (const w of baseWords) {
    existingBare.add(stripDiacritics(w.arabic));
  }

  const targetExtras = 375 - baseWords.length;
  const extras: QuranVocabWord[] = [];

  for (const entry of wordsData.words) {
    if (extras.length >= targetExtras) break;
    const bare = stripDiacritics(entry.lemma || entry.textUthmani);
    if (!bare || existingBare.has(bare)) continue;
    existingBare.add(bare);

    const pos = mapPos(entry.posCategory, entry.posLabelEn || "");
    const cat = mapCategory(pos, entry.translationEn || "");
    const verseKey: string = entry.sampleVerses?.[0] || "1:1";
    const [sStr, aStr] = verseKey.split(":");
    const surahNum = Number(sStr) || 1;
    const ayahNum = Number(aStr) || 1;
    const ayahData = verseMap.get(verseKey);

    extras.push({
      id: `top375_${entry.id}`,
      arabic: entry.textUthmani,
      transliteration: entry.transliteration || entry.lemma,
      english: entry.translationEn || "Quranic term",
      urdu: entry.translationEn || "", // Fallback to English when Urdu gloss isn't hand-authored
      frequency: entry.frequency,
      pos,
      posLabelEn: entry.posLabelEn || "Noun",
      posLabelAr: entry.posLabelAr || "اسم",
      root: entry.rootSpaced || undefined,
      category: cat.category,
      categoryLabelEn: cat.categoryLabelEn,
      categoryLabelAr: cat.categoryLabelAr,
      semanticClusterId: `cluster_${cat.category}`,
      semanticClusterTitle: cat.categoryLabelEn,
      semanticClusterTitleAr: cat.categoryLabelAr,
      sampleAyah: {
        surah: surahNum,
        ayah: ayahNum,
        surahName: ayahData?.surah_name_english || `Surah ${surahNum}`,
        surahNameAr: ayahData?.surah_name_arabic || `سورة ${surahNum}`,
        verseText: ayahData?.arabic_text || entry.textUthmani,
        highlightWord: entry.textUthmani,
        englishText: ayahData?.english_translation || entry.translationEn || "",
        urduText: ayahData?.urdu_translation || "",
      },
      audioVerseKey: verseKey,
      audioUrl: entry.audioUrl || undefined,
    });
  }

  const outPath = path.resolve("src/data/quranVocabularyTop375.json");
  fs.writeFileSync(outPath, JSON.stringify(extras), "utf8");
  console.log(`✅ Generated ${extras.length} additional high-frequency words -> ${outPath}`);
  console.log(`✅ Combined pool size: ${baseWords.length + extras.length} words`);
}

main();
