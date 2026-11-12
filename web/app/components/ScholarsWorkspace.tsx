"use client";

import { useState, useMemo, FC } from "react";
import {
  BookOpen,
  Sparkles,
  Scale,
  GraduationCap,
  Search,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Bookmark,
  BookmarkCheck,
  Copy,
  Check,
  X,
  ChevronRight,
  Share2,
  Award,
  Calendar,
  MapPin,
  Flame,
  User,
  Quote,
} from "lucide-react";

export interface ScholarItem {
  id: string;
  category: "fiqh" | "hadith" | "tafsir-sunnah";
  categoryBn: string;
  categoryEn: string;
  nameBn: string;
  nameEn: string;
  honorificBn: string;
  honorificEn: string;
  arabicName: string;
  lifespanHijri: string;
  lifespanGregorian: string;
  locationBn: string;
  locationEn: string;
  eraBn: string;
  eraEn: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  majorWorksBn: string[];
  majorWorksEn: string[];
  teachersBn: string[];
  teachersEn: string[];
  quoteBn: string;
  quoteEn: string;
  quoteSourceBn: string;
  quoteSourceEn: string;
  biographyDetailsBn: string[];
  biographyDetailsEn: string[];
  badgeColor: string;
  cardBorderColor: string;
  iconBg: string;
}

const SCHOLARS_DATA: ScholarItem[] = [
  {
    id: "scholar-abu-hanifa",
    category: "fiqh",
    categoryBn: "চার মাজহাবের ফকিহ",
    categoryEn: "Imams of Fiqh",
    nameBn: "ইমাম আবু হানিফা (রহ.)",
    nameEn: "Imam Abu Hanifa (RA)",
    honorificBn: "ইমামুল আযম (সর্বশ্রেষ্ঠ ইমাম)",
    honorificEn: "The Greatest Imam (Al-Imam Al-A'zam)",
    arabicName: "الإمام أبو حنيفة النعمان بن ثابت",
    lifespanHijri: "৮০ হিজরি - ১৫০ হিজরি",
    lifespanGregorian: "৬৯৯ খ্রি. - ৭৬৭ খ্রি.",
    locationBn: "কুফা, ইরাক",
    locationEn: "Kufa, Iraq",
    eraBn: "তাবিঈগণের যুগ",
    eraEn: "Era of the Tabi'in",
    titleBn: "হানাফি মাজহাবের প্রতিষ্ঠাতা ও বিচারশাস্ত্রের পথিকৃৎ",
    titleEn: "Founder of the Hanafi School of Jurisprudence",
    summaryBn: "ইসলামিক আইনশাস্ত্র বা ফিকহের প্রাতিষ্ঠানিক রূপদানকারী মহান মনীষী। সূক্ষ্ম কিয়াস, যুক্তি ও তাকওয়ার সমন্বয়ে তিনি ফিকহের কাঠামো প্রণয়ন করেন।",
    summaryEn: "The pioneer of Islamic jurisprudence who systematized legal reasoning, consensus (Ijma), and legal analogy (Qiyas).",
    majorWorksBn: ["আল-ফিকহুল আকবর (আকিদা শাস্ত্র)", "আল-কাসিদা আল-নুমানিয়্যাহ", "মুসনাদে আবু হানিফা", "কিতাবুল আসার"],
    majorWorksEn: ["Al-Fiqh Al-Akbar (Theology)", "Al-Qasida Al-Nu'maniyyah", "Musnad Abi Hanifa", "Kitab al-Athar"],
    teachersBn: ["হাম্মাদ ইবনে আবি সুলাইমান", "আতা ইবনে আবি রাবাহ", "ইমাম বাকির (রহ.)"],
    teachersEn: ["Hammad ibn Abi Sulayman", "'Ata ibn Abi Rabah", "Imam Muhammad al-Baqir"],
    quoteBn: '"আমরা যা ফতোয়া দিই তা আমাদের গভীর গবেষণার রায়। যদি কেউ এর চেয়ে শক্তিশালী সহিহ দলিল উপস্থিত করতে পারে, তবে সেটাই অধিক গ্রহণীয়।"',
    quoteEn: '"This knowledge of ours is an opinion; it is the best we could arrive at. Whoever brings something better is more worthy of acceptance."',
    quoteSourceBn: "তারিখে বাগদাদ, ইমাম যাহাবী",
    quoteSourceEn: "Tarikh Baghdad, Siyar A'lam al-Nubala",
    biographyDetailsBn: [
      "ইমাম আবু হানিফার মূল নাম নুমান ইবনে সাবিত। তিনি একাধিক সাহাবী (যেমন আনাস ইবনে মালিক রা.)-এর সাথে সাক্ষাৎ লাভের সৌভাগ্য অর্জন করেছিলেন, তাই তিনি মর্যাদাপূর্ণ তাবিঈ ছিলেন।",
      "তিনি হালাল কাপড়ের সফল ব্যবসায়ী ছিলেন এবং সততা ও বিশ্বস্ততার অনন্য প্রতীক ছিলেন। ত্রুটিযুক্ত কাপড় কখনো না জানিয়ে বিক্রি করতেন না।",
      "তিনি তৎকালীন শাসকের অন্যায় বিচারক (কাযী) পদ গ্রহণ করতে অস্বীকৃতি জানিয়ে জেলখানার চরম নির্যাতন বরণ করে সেখানেই শাহাদাতবরণ করেন।",
      "তাঁর প্রতিষ্ঠিত হানাফি মাজহাব বর্তমানে বাংলাদেশ, ভারত, পাকিস্তান, তুরস্ক ও মধ্য এশিয়াসহ বিশ্বের সর্বাধিক অনুসৃত ফিকহি মাজহাব।",
    ],
    biographyDetailsEn: [
      "Born in Kufa, Imam Abu Hanifa was blessed to see several Companions of the Prophet (such as Anas ibn Malik RA), earning him the prestigious rank of Tabi'i.",
      "He was a successful silk merchant renowned for unyielding honesty and integrity in trade.",
      "He refused to serve as royal state judge under corrupt conditions and died steadfast in prison upholding truth.",
      "His legal methodology remains the most widely practiced school of thought across the global Muslim world.",
    ],
    badgeColor: "bg-emerald-100 text-emerald-900 border-emerald-200",
    cardBorderColor: "hover:border-emerald-400",
    iconBg: "bg-emerald-800 text-white",
  },
  {
    id: "scholar-malik",
    category: "fiqh",
    categoryBn: "চার মাজহাবের ফকিহ",
    categoryEn: "Imams of Fiqh",
    nameBn: "ইমাম মালিক ইবনে আনাস (রহ.)",
    nameEn: "Imam Malik ibn Anas (RA)",
    honorificBn: "ইমামু দারিল হিজরাহ (মদিনার ইমাম)",
    honorificEn: "Imam of the Abode of Emigration (Madinah)",
    arabicName: "الإمام مالك بن أنس الأصبحي",
    lifespanHijri: "৯৩ হিজরি - ১৭৯ হিজরি",
    lifespanGregorian: "৭১১ খ্রি. - ৭৯৫ খ্রি.",
    locationBn: "মদিনা মুনাওয়ারা, হেজাজ",
    locationEn: "Madinah Munawwarah, Hejaz",
    eraBn: "আতবাউত তাবিঈন",
    eraEn: "Era of the Atba' al-Tabi'in",
    titleBn: "মালিকি মাজহাবের প্রতিষ্ঠাতা ও 'মুয়াত্তা'-এর রচয়িতা",
    titleEn: "Founder of the Maliki School & Author of Al-Muwatta",
    summaryBn: "মদিনা মুনাওয়ারার পবিত্র সুন্নাহ ও সাহাবা-তাবিঈগণের আমল সংরক্ষণকারী ইমাম। তাঁর সংকলিত 'মুয়াত্তা' পৃথিবীর প্রথম প্রামাণ্য হাদিস ও ফিকহ গ্রন্থ।",
    summaryEn: "The great scholar of Madinah who preserved the authentic practice ('Amal) of the city of the Prophet and authored Al-Muwatta.",
    majorWorksBn: ["আল-মুয়াত্তা (প্রথম প্রামাণ্য হাদিস সংকলন)", "আল-মুদাওওয়ানাতুল কুবরা", "রিসালাতু ইলাল লাইস"],
    majorWorksEn: ["Al-Muwatta (Earliest structured Hadith text)", "Al-Mudawwana", "Epistle to Layth ibn Sa'd"],
    teachersBn: ["নাফে মাওলা ইবনে উমর", "ইবনে শিহাব আজ-জুহরি", "জাফর আস-সাদিক"],
    teachersEn: ["Nafi' Mawla Ibn 'Umar", "Ibn Shihab al-Zuhri", "Ja'far al-Sadiq"],
    quoteBn: '"রাসুলুল্লাহ (সা.)-এর রওজা মোবারকের দিকে ইঙ্গিত করে বলতেন: এই সম্মানিত রওজাবাসীর বাণী ব্যতীত পৃথিবীর প্রতিটি মানুষের কথাই গ্রহণ করা যায় কিংবা বর্জন করা যায়।"',
    quoteEn: '"Pointing towards the blessed grave of the Prophet (PBUH), he said: Everyone\'s words may be accepted or rejected, except the occupant of this grave."',
    quoteSourceBn: "তারিখে দিমাশক, আল-বিদায়া ওয়ান-নিহায়া",
    quoteSourceEn: "Tarikh Dimashq, Al-Bidayah wan-Nihayah",
    biographyDetailsBn: [
      "ইমাম মালিক মদিনায় জন্মগ্রহণ করেন এবং সমগ্র জীবন নবীজির পবিত্র শহরে হাদিস ও ফিকহের শিক্ষাদানে উৎসর্গ করেন।",
      "তিনি নবীজির প্রতি সম্মান প্রদর্শনে কখনো মদিনার মাটিতে জুতো বা বাহন ব্যবহার করতেন না, বলতেন: যে মাটিতে রাসুল (সা.) ঘুমিয়ে আছেন সেখানে বাহনে চড়তে আমার লজ্জা হয়।",
      "হাদিস বর্ণনার পূর্বে তিনি গোসল করে পবিত্র পোশাক ও সুগন্ধি মেখে অত্যন্ত ভক্তি সহকারে আসরে বসতেন।",
      "তাঁর বিখ্যাত কিতাব 'আল-মুয়াত্তা' সম্পর্কে ইমাম শাফিয়ী বলেছিলেন: 'কিতাবুল্লাহর পর পৃথিবীতে মুয়াত্তা অপেক্ষা অধিক বিশুদ্ধ কোনো কিতাব আর নেই।'",
    ],
    biographyDetailsEn: [
      "Imam Malik spent his entire life in the blessed city of Madinah studying and teaching authentic Sunnah.",
      "He showed profound reverence for the Prophet, refusing to ride a beast inside Madinah out of respect for the soil where the Messenger rested.",
      "Prior to narrating Hadith, he would perform Ghusl, don his finest clothes, and sit with immense devotion.",
      "His Magnum Opus Al-Muwatta was praised by Imam Shafi'i as the most sound book on earth after the Quran.",
    ],
    badgeColor: "bg-teal-100 text-teal-900 border-teal-200",
    cardBorderColor: "hover:border-teal-400",
    iconBg: "bg-teal-800 text-white",
  },
  {
    id: "scholar-shafii",
    category: "fiqh",
    categoryBn: "চার মাজহাবের ফকিহ",
    categoryEn: "Imams of Fiqh",
    nameBn: "ইমাম আশ-শাফিয়ী (রহ.)",
    nameEn: "Imam Al-Shafi'i (RA)",
    honorificBn: "নাসিরুস সুন্নাহ (সুন্নাহর সাহায্যকারী)",
    honorificEn: "Champion of the Sunnah (Nasir al-Sunnah)",
    arabicName: "الإمام محمد بن إدريس الشافعي",
    lifespanHijri: "১৫০ হিজরি - ২০৪ হিজরি",
    lifespanGregorian: "৭৬৭ খ্রি. - ৮২০ খ্রি.",
    locationBn: "গাজা, মক্কা, বাগদাদ ও কায়রো",
    locationEn: "Gaza, Makkah, Baghdad & Cairo",
    eraBn: "ইসলামিক আইনশাস্ত্রীয় সংস্কার",
    eraEn: "Classical Jurisprudential Codification",
    titleBn: "শাফিয়ী মাজহাবের প্রতিষ্ঠাতা ও উসূলুল ফিকহের রূপকার",
    titleEn: "Founder of the Shafi'i School & Master of Legal Theory",
    summaryBn: "হাদিস ও কিয়াসের মধ্যে অনন্য ভারসাম্য রক্ষাকারী বিশ্ববিশ্রুত ফকিহ। তিনিই সর্বপ্রথম 'উসূলুল ফিকহ' বা ইসলামিক আইনের মৌলিক নীতিমালা গ্রন্থিত করেন।",
    summaryEn: "A linguistic and legal genius who harmonized the traditionalist school of Madinah with the rationalist school of Iraq, formulating Usul al-Fiqh.",
    majorWorksBn: ["আর-রিসালাহ (উসূলুল ফিকহের প্রথম গ্রন্থ)", "কিতাবুল উম্ম (ফিকহের বিশাল সংকলন)", "মুসনাদুশ শাফিয়ী", "দিওয়ানুশ শাফিয়ী"],
    majorWorksEn: ["Al-Risalah (Pioneering treatise on legal theory)", "Kitab al-Umm", "Musnad ash-Shafi'i", "Diwan al-Shafi'i"],
    teachersBn: ["ইমাম মালিক ইবনে আনাস", "সুফিয়ান ইবনে উইয়াইনাহ", "মুসলিম ইবনে খালিদ আজ-জাঞ্জী"],
    teachersEn: ["Imam Malik ibn Anas", "Sufyan ibn 'Uyaynah", "Muslim ibn Khalid al-Zanji"],
    quoteBn: '"যদি কোনো বিষয়ে রাসুলুল্লাহ (সা.)-এর সহিহ হাদিস প্রমাণিত হয়, তবে সেটাই আমার মাজহাব এবং আমার বক্তব্যকে দেয়ালের ওপারে ছুড়ে ফেলো।"',
    quoteEn: '"When a Hadith is proved authentic, that is my Madhhab (school of thought); cast my personal opinion against the wall."',
    quoteSourceBn: "আল-মাজমু, ইমাম নববী",
    quoteSourceEn: "Al-Majmu' Sharh al-Muhadhdhab",
    biographyDetailsBn: [
      "ইমাম শাফিয়ী শৈশবে অত্যন্ত দরিদ্র অবস্থায় এতিম হিসেবে বড় হন। তিনি কাগজের অভাবে হাড্ডি ও পাথরের টুকরোয় হাদিস ও ইলম লিখে রাখতেন।",
      "তিনি মাত্র সাত বছর বয়সে পবিত্র কুরআন হিফজ সম্পন্ন করেন এবং দশ বছর বয়সে 'মুয়াত্তা ইমাম মালিক' সম্পূর্ণ মুখস্থ করেন।",
      "তাঁর প্রণীত 'আর-রিসালাহ' গ্রন্থটি আজ অবধি পৃথিবীর সর্বকালের ইসলামিক আইনশাস্ত্রের সবচেয়ে যুগান্তকারী ভিত্তিমূল গ্রন্থ হিসেবে বিবেচিত।",
      "শাফিয়ী মাজহাব বর্তমানে মিশর, সিরিয়া, ইয়েমেন, ইন্দোনেশিয়া, মালয়েশিয়াসহ পূর্ব এশিয়ায় ব্যাপকভাবে অনুসৃত।",
    ],
    biographyDetailsEn: [
      "Raised as an orphan in poverty in Makkah, he memorized the entire Quran at age seven and the Muwatta at age ten.",
      "He famously traveled between Makkah, Madinah, Baghdad, and Egypt, creating the old and new Shafi'i legal opinions.",
      "His seminal book Al-Risalah laid the foundations of Islamic jurisprudence, hermeneutics, and verification.",
      "The Shafi'i school is followed predominantly across Southeast Asia, Egypt, East Africa, and the Levant.",
    ],
    badgeColor: "bg-blue-100 text-blue-900 border-blue-200",
    cardBorderColor: "hover:border-blue-400",
    iconBg: "bg-blue-800 text-white",
  },
  {
    id: "scholar-ahmad",
    category: "fiqh",
    categoryBn: "চার মাজহাবের ফকিহ",
    categoryEn: "Imams of Fiqh",
    nameBn: "ইমাম আহমাদ ইবনে হাম্বল (রহ.)",
    nameEn: "Imam Ahmad ibn Hanbal (RA)",
    honorificBn: "ইমামু আহলিস সুন্নাহ (সুন্নাহর অতন্দ্র প্রহরী)",
    honorificEn: "Imam of Ahl al-Sunnah (Champion of Orthodoxy)",
    arabicName: "الإمام أحمد بن حنبل الشيباني",
    lifespanHijri: "১৬৪ হিজরি - ২৪১ হিজরি",
    lifespanGregorian: "৭৮০ খ্রি. - ৮৫৫ খ্রি.",
    locationBn: "বাগদাদ, ইরাক",
    locationEn: "Baghdad, Iraq",
    eraBn: "আব্বাসীয় যুগ ও হাদিস সংকলন",
    eraEn: "Abbasid Era & Hadith Preservation",
    titleBn: "হাম্বলি মাজহাবের প্রতিষ্ঠাতা ও 'মুসনাদে আহমাদ'-এর সংকলক",
    titleEn: "Founder of the Hanbali School & Author of Musnad Ahmad",
    summaryBn: "সুন্নাহর হিফাজতে অতুলনীয় আত্মত্যাগ ও সত্যের ওপর অটলতার জীবন্ত প্রতীক। প্রায় ৩০ হাজার হাদিসের বিশাল সংকলন 'মুসনাদে আহমাদ'-এর রচয়িতা।",
    summaryEn: "A paragon of perseverance and steadfastness who endured state trials (Mihnah) to protect the orthodox belief regarding the Holy Quran.",
    majorWorksBn: ["মুসনাদে আহমাদ (২৭,০০০+ হাদিস সংবলিত)", "কিতাবুয যুহদ (দুনিয়াবিমুখতা)", "কিতাবুস সুন্নাহ", "কিতাবুল ওয়ারা"],
    majorWorksEn: ["Musnad Ahmad (Over 27,000 traditions)", "Kitab al-Zuhd", "Kitab al-Sunnah", "Kitab al-Wara'"],
    teachersBn: ["ইমাম আশ-শাফিয়ী", "ইয়াহিয়া ইবনে মাঈন", "সুফিয়ান ইবনে উইয়াইনাহ"],
    teachersEn: ["Imam Muhammad al-Shafi'i", "Yahya ibn Ma'in", "Sufyan ibn 'Uyaynah"],
    quoteBn: '"দ্বীনের বিষয়ে দলিল ছাড়া কারো অন্ধ তাকলিদ করো না; বরং যেখান থেকে পূর্ববর্তী ইমামগণ জ্ঞান গ্রহণ করেছেন, তোমরাও সরাসরি সেই কুরআন ও সহিহ সুন্নাহ থেকে জ্ঞান নাও।"',
    quoteEn: '"Do not blindly follow me, nor follow Malik, nor Shafi\'i; take your guidance directly from the authentic sources from which they took."',
    quoteSourceBn: "ইলামুল মুওয়াক্কিঈন, ইবনুল কাইয়্যিম",
    quoteSourceEn: "I'lam al-Muwaqqi'in, Ibn al-Qayyim",
    biographyDetailsBn: [
      "ইমাম আহমাদ ইবনে হাম্বল প্রায় ১০ লক্ষ হাদিস সনদসহ মুখস্থ জানতেন বলে তাঁর সমসাময়িক হাদিস বিশারদগণ সাক্ষ্য দিয়েছেন।",
      "মুতাযিলা মতবাদের প্রভাবে তৎকালীন আব্বাসীয় খলিফারা যখন 'কুরআন সৃষ্টি' সংক্রান্ত ভ্রান্ত মতবাদ চাপিয়ে দিয়েছিল, তখন তিনি চাবুকের আঘাত ও দীর্ঘ কারাবরণ মেনে নিয়েও হক কথায় অটল ছিলেন।",
      "তিনি বলতেন: 'কালিদানির সাথে কবর পর্যন্ত'—অর্থাৎ মৃত্যুর শেষ নিঃশ্বাস পর্যন্ত ইলম অর্জন ও হাদিস লিপিবদ্ধ করাই একজন মুমিনের সাধনা।",
      "তাঁর জানাজায় বাগদাদের ইতিহাসে সর্ববৃহৎ প্রায় আট থেকে দশ লক্ষ মানুষের অভূতপূর্ব সমাবেশ ঘটেছিল।",
    ],
    biographyDetailsEn: [
      "Recognized by contemporaries as having memorized nearly one million prophetic traditions with their complete chains.",
      "Endured brutal state torture and imprisonment during the Mihnah (Inquisition) while steadfastly defending the Quran as the uncreated Word of Allah.",
      "Famously stated: 'With the inkpot to the grave'—signifying lifelong dedication to divine knowledge.",
      "His funeral in Baghdad was attended by nearly a million people, historically symbolizing the triumph of orthodox Sunnah.",
    ],
    badgeColor: "bg-indigo-100 text-indigo-900 border-indigo-200",
    cardBorderColor: "hover:border-indigo-400",
    iconBg: "bg-indigo-800 text-white",
  },
  {
    id: "scholar-bukhari-muslim",
    category: "hadith",
    categoryBn: "হাদিসের মহান ইমাম",
    categoryEn: "Hadith Masters",
    nameBn: "ইমাম আল-বুখারি ও ইমাম মুসলিম (রহ.)",
    nameEn: "Imams Al-Bukhari & Muslim (RA)",
    honorificBn: "আমিরুল মুমিনীন ফিল হাদিস (হাদিস বিশারদগণের সম্রাট)",
    honorificEn: "Princes of the Believers in Hadith",
    arabicName: "الإمام البخاري والإمام مسلم بن الحجاج",
    lifespanHijri: "বুখারি (১৯৪-২৫৬ হি.) • মুসলিম (২০৪-২৬১ হি.)",
    lifespanGregorian: "৮১০ খ্রি. - ৮৭৫ খ্রি.",
    locationBn: "বোখারা ও নিশাপুর, খোরাসান",
    locationEn: "Bukhara & Nishapur, Khorasan",
    eraBn: "হাদিস শাস্ত্রের স্বর্ণযুগ",
    eraEn: "Golden Age of Hadith Verification",
    titleBn: "সহিহাইন (সহিহ বুখারি ও সহিহ মুসলিম)-এর অমর সংকলক",
    titleEn: "Master Compilers of the Two Sound Sahih Collections",
    summaryBn: "পবিত্র কুরআনুল কারীমের পর পৃথিবীর সবচেয়ে বিশুদ্ধতম দুটি গ্রন্থের মহান রচয়িতা। অত্যন্ত কঠোর বৈজ্ঞানিক পদ্ধতিতে সহিহ হাদিসের সনদ ও মতন বাছাই করেন।",
    summaryEn: "The architects of the most verified texts in human history, Al-Jami' al-Sahih of Bukhari and Sahih Muslim, establishing flawless narrator chains.",
    majorWorksBn: ["সহিহুল বুখারি (আল-জামি আস-সহিহ)", "সহিহ মুসলিম", "আল-আদাবুল মুফরাদ", "আত-তারিখুল কবির"],
    majorWorksEn: ["Sahih al-Bukhari", "Sahih Muslim", "Al-Adab Al-Mufrad", "Al-Tarikh al-Kabir"],
    teachersBn: ["আলী ইবনুল মাদীনী", "ইয়াহিয়া ইবনে মাঈন", "ইমাম আহমাদ ইবনে হাম্বল"],
    teachersEn: ["'Ali ibn al-Madini", "Yahya ibn Ma'in", "Imam Ahmad ibn Hanbal"],
    quoteBn: '"ইমাম বুখারি বলেন: আমি আমার জামি গ্রন্থে এমন একটি হাদিসও লিপিবদ্ধ করিনি যার পূর্বে গোসল করে দুই রাকাত নফল সালাত আদায় করে আল্লাহর কাছে ইস্তিখারা করিনি।"',
    quoteEn: '"Imam Bukhari stated: I never placed a single Hadith in my Sahih without first performing Ghusl, praying two rakats of Istikhara, and seeking divine guidance."',
    quoteSourceBn: "মুকাদ্দামায়ে ফাতহুল বারী, হাফিজ ইবনে হাজার",
    quoteSourceEn: "Muqaddimah Fath al-Bari, Ibn Hajar",
    biographyDetailsBn: [
      "ইমাম বুখারি বাল্যকালে অন্ধ হয়ে গিয়েছিলেন; তাঁর মায়ের রাতের দীর্ঘ অশ্রুসিক্ত দোয়ায় অলৌকিকভাবে মহান আল্লাহ তাঁর দৃষ্টিশক্তি ফিরিয়ে দেন।",
      "তিনি ১৬ বছর ধরে ইসলামিক সাম্রাজ্যের হাজার হাজার মাইল পথ সফর করে ৬ লক্ষাধিক হাদিসের মধ্য থেকে কঠোর যাচাই-বাছাই করে সহিহ বুখারি সংকলন করেন।",
      "ইমাম মুসলিম ছিলেন ইমাম বুখারির প্রিয়তম ছাত্র ও সুহৃদ। তিনি বুখারিকে চুম্বন করে বলতেন: 'আমাকে আপনার পা চুম্বন করতে অনুমতি দিন, হে মুহাদ্দিসগণের সম্রাট!'",
      "এই দুই ইমামের সংকলিত 'সহিহাইন' আজ বিশ্ব মুসলিমের আকিদা, ইবাদত ও সুন্নাহর সবচেয়ে বিশ্বস্ত ভিত্তিপ্রস্তর।",
    ],
    biographyDetailsEn: [
      "Imam Bukhari lost his eyesight as an infant and miraculously regained it through the fervent nightly prayers of his righteous mother.",
      "Traveled across Asia, Arabia, Egypt, and Iraq over 16 years, scrutinizing 600,000 reports under unprecedented evidentiary standards.",
      "Imam Muslim was his esteemed companion and student, whose Sahih Muslim is celebrated for peerless thematic arrangement and narration clarity.",
      "The Sahihayn remain recognized by global consensus as the two most sound books after the Book of Allah.",
    ],
    badgeColor: "bg-amber-100 text-amber-900 border-amber-200",
    cardBorderColor: "hover:border-amber-400",
    iconBg: "bg-amber-800 text-white",
  },
  {
    id: "scholar-nawawi",
    category: "tafsir-sunnah",
    categoryBn: "সুন্নাহ ও তাফসিরবিদ",
    categoryEn: "Scholars of Sunnah & Tafsir",
    nameBn: "ইমাম মুহিউদ্দীন আন-নওয়াবী (রহ.)",
    nameEn: "Imam Yahya ibn Sharaf An-Nawawi (RA)",
    honorificBn: "শায়খুল ইসলাম ও সুন্নাহর প্রাণপুরুষ",
    honorificEn: "Reviver of the Sunnah (Muhyid-Deen)",
    arabicName: "الإمام محيي الدين يحيى بن شرف النووي",
    lifespanHijri: "৬৩১ হিজরি - ৬৭৬ হিজরি",
    lifespanGregorian: "১২৩৩ খ্রি. - ১২৭৭ খ্রি.",
    locationBn: "নাওয়া, দামেস্ক, সিরিয়া",
    locationEn: "Nawa, Damascus, Syria",
    eraBn: "সপ্তম হিজরি শতক",
    eraEn: "7th Century Hijri Classical Period",
    titleBn: "'রিয়াদুস সালিহীন' ও '৪০ হাদিস'-এর অমর রচয়িতা",
    titleEn: "Author of Riyad as-Salihin and the 40 Hadith",
    summaryBn: "মাত্র ৪৫ বছরের সংক্ষিপ্ত জীবনে বিশ্ব মুসলিমের ঘরে ঘরে হাদিস পৌঁছে দেওয়া এক আলোকবর্তিকা। তাঁর সংকলিত 'রিয়াদুস সালিহীন' পৃথিবীর সর্বাধিক পঠিত কিতাব।",
    summaryEn: "An ascetic scholar whose concise collections, especially Riyad as-Salihin and Forty Hadith, are read in every Islamic household worldwide.",
    majorWorksBn: ["রিয়াদুস সালিহীন (নেককারদের বাগান)", "আল-আরবাঈন আন-নওয়াবিয়্যাহ (৪০ হাদিস)", "শারহু সহিহ মুসলিম", "কিতাবুল আজকার", "আল-মাজমু"],
    majorWorksEn: ["Riyad as-Salihin", "The 40 Hadith of Nawawi", "Sharh Sahih Muslim", "Kitab al-Adhkar", "Al-Majmu'"],
    teachersBn: ["আব্দুর রহমান ইবনে নুহ আল-মাকদিসি", "ইসহাক ইবনে আহমদ আল-মাগরিবি"],
    teachersEn: ["'Abd al-Rahman al-Maqdisi", "Ishaq ibn Ahmad al-Maghribi"],
    quoteBn: '"জ্ঞানার্জনের আসল উদ্দেশ্য হলো আল্লাহর প্রতি পরম বিনয়, অন্তরের পবিত্রতা ও জীবনের প্রতিটি পদক্ষেপে সুন্নাহর বাস্তব প্রতিফলন।"',
    quoteEn: '"The true fruit of sacred knowledge is humility before Allah, purification of the inner self, and living the Sunnah in every single breath."',
    quoteSourceBn: "বুস্তানুল আরিফিন, ইমাম নববী",
    quoteSourceEn: "Bustan al-'Arifin, Imam Nawawi",
    biographyDetailsBn: [
      "ইমাম নববী শৈশব থেকেই অত্যন্ত মেধাবী ও গভীর দ্বীনদার ছিলেন। অন্যান্য শিশুরা যখন খেলায় মত্ত থাকত, তিনি তখন এক কোণে বসে কুরআনে মগ্ন থাকতেন।",
      "তিনি জীবনে কখনো বিবাহ করেননি এবং দামেস্কের দারুল হাদিস আশরাফিয়্যাহ মাদ্রাসার কোনো বেতন বা ভাতা গ্রহণ করতেন না; অত্যন্ত সাদাসিধে শুকনো রুটি ও পানি খেয়ে দিন কাটাতেন।",
      "তিনি দিনে ১২টি ভিন্ন ভিন্ন ইলমি দরসে পাঠদান ও অধ্যয়ন করতেন এবং তাঁর ক্ষুরধার লেখনী যুগ যুগ ধরে কোটি কোটি মুমিনের হেদায়েতের উপকরণ হয়ে আছে।",
      "সুলতান জাহির বাইবার্সের সামনে অন্যায় কর আরোপের বিরুদ্ধে নির্ভীকভাবে দাঁড়িয়ে ন্যায়ের পক্ষে কথা বলেছিলেন।",
    ],
    biographyDetailsEn: [
      "Lived a famously ascetic life in Damascus, never marrying and dedicating all his 45 years solely to worship, teaching, and scholarship.",
      "Attended and taught 12 distinct scholarly sessions daily, subsisting on simple bread and water.",
      "Courageously confronted the powerful Mamluk Sultan Baybars against unjust taxation upon the public.",
      "His Forty Hadith and Riyad as-Salihin remain universally accepted entry points for practicing Muslims worldwide.",
    ],
    badgeColor: "bg-rose-100 text-rose-900 border-rose-200",
    cardBorderColor: "hover:border-rose-400",
    iconBg: "bg-rose-800 text-white",
  },
  {
    id: "scholar-ibn-kathir",
    category: "tafsir-sunnah",
    categoryBn: "সুন্নাহ ও তাফসিরবিদ",
    categoryEn: "Scholars of Sunnah & Tafsir",
    nameBn: "হাফিজ ইমাদুদ্দীন ইবনে কাসির (রহ.)",
    nameEn: "Hafiz Ibn Kathir (RA)",
    honorificBn: "মুফাসসিরুল কুরআন ও প্রখ্যাত ঐতিহাসিক",
    honorificEn: "Master of Quranic Exegesis and History",
    arabicName: "الحافظ عماد الدين إسماعيل بن عمر بن كثير",
    lifespanHijri: "৭০১ হিজরি - ৭৭৪ হিজরি",
    lifespanGregorian: "১৩০১ খ্রি. - ১৩৭৩ খ্রি.",
    locationBn: "বসরা ও দামেস্ক, সিরিয়া",
    locationEn: "Busra & Damascus, Syria",
    eraBn: "মামলুক শাসনামল",
    eraEn: "Mamluk Era Islamic Renaissance",
    titleBn: "'তাফসিরে ইবনে কাসির' ও 'আল-বিদায়া ওয়ান-নিহায়া'-এর রচয়িতা",
    titleEn: "Author of Tafsir Ibn Kathir & Al-Bidayah wan-Nihayah",
    summaryBn: "কুরআনের তাফসির জগতে যিনি অপ্রতিদ্বন্দ্বী সম্রাট। 'তাফসিরুল কুরআন বিল কুরআন'—আয়াতের দ্বারা আয়াতের এবং সহিহ হাদিসের আলোকে ব্যাখ্যার শ্রেষ্ঠ ধারক।",
    summaryEn: "The undisputed giant of Quranic commentary who explained the Quran primarily through the Quran itself and authentic prophetic narrations.",
    majorWorksBn: ["তাফসিরুল কুরআনিল আজিম (তাফসিরে ইবনে কাসির)", "আল-বিদায়া ওয়ান-নিহায়া (সৃষ্টির শুরু হতে ইতিহাস)", "আল-ফুসুল ফি সিরাতির রাসুল", "কাসাসুল আম্বিয়া"],
    majorWorksEn: ["Tafsir al-Qur'an al-'Azim (Tafsir Ibn Kathir)", "Al-Bidayah wan-Nihayah", "Qasas al-Anbiya (Stories of Prophets)", "Al-Fusul fi Sirat al-Rasul"],
    teachersBn: ["শায়খুল ইসলাম ইবনে তাইমিয়্যাহ", "আল-মিজ্জী", "ইমাম যাহাবী"],
    teachersEn: ["Shaykh al-Islam Ibn Taymiyyah", "Al-Mizzi", "Imam al-Dhahabi"],
    quoteBn: '"কুরআনের তাফসিরের সবচেয়ে বিশুদ্ধ ও সঠিক পদ্ধতি হলো: প্রথমে কুরআনের আয়াত দিয়ে অন্য আয়াতের ব্যাখ্যা করা, অতঃপর রাসুলুল্লাহ (সা.)-এর সহিহ হাদিসের সাহায্য নেওয়া।"',
    quoteEn: '"The soundest methodology of Tafsir is to explain the Quran by the Quran first, then through the authentic Sunnah of the Messenger of Allah."',
    quoteSourceBn: "মুকাদ্দামায়ে তাফসিরে ইবনে কাসির",
    quoteSourceEn: "Muqaddimah Tafsir Ibn Kathir",
    biographyDetailsBn: [
      "ইবনে কাসির মাত্র সাত বছর বয়সে পিতৃহীন হন এবং বড় ভাইয়ের কাছে দামেস্কে এসে কোরআন ও বিভিন্ন হাদিসের কিতাব আত্মস্থ করেন।",
      "তাঁর বিখ্যাত তাফসির গ্রন্থটি এমন এক বিস্ময়কর সৃষ্টি যা বিশ্বের প্রায় প্রতিটি প্রধান ভাষায় অনূদিত হয়েছে এবং তাফসির অধ্যয়নের প্রধান ভিত্তি হিসেবে পরিগণিত।",
      "তাঁর ইতিহাস গ্রন্থ 'আল-বিদায়া ওয়ান-নিহায়া'তে তিনি আরশ-কুরসি সৃষ্টি থেকে শুরু করে মানবজাতির ইতিহাস, নবীগণের জীবনী ও কিয়ামত পর্যন্ত ভবিষ্যৎ ঘটনাবলী নিখুঁতভাবে তুলে ধরেছেন।",
      "জীবনের শেষভাগে তিনি অন্ধ হয়ে যান, তবুও তাঁর ছাত্ররা তাঁর কাছ থেকে জ্ঞান ও হাদিসের সনদ লিপিবদ্ধ করতেন।",
    ],
    biographyDetailsEn: [
      "Orphaned at a young age, he was raised in Damascus by his older brother, excelling rapidly in Quranic memorization and Hadith sciences.",
      "His monumental Tafsir Ibn Kathir remains the standard, primary reference for Quranic study in Islamic academic institutions globally.",
      "His historical encyclopedia Al-Bidayah wan-Nihayah spans creation from the divine Throne through prophetic lineages, Islamic empires, and signs of the Last Day.",
      "Lost his eyesight in his final years while continuing to dictate and review complex Hadith compilations.",
    ],
    badgeColor: "bg-emerald-100 text-emerald-900 border-emerald-200",
    cardBorderColor: "hover:border-emerald-400",
    iconBg: "bg-emerald-800 text-white",
  },
];

export function ScholarsWorkspace({
  language = "en",
  onBack,
  query = "",
}: {
  language?: string;
  onBack?: () => void;
  query?: string;
}) {
  const isBn = language === "bn";

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>(query);
  const [selectedScholar, setSelectedScholar] = useState<ScholarItem | null>(null);

  // Bookmarks persistence
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        return JSON.parse(localStorage.getItem("deen_scholars_bookmarks_v1") || "[]");
      } catch {}
    }
    return [];
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filter scholars
  const filteredScholars = useMemo(() => {
    return SCHOLARS_DATA.filter((s) => {
      if (selectedCategory !== "all" && s.category !== selectedCategory) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = s.nameBn.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q);
        const matchTitle = s.titleBn.toLowerCase().includes(q) || s.titleEn.toLowerCase().includes(q);
        const matchSummary = s.summaryBn.toLowerCase().includes(q) || s.summaryEn.toLowerCase().includes(q);
        const matchWorks = s.majorWorksBn.some((w) => w.toLowerCase().includes(q));
        return matchName || matchTitle || matchSummary || matchWorks;
      }
      return true;
    });
  }, [selectedCategory, searchQuery]);

  // Toggle bookmark
  const toggleBookmark = (id: string) => {
    const next = bookmarkedIds.includes(id)
      ? bookmarkedIds.filter((item) => item !== id)
      : [...bookmarkedIds, id];
    setBookmarkedIds(next);
    try {
      localStorage.setItem("deen_scholars_bookmarks_v1", JSON.stringify(next));
    } catch {}
  };

  // Copy helper
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/50 via-white to-gray-50/70 pb-24 font-sans">
      {/* 1. STICKY TOP CONTROL & NAVIGATION BAR */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 px-4 sm:px-6 py-3 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          {onBack ? (
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-emerald-50 border border-gray-200 text-xs font-bold text-gray-700 hover:text-emerald-950 transition shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-emerald-700" />
              <span>{isBn ? "হোমে ফিরুন" : "Back to Home"}</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#06513f] text-white flex items-center justify-center text-xs font-bold shadow-2xs">
              <GraduationCap className="w-3.5 h-3.5 text-[#e9c46a]" />
            </div>
            <span className="text-sm font-black text-gray-900 tracking-tight">
              {isBn ? "ইসলামিক স্কলার্স ও সোনালী ঐতিহ্য" : "Islamic Scholars & Heritage"}
            </span>
            <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
              {isBn ? "ক্লাসিক্যাল ফিকহ ও হাদিস বিশারদ" : "Classical Jurists & Hadith Imams"}
            </span>
          </div>

          <div className="text-xs font-bold text-gray-500 hidden sm:block">
            {filteredScholars.length} {isBn ? "জন মহান ইমাম" : "Eminent Scholars"}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
        {/* 2. GRAND ARCHITECTURAL HERO BANNER */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#043328] via-[#06513f] to-[#0a4838] text-white p-6 sm:p-8 shadow-xl mb-6 border border-emerald-700/50">
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-0 right-1/3 w-48 h-48 bg-[#e9c46a]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl">
            {/* Arabic Bismillah */}
            <div className="text-[#e9c46a] font-serif text-lg sm:text-xl tracking-widest mb-2 font-medium opacity-90">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4 text-[#e9c46a]" />
              <span>{isBn ? "ইসলামের ইলম ও প্রজ্ঞার বাতিঘর" : "Beacons of Sacred Knowledge & Wisdom"}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-2 leading-tight flex items-center gap-2">
              <span>{isBn ? "মহান ইসলামিক স্কলার ও ইমামগণ" : "Islamic Scholars, Imams & Heritage"}</span>
              <span className="text-[#e9c46a] text-xl animate-pulse">✦</span>
            </h1>

            <p className="text-emerald-100/95 text-xs sm:text-sm leading-relaxed mb-5">
              {isBn
                ? "পবিত্র কুরআন ও সুন্নাহর অতন্দ্র প্রহরী চার মাজহাবের মহান ইমাম, সহিহ হাদিসের দিকপাল ও কালজয়ী তাফসিরবিদগণের জীবনী, খেদমত ও অবদান।"
                : "Explore the noble lives, academic methodologies, and timeless legacies of the four Imams of Fiqh, master Hadith collectors, and classical exegetes."}
            </p>

            {/* Quranic Ayah on Scholars */}
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-xs sm:text-[13px] text-emerald-100 font-medium leading-relaxed">
              <span className="text-[#e9c46a] font-bold mr-1.5">
                {isBn ? "পবিত্র কুরআন:" : "Holy Quran:"}
              </span>
              <span>
                {isBn
                  ? '"নিশ্চয়ই আল্লাহর বান্দাদের মধ্যে আলেমগণই (জ্ঞানীগণ) তাঁকে সর্বাধিক ভয় ও সম্মান করেন।" (সূরা আল-ফাতির: ২৮)'
                  : '"Only those fear Allah, from among His servants, who have knowledge. Indeed, Allah is Exalted in Might and Forgiving." (Surah Fatir 35:28)'}
              </span>
            </div>
          </div>
        </div>

        {/* 3. CATEGORY FILTER TABS & QUICK SEARCH BAR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3 mb-6">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "all", labelBn: "সকল স্কলার", labelEn: "All Scholars", icon: "✨" },
              { id: "fiqh", labelBn: "চার মহান ফকিহ", labelEn: "4 Imams of Fiqh", icon: "⚖️" },
              { id: "hadith", labelBn: "হাদিসের ইমাম", labelEn: "Hadith Masters", icon: "📜" },
              { id: "tafsir-sunnah", labelBn: "সুন্নাহ ও তাফসির", labelEn: "Sunnah & Tafsir", icon: "📖" },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition shadow-2xs ${
                  selectedCategory === cat.id
                    ? "bg-[#06513f] text-white shadow-sm ring-2 ring-emerald-600/20"
                    : "bg-white hover:bg-gray-100 text-gray-700 border border-gray-200"
                }`}
              >
                <span>{cat.icon}</span>
                <span>{isBn ? cat.labelBn : cat.labelEn}</span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? "ইমাম বা কিতাব খুঁজুন..." : "Search scholar or book..."}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-[#06513f] focus:ring-1 focus:ring-emerald-200 transition shadow-2xs"
            />
          </div>
        </div>

        {/* 4. SCHOLARS SHOWCASE GRID */}
        {filteredScholars.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200/90 p-12 text-center shadow-xs">
            <GraduationCap className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-800 mb-1">
              {isBn ? "কোনো স্কলার পাওয়া যায়নি" : "No scholars match your criteria"}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
              {isBn ? "অন্য কোনো শব্দ দিয়ে পুনরায় অনুসন্ধান করুন।" : "Try searching with different terms or reset category filters."}
            </p>
            <button
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 rounded-xl bg-[#06513f] text-white text-xs font-bold shadow-2xs hover:bg-emerald-800 transition"
            >
              {isBn ? "সকল স্কলার প্রদর্শন" : "Show All Scholars"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredScholars.map((scholar) => {
              const isBookmarked = bookmarkedIds.includes(scholar.id);

              return (
                <div
                  key={scholar.id}
                  className={`group relative flex flex-col justify-between p-6 rounded-3xl bg-white border border-gray-200/90 ${scholar.cardBorderColor} shadow-2xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1`}
                >
                  <div>
                    {/* Top Metadata */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${scholar.badgeColor}`}>
                        {isBn ? scholar.categoryBn : scholar.categoryEn}
                      </span>

                      <button
                        onClick={() => toggleBookmark(scholar.id)}
                        className="p-1 rounded-lg text-gray-400 hover:text-amber-600 transition"
                        title={isBn ? "সংরক্ষণ করুন" : "Bookmark scholar"}
                      >
                        {isBookmarked ? (
                          <BookmarkCheck className="w-4 h-4 text-amber-600 fill-amber-600" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Arabic Calligraphy Name */}
                    <div className="text-right font-serif text-xs text-emerald-900 font-bold opacity-80 mb-1" dir="rtl">
                      {scholar.arabicName}
                    </div>

                    {/* Scholar Name & Honorific */}
                    <h3 className="text-base sm:text-lg font-black text-gray-950 group-hover:text-emerald-950 mb-1 leading-snug">
                      {isBn ? scholar.nameBn : scholar.nameEn}
                    </h3>

                    <div className="text-xs font-bold text-emerald-800 mb-2 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{isBn ? scholar.honorificBn : scholar.honorificEn}</span>
                    </div>

                    {/* Lifespan & Location Metrics */}
                    <div className="flex items-center gap-3 text-[11px] text-gray-500 mb-3 pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        <span>{scholar.lifespanHijri}</span>
                      </div>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        <span>{isBn ? scholar.locationBn : scholar.locationEn}</span>
                      </div>
                    </div>

                    {/* Summary */}
                    <p className="text-xs text-gray-600 leading-relaxed mb-4 line-clamp-2">
                      {isBn ? scholar.summaryBn : scholar.summaryEn}
                    </p>

                    {/* Major Masterpieces Preview */}
                    <div className="mb-4 space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                        {isBn ? "প্রধান কিতাবসমূহ:" : "Major Works:"}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(isBn ? scholar.majorWorksBn : scholar.majorWorksEn).slice(0, 2).map((work, i) => (
                          <span
                            key={i}
                            className="text-[11px] font-semibold text-gray-800 bg-gray-50 border border-gray-200/80 px-2 py-0.5 rounded-md"
                          >
                            {work}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom Actions */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                    <button
                      onClick={() => setSelectedScholar(scholar)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#06513f] group-hover:text-emerald-800"
                    >
                      <span>{isBn ? "সম্পূর্ণ জীবনী পড়ুন" : "Read Biography"}</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </button>

                    <button
                      onClick={() =>
                        handleCopy(
                          scholar.id,
                          `${isBn ? scholar.nameBn : scholar.nameEn} (${scholar.lifespanHijri})\n\n${isBn ? scholar.quoteBn : scholar.quoteEn}`
                        )
                      }
                      className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-800 hover:bg-emerald-50 transition"
                      title={isBn ? "বাণী কপি করুন" : "Copy quote"}
                    >
                      {copiedId === scholar.id ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Share2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. TIMELESS QUOTES CAROUSEL CARD */}
        <div className="mt-10 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-emerald-50 via-amber-50/50 to-emerald-50 border border-emerald-200 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Quote className="w-5 h-5 text-amber-600" />
            <h3 className="text-sm sm:text-base font-black text-gray-900">
              {isBn ? "স্কলারগণের অমর বাণী ও প্রজ্ঞা" : "Timeless Words of Wisdom from the Imams"}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-gray-200/90 shadow-2xs">
              <p className="text-xs sm:text-sm text-gray-800 italic leading-relaxed mb-2">
                {isBn
                  ? '"জ্ঞানার্জনের আসল উদ্দেশ্য হলো আল্লাহর প্রতি পরম বিনয়, অন্তরের পবিত্রতা ও জীবনের প্রতিটি পদক্ষেপে সুন্নাহর বাস্তব প্রতিফলন।"'
                  : '"The true fruit of sacred knowledge is humility before Allah, purification of the inner self, and living the Sunnah in every single breath."'}
              </p>
              <span className="text-[11px] font-bold text-emerald-900 block">
                — {isBn ? "ইমাম মুহিউদ্দীন আন-নওয়াবী (রহ.)" : "Imam Yahya an-Nawawi (RA)"}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-200/90 shadow-2xs">
              <p className="text-xs sm:text-sm text-gray-800 italic leading-relaxed mb-2">
                {isBn
                  ? '"যদি কোনো বিষয়ে রাসুলুল্লাহ (সা.)-এর সহিহ হাদিস প্রমাণিত হয়, তবে সেটাই আমার মাজহাব এবং আমার ব্যক্তিগত অভিমত বর্জন করো।"'
                  : '"When a Hadith is proved authentic, that is my Madhhab; cast my personal opinion against the wall."'}
              </p>
              <span className="text-[11px] font-bold text-emerald-900 block">
                — {isBn ? "ইমাম আশ-শাফিয়ী (রহ.)" : "Imam Muhammad al-Shafi'i (RA)"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. FULL SCHOLAR BIOGRAPHY MODAL */}
      {selectedScholar && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-gray-200 relative">
            <button
              onClick={() => setSelectedScholar(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header info */}
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${selectedScholar.badgeColor}`}>
                {isBn ? selectedScholar.categoryBn : selectedScholar.categoryEn}
              </span>
              <span className="text-xs text-gray-400 font-medium ml-auto pr-8">
                {selectedScholar.lifespanHijri}
              </span>
            </div>

            <div className="text-right font-serif text-sm text-emerald-900 font-bold mb-1" dir="rtl">
              {selectedScholar.arabicName}
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-gray-950 mb-1 leading-snug">
              {isBn ? selectedScholar.nameBn : selectedScholar.nameEn}
            </h2>

            <p className="text-xs sm:text-sm font-bold text-emerald-800 mb-4 pb-3 border-b border-gray-100">
              {isBn ? selectedScholar.titleBn : selectedScholar.titleEn}
            </p>

            {/* Famous Quote Box */}
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 mb-5">
              <div className="flex items-start gap-2.5">
                <Quote className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm text-gray-900 italic font-medium leading-relaxed mb-1">
                    {isBn ? selectedScholar.quoteBn : selectedScholar.quoteEn}
                  </p>
                  <span className="text-[10px] text-amber-900 font-bold">
                    {isBn ? `উৎস: ${selectedScholar.quoteSourceBn}` : `Source: ${selectedScholar.quoteSourceEn}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Biography Points */}
            <div className="space-y-3 mb-6">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>{isBn ? "জীবন, আদর্শ ও ইলমি অবদান:" : "Life, Methodology & Legacy:"}</span>
              </h3>

              <div className="space-y-2">
                {(isBn ? selectedScholar.biographyDetailsBn : selectedScholar.biographyDetailsEn).map((detail, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50 text-xs sm:text-sm text-gray-800 leading-relaxed">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0 mt-1.5" />
                    <span>{detail}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Major Works & Teachers Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                <span className="text-xs font-bold text-emerald-950 block mb-2 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{isBn ? "প্রধান কিতাবসমূহ:" : "Major Masterpieces:"}</span>
                </span>
                <div className="space-y-1">
                  {(isBn ? selectedScholar.majorWorksBn : selectedScholar.majorWorksEn).map((book, i) => (
                    <div key={i} className="text-xs text-gray-700 font-medium flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>{book}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-teal-50/60 border border-teal-100">
                <span className="text-xs font-bold text-teal-950 block mb-2 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-teal-700" />
                  <span>{isBn ? "বিশিষ্ট ওস্তাদবৃন্দ:" : "Prominent Teachers:"}</span>
                </span>
                <div className="space-y-1">
                  {(isBn ? selectedScholar.teachersBn : selectedScholar.teachersEn).map((teacher, i) => (
                    <div key={i} className="text-xs text-gray-700 font-medium flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                      <span>{teacher}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <button
                onClick={() => toggleBookmark(selectedScholar.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                  bookmarkedIds.includes(selectedScholar.id)
                    ? "bg-amber-600 text-white"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {bookmarkedIds.includes(selectedScholar.id)
                    ? isBn
                      ? "সংরক্ষিত"
                      : "Saved"
                    : isBn
                    ? "সংরক্ষণ করুন"
                    : "Bookmark"}
                </span>
              </button>

              <button
                onClick={() => setSelectedScholar(null)}
                className="px-5 py-2 rounded-xl bg-[#06513f] hover:bg-emerald-800 text-white text-xs font-bold transition shadow-2xs"
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
