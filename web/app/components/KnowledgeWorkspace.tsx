"use client";

import { useState, useMemo, FC } from "react";
import {
  BookOpen,
  Sparkles,
  Check,
  CheckCircle2,
  Copy,
  Volume2,
  VolumeX,
  Bookmark,
  BookmarkCheck,
  Search,
  Share2,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  HelpCircle,
  Heart,
  Award,
  RotateCcw,
  SlidersHorizontal,
  Layers,
  Flame,
  X,
  Clock,
} from "lucide-react";

export interface KnowledgeLesson {
  id: string;
  category: "aqidah" | "salah" | "quran" | "hadith" | "halal" | "morals";
  categoryBn: string;
  categoryEn: string;
  categoryIcon: string;
  titleBn: string;
  titleEn: string;
  readTime: string;
  summaryBn: string;
  summaryEn: string;
  arabic?: string;
  pronunciationBn?: string;
  pronunciationEn?: string;
  meaningBn?: string;
  meaningEn?: string;
  pointsBn: string[];
  pointsEn: string[];
  dalilBn: string;
  dalilEn: string;
  sources: string[];
}

export interface KalimaItem {
  id: string;
  nameBn: string;
  nameEn: string;
  arabic: string;
  pronunciationBn: string;
  pronunciationEn: string;
  meaningBn: string;
  meaningEn: string;
  virtueBn: string;
  virtueEn: string;
}

export interface QuizQuestion {
  id: string;
  questionBn: string;
  questionEn: string;
  optionsBn: string[];
  optionsEn: string[];
  correctIndex: number;
  explanationBn: string;
  explanationEn: string;
  dalilBn: string;
  dalilEn: string;
}

const SIX_KALIMAS: KalimaItem[] = [
  {
    id: "kalima-1",
    nameBn: "১. কালেমা তাইয়্যেবা (পবিত্র কালেমা)",
    nameEn: "1. Kalima Tayyibah (Word of Purity)",
    arabic: "لَا إِلَٰهَ إِلَّا ٱللَّٰهُ مُحَمَّدٌ رَّسُولُ ٱللَّٰهِ",
    pronunciationBn: "লা ইলাহা ইল্লাল্লাহু মুহাম্মাদুর রাসুলুল্লাহ।",
    pronunciationEn: "La ilaha illallahu Muhammadur Rasulullah.",
    meaningBn: "আল্লাহ ছাড়া কোনো সত্য উপাস্য নেই, মুহাম্মদ (সা.) আল্লাহর প্রেরিত রাসুল।",
    meaningEn: "There is no deity worthy of worship except Allah, and Muhammad is the Messenger of Allah.",
    virtueBn: "এটি ইসলামের প্রথম ভিত্তি ও জান্নাতের চাবিকাঠি। যে ব্যক্তি আন্তরিক বিশ্বাসের সাথে এটি পাঠ করবে আল্লাহ তার জন্য জাহান্নাম হারাম করবেন।",
    virtueEn: "The fundamental declaration of faith and the key to Paradise.",
  },
  {
    id: "kalima-2",
    nameBn: "২. কালেমা শাহাদাত (সাক্ষ্যদানের কালেমা)",
    nameEn: "2. Kalima Shahadah (Word of Testimony)",
    arabic: "أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا ٱللَّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",
    pronunciationBn: "আশহাদু আল লা-ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসুলুহু।",
    pronunciationEn: "Ashhadu alla ilaha illallahu wahdahu la sharika lahu wa ashhadu anna Muhammadan 'abduhu wa rasuluh.",
    meaningBn: "আমি সাক্ষ্য দিচ্ছি যে, একমাত্র আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি এক ও তাঁর কোনো শরিক নেই। আমি আরও সাক্ষ্য দিচ্ছি যে, মুহাম্মদ (সা.) তাঁর বান্দা ও রাসুল।",
    meaningEn: "I bear witness that there is no deity except Allah alone without partner, and I bear witness that Muhammad is His servant and messenger.",
    virtueBn: "ওজুর পর এই কালেমা পাঠকারীর জন্য জান্নাতের ৮টি দরজাই উন্মুক্ত করে দেওয়া হয়। (সহিহ মুসলিম: ২৩৪)",
    virtueEn: "Whoever recites this after performing Wudu, all eight gates of Paradise are opened for them. (Muslim 234)",
  },
  {
    id: "kalima-3",
    nameBn: "৩. কালেমা তামজীদ (মহিমা প্রকাশের কালেমা)",
    nameEn: "3. Kalima Tamjeed (Word of Glory)",
    arabic: "سُبْحَانَ ٱللَّٰهِ وَٱلْحَمْدُ لِلَّٰهِ وَلَا إِلَٰهَ إِلَّا ٱللَّٰهُ وَٱللَّٰهُ أَكْبَرُ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّٰهِ ٱلْعَلِيِّ ٱلْعَظِيمِ",
    pronunciationBn: "সুবহানাল্লাহি ওয়াল হামদুলিল্লাহি ওয়া লা ইলাহা ইল্লাল্লাহু ওয়াল্লাহু আকবার, ওয়া লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লাহিল আলিয়্যিল আজিম।",
    pronunciationEn: "Subhanallahi wal-hamdulillahi wa la ilaha illallahu wallahu akbar, wa la hawla wa la quwwata illa billahil-'aliyyil-'azim.",
    meaningBn: "আল্লাহ অতি পবিত্র, সকল প্রশংসা আল্লাহর, আল্লাহ ছাড়া কোনো উপাস্য নেই, আল্লাহ সর্বশ্রেষ্ঠ। আর মহান আল্লাহর সাহায্য ছাড়া পাপ থেকে বাঁচার বা পুণ্য করার কোনো সামর্থ্য নেই।",
    meaningEn: "Glory be to Allah, all praise is due to Allah, there is no god but Allah, Allah is the Greatest, and there is no power nor might except with Allah, the Most High, the Supreme.",
    virtueBn: "জান্নাতের অন্যতম শ্রেষ্ঠ রত্নভাণ্ডার ও তাসবীহ। প্রতিটি পাঠে অগণিত সওয়াব লিপিবদ্ধ করা হয়।",
    virtueEn: "One of the greatest treasures of Jannah, highly praised in prophetic traditions.",
  },
  {
    id: "kalima-4",
    nameBn: "৪. কালেমা তাওহীদ (একত্ববাদের কালেমা)",
    nameEn: "4. Kalima Tawheed (Word of Oneness)",
    arabic: "لَا إِلَٰهَ إِلَّا ٱللَّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ ٱلْمُلْكُ وَلَهُ ٱلْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ حَيٌّ لَا يَمُوتُ أَبَدًا أَبَدًا، ذُو ٱلْجَلَالِ وَٱلْإِكْرَامِ، بِيَدِهِ ٱلْخَيْرُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
    pronunciationBn: "লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, লাহুল মুলকু ওয়া লাহুল হামদু, ইউহঈ ওয়া ইউমীতু, ওয়া হুয়া হাইয়্যুল লা ইয়ামূতু আবাদান আবাদা, যুল জালালি ওয়াল ইকরাম, বিয়াদিহিল খাইরু, ওয়া হুয়া আলা কুল্লি শাইয়িন ক্বাদীর।",
    pronunciationEn: "La ilaha illallahu wahdahu la sharika lahu, lahul-mulku wa lahul-hamdu, yuhyi wa yumitu, wa huwa hayyun la yamutu abadan abada, dhul-jalali wal-ikram, biyadihil-khayru, wa huwa 'ala kulli shay'in qadir.",
    meaningBn: "আল্লাহ ছাড়া সত্য কোনো উপাস্য নেই, তিনি এক ও তাঁর কোনো অংশীদার নেই। রাজত্ব একমাত্র তাঁরই এবং সমস্ত প্রশংসাও তাঁর। তিনি জীবন দান করেন এবং মৃত্যু দেন। তিনি চিরঞ্জীব, তাঁর কখনো মৃত্যু নেই। তিনি মহান মহিমাময় ও অনুগ্রহকারী। তাঁর হাতেই সমস্ত কল্যাণ এবং তিনি সকল কিছুর ওপর ক্ষমতাবান।",
    meaningEn: "There is no deity except Allah alone without partner. To Him belongs the sovereignty and praise. He gives life and causes death, and He is living and never dies. In His Hand is all good, and He has power over all things.",
    virtueBn: "প্রতিদিন ১০০ বার পাঠ করলে ১০টি গোলাম আজাদ করার সমান সওয়াব মেলে এবং ১০০টি পাপ মোচন হয়। (বুখারি: ৩২৯৩)",
    virtueEn: "Reciting 100 times daily equals the reward of freeing 10 slaves and expiates 100 sins. (Bukhari 3293)",
  },
  {
    id: "kalima-5",
    nameBn: "৫. কালেমা ইস্তিগফার (ক্ষমা প্রার্থনার কালেমা)",
    nameEn: "5. Kalima Astaghfar (Word of Repentance)",
    arabic: "أَسْتَغْفِرُ ٱللَّٰهَ رَبِّي مِنْ كُلِّ ذَنْبٍ أَذْنَبْتُهُ عَمْدًا أَوْ خَطَأً، سِرًّا أَوْ عَلَانِيَةً، وَأَتُوبُ إِلَيْهِ مِنَ ٱلذَّنْبِ ٱلَّذِي أَعْلَمُ وَمِنَ ٱلذَّنْبِ ٱلَّذِي لَا أَعْلَمُ، إِنَّكَ أَنْتَ عَلَّامُ ٱلْغُيُوبِ وَسَتَّارُ ٱلْعُيُوبِ وَغَفَّارُ ٱلذُّنُوبِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّٰهِ ٱلْعَلِيِّ ٱلْعَظِيمِ",
    pronunciationBn: "আস্তাগফিরুল্লাহ্ রাব্বী মিন কুল্লি জাম্বিন আজ নাবতুহু আমাদান আও খাত্বাআন, সিররান আও আলানিয়াতান, ওয়া আতূবু ইলাইহি মিনায যাম্বিল্লাজী আ'লামু ওয়া মিনায যাম্বিল্লাজী লা আ'লামু, ইন্নাকা আনতা আল্লামুল গুয়ূব ওয়া সাত্তারুল উয়ূব ওয়া গাফফারুয যুনূব, ওয়া লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লাহিল আলিয়্যিল আজিম।",
    pronunciationEn: "Astaghfirullaha rabbi min kulli dhambin adhnabtuhu 'amadan aw khata'an, sirran aw 'alaniyatan, wa atubu ilayhi minadh-dhambilladhi a'lamu wa minadh-dhambilladhi la a'lamu, innaka anta 'allamul-ghuyub wa sattarul-'uyub wa ghaffarudh-dhunub, wa la hawla wa la quwwata illa billahil-'aliyyil-'azim.",
    meaningBn: "আমি আমার প্রতিপালক আল্লাহর নিকট ক্ষমা প্রার্থনা করছি প্রতিটি পাপ থেকে, যা আমি জেনে বা না জেনে, গোপনে বা প্রকাশ্যে করেছি। আমি তাঁর দিকে ফিরে আসছি সেই পাপ থেকেও যা আমি জানি এবং যা আমি জানি না। নিশ্চয়ই আপনি গোপন বিষয়ের পরিজ্ঞাতা, ত্রুটিসমূহ গোপনকারী এবং পরম ক্ষমাশীল। আর মহান আল্লাহর সাহায্য ব্যতীত পুণ্য করার ও পাপ থেকে বাঁচার কোনো শক্তি নেই।",
    meaningEn: "I seek forgiveness from Allah, my Lord, for every sin I committed knowingly or unknowingly, secretly or openly, and I turn to Him in repentance from sins I know and sins I know not. Indeed, You are the Knower of the unseen, the Concealer of faults, and the Forgiver of sins.",
    virtueBn: "নিয়মিত ইস্তেগফার রিজিকে বরকত আনে, দুশ্চিন্তা দূর করে এবং আল্লাহর নৈকট্য বৃদ্ধি করে।",
    virtueEn: "Regular Istighfar brings sustenance, removes anxiety, and draws divine mercy.",
  },
  {
    id: "kalima-6",
    nameBn: "৬. কালেমা রদ্দে কুফর (কুফর প্রত্যাখ্যানের কালেমা)",
    nameEn: "6. Kalima Radde Kufr (Rejection of Disbelief)",
    arabic: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ أَنْ أُشْرِكَ بِكَ شَيْئًا وَأَنَا أَعْلَمُ، وَأَسْتَغْفِرُكَ لِمَا لَا أَعْلَمُ، تُبْتُ عَنْهُ وَتَبَرَّأْتُ مِنَ الْكُفْرِ وَالشِّرْكِ وَالْكِذْبِ وَالْغِيبَةِ وَالْبِدْعَةِ وَالنَّمِيمَةِ وَالْفَوَاحِشِ وَالْبُهْتَانِ وَالْمَعَاصِي كُلِّهَا، وَأَسْلَمْتُ وَأَقُولُ: لَا إِلَهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ",
    pronunciationBn: "আল্লাহুম্মা ইন্নী আউযুবিকা মিন আন উশরিকা বিকা শাইআন ওয়া আনা আ'লামু, ওয়া আস্তাগফিরুকা লিমা লা আ'লামু, তুবতু আনহু ওয়া তাবাররা'তু মিনাল কুফরি ওয়াশ শিরকি ওয়াল কিযবি ওয়াল গীবতি ওয়াল বিদ'আতি ওয়ান নামীমাতি ওয়াল ফাওয়াশিহি ওয়াল বুহতানি ওয়াল মা'আসী কুল্লিহা, ওয়া আসলামতু ওয়া আকূলু: লা ইলাহা ইল্লাল্লাহু মুহাম্মাদুর রাসুলুল্লাহ।",
    pronunciationEn: "Allahumma inni a'udhu bika min an ushrika bika shay'an wa ana a'lam, wa astaghfiruka lima la a'lam, tubtu 'anhu wa tabarra'tu minal-kufri wash-shirki wal-kidhbi wal-ghibati wal-bid'ati wan-namimati wal-fawahishi wal-buhtani wal-ma'asi kulliha, wa aslamtu wa aqulu: La ilaha illallahu Muhammadur Rasulullah.",
    meaningBn: "হে আল্লাহ! আমি জেনে-শুনে আপনার সাথে কোনো কিছুকে শরিক করা থেকে আপনার নিকট আশ্রয় চাই। আর যা আমার অজানা তা থেকেও ক্ষমা প্রার্থনা করছি। আমি তা হতে তাওবা করলাম এবং কুফর, শিরক, মিথ্যা, গীবত, বিদআত, চোগলখুরি, অশ্লীলতা, অপবাদ এবং সমস্ত পাপাচার থেকে মুক্ত হলাম। আমি আত্মসমর্পণ করলাম এবং বলছি—আল্লাহ ছাড়া কোনো উপাস্য নেই, মুহাম্মদ (সা.) আল্লাহর রাসুল।",
    meaningEn: "O Allah, I seek refuge in You from knowingly associating partners with You, and I seek Your forgiveness for what I know not. I repent from it and disassociate from disbelief, polytheism, falsehood, backbiting, innovation, and all disobedience. I submit to Islam and declare: There is no deity except Allah, Muhammad is the Messenger of Allah.",
    virtueBn: "শিরক ও কুফর থেকে ঈমানকে সুরক্ষিত রাখার সবচেয়ে শক্তিশালী মাসনুন সুরক্ষা।",
    virtueEn: "The most potent prophetic shield to safeguard faith against subtle polytheism and innovations.",
  },
];

const KNOWLEDGE_LESSONS: KnowledgeLesson[] = [
  {
    id: "lesson-iman-pillars",
    category: "aqidah",
    categoryBn: "ঈমান ও আকিদা",
    categoryEn: "Aqidah & Faith",
    categoryIcon: "🛡️",
    titleBn: "ঈমানের ৬টি মূল স্তম্ভ ও সঠিক বিশ্বাস",
    titleEn: "The 6 Pillars of Iman (Faith)",
    readTime: "৩ মিনিট পাঠ",
    summaryBn: "প্রতিটি মুসলিমের অন্তরে যে ৬টি বিশ্বাসের ওপর ঈমান প্রতিষ্ঠিত হওয়া বাধ্যতামূলক।",
    summaryEn: "The fundamental 6 articles of faith that every believer must uphold.",
    arabic: "آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ",
    meaningBn: "রাসুল তাঁর প্রতিপালকের পক্ষ হতে যা অবতীর্ণ হয়েছে তাতে বিশ্বাস স্থাপন করেছেন এবং মুমিনগণও। তাঁরা সবাই বিশ্বাস করেন আল্লাহর প্রতি, তাঁর ফেরেশতাগণের প্রতি, তাঁর কিতাবসমূহের প্রতি এবং তাঁর রাসুলগণের প্রতি। (সূরা বাকারা: ২৮৫)",
    meaningEn: "The Messenger has believed in what was revealed to him from his Lord, and [so have] the believers. All of them have believed in Allah and His angels and His books and His messengers. (Surah Al-Baqarah 2:285)",
    pointsBn: [
      "১. আল্লাহর প্রতি অবিচল বিশ্বাস (তাওহিদ রুবুবিয়্যাহ, উলুহিয়্যাহ ও আসমা ওয়াস সিফাত)।",
      "২. আল্লাহর ফেরেশতাগণের অস্তিত্ব ও দায়িত্বে বিশ্বাস।",
      "৩. আসমানী কিতাবসমূহে বিশ্বাস (বিশেষত আল-কুরআনের পূর্ণাঙ্গ সত্যতায়)।",
      "৪. আল্লাহর প্রেরিত সকল নবী ও রাসুলগণের প্রতি বিশ্বাস (মুহাম্মদ সা. সর্বশেষ নবী)।",
      "৫. কিয়ামত দিবস, কবরের আযাব ও পুনরুত্থানে নিশ্চিত বিশ্বাস।",
      "৬. ভাগ্যের ভালো ও মন্দ আল্লাহর পক্ষ হতে নির্ধারিত—এতে সন্তুষ্ট চিত্তে বিশ্বাস স্থাপন।",
    ],
    pointsEn: [
      "1. Belief in Allah (His Oneness, Lordship, and divine Attributes).",
      "2. Belief in the Angels and their divine duties.",
      "3. Belief in all revealed Divine Books, fulfilled in the Holy Quran.",
      "4. Belief in all Prophets and Messengers, with Muhammad (PBUH) as the Seal.",
      "5. Belief in the Day of Resurrection, Judgment, and Afterlife.",
      "6. Belief in Divine Decree (Qadr), both its good and challenging outcomes.",
    ],
    dalilBn: "সহিহ মুসলিম (হাদিসে জিবরিল): ৮",
    dalilEn: "Sahih Muslim (Hadith Jibril): 8",
    sources: ["Sahih Muslim 8", "Surah Al-Baqarah 2:285"],
  },
  {
    id: "lesson-salah-fard",
    category: "salah",
    categoryBn: "নামাজ ও সালাত",
    categoryEn: "Salah & Worship",
    categoryIcon: "🕌",
    titleBn: "নামাজের ১৪টি ফরজ (আরকান ও আহকাম)",
    titleEn: "14 Obligatory Pillars of Salah (Arkan & Ahkam)",
    readTime: "৪ মিনিট পাঠ",
    summaryBn: "নামাজের ভেতরে ও বাইরে যেসব ফরজ কাজ ছুটে গেলে নামাজ ভেঙে যায় এবং পুনরায় পড়তে হয়।",
    summaryEn: "The essential prerequisite conditions and internal pillars of valid prayer.",
    arabic: "إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا",
    meaningBn: "নিশ্চয়ই নামাজ মুমিনদের ওপর নির্দিষ্ট সময়ের মধ্যে ফরজ করা হয়েছে। (সূরা নিসা: ১০৩)",
    meaningEn: "Indeed, prayer has been decreed upon the believers a decree of specified times. (Surah An-Nisa 4:103)",
    pointsBn: [
      "নামাজের বাইরের ৭ ফরজ (আহকাম): ১. শরীর পবিত্র হওয়া, ২. পরিহিত কাপড় পবিত্র হওয়া, ৩. নামাজের স্থান পবিত্র হওয়া, ৪. সতর ঢাকা, ৫. কিবলামুখী হওয়া, ৬. সঠিক ওয়াক্ত হওয়া, ৭. মনে মনে নামাজের নিয়ত করা।",
      "নামাজের ভেতরের ৭ ফরজ (আরকান): ১. তাকবীরে তাহরিমা ('আল্লাহু আকবার' বলে নামাজ শুরু করা), ২. দাঁড়িয়ে নামাজ আদায় (কিয়াম), ৩. কিরাত পাঠ (কুরআন তিলাওয়াত), ৪. রুকু করা, ৫. প্রতি রাকাতে দুটি সিজদা করা, ৬. শেষ বৈঠক (তাশাহহুদ পরিমাণ বসা), ৭. সালাম ফিরিয়ে নামাজ সমাপ্ত করা।",
    ],
    pointsEn: [
      "7 External Conditions (Ahkam): Purity of body, purity of clothes, purity of prayer place, covering Awrah, facing Qibla, prayer time arrival, intention (Niyyah).",
      "7 Internal Pillars (Arkan): Takbir Tahrimah, standing (Qiyam), recitation of Quran (Qira'at), bowing (Ruku), prostrating twice (Sujud), final sitting (Qa'dah Akhirah), concluding with Salam.",
    ],
    dalilBn: "সহিহ বুখারি ৭৫৭, সুনানে আবু দাউদ ৮৫৬",
    dalilEn: "Sahih al-Bukhari 757, Sunan Abi Dawud 856",
    sources: ["Sahih al-Bukhari 757", "Sunan Abi Dawud 856"],
  },
  {
    id: "lesson-quran-virtue",
    category: "quran",
    categoryBn: "কুরআন ও তাফসির",
    categoryEn: "Quran & Tafsir",
    categoryIcon: "📖",
    titleBn: "দৈনন্দিন জীবনে কুরআন তিলাওয়াত ও আমলের বরকত",
    titleEn: "Virtues of Daily Quran Recitation & Contemplation",
    readTime: "৩ মিনিট পাঠ",
    summaryBn: "প্রতিটি হরফে ১০টি নেকি এবং কিয়ামতের ময়দানে কুরআনের সুপারিশ লাভের সুন্নতি পথ।",
    summaryEn: "How regular Quran connection illuminates the home, brings peace, and intercedes.",
    arabic: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ",
    meaningBn: "তোমাদের মধ্যে সর্বোত্তম সেই ব্যক্তি, যে নিজে কুরআন শিখে এবং অন্যকে শিক্ষা দেয়। (সহিহ বুখারি: ৫০২৭)",
    meaningEn: "The best among you are those who learn the Quran and teach it to others. (Sahih al-Bukhari 5027)",
    pointsBn: [
      "১. প্রতি অক্ষরে ১০ নেকি: রাসুল (সা.) বলেছেন, 'আলিফ-লাম-মীম' একটি হরফ নয়, বরং আলিফ একটি, লাম একটি এবং মীম একটি হরফ।",
      "২. কিয়ামতের সুপারিশকারী: কুরআন কিয়ামতের ময়দানে তিলাওয়াতকারীর পক্ষে আল্লাহর দরবারে জোরালো সুপারিশ করবে।",
      "৩. ঘরে বরকত ও শয়তানের পলায়ন: যে ঘরে সূরা আল-বাকারা তিলাওয়াত করা হয়, সেখান থেকে শয়তান পালিয়ে যায়।",
      "৪. অন্তরের ব্যাধি নিরাময়: কুরআন মুমিনের আত্মার দুশ্চিন্তা ও অশান্তির সর্বোত্তম আরোগ্য।",
    ],
    pointsEn: [
      "1. Ten rewards per letter: The Prophet (PBUH) stated Alif-Lam-Meem is three letters, each carrying ten merits.",
      "2. Intercessor on Judgment Day: The Quran will plead for its companion before Allah.",
      "3. House protection: Devils flee from homes where Surah Al-Baqarah is recited.",
      "4. Spiritual healing: Quran is divine cure for hearts, bringing tranquility and light.",
    ],
    dalilBn: "সহিহ বুখারি ৫০২৭, সহিহ মুসলিম ৮০৪",
    dalilEn: "Sahih al-Bukhari 5027, Sahih Muslim 804",
    sources: ["Sahih al-Bukhari 5027", "Sahih Muslim 804"],
  },
  {
    id: "lesson-hadith-sincerity",
    category: "hadith",
    categoryBn: "সহিহ হাদিসের শিক্ষা",
    categoryEn: "Hadith Lessons",
    categoryIcon: "📜",
    titleBn: "সকল আমল নিয়তের ওপর নির্ভরশীল (হাদিসুল ইখলাস)",
    titleEn: "Actions are by Intentions (Hadith of Sincerity)",
    readTime: "২ মিনিট পাঠ",
    summaryBn: "ইসলামিক জ্ঞানের ভিত্তিপ্রস্তরস্বরূপ প্রথম হাদিস—ইখলাস ও সৎ নিয়তের গুরুত্ব।",
    summaryEn: "The foundational Hadith of Islam: purity of intention determines all rewards.",
    arabic: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى",
    meaningBn: "সকল কাজের ফলাফল নিয়তের ওপর নির্ভরশীল, আর প্রতিটি মানুষ কেবল তার নিয়ত অনুযায়ী প্রতিদান পাবে। (সহিহ বুখারি: ১)",
    meaningEn: "Actions are judged by intentions, and every person will receive what they intended. (Sahih al-Bukhari 1)",
    pointsBn: [
      "১. বাহ্যিক সুন্দর আমলও আল্লাহর কাছে কবুল হবে না যদি তাতে লোকদেখানো মনোভাব বা রিয়া থাকে।",
      "২. সাধারণ দুনিয়াবি কাজও (যেমন জীবিকা উপার্জন, আহার করা) নেক নিয়তের কারণে ইবাদতে পরিণত হয়।",
      "৩. কোনো নেক কাজের দৃঢ় ইচ্ছা করলে ব্যক্তি অসমর্থ হলেও আল্লাহ তাকে পূর্ণ সওয়াব দান করেন।",
    ],
    pointsEn: [
      "1. External pious deeds are rejected by Allah if tainted by ostentation (Riya) or pride.",
      "2. Everyday worldly routines (earning a livelihood, eating) become acts of worship through good intentions.",
      "3. A sincere resolve to do good earns the complete reward even if prevented by circumstances.",
    ],
    dalilBn: "সহিহ বুখারি ১, সহিহ মুসলিম ১৯০৭",
    dalilEn: "Sahih al-Bukhari 1, Sahih Muslim 1907",
    sources: ["Sahih al-Bukhari 1", "Sahih Muslim 1907"],
  },
  {
    id: "lesson-halal-rizq",
    category: "halal",
    categoryBn: "হালাল ও হারাম",
    categoryEn: "Halal & Haram",
    categoryIcon: "⚖️",
    titleBn: "হালাল উপার্জনের গুরুত্ব ও দোআ কবুলের শর্ত",
    titleEn: "Importance of Halal Earnings & Acceptance of Dua",
    readTime: "৩ মিনিট পাঠ",
    summaryBn: "হারাম ভক্ষণ করলে কেন ৪০ দিনের ইবাদত ও দোয়া কবুল হয় না এবং হালালের বরকত।",
    summaryEn: "Why pure livelihood is the non-negotiable prerequisite for divine acceptance.",
    arabic: "إِنَّ اللَّهَ طَيِّبٌ لَا يَقْبَلُ إِلَّا طَيِّبًا",
    meaningBn: "নিশ্চয়ই আল্লাহ পবিত্র এবং তিনি পবিত্র বস্তু ছাড়া অন্য কিছু গ্রহণ করেন না। (সহিহ মুসলিম: ১০১৫)",
    meaningEn: "Indeed, Allah is Pure and accepts only that which is pure. (Sahih Muslim 1015)",
    pointsBn: [
      "১. দোয়া কবুলের প্রথম শর্ত হালাল খাদ্য ও হালাল পোশাক।",
      "২. রাসুল (সা.) এক দীর্ঘ সফরকারী ব্যক্তির কথা উল্লেখ করেন যে দুই হাত তুলে প্রার্থনা করছিল, কিন্তু তার খাদ্য ছিল হারাম, পানীয় হারাম, পোশাক হারাম—তার দোয়া কীভাবে কবুল হবে? (সহিহ মুসলিম)",
      "৩. সুদ, ঘুষ, ওজনে কম দেওয়া এবং অসদুপায়ে সম্পদ অর্জন জান্নাতের অন্তরায়।",
      "৪. অল্প হালাল উপার্জনে যে বরকত থাকে, বিপুল হারাম সম্পদে কেবল অশান্তি ও জাহান্নামের শাস্তি থাকে।",
    ],
    pointsEn: [
      "1. Halal food and ethical wealth are the essential prerequisites for answered prayers.",
      "2. The Prophet (PBUH) noted a weary traveler whose supplication was rejected because his sustenance was Haram.",
      "3. Riba (usury), deception, bribery, and embezzlement bar the gates of Jannah.",
      "4. Modest Halal wealth contains divine Barakah, while massive Haram riches yield misery and ruin.",
    ],
    dalilBn: "সহিহ মুসলিম ১০১৫, জামে তিরমিজি ২৯৮৯",
    dalilEn: "Sahih Muslim 1015, Jami` at-Tirmidhi 2989",
    sources: ["Sahih Muslim 1015", "Jami` at-Tirmidhi 2989"],
  },
  {
    id: "lesson-akhlaq-parents",
    category: "morals",
    categoryBn: "আখলাক ও পরিবার",
    categoryEn: "Islamic Ethics & Family",
    categoryIcon: "👨‍👩‍👧",
    titleBn: "পিতা-মাতার সাথে সদ্ব্যবহার ও ক্ষমার মর্যাদা",
    titleEn: "Excellence to Parents and Preserving Family Ties",
    readTime: "৩ মিনিট পাঠ",
    summaryBn: "ইসলামে পিতা-মাতার সন্তুষ্টিতে আল্লাহর সন্তুষ্টি ও জান্নাতের সর্বোচ্চ দরজা।",
    summaryEn: "Serving and respecting parents as the direct gate to Allah's pleasure and Jannah.",
    arabic: "وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا",
    meaningBn: "আর আপনার প্রতিপালক নির্দেশ দিয়েছেন যে, তাঁকে ছাড়া অন্য কারো ইবাদত করো না এবং পিতা-মাতার সাথে সদ্ব্যবহার করো। (সূরা বনী ইসরাইল: ২৩)",
    meaningEn: "And your Lord has decreed that you not worship except Him, and to parents, good treatment. (Surah Al-Isra 17:23)",
    pointsBn: [
      "১. বার্ধক্যে তাঁদের প্রতি বিরক্তিসূচক শব্দ 'উহ্' পর্যন্ত বলা হারাম।",
      "২. রাসুলুল্লাহ (সা.) মায়ের সম্মান ও সেবাকে পরপর তিনবার গুরুত্বের শীর্ষে উল্লেখ করেছেন।",
      "৩. পিতা-মাতার জন্য নিয়মিত এই কোরআনিক দোয়া করা: 'রাব্বির হামহুমা কামা রাব্বায়ানী সাগীরা' (হে আমার রব, তাঁদের উভয়ের ওপর দয়া করুন যেমনি তাঁরা আমাকে শৈশবে লালন-পালন করেছেন)।",
    ],
    pointsEn: [
      "1. Uttering even a word of disrespect or exasperation ('Uff') to aging parents is prohibited.",
      "2. The Prophet (PBUH) prioritized devotion to mothers three times before fathers.",
      "3. Making continuous Quranic Dua: 'Rabbir-hamhuma kama rabbayani saghira' (My Lord, have mercy upon them as they brought me up when I was small).",
    ],
    dalilBn: "সূরা বনী ইসরাইল ২৩-২৪, সহিহ বুখারি ৫৯৭১",
    dalilEn: "Surah Al-Isra 17:23-24, Sahih al-Bukhari 5971",
    sources: ["Surah Al-Isra 23-24", "Sahih al-Bukhari 5971"],
  },
];

const KNOWLEDGE_QUIZZES: QuizQuestion[] = [
  {
    id: "quiz-1",
    questionBn: "ইসলামের প্রথম ও প্রধান মৌলিক স্তম্ভ কোনটি?",
    questionEn: "What is the primary fundamental pillar of Islam?",
    optionsBn: ["নামাজ কায়েম করা", "কালেমা শাহাদাত (তাওহিদ ও রিসালাতের সাক্ষ্য)", "রমজানের রোজা রাখা", "হজ আদায় করা"],
    optionsEn: ["Establishing Salah", "Kalima Shahadah (Faith in Oneness & Prophethood)", "Fasting Ramadan", "Performing Hajj"],
    correctIndex: 1,
    explanationBn: "রাসুলুল্লাহ (সা.) ইরশাদ করেছেন: 'ইসলামের ভিত্তি পাঁচটি স্তম্ভের ওপর প্রতিষ্ঠিত। প্রথমটি হলো এ কথার সাক্ষ্য দেওয়া যে, আল্লাহ ছাড়া কোনো সত্য উপাস্য নেই এবং মুহাম্মদ (সা.) তাঁর বান্দা ও রাসুল।' (সহিহ বুখারি: ৮)",
    explanationEn: "The Prophet (PBUH) said Islam is built on five pillars, the first being the testimony that none is worthy of worship except Allah and Muhammad is His messenger.",
    dalilBn: "সহিহ বুখারি ৮, সহিহ মুসলিম ১৬",
    dalilEn: "Sahih al-Bukhari 8, Sahih Muslim 16",
  },
  {
    id: "quiz-2",
    questionBn: "কোন আমলের ওপর মানুষের সমস্ত আমলের গ্রহণীয়তা প্রথম নির্ভরশীল?",
    questionEn: "Upon what does the divine acceptance of all human deeds primarily depend?",
    optionsBn: ["মানুষের প্রশংসা", "নিয়তের বিশুদ্ধতা (ইখলাস)", "অধিক পরিমাণ সম্পদ", "শারীরিক শক্তি"],
    optionsEn: ["Public praise", "Purity of Intention (Ikhlas)", "Abundance of wealth", "Physical strength"],
    correctIndex: 1,
    explanationBn: "হাদিসে কুদসিতে আল্লাহ তাআলা বলেন: 'সকল কাজের ফলাফল নিয়তের ওপর নির্ভরশীল, আর প্রতিটি মানুষ কেবল তার নিয়তের প্রতিদান পাবে।' (সহিহ বুখারি: ১)",
    explanationEn: "Actions are judged solely by intentions, and every individual will receive what they intended.",
    dalilBn: "সহিহ বুখারি ১",
    dalilEn: "Sahih al-Bukhari 1",
  },
  {
    id: "quiz-3",
    questionBn: "ফরজ গোসলে সর্বমোট কয়টি ফরজ কাজ রয়েছে?",
    questionEn: "How many mandatory elements (Fard) exist in ritual Ghusl?",
    optionsBn: ["২টি", "৩টি", "৫টি", "৭টি"],
    optionsEn: ["2", "3", "5", "7"],
    correctIndex: 1,
    explanationBn: "ফরজ গোসলে ৩টি ফরজ কাজ রয়েছে: ১. গড়গড়া সহ কুলি করা, ২. নাকে পানি দিয়ে নরম স্থান পরিষ্কার করা, ৩. সমস্ত শরীরে পানি পৌঁছানো যাতে একটি পশমের গোড়াও শুকনো না থাকে।",
    explanationEn: "Ghusl has 3 mandatory requirements: rinsing mouth, sniffing water into nostrils, and washing the entire body thoroughly.",
    dalilBn: "সহিহ বুখারি ২৪৮, ফাতাওয়া হিন্দিয়া",
    dalilEn: "Sahih al-Bukhari 248, Classical Fiqh Consensus",
  },
  {
    id: "quiz-4",
    questionBn: "কুরআনের কোন সূরা তিলাওয়াত করলে ঘর থেকে শয়তান পালিয়ে যায়?",
    questionEn: "Which Surah's recitation causes Shaytan to flee from the house?",
    optionsBn: ["সূরা আল-ফাতিহা", "সূরা আল-বাকারা", "সূরা আল-কাহাফ", "সূরা আল-ইখলাস"],
    optionsEn: ["Surah Al-Fatiha", "Surah Al-Baqarah", "Surah Al-Kahf", "Surah Al-Ikhlas"],
    correctIndex: 1,
    explanationBn: "রাসুলুল্লাহ (সা.) বলেছেন: 'তোমাদের ঘরগুলোকে কবর বানিও না। নিশ্চয়ই যে ঘরে সূরা আল-বাকারা তিলাওয়াত করা হয়, সেখান থেকে শয়তান পালিয়ে যায়।' (সহিহ মুসলিম: ৭৮০)",
    explanationEn: "The Prophet (PBUH) instructed not to turn houses into graveyards; indeed Satan flees from a house where Surah Al-Baqarah is recited.",
    dalilBn: "সহিহ মুসলিম ৭৮০",
    dalilEn: "Sahih Muslim 780",
  },
  {
    id: "quiz-5",
    questionBn: "ওজুর পর কোন কালেমা পাঠ করলে জান্নাতের ৮টি দরজাই উন্মুক্ত হয়?",
    questionEn: "Which declaration opens all 8 gates of Paradise when recited after Wudu?",
    optionsBn: ["কালেমা তাইয়্যেবা", "কালেমা শাহাদাত", "কালেমা তামজীদ", "কালেমা তাওহীদ"],
    optionsEn: ["Kalima Tayyibah", "Kalima Shahadah", "Kalima Tamjeed", "Kalima Tawheed"],
    correctIndex: 1,
    explanationBn: "রাসুলুল্লাহ (সা.) বলেছেন: 'যে ব্যক্তি উত্তমরূপে ওজু করার পর বলবে: আশহাদু আল লা ইলাহা ইল্লাল্লাহু... তার জন্য জান্নাতের ৮টি দরজাই খুলে দেওয়া হয়, সে যেকোনো দরজা দিয়ে ইচ্ছা প্রবেশ করতে পারবে।' (সহিহ মুসলিম: ২৩৪)",
    explanationEn: "Reciting Kalima Shahadah after Wudu opens all eight gates of Jannah to enter freely. (Sahih Muslim 234)",
    dalilBn: "সহিহ মুসলিম ২৩৪",
    dalilEn: "Sahih Muslim 234",
  },
];

export function KnowledgeWorkspace({
  language = "en",
  onBack,
  query = "",
}: {
  language?: string;
  onBack?: () => void;
  query?: string;
}) {
  const isBn = language === "bn";

  // Tab State: "lessons" | "kalimas" | "quiz"
  const [activeTab, setActiveTab] = useState<"lessons" | "kalimas" | "quiz">("lessons");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>(query);
  const [selectedLesson, setSelectedLesson] = useState<KnowledgeLesson | null>(null);

  // Interaction feedback states
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Bookmarks persistence
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        return JSON.parse(localStorage.getItem("deen_knowledge_bookmarks_v1") || "[]");
      } catch {}
    }
    return [];
  });

  const [showOnlyBookmarks, setShowOnlyBookmarks] = useState(false);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);

  // Filter lessons
  const filteredLessons = useMemo(() => {
    return KNOWLEDGE_LESSONS.filter((item) => {
      if (showOnlyBookmarks && !bookmarkedIds.includes(item.id)) return false;
      if (selectedCategory !== "all" && item.category !== selectedCategory) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.titleBn.toLowerCase().includes(q) || item.titleEn.toLowerCase().includes(q);
        const matchSummary = item.summaryBn.toLowerCase().includes(q) || item.summaryEn.toLowerCase().includes(q);
        const matchCat = item.categoryBn.toLowerCase().includes(q) || item.categoryEn.toLowerCase().includes(q);
        return matchTitle || matchSummary || matchCat;
      }
      return true;
    });
  }, [selectedCategory, searchQuery, showOnlyBookmarks, bookmarkedIds]);

  // Bookmark toggle
  const toggleBookmark = (id: string) => {
    const next = bookmarkedIds.includes(id)
      ? bookmarkedIds.filter((item) => item !== id)
      : [...bookmarkedIds, id];
    setBookmarkedIds(next);
    try {
      localStorage.setItem("deen_knowledge_bookmarks_v1", JSON.stringify(next));
    } catch {}
  };

  // Copy helper
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Text to speech
  const toggleSpeech = (id: string, text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#_`]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = isBn ? "bn-BD" : "en-US";
    utterance.rate = 0.95;

    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  // Handle Quiz Option selection
  const handleSelectQuizOption = (quizId: string, optionIdx: number) => {
    if (quizScore !== null) return; // quiz submitted
    setQuizAnswers((prev) => ({ ...prev, [quizId]: optionIdx }));
  };

  // Submit Quiz
  const handleCalculateScore = () => {
    let score = 0;
    KNOWLEDGE_QUIZZES.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) {
        score++;
      }
    });
    setQuizScore(score);
  };

  // Reset Quiz
  const handleResetQuiz = () => {
    setQuizAnswers({});
    setQuizScore(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/40 via-white to-gray-50/60 pb-20 font-sans">
      {/* 1. TOP CONTROL & NAVIGATION BAR */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 px-4 sm:px-6 py-3 shadow-2xs">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Back Button */}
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

          {/* Engine Title Pill */}
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#06513f] text-white flex items-center justify-center text-xs font-bold shadow-2xs">
              <BookOpen className="w-3.5 h-3.5 text-[#e9c46a]" />
            </div>
            <span className="text-sm font-black text-gray-900 tracking-tight">
              {isBn ? "দ্বীন ইসলাম জ্ঞান ভাণ্ডার" : "Deen Islam Knowledge Library"}
            </span>
            <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
              {isBn ? "সহিহ দলিল সমর্থিত" : "Verified Classical Dalil"}
            </span>
          </div>

          {/* Right Action Widgets */}
          <div className="flex items-center gap-2">
            {/* Bookmarks Toggle Pill */}
            <button
              onClick={() => setShowOnlyBookmarks(!showOnlyBookmarks)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-2xs border ${
                showOnlyBookmarks
                  ? "bg-amber-600 text-white border-amber-600"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-amber-50"
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>
                {isBn ? "সংরক্ষিত" : "Saved"} ({bookmarkedIds.length})
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
        {/* 2. GRAND ARCHITECTURAL HERO BANNER */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#043328] via-[#06513f] to-[#0a4838] text-white p-6 sm:p-8 shadow-xl mb-6 border border-emerald-700/50">
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-0 right-1/3 w-48 h-48 bg-[#e9c46a]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl">
            {/* Bismillah Calligraphy */}
            <div className="text-[#e9c46a] font-serif text-lg sm:text-xl tracking-widest mb-2 font-medium opacity-90">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4 text-[#e9c46a]" />
              <span>{isBn ? "বিশুদ্ধ দ্বীনি জ্ঞান ও দিকনির্দেশনা" : "Authentic Islamic Learning Library"}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-2 leading-tight flex items-center gap-2">
              <span>{isBn ? "ইসলামিক জ্ঞান ও শিক্ষা কেন্দ্র" : "Islamic Knowledge & Learning"}</span>
              <span className="text-[#e9c46a] text-xl animate-pulse">✦</span>
            </h1>

            <p className="text-emerald-100/95 text-xs sm:text-sm leading-relaxed mb-5">
              {isBn
                ? "পবিত্র কুরআন, সহিহ সুন্নাহ ও নির্ভরযোগ্য ফিকহের আলোকে ঈমান, নামাজ, রোজা, হালাল-হারাম এবং দৈনন্দিন জীবনের প্রামাণ্য ইসলামিক জ্ঞানভাণ্ডার।"
                : "Explore structured, authentic Islamic lessons cited directly from the Quran, Sahih Hadith, and classical scholarship to illuminate your daily life."}
            </p>

            {/* Trust Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 backdrop-blur-md text-[11px] font-semibold text-emerald-100 border border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 text-[#e9c46a]" />
                <span>{isBn ? "বিশুদ্ধ আকিদা ও সহিহ দলিল" : "100% Authentic Classical References"}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 backdrop-blur-md text-[11px] font-semibold text-emerald-100 border border-white/10">
                <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                <span>{isBn ? "৬টি কালেমা ও প্রয়োজনীয় শিক্ষা" : "6 Kalimas & Core Pillars"}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 backdrop-blur-md text-[11px] font-semibold text-emerald-100 border border-white/10">
                <Award className="w-3.5 h-3.5 text-amber-300" />
                <span>{isBn ? "ইন্টারেক্টিভ জ্ঞান যাচাই কুইজ" : "Interactive Knowledge Quiz"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. MAIN SECTION NAVIGATION TABS */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 pb-3 mb-6">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("lessons")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition shadow-2xs ${
                activeTab === "lessons"
                  ? "bg-[#06513f] text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>{isBn ? "বিষয়ভিত্তিক পাঠশালা" : "Knowledge Lessons"}</span>
              <span className="text-[10px] bg-white/20 px-1.5 py-0.2 rounded-full">
                {KNOWLEDGE_LESSONS.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("kalimas")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition shadow-2xs ${
                activeTab === "kalimas"
                  ? "bg-[#06513f] text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#e9c46a]" />
              <span>{isBn ? "৬টি কালেমা" : "Six Kalimas"}</span>
              <span className="text-[10px] bg-amber-500/20 text-amber-900 px-1.5 py-0.2 rounded-full font-bold">
                ৬
              </span>
            </button>

            <button
              onClick={() => setActiveTab("quiz")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition shadow-2xs ${
                activeTab === "quiz"
                  ? "bg-[#06513f] text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              <Award className="w-4 h-4 text-amber-500" />
              <span>{isBn ? "জ্ঞান যাচাই কুইজ" : "Islamic Quiz"}</span>
            </button>
          </div>

          {/* Quick Search Input */}
          <div className="relative hidden md:block w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? "পাঠ অনুসন্ধান করুন..." : "Search lessons & topics..."}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-[#06513f] focus:ring-1 focus:ring-emerald-200 transition shadow-2xs"
            />
          </div>
        </div>

        {/* 4. TAB 1: KNOWLEDGE LESSONS VIEW */}
        {activeTab === "lessons" && (
          <div className="space-y-6">
            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              {[
                { id: "all", labelBn: "সকল বিষয়", labelEn: "All Topics", icon: "✨" },
                { id: "aqidah", labelBn: "ঈমান ও আকিদা", labelEn: "Aqidah & Faith", icon: "🛡️" },
                { id: "salah", labelBn: "নামাজ ও সালাত", labelEn: "Salah & Worship", icon: "🕌" },
                { id: "quran", labelBn: "কুরআন ও তাফসির", labelEn: "Quran & Tafsir", icon: "📖" },
                { id: "hadith", labelBn: "সহিহ হাদিস", labelEn: "Hadith Lessons", icon: "📜" },
                { id: "halal", labelBn: "হালাল ও হারাম", labelEn: "Halal & Haram", icon: "⚖️" },
                { id: "morals", labelBn: "আখলাক ও পরিবার", labelEn: "Ethics & Family", icon: "👨‍👩‍👧" },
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

            {/* Mobile Search Bar */}
            <div className="block md:hidden relative w-full">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isBn ? "জ্ঞান অন্বেষণ করুন..." : "Search topics..."}
                className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-[#06513f] shadow-2xs"
              />
            </div>

            {/* Lessons Grid Cards */}
            {filteredLessons.length === 0 ? (
              <div className="bg-white rounded-3xl border border-gray-200/90 p-12 text-center shadow-xs">
                <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800 mb-1">
                  {isBn ? "কোনো পাঠ পাওয়া যায়নি" : "No lessons found matching criteria"}
                </h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                  {isBn
                    ? "অনুগ্রহ করে অন্য কোনো শব্দ অনুসন্ধান করুন বা ক্যাটাগরি পরিবর্তন করুন।"
                    : "Try searching with different keywords or reset category filters."}
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                    setShowOnlyBookmarks(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#06513f] text-white text-xs font-bold shadow-2xs hover:bg-emerald-800 transition"
                >
                  {isBn ? "সকল পাঠ দেখুন" : "View All Lessons"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredLessons.map((lesson) => {
                  const isBookmarked = bookmarkedIds.includes(lesson.id);
                  return (
                    <article
                      key={lesson.id}
                      className="group flex flex-col justify-between p-5 rounded-3xl bg-white border border-gray-200/90 hover:border-emerald-300 shadow-2xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
                    >
                      <div>
                        {/* Top Metadata */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm">{lesson.categoryIcon}</span>
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                              {isBn ? lesson.categoryBn : lesson.categoryEn}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-gray-400 font-medium">
                              {lesson.readTime}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleBookmark(lesson.id);
                              }}
                              className="p-1 rounded-lg text-gray-400 hover:text-amber-600 transition"
                              title={isBn ? "সংরক্ষণ করুন" : "Bookmark lesson"}
                            >
                              {isBookmarked ? (
                                <BookmarkCheck className="w-4 h-4 text-amber-600 fill-amber-600" />
                              ) : (
                                <Bookmark className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Title */}
                        <h3 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-emerald-950 mb-2 leading-snug">
                          {isBn ? lesson.titleBn : lesson.titleEn}
                        </h3>

                        {/* Summary */}
                        <p className="text-xs text-gray-600 leading-relaxed mb-4 line-clamp-2">
                          {isBn ? lesson.summaryBn : lesson.summaryEn}
                        </p>

                        {/* Dalil Pill */}
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50/80 px-2.5 py-1 rounded-xl mb-3 border border-emerald-100/80">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">
                            {isBn ? lesson.dalilBn : lesson.dalilEn}
                          </span>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                        <button
                          onClick={() => setSelectedLesson(lesson)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#06513f] group-hover:text-emerald-800"
                        >
                          <span>{isBn ? "সম্পূর্ণ পাঠ পড়ুন" : "Read Full Lesson"}</span>
                          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </button>

                        <button
                          onClick={() =>
                            toggleSpeech(
                              lesson.id,
                              `${isBn ? lesson.titleBn : lesson.titleEn}. ${isBn ? lesson.summaryBn : lesson.summaryEn}`
                            )
                          }
                          className="p-1.5 rounded-lg text-gray-500 hover:text-emerald-800 hover:bg-emerald-50 transition"
                          title={isBn ? "শুনুন" : "Listen"}
                        >
                          {speakingId === lesson.id ? (
                            <VolumeX className="w-4 h-4 text-emerald-700" />
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 5. TAB 2: SIX KALIMAS VIEW */}
        {activeTab === "kalimas" && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-amber-50 to-emerald-50 rounded-2xl border border-amber-200/80 p-4 text-xs text-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-bold text-amber-950">
                  {isBn
                    ? "ইসলামের মৌলিক বিশ্বাসের ৬টি কালেমা (অর্থ, উচ্চারণ ও ফজিলত সহ)"
                    : "The 6 Essential Kalimas of Islam with Arabic, Pronunciation & Translation"}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-800">
                {isBn ? "বিশুদ্ধ সুন্নতি উচ্চারণ" : "Authentic Arabic Text"}
              </span>
            </div>

            <div className="space-y-5">
              {SIX_KALIMAS.map((kalima) => (
                <div
                  key={kalima.id}
                  className="bg-white rounded-3xl border border-gray-200/90 shadow-2xs hover:shadow-md transition p-6"
                >
                  {/* Kalima Title & Actions */}
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                    <h3 className="text-base font-bold text-emerald-950 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                      <span>{isBn ? kalima.nameBn : kalima.nameEn}</span>
                    </h3>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleSpeech(kalima.id, kalima.arabic)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold bg-gray-50 hover:bg-emerald-50 text-gray-700 hover:text-emerald-900 border border-gray-200 transition"
                      >
                        {speakingId === kalima.id ? (
                          <VolumeX className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isBn ? "শুনুন" : "Listen"}</span>
                      </button>

                      <button
                        onClick={() => handleCopy(kalima.id, `${kalima.arabic}\n\n${kalima.pronunciationBn}\n\n${kalima.meaningBn}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold bg-gray-50 hover:bg-emerald-50 text-gray-700 hover:text-emerald-900 border border-gray-200 transition"
                      >
                        {copiedId === kalima.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{isBn ? "কপি" : "Copy"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Arabic Calligraphy Card */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/70 via-amber-50/40 to-emerald-50/70 border border-emerald-100 text-center mb-4 shadow-2xs">
                    <p
                      dir="rtl"
                      className="font-serif text-lg sm:text-2xl text-[#043328] font-bold leading-loose tracking-wide py-1"
                    >
                      {kalima.arabic}
                    </p>
                  </div>

                  {/* Pronunciation & Meaning */}
                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80">
                      <span className="font-bold text-emerald-900 block mb-0.5">
                        {isBn ? "বাংলা উচ্চারণ:" : "Pronunciation:"}
                      </span>
                      <p className="text-gray-700 italic leading-relaxed">
                        {isBn ? kalima.pronunciationBn : kalima.pronunciationEn}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/70">
                      <span className="font-bold text-amber-950 block mb-0.5">
                        {isBn ? "বাংলা অর্থ:" : "Meaning:"}
                      </span>
                      <p className="text-gray-800 leading-relaxed font-normal">
                        {isBn ? kalima.meaningBn : kalima.meaningEn}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-emerald-50/60 text-[11px] text-emerald-900 flex items-start gap-2 border border-emerald-100">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{isBn ? kalima.virtueBn : kalima.virtueEn}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. TAB 3: ISLAMIC KNOWLEDGE QUIZ */}
        {activeTab === "quiz" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-500" />
                    <span>{isBn ? "দৈনিক ইসলামিক জ্ঞান যাচাই কুইজ" : "Islamic Knowledge Quiz"}</span>
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {isBn
                      ? "পবিত্র কুরআন, সহিহ হাদিস ও ফিকহের আলোকে ৫টি মৌলিক প্রশ্নের সঠিক উত্তর দিয়ে নিজের জ্ঞান যাচাই করুন।"
                      : "Test your understanding of Quran, Hadith, and Islamic jurisprudence."}
                  </p>
                </div>

                {quizScore !== null && (
                  <button
                    onClick={handleResetQuiz}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isBn ? "আবার পরীক্ষা দিন" : "Retry Quiz"}</span>
                  </button>
                )}
              </div>

              {/* Quiz Questions List */}
              <div className="space-y-6">
                {KNOWLEDGE_QUIZZES.map((q, idx) => {
                  const selectedOpt = quizAnswers[q.id];
                  const isSubmitted = quizScore !== null;
                  const isCorrect = selectedOpt === q.correctIndex;

                  return (
                    <div
                      key={q.id}
                      className="p-4 sm:p-5 rounded-2xl bg-gray-50/70 border border-gray-200/80 space-y-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-[#06513f] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <h4 className="text-sm sm:text-base font-bold text-gray-900 leading-snug">
                          {isBn ? q.questionBn : q.questionEn}
                        </h4>
                      </div>

                      {/* Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pl-8">
                        {(isBn ? q.optionsBn : q.optionsEn).map((opt, optIdx) => {
                          const isOptionSelected = selectedOpt === optIdx;
                          const isAnswerCorrect = q.correctIndex === optIdx;

                          let btnStyle = "bg-white border-gray-200 hover:bg-emerald-50/50 text-gray-800";
                          if (isOptionSelected) {
                            btnStyle = "bg-emerald-800 text-white border-emerald-800 shadow-2xs";
                          }

                          if (isSubmitted) {
                            if (isAnswerCorrect) {
                              btnStyle = "bg-emerald-600 text-white border-emerald-600 shadow-2xs";
                            } else if (isOptionSelected && !isAnswerCorrect) {
                              btnStyle = "bg-red-500 text-white border-red-500 shadow-2xs";
                            } else {
                              btnStyle = "bg-white/60 border-gray-200 text-gray-400 opacity-70";
                            }
                          }

                          return (
                            <button
                              key={optIdx}
                              disabled={isSubmitted}
                              onClick={() => handleSelectQuizOption(q.id, optIdx)}
                              className={`p-3 rounded-xl border text-xs font-semibold text-left transition flex items-center justify-between ${btnStyle}`}
                            >
                              <span>{opt}</span>
                              {isSubmitted && isAnswerCorrect && (
                                <Check className="w-4 h-4 text-white" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Explanation if submitted */}
                      {isSubmitted && (
                        <div
                          className={`mt-3 p-3.5 rounded-xl text-xs leading-relaxed border ${
                            isCorrect
                              ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                              : "bg-red-50 border-red-200 text-red-950"
                          }`}
                        >
                          <div className="font-bold flex items-center gap-1.5 mb-1">
                            {isCorrect ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                            ) : (
                              <HelpCircle className="w-4 h-4 text-red-700" />
                            )}
                            <span>{isCorrect ? (isBn ? "সঠিক উত্তর!" : "Correct!") : (isBn ? "ভুল উত্তর!" : "Incorrect!")}</span>
                          </div>
                          <p>{isBn ? q.explanationBn : q.explanationEn}</p>
                          <span className="block mt-1 font-semibold opacity-80">
                            {isBn ? `রেফারেন্স: ${q.dalilBn}` : `Reference: ${q.dalilEn}`}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Submit Button & Results */}
              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
                {quizScore === null ? (
                  <button
                    onClick={handleCalculateScore}
                    disabled={Object.keys(quizAnswers).length < KNOWLEDGE_QUIZZES.length}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#06513f] to-emerald-800 hover:from-emerald-800 hover:to-emerald-900 disabled:from-gray-200 disabled:to-gray-200 text-white disabled:text-gray-400 font-bold text-sm transition shadow-sm"
                  >
                    {isBn
                      ? `কুইজের ফলাফল দেখুন (${Object.keys(quizAnswers).length}/${KNOWLEDGE_QUIZZES.length})`
                      : `Submit & See Results (${Object.keys(quizAnswers).length}/${KNOWLEDGE_QUIZZES.length})`}
                  </button>
                ) : (
                  <div className="w-full p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-amber-50 to-emerald-50 border border-emerald-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-gray-500 font-semibold block">
                        {isBn ? "আপনার অর্জিত স্কোর:" : "Your Final Score:"}
                      </span>
                      <span className="text-xl font-black text-emerald-950">
                        {quizScore} / {KNOWLEDGE_QUIZZES.length} (
                        {Math.round((quizScore / KNOWLEDGE_QUIZZES.length) * 100)}%)
                      </span>
                    </div>

                    <button
                      onClick={handleResetQuiz}
                      className="px-4 py-2 rounded-xl bg-[#06513f] text-white text-xs font-bold hover:bg-emerald-800 transition shadow-2xs"
                    >
                      {isBn ? "আবার পরীক্ষা দিন" : "Retake Quiz"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 7. FULL LESSON DETAIL MODAL */}
      {selectedLesson && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-gray-200 relative">
            {/* Modal Close Button */}
            <button
              onClick={() => setSelectedLesson(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header info */}
            <div className="flex items-center gap-2 mb-2">
              <span className="text-base">{selectedLesson.categoryIcon}</span>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                {isBn ? selectedLesson.categoryBn : selectedLesson.categoryEn}
              </span>
              <span className="text-xs text-gray-400 font-medium ml-auto pr-8">
                {selectedLesson.readTime}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-gray-950 mb-3 leading-snug">
              {isBn ? selectedLesson.titleBn : selectedLesson.titleEn}
            </h2>

            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-5 pb-4 border-b border-gray-100">
              {isBn ? selectedLesson.summaryBn : selectedLesson.summaryEn}
            </p>

            {/* Arabic Scripture if available */}
            {selectedLesson.arabic && (
              <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-amber-50/40 to-emerald-50 border border-emerald-100 text-center">
                <p
                  dir="rtl"
                  className="font-serif text-lg sm:text-2xl text-[#043328] font-bold leading-loose tracking-wide py-1"
                >
                  {selectedLesson.arabic}
                </p>
                {selectedLesson.meaningBn && (
                  <p className="text-xs text-gray-700 italic mt-2 border-t border-emerald-100/60 pt-2">
                    {isBn ? selectedLesson.meaningBn : selectedLesson.meaningEn}
                  </p>
                )}
              </div>
            )}

            {/* Step by Step Points */}
            <div className="space-y-3 mb-6">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>{isBn ? "মূল শিক্ষা ও আমলসমূহ:" : "Core Teachings & Actions:"}</span>
              </h3>

              <div className="space-y-2">
                {(isBn ? selectedLesson.pointsBn : selectedLesson.pointsEn).map((pt, i) => (
                  <div key={i} className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50 text-xs sm:text-sm text-gray-800 leading-relaxed">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0 mt-1.5" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Dalil & Classical Reference */}
            <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between text-xs text-emerald-950 mb-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="font-bold">
                  {isBn
                    ? `বিশুদ্ধ সনদ ও দলিল: ${selectedLesson.dalilBn}`
                    : `Verified Reference: ${selectedLesson.dalilEn}`}
                </span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <button
                onClick={() => toggleBookmark(selectedLesson.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                  bookmarkedIds.includes(selectedLesson.id)
                    ? "bg-amber-600 text-white"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {bookmarkedIds.includes(selectedLesson.id)
                    ? isBn
                      ? "সংরক্ষিত"
                      : "Saved"
                    : isBn
                    ? "সংরক্ষণ করুন"
                    : "Bookmark"}
                </span>
              </button>

              <button
                onClick={() => setSelectedLesson(null)}
                className="px-5 py-2 rounded-xl bg-[#06513f] hover:bg-emerald-800 text-white text-xs font-bold transition shadow-2xs"
              >
                {isBn ? "পাঠ সমাপ্ত" : "Close Lesson"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
