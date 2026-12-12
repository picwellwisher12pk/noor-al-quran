import { DuaCategory, MasnoonDua } from "@/types/duas";

export const DUA_CATEGORIES: Array<{
  id: DuaCategory | "all" | "favorites";
  labelEn: string;
  labelUr: string;
}> = [
  { id: "all", labelEn: "All Duas", labelUr: "تمام دعائیں" },
  { id: "favorites", labelEn: "Favorites", labelUr: "پسندیدہ" },
  { id: "morning_evening", labelEn: "Morning & Evening", labelUr: "صبح و شام" },
  { id: "daily_life", labelEn: "Daily Routine", labelUr: "روزمرہ کی دعائیں" },
  { id: "prayer_istighfar", labelEn: "Prayer & Istighfar", labelUr: "نماز و استغفار" },
  { id: "protection_relief", labelEn: "Protection & Relief", labelUr: "حفاظت و راحت" },
  { id: "quranic_rabbana", labelEn: "Quranic Rabbana", labelUr: "قرآنی ربنا دعائیں" },
];

export const MASNOON_DUAS: MasnoonDua[] = [
  // ── Morning & Evening ──────────────────────────────────────────────────────
  {
    id: "sayyidul_istighfar",
    category: "morning_evening",
    titleEn: "Sayyidul Istighfar (Master Supplication for Forgiveness)",
    titleUr: "سید الاستغفار",
    arabic:
      "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    transliteration:
      "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li fa'innahu la yaghfirudh-dhunuba illa Anta.",
    translationEn:
      "O Allah, You are my Lord, there is no deity worthy of worship except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for surely none can forgive sins except You.",
    translationUr:
      "اے اللہ! تو ہی میرا رب ہے، تیرے سوا کوئی معبود نہیں۔ تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں، اور میں اپنی استطاعت کے مطابق تیرے عہد اور وعدے پر قائم ہوں۔ میں اپنے کیے ہوئے برے اعمال کے شر سے تیری پناہ مانگتا ہوں، مجھ پر تیری نعمتوں کا اقرار کرتا ہوں اور اپنے گناہوں کا اعتراف کرتا ہوں، پس مجھے بخش دے کیونکہ تیرے سوا گناہوں کو کوئی معاف نہیں کر سکتا۔",
    reference: "Sahih al-Bukhari 6306",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/79.mp3",
    recommendedCount: 1,
    virtueEn: "Whoever recites it with conviction in the morning or evening and passes away that day/night enters Paradise.",
    virtueUr: "جو شخص یقین کے ساتھ صبح یا شام پڑھے اور اس دن یا رات وفات پا جائے تو جنت میں داخل ہوگا۔",
  },
  {
    id: "morning_evening_bismillah",
    category: "morning_evening",
    titleEn: "Protection in the Name of Allah",
    titleUr: "ہر نقصان سے حفاظت کی دعا",
    arabic:
      "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    transliteration:
      "Bismillahil-ladhi la yadurru ma'as-mihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim.",
    translationEn:
      "In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.",
    translationUr:
      "اس اللہ کے نام سے جس کے نام کی برکت سے زمین و آسمان کی کوئی چیز نقصان نہیں پہنچا سکتی، اور وہ خوب سننے والا، خوب جاننے والا ہے۔",
    reference: "Sunan Abi Dawud 5088, Jami` at-Tirmidhi 3388",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/86.mp3",
    recommendedCount: 3,
  },
  {
    id: "morning_evening_sufficiency",
    category: "morning_evening",
    titleEn: "Allah is Sufficient for Me (HasbiAllahu)",
    titleUr: "حَسْبِيَ اللَّهُ (ہر غم سے کفایت)",
    arabic:
      "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ",
    transliteration:
      "Hasbiyallahu la ilaha illa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azim.",
    translationEn:
      "Allah is sufficient for me; there is no deity worthy of worship except Him. In Him I put my trust, and He is the Lord of the Mighty Throne.",
    translationUr:
      "میرے لیے اللہ ہی کافی ہے، اس کے سوا کوئی معبود نہیں، اسی پر میں نے بھروسہ کیا اور وہ عرشِ عظیم کا مالک ہے۔",
    reference: "Surah At-Tawbah 9:129, Sunan Abi Dawud 5081",
    verseKey: "9:129",
    recommendedCount: 7,
  },
  {
    id: "morning_evening_raditu",
    category: "morning_evening",
    titleEn: "Pleased with Allah, Islam & Muhammad ﷺ",
    titleUr: "اللہ، اسلام اور رسول ﷺ پر راضی ہونے کی دعا",
    arabic:
      "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا",
    transliteration:
      "Raditu billahi Rabban, wa bil-Islami dinan, wa bi-Muhammadin sallallahu 'alayhi wa sallama Nabiyya.",
    translationEn:
      "I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace and blessings be upon him) as my Prophet.",
    translationUr:
      "میں اللہ کے رب ہونے پر، اسلام کے دین ہونے پر، اور محمد ﷺ کے نبی ہونے پر راضی ہوں۔",
    reference: "Sunan Abi Dawud 5072, Jami` at-Tirmidhi 3389",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/87.mp3",
    recommendedCount: 3,
  },
  {
    id: "morning_knowledge_rizq",
    category: "morning_evening",
    titleEn: "Beneficial Knowledge, Pure Provision & Accepted Deeds",
    titleUr: "علمِ نافع، رزقِ حلال اور عملِ مقبول کی دعا",
    arabic:
      "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا",
    transliteration:
      "Allahumma inni as'aluka 'ilman nafi'an, wa rizqan tayyiban, wa 'amalan mutaqabbalan.",
    translationEn:
      "O Allah, I ask You for beneficial knowledge, pure and wholesome provision, and deeds that are accepted.",
    translationUr:
      "اے اللہ! میں تجھ سے نفع بخش علم، پاکیزہ رزق اور مقبول عمل کا سوال کرتا ہوں۔",
    reference: "Sunan Ibn Majah 925",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/95.mp3",
    recommendedCount: 1,
  },
  {
    id: "morning_asbahna",
    category: "morning_evening",
    titleEn: "Morning Remembrance of Allah's Sovereignty",
    titleUr: "صبح کی دعا (اَصْبَحْنَا وَاَصْبَحَ الْمُلْکُ لِلّٰہِ)",
    arabic:
      "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
    transliteration:
      "Asbahna wa asbahal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir.",
    translationEn:
      "We have reached the morning and at this very time all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner; to Him belongs all sovereignty and praise, and He is over all things omnipotent.",
    translationUr:
      "ہم نے صبح کی اور اللہ ہی کی بادشاہت نے صبح کی، اور تمام تعریفیں اللہ کے لیے ہیں، اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے اس کا کوئی شریک نہیں، اسی کی بادشاہت اور اسی کی تعریف ہے اور وہ ہر چیز پر قادر ہے۔",
    reference: "Sahih Muslim 2723",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/77.mp3",
    recommendedCount: 1,
  },
  {
    id: "morning_afini_body",
    category: "morning_evening",
    titleEn: "Well-Being in Body, Hearing & Sight",
    titleUr: "جسم، کان اور آنکھ کی عافیت کی دعا",
    arabic:
      "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ",
    transliteration:
      "Allahumma 'afini fi badani, Allahumma 'afini fi sam'i, Allahumma 'afini fi basari, la ilaha illa Anta.",
    translationEn:
      "O Allah, grant me health in my body; O Allah, grant me health in my hearing; O Allah, grant me health in my sight. There is no deity worthy of worship except You.",
    translationUr:
      "اے اللہ! میرے بدن میں عافیت عطا فرما، اے اللہ! میری سماعت میں عافیت عطا فرما، اے اللہ! میری بینائی میں عافیت عطا فرما، تیرے سوا کوئی معبود نہیں۔",
    reference: "Sunan Abi Dawud 5090",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/82.mp3",
    recommendedCount: 3,
  },
  {
    id: "morning_ya_hayyu_qayyum",
    category: "morning_evening",
    titleEn: "Setting All Affairs Right",
    titleUr: "تمام معاملات کی درستگی کی دعا",
    arabic:
      "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَىٰ نَفْسِي طَرْفَةَ عَيْنٍ",
    transliteration:
      "Ya Hayyu ya Qayyumu birahmatika astaghith, aslih li sha'ni kullahu wa la takilni ila nafsi tarfata 'ayn.",
    translationEn:
      "O Ever-Living, O Sustainer of all, in Your mercy I seek relief. Rectify all of my affairs and do not leave me to myself even for the blink of an eye.",
    translationUr:
      "اے زندہ و جاوید، اے سب کو تھامنے والے! تیری رحمت کے وسیلے سے مدد مانگتا ہوں، میرے تمام کام سنوار دے اور پلک جھپکنے کے برابر بھی مجھے میرے نفس کے سپرد نہ فرما۔",
    reference: "An-Nasa'i al-Kubra 10405, Al-Hakim 2000",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/88.mp3",
    recommendedCount: 1,
  },

  // ── Daily Routine ──────────────────────────────────────────────────────────
  {
    id: "waking_up",
    category: "daily_life",
    titleEn: "Upon Waking Up",
    titleUr: "نیند سے بیدار ہونے کی دعا",
    arabic:
      "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
    transliteration:
      "Alhamdu lillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
    translationEn:
      "All praise is due to Allah who gave us life after having caused us to die, and unto Him is the resurrection.",
    translationUr:
      "تمام تعریفیں اس اللہ کے لیے ہیں جس نے ہمیں موت (نیند) کے بعد زندگی عطا فرمائی اور اسی کی طرف لوٹ کر جانا ہے۔",
    reference: "Sahih al-Bukhari 6312",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/1.mp3",
  },
  {
    id: "before_sleeping",
    category: "daily_life",
    titleEn: "Before Going to Sleep",
    titleUr: "سونے سے پہلے کی دعا",
    arabic: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
    transliteration: "Bismika Allahumma amutu wa ahya.",
    translationEn: "In Your name, O Allah, I die and I live.",
    translationUr: "اے اللہ! تیرے ہی نام کے ساتھ میں مرتا ہوں (سوتا ہوں) اور جیتا ہوں (جاگتا ہوں)۔",
    reference: "Sahih al-Bukhari 6314",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/105.mp3",
  },
  {
    id: "entering_restroom",
    category: "daily_life",
    titleEn: "Before Entering the Restroom",
    titleUr: "بیت الخلاء میں داخل ہونے کی دعا",
    arabic:
      "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ",
    transliteration:
      "Allahumma inni a'udhu bika minal-khubuthi wal-khaba'ith.",
    translationEn:
      "O Allah, I seek refuge in You from male and female evil spirits.",
    translationUr:
      "اے اللہ! میں خبیث جنوں اور خبیث جنیوں سے تیری پناہ مانگتا ہوں۔",
    reference: "Sahih al-Bukhari 142, Sahih Muslim 375",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/10.mp3",
  },
  {
    id: "leaving_restroom",
    category: "daily_life",
    titleEn: "Upon Leaving the Restroom",
    titleUr: "بیت الخلاء سے نکلنے کی دعا",
    arabic: "غُفْرَانَكَ",
    transliteration: "Ghufranaka.",
    translationEn: "I seek Your forgiveness (O Allah).",
    translationUr: "اے اللہ! میں تیری بخشش مانگتا ہوں۔",
    reference: "Sunan Abi Dawud 30, Jami` at-Tirmidhi 7",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/11.mp3",
  },
  {
    id: "before_eating",
    category: "daily_life",
    titleEn: "Before Eating",
    titleUr: "کھانا شروع کرنے کی دعا",
    arabic: "بِسْمِ اللَّهِ",
    transliteration: "Bismillah (If forgotten: Bismillahi awwalahu wa akhirahu)",
    translationEn: "In the name of Allah. (If forgotten at the start: In the name of Allah at its beginning and its end.)",
    translationUr: "اللہ کے نام سے شروع کرتا ہوں۔ (بھول جائیں تو: بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ پڑھیں)",
    reference: "Sahih al-Bukhari 5376, Sunan Abi Dawud 3767",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/76.mp3",
  },
  {
    id: "after_eating",
    category: "daily_life",
    titleEn: "After Eating",
    titleUr: "کھانے کے بعد کی دعا",
    arabic:
      "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَٰذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
    transliteration:
      "Alhamdu lillahil-ladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah.",
    translationEn:
      "All praise is due to Allah who fed me this and provided it for me without any might or power from myself.",
    translationUr:
      "تمام تعریفیں اس اللہ کے لیے ہیں جس نے مجھے یہ کھلایا اور میری کسی طاقت و قوت کے بغیر مجھے یہ رزق عطا فرمایا۔",
    reference: "Sunan Abi Dawud 4023, Jami` at-Tirmidhi 3458",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/180.mp3",
  },
  {
    id: "leaving_home",
    category: "daily_life",
    titleEn: "When Leaving Home",
    titleUr: "گھر سے نکلتے وقت کی دعا",
    arabic:
      "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    transliteration:
      "Bismillahi, tawakkaltu 'alallahi, wa la hawla wa la quwwata illa billah.",
    translationEn:
      "In the name of Allah, I place my trust in Allah, and there is no might nor power except with Allah.",
    translationUr:
      "اللہ کے نام سے، میں نے اللہ پر بھروسہ کیا، اور گناہوں سے بچنے اور نیکی کرنے کی طاقت صرف اللہ ہی کی توفیق سے ہے۔",
    reference: "Sunan Abi Dawud 5095, Jami` at-Tirmidhi 3426",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/16.mp3",
  },
  {
    id: "entering_home",
    category: "daily_life",
    titleEn: "When Entering Home",
    titleUr: "گھر میں داخل ہوتے وقت کی دعا",
    arabic:
      "بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا",
    transliteration:
      "Bismillahi walajna, wa bismillahi kharajna, wa 'alallahi Rabbina tawakkalna.",
    translationEn:
      "In the name of Allah we enter, in the name of Allah we leave, and upon Allah our Lord we rely.",
    translationUr:
      "اللہ کے نام سے ہم داخل ہوئے، اللہ کے نام سے ہم نکلے، اور اپنے رب اللہ ہی پر ہم نے بھروسہ کیا۔",
    reference: "Sunan Abi Dawud 5096",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/9.mp3",
  },
  {
    id: "entering_masjid",
    category: "daily_life",
    titleEn: "Entering the Masjid",
    titleUr: "مسجد میں داخل ہونے کی دعا",
    arabic: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
    transliteration: "Allahummaftah li abwaba rahmatik.",
    translationEn: "O Allah, open for me the doors of Your mercy.",
    translationUr: "اے اللہ! میرے لیے اپنی رحمت کے دروازے کھول دے۔",
    reference: "Sahih Muslim 713",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/20.mp3",
  },
  {
    id: "leaving_masjid",
    category: "daily_life",
    titleEn: "Leaving the Masjid",
    titleUr: "مسجد سے نکلنے کی دعا",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
    transliteration: "Allahumma inni as'aluka min fadlik.",
    translationEn: "O Allah, I ask You from Your bounty.",
    translationUr: "اے اللہ! میں تجھ سے تیرے فضل کا سوال کرتا ہوں۔",
    reference: "Sahih Muslim 713",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/21.mp3",
  },
  {
    id: "travel_dua",
    category: "daily_life",
    titleEn: "When Traveling / Boarding a Vehicle",
    titleUr: "سفر اور سواری کی دعا",
    arabic:
      "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَىٰ رَبِّنَا لَمُنْقَلِبُونَ",
    transliteration:
      "Subhanal-ladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila Rabbina lamunqalibun.",
    translationEn:
      "Glory be to Him who has subjected this to us, for we could never have accomplished it ourselves, and surely to our Lord we shall return.",
    translationUr:
      "پاک ہے وہ ذات جس نے اس سواری کو ہمارے تابع کر دیا حالانکہ ہم اسے قابو میں لانے والے نہ تھے، اور بے شک ہمیں اپنے رب کی طرف لوٹ کر جانا ہے۔",
    reference: "Surah Az-Zukhruf 43:13-14, Sahih Muslim 1342",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/206.mp3",
  },
  {
    id: "when_it_rains",
    category: "daily_life",
    titleEn: "When It Rains",
    titleUr: "بارش ہوتے وقت کی دعا",
    arabic: "اللَّهُمَّ صَيِّبًا نَافِعًا",
    transliteration: "Allahumma sayyiban nafi'a.",
    translationEn: "O Allah, make it a beneficial downpour.",
    translationUr: "اے اللہ! اسے نفع بخش بارش بنا دے۔",
    reference: "Sahih al-Bukhari 1032",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/172.mp3",
  },
  {
    id: "breaking_fast_iftar",
    category: "daily_life",
    titleEn: "Upon Breaking the Fast (Iftar)",
    titleUr: "افطار کے وقت کی دعا",
    arabic:
      "ذَهَبَ الظَّمَأُ، وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ",
    transliteration:
      "Dhahabaz-zama'u, wabtallatil-'uruqu, wa thabatal-ajru in sha'Allah.",
    translationEn:
      "The thirst has gone, the veins are quenched, and the reward is confirmed, if Allah wills.",
    translationUr:
      "پیاس بجھ گئی، رگیں تر ہو گئیں اور ان شاء اللہ اجر ثابت ہو گیا۔",
    reference: "Sunan Abi Dawud 2357",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/176.mp3",
  },

  // ── Prayer & Istighfar ─────────────────────────────────────────────────────
  {
    id: "opening_salah_thana",
    category: "prayer_istighfar",
    titleEn: "Opening Supplication in Salah (Thana)",
    titleUr: "نماز کی ابتدائی دعا (ثناء)",
    arabic:
      "سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَىٰ جَدُّكَ، وَلَا إِلَٰهَ غَيْرُكَ",
    transliteration:
      "Subhanaka Allahumma wa bihamdika, wa tabarakasmuka, wa ta'ala jadduka, wa la ilaha ghayruk.",
    translationEn:
      "Glory be to You, O Allah, and praise be to You. Blessed is Your name, exalted is Your majesty, and there is no deity worthy of worship besides You.",
    translationUr:
      "اے اللہ! تو پاک ہے اپنی تعریف کے ساتھ، تیرا نام برکت والا ہے، تیری شان بہت بلند ہے اور تیرے سوا کوئی معبود نہیں۔",
    reference: "Sunan Abi Dawud 776, Jami` at-Tirmidhi 243",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/28.mp3",
  },
  {
    id: "after_adhan",
    category: "prayer_istighfar",
    titleEn: "Supplication After the Adhan",
    titleUr: "اذان کے بعد کی دعا",
    arabic:
      "اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
    transliteration:
      "Allahumma Rabba hadhihid-da'watit-tammah, was-salatil-qa'imah, ati Muhammadanil-wasilata wal-fadilah, wab'ath-hu maqaman mahmudanil-ladhi wa'adtah.",
    translationEn:
      "O Allah, Lord of this perfect call and established prayer, grant Muhammad the intercession and favor, and raise him to the praised station that You have promised him.",
    translationUr:
      "اے اللہ، اس کامل پکار اور قائم ہونے والی نماز کے رب! محمد ﷺ کو وسیلہ اور فضیلت عطا فرما، اور انہیں اس مقامِ محمود پر فائز فرما جس کا تو نے ان سے وعدہ فرمایا ہے۔",
    reference: "Sahih al-Bukhari 614",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/25.mp3",
  },
  {
    id: "after_salah_dhikr",
    category: "prayer_istighfar",
    titleEn: "Help in Remembrance, Gratitude & Good Worship",
    titleUr: "ذکر، شکر اور بہترین عبادت کی توفیق کی دعا",
    arabic:
      "اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ",
    transliteration:
      "Allahumma a'inni 'ala dhikrika, wa shukrika, wa husni 'ibadatik.",
    translationEn:
      "O Allah, help me to remember You, to give thanks to You, and to worship You in the best of manners.",
    translationUr:
      "اے اللہ! اپنے ذکر، اپنے شکر اور اپنی بہترین عبادت پر میری مدد فرما۔",
    reference: "Sunan Abi Dawud 1522, An-Nasa'i 1303",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/59.mp3",
  },
  {
    id: "ayat_ul_kursi",
    category: "prayer_istighfar",
    titleEn: "Ayat al-Kursi (After Every Obligatory Prayer)",
    titleUr: "آیت الکرسی (ہر فرض نماز کے بعد)",
    arabic:
      "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    transliteration:
      "Allahu la ilaha illa Huwal-Hayyul-Qayyum, la ta'khudhuhu sinatun wa la nawm...",
    translationEn:
      "Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence. Neither drowsiness overtakes Him nor sleep...",
    translationUr:
      "اللہ وہ ہے جس کے سوا کوئی معبود نہیں، وہ زندہ ہے، سب کا تھامنے والا ہے، اسے نہ اونگھ آتی ہے نہ نیند...",
    reference: "Surah Al-Baqarah 2:255, An-Nasa'i al-Kubra 9928",
    verseKey: "2:255",
  },
  {
    id: "dua_between_sujood",
    category: "prayer_istighfar",
    titleEn: "Between the Two Prostrations (Sujood)",
    titleUr: "دونوں سجدوں کے درمیان کی دعا",
    arabic:
      "رَبِّ اغْفِرْ لِي، وَارْحَمْنِي، وَاجْبُرْنِي، وَاهْدِنِي، وَارْزُقْنِي",
    transliteration:
      "Rabbighfir li, warhamni, wajburni, wahdini, warzuqni.",
    translationEn:
      "My Lord, forgive me, have mercy on me, mend my affairs, guide me, and grant me provision.",
    translationUr:
      "اے میرے رب! مجھے بخش دے، مجھ پر رحم فرما، میری کمی پوری فرما، مجھے ہدایت دے اور مجھے رزق عطا فرما۔",
    reference: "Sunan Abi Dawud 850, Jami` at-Tirmidhi 284",
  },
  {
    id: "before_salam_tashahhud",
    category: "prayer_istighfar",
    titleEn: "Seeking Refuge Before Ending Salah",
    titleUr: "سلام پھیرنے سے پہلے چار چیزوں سے پناہ کی دعا",
    arabic:
      "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ جَهَنَّمَ، وَمِنْ عَذَابِ الْقَبْرِ، وَمِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ، وَمِنْ شَرِّ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ",
    transliteration:
      "Allahumma inni a'udhu bika min 'adhabi jahannam, wa min 'adhabil-qabr, wa min fitnatil-mahya wal-mamat, wa min sharri fitnatil-masihid-dajjal.",
    translationEn:
      "O Allah, I seek refuge in You from the punishment of Hellfire, from the punishment of the grave, from the trials of life and death, and from the evil trial of the False Messiah (Dajjal).",
    translationUr:
      "اے اللہ! میں جہنم کے عذاب سے، قبر کے عذاب سے، زندگی اور موت کے فتنے سے، اور مسیح دجال کے فتنے کے شر سے تیری پناہ مانگتا ہوں۔",
    reference: "Sahih Muslim 588",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/55.mp3",
  },
  {
    id: "rabbighfir_li_repentance",
    category: "prayer_istighfar",
    titleEn: "Prophetic Istighfar (100x in a Sitting)",
    titleUr: "بخشش اور قبولیتِ توبہ کی دعا",
    arabic:
      "رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ، إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ",
    transliteration:
      "Rabbighfir li wa tub 'alayya, innaka Antat-Tawwabur-Rahim.",
    translationEn:
      "My Lord, forgive me and accept my repentance, for You are the Accepter of Repentance, the Most Merciful.",
    translationUr:
      "اے میرے رب! مجھے بخش دے اور میری توبہ قبول فرما، بے شک تو ہی بہت توبہ قبول کرنے والا، نہایت رحم والا ہے۔",
    reference: "Sunan Abi Dawud 1516, Jami` at-Tirmidhi 3434",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/195.mp3",
    recommendedCount: 100,
  },

  // ── Protection & Relief ────────────────────────────────────────────────────
  {
    id: "relief_anxiety_sadness",
    category: "protection_relief",
    titleEn: "Relief from Anxiety, Grief & Debt",
    titleUr: "فکر، غم، سستی اور قرض سے نجات کی دعا",
    arabic:
      "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ",
    transliteration:
      "Allahumma inni a'udhu bika minal-hammi wal-hazan, wal-'ajzi wal-kasal, wal-bukhli wal-jubn, wa dala'id-dayni wa ghalabatir-rijal.",
    translationEn:
      "O Allah, I seek refuge in You from anxiety and sorrow, weakness and laziness, miserliness and cowardice, the burden of debts and being overpowered by people.",
    translationUr:
      "اے اللہ! میں تیری پناہ مانگتا ہوں فکر و غم سے، عاجزی و سستی سے، بخل و بزدلی سے، قرض کے بوجھ سے اور لوگوں کے غلبے سے۔",
    reference: "Sahih al-Bukhari 6369",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/121.mp3",
  },
  {
    id: "dua_of_yunus",
    category: "protection_relief",
    titleEn: "Supplication of Prophet Yunus (AS) in Distress",
    titleUr: "مصیبت و پریشانی میں دعا (دعائے یونسؑ)",
    arabic:
      "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    transliteration:
      "La ilaha illa Anta subhanaka inni kuntu minaz-zalimin.",
    translationEn:
      "There is no deity worthy of worship except You; exalted are You. Indeed, I have been of the wrongdoers.",
    translationUr:
      "تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ہی قصورواروں میں سے تھا۔",
    reference: "Surah Al-Anbiya 21:87, Jami` at-Tirmidhi 3505",
    verseKey: "21:87",
    recommendedCount: 100,
  },
  {
    id: "ease_hardship",
    category: "protection_relief",
    titleEn: "For Ease in Difficult Tasks",
    titleUr: "مشکل کام کو آسان بنانے کی دعا",
    arabic:
      "اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا",
    transliteration:
      "Allahumma la sahla illa ma ja'altahu sahlan, wa Anta taj'alul-hazna idha shi'ta sahla.",
    translationEn:
      "O Allah, there is no ease except in that which You have made easy, and You make the difficulty easy if You will.",
    translationUr:
      "اے اللہ! کوئی چیز آسان نہیں مگر جسے تو آسان کر دے، اور جب تو چاہے مشکل کو بھی آسان کر دیتا ہے۔",
    reference: "Sahih Ibn Hibban 974",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/139.mp3",
  },
  {
    id: "healing_the_sick",
    category: "protection_relief",
    titleEn: "Supplication for Healing",
    titleUr: "بیمار کی شفا کے لیے دعا",
    arabic:
      "اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَأْسَ، اشْفِهِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا",
    transliteration:
      "Allahumma Rabban-nasi adhhibil-ba'sa, ishfihi wa Antash-Shafi, la shifa'a illa shifa'uka, shifa'an la yughadiru saqama.",
    translationEn:
      "O Allah, Lord of mankind, remove the affliction and heal him/her, for You are the Healer. There is no healing except Your healing—a healing that leaves no illness behind.",
    translationUr:
      "اے اللہ، لوگوں کے رب! تکلیف دور فرما اور شفا عطا کر، تو ہی شفا دینے والا ہے، تیری شفا کے سوا کوئی شفا نہیں، ایسی شفا عطا فرما جو کسی بیماری کو باقی نہ چھوڑے۔",
    reference: "Sahih al-Bukhari 5743, Sahih Muslim 2191",
  },
  {
    id: "protection_perfect_words",
    category: "protection_relief",
    titleEn: "Protection from Harm of Any Creature",
    titleUr: "ہر مخلوق کے شر سے حفاظت کی دعا",
    arabic:
      "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    transliteration:
      "A'udhu bikalimatillahit-tammati min sharri ma khalaq.",
    translationEn:
      "I seek refuge in the perfect words of Allah from the evil of that which He has created.",
    translationUr:
      "میں اللہ کے کامل کلمات کی پناہ مانگتا ہوں ہر اس چیز کے شر سے جو اس نے پیدا کی۔",
    reference: "Sahih Muslim 2708",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/97.mp3",
    recommendedCount: 3,
  },
  {
    id: "calamity_inna_lillah",
    category: "protection_relief",
    titleEn: "When Afflicted by Loss or Calamity",
    titleUr: "مصیبت اور نقصان کے وقت کی دعا",
    arabic:
      "إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ، اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي، وَأَخْلِفْ لِي خَيْرًا مِنْهَا",
    transliteration:
      "Inna lillahi wa inna ilayhi raji'un, Allahumma'jurni fi musibati, wa akhlif li khayran minha.",
    translationEn:
      "Indeed, to Allah we belong and to Him we shall return. O Allah, reward me in my affliction and replace it for me with something better.",
    translationUr:
      "بے شک ہم اللہ ہی کے ہیں اور اسی کی طرف لوٹ کر جانے والے ہیں۔ اے اللہ! مجھے میری اس مصیبت پر اجر عطا فرما اور مجھے اس سے بہتر نعم البدل عطا فرما۔",
    reference: "Sahih Muslim 918",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/154.mp3",
  },
  {
    id: "laylatul_qadr_pardon",
    category: "protection_relief",
    titleEn: "Seeking Allah's Pardon (Laylatul Qadr)",
    titleUr: "معافی اور درگزر کی دعا (شبِ قدر کی دعا)",
    arabic:
      "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
    transliteration:
      "Allahumma innaka 'Afuwwun tuhibbul-'afwa fa'fu 'anni.",
    translationEn:
      "O Allah, You are Pardoning and love to pardon, so pardon me.",
    translationUr:
      "اے اللہ! بے شک تو معاف کرنے والا ہے اور معافی کو پسند فرماتا ہے، پس مجھے معاف فرما دے۔",
    reference: "Jami` at-Tirmidhi 3513, Sunan Ibn Majah 3850",
    recommendedCount: 100,
  },
  {
    id: "protection_zawali_nimah",
    category: "protection_relief",
    titleEn: "Protection Against Loss of Blessings",
    titleUr: "نعمتوں کے زوال اور عافیت کے پھر جانے سے پناہ",
    arabic:
      "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ",
    transliteration:
      "Allahumma inni a'udhu bika min zawali ni'matika, wa tahawwuli 'afiyatika, wa fuja'ati niqmatika, wa jami'i sakhatik.",
    translationEn:
      "O Allah, I seek refuge in You from the decline of Your favor, the change of Your protection, the suddenness of Your punishment, and all of Your displeasure.",
    translationUr:
      "اے اللہ! میں تیری پناہ مانگتا ہوں تیری نعمت کے زوال سے، تیری عافیت کے پھر جانے سے، تیری اچانک پکڑ سے اور تیری ہر ناراضگی سے۔",
    reference: "Sahih Muslim 2739",
  },

  // ── Quranic Rabbana ────────────────────────────────────────────────────────
  {
    id: "rabbana_atina",
    category: "quranic_rabbana",
    titleEn: "Good in This World & the Hereafter",
    titleUr: "دنیا و آخرت کی بھلائی کی دعا",
    arabic:
      "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    transliteration:
      "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
    translationEn:
      "Our Lord, give us in this world that which is good and in the Hereafter that which is good and protect us from the punishment of the Fire.",
    translationUr:
      "اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما اور ہمیں آگ کے عذاب سے بچا۔",
    reference: "Surah Al-Baqarah 2:201",
    verseKey: "2:201",
  },
  {
    id: "rabbana_taqabbal",
    category: "quranic_rabbana",
    titleEn: "Acceptance of Deeds & Worship",
    titleUr: "اعمال و عبادات کی قبولیت کی دعا",
    arabic:
      "رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ",
    transliteration:
      "Rabbana taqabbal minna, innaka Antas-Sami'ul-'Alim.",
    translationEn:
      "Our Lord, accept this from us. Indeed, You are the All-Hearing, the All-Knowing.",
    translationUr:
      "اے ہمارے رب! ہم سے یہ (خدمت و عبادت) قبول فرما، بے شک تو ہی خوب سننے والا، خوب جاننے والا ہے۔",
    reference: "Surah Al-Baqarah 2:127",
    verseKey: "2:127",
  },
  {
    id: "rabbana_la_tuakhidhna",
    category: "quranic_rabbana",
    titleEn: "Mercy for Mistakes & Burden Beyond Capacity",
    titleUr: "بھول چوک کی معافی اور طاقت سے بڑھ کر بوجھ نہ ڈالنے کی دعا",
    arabic:
      "رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ",
    transliteration:
      "Rabbana la tu'akhidhna in nasina aw akhta'na, Rabbana wa la tahmil 'alayna isran kama hamaltahu 'alal-ladhina min qablina, Rabbana wa la tuhammilna ma la taqata lana bih, wa'fu 'anna waghfir lana warhamna, Anta Mawlana fansurna 'alal-qawmil-kafirin.",
    translationEn:
      "Our Lord, do not impose blame upon us if we forget or err. Our Lord, and lay not upon us a burden like that which You laid upon those before us. Our Lord, and burden us not with that which we have no ability to bear. And pardon us, and forgive us, and have mercy upon us. You are our Protector, so give us victory over the disbelieving people.",
    translationUr:
      "اے ہمارے رب! اگر ہم بھول جائیں یا خطا کر بیٹھیں تو ہماری گرفت نہ فرما۔ اے ہمارے رب! ہم پر وہ بوجھ نہ ڈال جو تو نے ہم سے پہلے لوگوں پر ڈالا تھا۔ اے ہمارے رب! ہم پر وہ بوجھ نہ ڈال جس کی ہم میں طاقت نہیں، اور ہم سے درگزر فرما، ہمیں بخش دے اور ہم پر رحم فرما۔ تو ہی ہمارا مولیٰ ہے، پس کافروں کے مقابلے میں ہماری مدد فرما۔",
    reference: "Surah Al-Baqarah 2:286",
    verseKey: "2:286",
  },
  {
    id: "rabbana_la_tuzigh",
    category: "quranic_rabbana",
    titleEn: "Steadfastness of the Heart",
    titleUr: "دل کی استقامت اور ہدایت کی دعا",
    arabic:
      "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ",
    transliteration:
      "Rabbana la tuzigh qulubana ba'da idh hadaytana wa hab lana min ladunka rahmah, innaka Antal-Wahhab.",
    translationEn:
      "Our Lord, let not our hearts deviate after You have guided us and grant us from Yourself mercy. Indeed, You are the Bestower.",
    translationUr:
      "اے ہمارے رب! ہمیں ہدایت دینے کے بعد ہمارے دلوں کو ٹیڑھا نہ کر اور ہمیں اپنے پاس سے رحمت عطا فرما، بے شک تو ہی بہت عطا فرمانے والا ہے۔",
    reference: "Surah Ali 'Imran 3:8",
    verseKey: "3:8",
  },
  {
    id: "rabbana_zalamna",
    category: "quranic_rabbana",
    titleEn: "Supplication of Prophet Adam (AS) for Forgiveness",
    titleUr: "توبہ و استغفار کی قرآنی دعا (دعائے آدمؑ)",
    arabic:
      "رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ",
    transliteration:
      "Rabbana zalamna anfusana wa in lam taghfir lana wa tarhamna lanakunanna minal-khasirin.",
    translationEn:
      "Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers.",
    translationUr:
      "اے ہمارے رب! ہم نے اپنی جانوں پر ظلم کیا اور اگر تو نے ہمیں معاف نہ فرمایا اور ہم پر رحم نہ کیا تو ہم یقیناً نقصان اٹھانے والوں میں سے ہو جائیں گے۔",
    reference: "Surah Al-A'raf 7:23",
    verseKey: "7:23",
  },
  {
    id: "rabbana_for_parents",
    category: "quranic_rabbana",
    titleEn: "Supplication for Parents & Believers",
    titleUr: "والدین اور مومنین کی مغفرت کی دعا",
    arabic:
      "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ",
    transliteration:
      "Rabbana-ghfir li wa li-walidayya wa lil-mu'minina yawma yaqumul-hisab.",
    translationEn:
      "Our Lord, forgive me and my parents and the believers the Day the account is established.",
    translationUr:
      "اے ہمارے رب! مجھے، میرے والدین کو اور تمام مومنوں کو اس دن بخش دے جس دن حساب قائم ہوگا۔",
    reference: "Surah Ibrahim 14:41",
    verseKey: "14:41",
  },
  {
    id: "rabbana_kahf_guidance",
    category: "quranic_rabbana",
    titleEn: "Mercy & Right Guidance (Ashab al-Kahf)",
    titleUr: "رحمت اور صحیح رہنمائی کی دعا",
    arabic:
      "رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا",
    transliteration:
      "Rabbana atina min ladunka rahmatan wa hayyi' lana min amrina rashada.",
    translationEn:
      "Our Lord, grant us from Yourself mercy and prepare for us from our affair right guidance.",
    translationUr:
      "اے ہمارے رب! ہمیں اپنے پاس سے رحمت عطا فرما اور ہمارے معاملے میں ہمارے لیے بھلائی اور ہدایت کی راہ ہموار فرما۔",
    reference: "Surah Al-Kahf 18:10",
    verseKey: "18:10",
  },
  {
    id: "rabbi_zidni_ilma",
    category: "quranic_rabbana",
    titleEn: "Increase in Beneficial Knowledge",
    titleUr: "علم میں اضافے کی دعا",
    arabic: "رَّبِّ زِدْنِي عِلْمًا",
    transliteration: "Rabbi zidni 'ilma.",
    translationEn: "My Lord, increase me in knowledge.",
    translationUr: "اے میرے رب! میرے علم میں اضافہ فرما۔",
    reference: "Surah Ta-Ha 20:114",
    verseKey: "20:114",
  },
  {
    id: "rabbishrah_li_sadri",
    category: "quranic_rabbana",
    titleEn: "Ease of Heart, Speech & Task (Musa AS)",
    titleUr: "شرحِ صدر اور کام کی آسانی کی دعا",
    arabic:
      "رَبِّ اشْرَحْ لِي صَدْرِي، وَيَسِّرْ لِي أَمْرِي، وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي، يَفْقَهُوا قَوْلِي",
    transliteration:
      "Rabbishrah li sadri, wa yassir li amri, wahlul 'uqdatan min lisani, yafqahu qawli.",
    translationEn:
      "My Lord, expand for me my breast [with assurance], and ease for me my task, and untie the knot from my tongue that they may understand my speech.",
    translationUr:
      "اے میرے رب! میرا سینہ کھول دے، میرا کام آسان فرما دے اور میری زبان کی گرہ کھول دے تاکہ لوگ میری بات سمجھ سکیں۔",
    reference: "Surah Ta-Ha 20:25-28",
  },
  {
    id: "rabbana_family_comfort",
    category: "quranic_rabbana",
    titleEn: "Righteous Spouse & Offspring",
    titleUr: "نیک شریکِ حیات اور اولاد کی دعا",
    arabic:
      "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا",
    transliteration:
      "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a'yunin waj'alna lil-muttaqina imama.",
    translationEn:
      "Our Lord, grant us from among our wives and offspring comfort to our eyes and make us an example for the righteous.",
    translationUr:
      "اے ہمارے رب! ہمیں ہماری بیویوں اور اولاد کی طرف سے آنکھوں کی ٹھنڈک عطا فرما اور ہمیں پرہیزگاروں کا پیشوا بنا۔",
    reference: "Surah Al-Furqan 25:74",
    verseKey: "25:74",
  },
];
