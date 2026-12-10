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
    recommendedCount: 1,
  },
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
  },
];
