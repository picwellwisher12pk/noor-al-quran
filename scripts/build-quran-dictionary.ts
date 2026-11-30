/**
 * Complete Quranic Dictionary Builder
 *
 * Generates 3 offline-first JSON datasets in public/data/dictionary/:
 * 1. letters.json — All 28 Arabic letters with Makharij, forms, and exact Quran-wide frequencies
 *    computed from src/data/quranVersesCorpus.json & src/data/learning/phase1-foundations.json.
 * 2. words.json   — Complete Quranic Word/Lemma Dictionary (~4,800+ lemmas across all 114 surahs)
 *    combining Quran.com API v4 word-by-word translations/audio with Quranic Arabic Corpus
 *    morphology (mustafa0x/quran-morphology).
 * 3. roots.json   — Complete Quranic Root Dictionary (~1,650+ roots) mapping every root to its
 *    core meanings and all derived words/lemmas across the Quran.
 *
 * Usage: bun run scripts/build-quran-dictionary.ts
 */

import fs from "fs";
import path from "path";

const QURAN_API_BASE = "https://api.quran.com/api/v4";
const WBW_CDN_BASE = "https://audio.qurancdn.com";
const MORPHOLOGY_URL =
  "https://raw.githubusercontent.com/mustafa0x/quran-morphology/master/quran-morphology.txt";

const CACHE_DIR = path.resolve("data/cache");
const CHAPTER_CACHE_DIR = path.join(CACHE_DIR, "chapters");
const OUT_DIR = path.resolve("public/data/dictionary");

function ensureDirs() {
  fs.mkdirSync(CHAPTER_CACHE_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

/** Strip Arabic diacritics/tashkeel & normalize alef/yaa variants for clean search */
function stripDiacritics(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[ٱأإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim();
}

/** Normalize a single character to one of the 28 canonical Arabic letters if applicable */
function normalizeArabicLetter(ch: string): string | null {
  if (ch === "ا" || ch === "أ" || ch === "إ" || ch === "آ" || ch === "ٱ") return "ا";
  if (ch === "ة") return "ت"; // Taa Marbuta counted under Taa or noted
  if (ch === "ى") return "ي";
  if (ch === "ؤ") return "و";
  if (ch === "ئ") return "ي";
  const code = ch.charCodeAt(0);
  // Basic Arabic letters range (ب through ي)
  if (code >= 0x0628 && code <= 0x064a && ch !== "ـ") {
    return ch;
  }
  return null;
}

// ============================================================================
// 1. LETTERS DICTIONARY
// ============================================================================
async function buildLettersDictionary() {
  console.log("🔤 Building Letters Dictionary from local corpus...");
  const phase1Path = path.resolve("src/data/learning/phase1-foundations.json");
  const corpusPath = path.resolve("src/data/quranVersesCorpus.json");

  const phase1 = JSON.parse(fs.readFileSync(phase1Path, "utf8"));
  const corpus: Array<{
    surah_number: number;
    ayah_number: number;
    arabic_text: string;
    english_translation: string;
    surah_name_english: string;
    surah_name_arabic: string;
  }> = JSON.parse(fs.readFileSync(corpusPath, "utf8"));

  const makhrajMap = new Map<string, { nameEnglish: string; nameArabic: string; description: string }>();
  for (const m of phase1.makharijCategories || []) {
    makhrajMap.set(m.id, {
      nameEnglish: m.nameEnglish,
      nameArabic: m.nameArabic,
      description: m.description,
    });
  }

  const counts = new Map<string, number>();
  const surahSets = new Map<string, Set<number>>();
  const samples = new Map<
    string,
    Array<{ verseKey: string; surahName: string; arabicText: string; englishText: string }>
  >();

  let totalLettersInQuran = 0;

  for (const ayah of corpus) {
    const verseKey = `${ayah.surah_number}:${ayah.ayah_number}`;
    const seenInAyah = new Set<string>();

    for (const ch of ayah.arabic_text) {
      const norm = normalizeArabicLetter(ch);
      if (!norm) continue;
      totalLettersInQuran++;
      counts.set(norm, (counts.get(norm) || 0) + 1);

      if (!surahSets.has(norm)) surahSets.set(norm, new Set());
      surahSets.get(norm)!.add(ayah.surah_number);

      if (!seenInAyah.has(norm)) {
        seenInAyah.add(norm);
        const list = samples.get(norm) || [];
        if (list.length < 3) {
          list.push({
            verseKey,
            surahName: ayah.surah_name_english,
            arabicText: ayah.arabic_text,
            englishText: ayah.english_translation,
          });
          samples.set(norm, list);
        }
      }
    }
  }

  const letters = (phase1.alphabet || []).map((entry: any, idx: number) => {
    const ch = entry.letter;
    const count = counts.get(ch) || 0;
    const makhraj = makhrajMap.get(entry.makhrajCategory);
    return {
      order: idx + 1,
      id: entry.id,
      letter: ch,
      name: entry.name,
      nameArabic: entry.nameArabic,
      transliteration: entry.transliteration,
      makhrajId: entry.makhrajCategory,
      makhrajEnglish: makhraj?.nameEnglish || entry.makhrajCategory,
      makhrajArabic: makhraj?.nameArabic || "",
      makhrajDescription: makhraj?.description || "",
      forms: entry.forms,
      audioUrl: entry.audioUrl,
      frequencyInQuran: count,
      percentageOfQuran: Number(((count / totalLettersInQuran) * 100).toFixed(2)),
      surahCount: surahSets.get(ch)?.size || 0,
      sampleAyahs: samples.get(ch) || [],
    };
  });

  const payload = {
    metadata: {
      generatedAt: new Date().toISOString(),
      totalLettersCount: totalLettersInQuran,
      uniqueLetters: letters.length,
      source: "phase1-foundations.json + quranVersesCorpus.json (6,236 ayahs)",
    },
    letters,
  };

  const outPath = path.join(OUT_DIR, "letters.json");
  fs.writeFileSync(outPath, JSON.stringify(payload), "utf8");
  console.log(`✅ Saved ${outPath} (${letters.length} letters, ${totalLettersInQuran.toLocaleString()} total occurrences)`);
}

// ============================================================================
// 2. MORPHOLOGY PARSER (QAC via mustafa0x/quran-morphology)
// ============================================================================
interface WordMorphology {
  root: string;
  lemma: string;
  pos: string; // N, V, P, etc.
  posCategory: "ism" | "fil" | "harf";
  posLabelEn: string;
  posLabelAr: string;
  verbForm?: string;
  tense?: "Past" | "Present / Future" | "Imperative";
  personLabel?: string;
  voice?: "Active" | "Passive";
  features: string[];
}

const ROMAN_FORMS: Record<string, string> = {
  "1": "I",
  "2": "II",
  "3": "III",
  "4": "IV",
  "5": "V",
  "6": "VI",
  "7": "VII",
  "8": "VIII",
  "9": "IX",
  "10": "X",
};

const PERSON_LABELS: Record<string, string> = {
  "1S": "1st Sg. (I)",
  "1P": "1st Pl. (We)",
  "2MS": "2nd Masc. Sg. (You)",
  "2MP": "2nd Masc. Pl. (You)",
  "2FS": "2nd Fem. Sg. (You)",
  "2FP": "2nd Fem. Pl. (You)",
  "2D": "2nd Dual (You 2)",
  "3MS": "3rd Masc. Sg. (He / It)",
  "3MP": "3rd Masc. Pl. (They)",
  "3FS": "3rd Fem. Sg. (She / It)",
  "3FP": "3rd Fem. Pl. (They)",
  "3MD": "3rd Masc. Dual (They 2)",
  "3FD": "3rd Fem. Dual (They 2)",
  "3D": "3rd Dual (They 2)",
};

function mapPos(tag: string, features: string[]): {
  posCategory: "ism" | "fil" | "harf";
  posLabelEn: string;
  posLabelAr: string;
} {
  if (tag === "V") {
    return { posCategory: "fil", posLabelEn: "Verb", posLabelAr: "فعل" };
  }
  if (tag === "P") {
    if (features.includes("CONJ")) return { posCategory: "harf", posLabelEn: "Conjunction", posLabelAr: "حرف عطف" };
    if (features.includes("DET")) return { posCategory: "harf", posLabelEn: "Determiner", posLabelAr: "أداة تعريف" };
    if (features.includes("NEG")) return { posCategory: "harf", posLabelEn: "Negation Particle", posLabelAr: "حرف نفي" };
    return { posCategory: "harf", posLabelEn: "Particle / Preposition", posLabelAr: "حرف" };
  }
  if (features.includes("PN")) return { posCategory: "ism", posLabelEn: "Proper Noun", posLabelAr: "اسم علم" };
  if (features.includes("ADJ")) return { posCategory: "ism", posLabelEn: "Adjective", posLabelAr: "صفة" };
  if (features.includes("PRON")) return { posCategory: "ism", posLabelEn: "Pronoun", posLabelAr: "ضمير" };
  if (features.includes("REL")) return { posCategory: "ism", posLabelEn: "Relative Pronoun", posLabelAr: "اسم موصول" };
  if (features.includes("DEM")) return { posCategory: "ism", posLabelEn: "Demonstrative", posLabelAr: "اسم إشارة" };
  return { posCategory: "ism", posLabelEn: "Noun", posLabelAr: "اسم" };
}

async function loadMorphologyMap(): Promise<Map<string, WordMorphology>> {
  const cachedFile = path.join(CACHE_DIR, "quran-morphology.txt");
  let rawText: string;

  if (fs.existsSync(cachedFile)) {
    console.log("📦 Using cached quran-morphology.txt");
    rawText = fs.readFileSync(cachedFile, "utf8");
  } else {
    console.log("📥 Downloading quran-morphology.txt...");
    const res = await fetch(MORPHOLOGY_URL);
    if (!res.ok) throw new Error(`Failed to fetch morphology: HTTP ${res.status}`);
    rawText = await res.text();
    fs.writeFileSync(cachedFile, rawText, "utf8");
  }

  // Group segments by surah:ayah:word
  const wordSegments = new Map<string, Array<{ tag: string; features: string[] }>>();
  for (const line of rawText.split(/\r?\n/)) {
    if (!line) continue;
    const parts = line.split("\t");
    if (parts.length < 4) continue;
    const [loc, , tag, featStr] = parts;
    const locParts = loc.split(":");
    if (locParts.length < 3) continue;
    const wordKey = `${locParts[0]}:${locParts[1]}:${locParts[2]}`;
    const features = featStr.split("|").filter(Boolean);
    const arr = wordSegments.get(wordKey) || [];
    arr.push({ tag, features });
    wordSegments.set(wordKey, arr);
  }

  const result = new Map<string, WordMorphology>();

  for (const [wordKey, segs] of wordSegments.entries()) {
    // Prefer the stem segment (the one with ROOT: or non-PREF/non-SUFF)
    const stem =
      segs.find((s) => s.features.some((f) => f.startsWith("ROOT:"))) ||
      segs.find((s) => !s.features.includes("PREF") && !s.features.includes("SUFF")) ||
      segs[0];

    let root = "";
    let lemma = "";
    let verbForm: string | undefined;
    let tense: "Past" | "Present / Future" | "Imperative" | undefined;
    let personLabel: string | undefined;
    let voice: "Active" | "Passive" | undefined;

    for (const f of stem.features) {
      if (f.startsWith("ROOT:")) root = f.slice(5);
      else if (f.startsWith("LEM:")) lemma = f.slice(4);
      else if (f.startsWith("VF:")) verbForm = ROMAN_FORMS[f.slice(3)] || f.slice(3);
      else if (/^\([IVX]+\)$/.test(f)) verbForm = f.slice(1, -1);
      else if (f === "PERF") tense = "Past";
      else if (f === "IMPF") tense = "Present / Future";
      else if (f === "IMPV") tense = "Imperative";
      else if (f === "PASS") voice = "Passive";
      else if (PERSON_LABELS[f]) personLabel = PERSON_LABELS[f];
    }

    if (stem.tag === "V" && !voice) voice = "Active";
    if (!personLabel && stem.tag === "N") {
      const nounTags: string[] = [];
      if (stem.features.includes("M")) nounTags.push("Masc.");
      if (stem.features.includes("F")) nounTags.push("Fem.");
      if (stem.features.includes("MS")) nounTags.push("Masc. Sg.");
      if (stem.features.includes("FS")) nounTags.push("Fem. Sg.");
      if (stem.features.includes("MP")) nounTags.push("Masc. Pl.");
      if (stem.features.includes("FP")) nounTags.push("Fem. Pl.");
      if (stem.features.includes("MD")) nounTags.push("Masc. Dual");
      if (stem.features.includes("FD")) nounTags.push("Fem. Dual");
      if (stem.features.includes("NOM")) nounTags.push("Nom.");
      if (stem.features.includes("ACC")) nounTags.push("Acc.");
      if (stem.features.includes("GEN")) nounTags.push("Gen.");
      if (nounTags.length > 0) personLabel = nounTags.join(" ");
    }

    // Fallback: check other segments for lemma if stem didn't have one
    if (!lemma) {
      for (const s of segs) {
        const lem = s.features.find((f) => f.startsWith("LEM:"));
        if (lem) {
          lemma = lem.slice(4);
          break;
        }
      }
    }

    const posInfo = mapPos(stem.tag, stem.features);
    result.set(wordKey, {
      root,
      lemma,
      pos: stem.tag,
      posCategory: posInfo.posCategory,
      posLabelEn: posInfo.posLabelEn,
      posLabelAr: posInfo.posLabelAr,
      verbForm,
      tense,
      personLabel,
      voice,
      features: stem.features.filter((f) => !f.startsWith("ROOT:") && !f.startsWith("LEM:")),
    });
  }

  console.log(`✅ Parsed morphology for ${result.size.toLocaleString()} word positions`);
  return result;
}

// ============================================================================
// 3. FETCH ALL 114 SURAHS FROM QURAN.COM API V4 (WITH PAGINATION & CACHE)
// ============================================================================
interface RawApiWord {
  position: number;
  char_type_name?: string;
  text_uthmani?: string;
  text?: string;
  audio_url?: string;
  translation?: { text?: string };
  transliteration?: { text?: string };
}

interface RawApiVerse {
  verse_key: string;
  verse_number: number;
  words: RawApiWord[];
}

async function fetchChapterVerses(chapterId: number): Promise<RawApiVerse[]> {
  const cachePath = path.join(CHAPTER_CACHE_DIR, `chapter_${chapterId}.json`);
  if (fs.existsSync(cachePath)) {
    return JSON.parse(fs.readFileSync(cachePath, "utf8"));
  }

  const allVerses: RawApiVerse[] = [];
  let page = 1;
  let nextPage: number | null = 1;

  while (nextPage !== null) {
    const url = `${QURAN_API_BASE}/verses/by_chapter/${chapterId}?words=true&word_fields=text_uthmani,audio_url,translation,transliteration&per_page=50&page=${page}`;
    let attempt = 0;
    let data: any = null;

    while (attempt < 4) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.json();
        break;
      } catch (err: any) {
        attempt++;
        if (attempt >= 4) throw err;
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }

    for (const v of data.verses || []) {
      allVerses.push({
        verse_key: v.verse_key,
        verse_number: v.verse_number,
        words: (v.words || []).filter((w: RawApiWord) => w.char_type_name !== "end"),
      });
    }

    nextPage = data.pagination?.next_page ?? null;
    page = nextPage ?? 0;
    if (nextPage !== null) {
      await new Promise((r) => setTimeout(r, 80));
    }
  }

  fs.writeFileSync(cachePath, JSON.stringify(allVerses), "utf8");
  return allVerses;
}

// ============================================================================
// 4. BUILD WORDS & ROOTS DICTIONARIES
// ============================================================================
async function buildWordsAndRootsDictionaries(morphMap: Map<string, WordMorphology>) {
  console.log("📖 Building 114-Surah Words & Roots Dictionaries...");

  interface InflectionAccum {
    textUthmani: string;
    translationEn: string;
    tense?: string;
    personLabel?: string;
    voice?: string;
    frequency: number;
    sampleVerse: string;
    audioUrl: string;
  }

  interface WordAccum {
    id: string;
    lemma: string;
    textUthmani: string;
    bareText: string;
    transliteration: string;
    translationEn: string;
    meaningsSet: Set<string>;
    root: string;
    rootSpaced: string;
    posCategory: "ism" | "fil" | "harf";
    posLabelEn: string;
    posLabelAr: string;
    verbForm?: string;
    frequency: number;
    audioUrl: string;
    surfaceForms: Set<string>;
    sampleVerses: string[];
    inflections: Map<string, InflectionAccum>;
  }

  const wordsMap = new Map<string, WordAccum>();
  let totalTokens = 0;
  let matchedMorphology = 0;

  for (let chapterId = 1; chapterId <= 114; chapterId++) {
    const verses = await fetchChapterVerses(chapterId);
    for (const v of verses) {
      for (const w of v.words) {
        totalTokens++;
        const wordKey = `${v.verse_key}:${w.position}`;
        const morph = morphMap.get(wordKey);
        if (morph) matchedMorphology++;

        const textUthmani = (w.text_uthmani || w.text || "").trim();
        const bareText = stripDiacritics(textUthmani);
        const lemma = morph?.lemma || bareText;
        const root = morph?.root || "";
        const translationEn = (w.translation?.text || "").trim();
        const transliteration = (w.transliteration?.text || "").trim();
        const sPad = String(chapterId).padStart(3, "0");
        const aPad = String(v.verse_number).padStart(3, "0");
        const pPad = String(w.position).padStart(3, "0");
        const audioUrl = `${WBW_CDN_BASE}/wbw/${sPad}_${aPad}_${pPad}.mp3`;

        // Group by lemma + root + posCategory so distinct words stay distinct while inflections group cleanly
        const groupKey = `${lemma}|${root}|${morph?.posCategory || "ism"}`;
        const existing = wordsMap.get(groupKey);

        const inflKey = `${bareText}|${morph?.tense || ""}|${morph?.personLabel || ""}|${morph?.voice || ""}`;

        if (existing) {
          existing.frequency += 1;
          if (translationEn && existing.meaningsSet.size < 4) {
            existing.meaningsSet.add(translationEn);
          }
          if (existing.surfaceForms.size < 6) {
            existing.surfaceForms.add(textUthmani);
          }
          if (existing.sampleVerses.length < 5 && !existing.sampleVerses.includes(v.verse_key)) {
            existing.sampleVerses.push(v.verse_key);
          }
          const inf = existing.inflections.get(inflKey);
          if (inf) {
            inf.frequency += 1;
          } else if (existing.inflections.size < 24) {
            existing.inflections.set(inflKey, {
              textUthmani,
              translationEn,
              tense: morph?.tense,
              personLabel: morph?.personLabel,
              voice: morph?.voice,
              frequency: 1,
              sampleVerse: v.verse_key,
              audioUrl,
            });
          }
        } else {
          const meaningsSet = new Set<string>();
          if (translationEn) meaningsSet.add(translationEn);
          const surfaceForms = new Set<string>([textUthmani]);
          const inflections = new Map<string, InflectionAccum>();
          inflections.set(inflKey, {
            textUthmani,
            translationEn,
            tense: morph?.tense,
            personLabel: morph?.personLabel,
            voice: morph?.voice,
            frequency: 1,
            sampleVerse: v.verse_key,
            audioUrl,
          });

          wordsMap.set(groupKey, {
            id: `w_${wordsMap.size + 1}`,
            lemma,
            textUthmani,
            bareText: stripDiacritics(lemma) || bareText,
            transliteration,
            translationEn,
            meaningsSet,
            root,
            rootSpaced: root ? root.split("").join(" ") : "",
            posCategory: morph?.posCategory || "ism",
            posLabelEn: morph?.posLabelEn || "Noun",
            posLabelAr: morph?.posLabelAr || "اسم",
            verbForm: morph?.verbForm,
            frequency: 1,
            audioUrl,
            surfaceForms,
            sampleVerses: [v.verse_key],
            inflections,
          });
        }
      }
    }

    if (chapterId % 15 === 0 || chapterId === 114) {
      console.log(`   Processed up to Surah ${chapterId}/114 (${wordsMap.size.toLocaleString()} unique lemmas)...`);
    }
  }

  const wordsList = Array.from(wordsMap.values())
    .sort((a, b) => b.frequency - a.frequency)
    .map((w) => ({
      id: w.id,
      lemma: w.lemma,
      textUthmani: w.textUthmani,
      bareText: w.bareText,
      transliteration: w.transliteration,
      translationEn: w.translationEn,
      additionalMeanings: Array.from(w.meaningsSet).slice(1),
      root: w.root,
      rootSpaced: w.rootSpaced,
      posCategory: w.posCategory,
      posLabelEn: w.posLabelEn,
      posLabelAr: w.posLabelAr,
      verbForm: w.verbForm,
      frequency: w.frequency,
      audioUrl: w.audioUrl,
      surfaceForms: Array.from(w.surfaceForms),
      sampleVerses: w.sampleVerses,
      inflections: Array.from(w.inflections.values()).sort((a, b) => b.frequency - a.frequency),
    }));

  // Build Roots Index from wordsList
  const rootsMap = new Map<
    string,
    {
      root: string;
      rootSpaced: string;
      bareRoot: string;
      totalOccurrences: number;
      derivedCount: number;
      coreMeanings: string[];
      derivedWords: typeof wordsList;
    }
  >();

  for (const w of wordsList) {
    if (!w.root) continue;
    const r = rootsMap.get(w.root);
    if (r) {
      r.totalOccurrences += w.frequency;
      r.derivedCount += 1;
      r.derivedWords.push(w);
    } else {
      rootsMap.set(w.root, {
        root: w.root,
        rootSpaced: w.rootSpaced,
        bareRoot: stripDiacritics(w.root),
        totalOccurrences: w.frequency,
        derivedCount: 1,
        coreMeanings: [],
        derivedWords: [w],
      });
    }
  }

  const rootsList = Array.from(rootsMap.values())
    .sort((a, b) => b.totalOccurrences - a.totalOccurrences)
    .map((r) => {
      // Aggregate top distinct meanings from highest-frequency derived words
      const meanings = new Set<string>();
      for (const dw of r.derivedWords) {
        if (dw.translationEn && meanings.size < 5) {
          meanings.add(dw.translationEn);
        }
      }
      return {
        root: r.root,
        rootSpaced: r.rootSpaced,
        bareRoot: r.bareRoot,
        totalOccurrences: r.totalOccurrences,
        derivedCount: r.derivedCount,
        coreMeanings: Array.from(meanings),
        derivedWords: r.derivedWords.map((dw) => ({
          id: dw.id,
          lemma: dw.lemma,
          textUthmani: dw.textUthmani,
          transliteration: dw.transliteration,
          translationEn: dw.translationEn,
          posCategory: dw.posCategory,
          posLabelEn: dw.posLabelEn,
          posLabelAr: dw.posLabelAr,
          verbForm: dw.verbForm,
          frequency: dw.frequency,
          audioUrl: dw.audioUrl,
          sampleVerses: dw.sampleVerses,
        })),
      };
    });

  const wordsPayload = {
    metadata: {
      generatedAt: new Date().toISOString(),
      totalTokens,
      matchedMorphology,
      uniqueWordsCount: wordsList.length,
      source: "Quran.com API v4 + Quranic Arabic Corpus (mustafa0x/quran-morphology)",
    },
    words: wordsList,
  };

  const rootsPayload = {
    metadata: {
      generatedAt: new Date().toISOString(),
      uniqueRootsCount: rootsList.length,
      source: "Quranic Arabic Corpus Morphology + Quran.com API v4",
    },
    roots: rootsList,
  };

  const wordsOut = path.join(OUT_DIR, "words.json");
  const rootsOut = path.join(OUT_DIR, "roots.json");
  fs.writeFileSync(wordsOut, JSON.stringify(wordsPayload), "utf8");
  fs.writeFileSync(rootsOut, JSON.stringify(rootsPayload), "utf8");

  console.log(
    `✅ Saved ${wordsOut} (${wordsList.length.toLocaleString()} entries, ${(fs.statSync(wordsOut).size / 1024 / 1024).toFixed(2)} MB)`
  );
  console.log(
    `✅ Saved ${rootsOut} (${rootsList.length.toLocaleString()} roots, ${(fs.statSync(rootsOut).size / 1024 / 1024).toFixed(2)} MB)`
  );
}

async function main() {
  ensureDirs();
  await buildLettersDictionary();
  const morphMap = await loadMorphologyMap();
  await buildWordsAndRootsDictionaries(morphMap);
  console.log("🎉 Quranic Dictionary generation complete!");
}

main().catch((err) => {
  console.error("❌ Dictionary build failed:", err);
  process.exit(1);
});
