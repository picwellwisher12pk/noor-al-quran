import { TasbeehItem } from "@/types/duas";

export const TASBEEH_PRESETS: TasbeehItem[] = [
  {
    id: "subhanallah",
    arabic: "سُبْحَانَ اللَّهِ",
    transliteration: "SubhanAllah",
    meaningEn: "Glory be to Allah",
    meaningUr: "اللہ پاک ہے",
    defaultTarget: 33,
  },
  {
    id: "alhamdulillah",
    arabic: "الْحَمْدُ لِلَّهِ",
    transliteration: "Alhamdulillah",
    meaningEn: "All praise is due to Allah",
    meaningUr: "تمام تعریفیں اللہ کے لیے ہیں",
    defaultTarget: 33,
  },
  {
    id: "allahu_akbar",
    arabic: "اللَّهُ أَكْبَرُ",
    transliteration: "Allahu Akbar",
    meaningEn: "Allah is the Greatest",
    meaningUr: "اللہ سب سے بڑا ہے",
    defaultTarget: 34,
  },
  {
    id: "la_ilaha_illallah",
    arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
    transliteration: "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir",
    meaningEn: "There is no deity worthy of worship except Allah alone, without partner. To Him belongs all sovereignty and praise, and He is over all things omnipotent.",
    meaningUr: "اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اسی کی بادشاہت اور اسی کی تعریف ہے اور وہ ہر چیز پر قادر ہے۔",
    defaultTarget: 100,
  },
  {
    id: "astaghfirullah",
    arabic: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ",
    transliteration: "Astaghfirullahal-'Azim wa atubu ilayh",
    meaningEn: "I seek forgiveness from Allah the Almighty and repent to Him",
    meaningUr: "میں اللہ عظیم سے بخشش مانگتا ہوں اور اسی کی طرف توبہ کرتا ہوں",
    defaultTarget: 100,
  },
  {
    id: "subhanallahi_wa_bihamdihi",
    arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    transliteration: "SubhanAllahi wa bihamdihi, SubhanAllahil-'Azim",
    meaningEn: "Glory and praise be to Allah; Glory be to Allah the Almighty",
    meaningUr: "اللہ پاک ہے اپنی تعریف کے ساتھ، اللہ عظیم پاک ہے",
    defaultTarget: 100,
  },
  {
    id: "la_hawla",
    arabic: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    transliteration: "La hawla wa la quwwata illa billah",
    meaningEn: "There is no might nor power except with Allah",
    meaningUr: "گناہوں سے بچنے کی طاقت اور نیکی کرنے کی قوت صرف اللہ ہی کی توفیق سے ہے",
    defaultTarget: 33,
  },
  {
    id: "durood",
    arabic: "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ",
    transliteration: "Allahumma salli 'ala Muhammadin wa 'ala ali Muhammad",
    meaningEn: "O Allah, send peace and blessings upon Muhammad and the family of Muhammad",
    meaningUr: "اے اللہ! محمد ﷺ اور آلِ محمد ﷺ پر رحمت نازل فرما",
    defaultTarget: 100,
  },
];

export const FATIMAH_SEQUENCE_STEPS: Array<{
  id: string;
  arabic: string;
  transliteration: string;
  meaningEn: string;
  meaningUr: string;
  target: number;
}> = [
  {
    id: "subhanallah",
    arabic: "سُبْحَانَ اللَّهِ",
    transliteration: "SubhanAllah",
    meaningEn: "Glory be to Allah",
    meaningUr: "اللہ پاک ہے",
    target: 33,
  },
  {
    id: "alhamdulillah",
    arabic: "الْحَمْدُ لِلَّهِ",
    transliteration: "Alhamdulillah",
    meaningEn: "All praise is due to Allah",
    meaningUr: "تمام تعریفیں اللہ کے لیے ہیں",
    target: 33,
  },
  {
    id: "allahu_akbar",
    arabic: "اللَّهُ أَكْبَرُ",
    transliteration: "Allahu Akbar",
    meaningEn: "Allah is the Greatest",
    meaningUr: "اللہ سب سے بڑا ہے",
    target: 34,
  },
];
