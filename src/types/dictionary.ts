export interface LetterSampleAyah {
  verseKey: string;
  surahName: string;
  arabicText: string;
  englishText: string;
}

export interface DictionaryLetter {
  order: number;
  id: string;
  letter: string;
  name: string;
  nameArabic: string;
  transliteration: string;
  makhrajId: string;
  makhrajEnglish: string;
  makhrajArabic: string;
  makhrajDescription: string;
  forms: {
    isolated: string;
    initial: string;
    medial: string;
    final: string;
  };
  audioUrl: string;
  frequencyInQuran: number;
  percentageOfQuran: number;
  surahCount: number;
  sampleAyahs: LetterSampleAyah[];
}

export interface WordInflection {
  textUthmani: string;
  translationEn: string;
  tense?: "Past" | "Present / Future" | "Imperative";
  personLabel?: string;
  voice?: "Active" | "Passive";
  frequency: number;
  sampleVerse: string;
  audioUrl: string;
}

export interface DictionaryWord {
  id: string;
  lemma: string;
  textUthmani: string;
  bareText: string;
  transliteration: string;
  translationEn: string;
  additionalMeanings: string[];
  root: string;
  rootSpaced: string;
  posCategory: "ism" | "fil" | "harf";
  posLabelEn: string;
  posLabelAr: string;
  verbForm?: string;
  frequency: number;
  audioUrl: string;
  surfaceForms: string[];
  sampleVerses: string[];
  inflections?: WordInflection[];
}

export interface DerivedWordEntry {
  id: string;
  lemma: string;
  textUthmani: string;
  transliteration: string;
  translationEn: string;
  posCategory: "ism" | "fil" | "harf";
  posLabelEn: string;
  posLabelAr: string;
  verbForm?: string;
  frequency: number;
  audioUrl: string;
  sampleVerses: string[];
}

export interface DictionaryRoot {
  root: string;
  rootSpaced: string;
  bareRoot: string;
  totalOccurrences: number;
  derivedCount: number;
  coreMeanings: string[];
  derivedWords: DerivedWordEntry[];
}
