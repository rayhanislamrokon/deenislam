"use client";

import { useState, useMemo, FC } from "react";
import {
  BookOpen,
  Sparkles,
  Compass,
  Clock,
  Bot,
  Moon,
  MapPin,
  Volume2,
  Layers,
  Search,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  X,
  Award,
  CalendarDays,
  Flame,
  Radio,
  FileText,
  Share2,
  Bookmark,
} from "lucide-react";

export interface FeatureItem {
  id: string;
  route: string;
  category: "worship" | "quran-hadith" | "tools" | "ai-knowledge";
  categoryBn: string;
  categoryEn: string;
  titleBn: string;
  titleEn: string;
  badgeBn: string;
  badgeEn: string;
  descriptionBn: string;
  descriptionEn: string;
  highlightsBn: string[];
  highlightsEn: string[];
  icon: string;
  colorGradient: string;
  iconBg: string;
  popular?: boolean;
  detailedOverviewBn: string;
  detailedOverviewEn: string;
}

const DEEN_FEATURES: FeatureItem[] = [
  {
    id: "holy-quran",
    route: "/quran",
    category: "quran-hadith",
    categoryBn: "কুরআন ও তাফসির",
    categoryEn: "Quran & Tafsir",
    titleBn: "পবিত্র আল-কুরআনুল কারীম",
    titleEn: "The Holy Quran with Translations",
    badgeBn: "১৯৫+ ভাষায় অনুবাদ",
    badgeEn: "195+ Language Translations",
    descriptionBn: "১১৪টি সূরার বিশুদ্ধ আরবি তিলাওয়াত, বাংলা ও আন্তর্জাতিক অনুবাদ, তাজবিদ ও আয়াতভিত্তিক গভীর তাফসির।",
    descriptionEn: "Complete 114 Surahs with authentic Arabic recitation, word-by-word meaning, multi-language translations, and comprehensive Tafsir.",
    highlightsBn: [
      "বিশুদ্ধ অডিও তিলাওয়াত (মিশারি রাশিদ, সুদাইস)",
      "শব্দে শব্দে অর্থ ও তাজবিদ কালার কোড",
      "পারা ও রুকু অনুযায়ী তিলাওয়াত ট্র্যাকার",
    ],
    highlightsEn: [
      "Audio recitation by world-renowned Qaris",
      "Word-by-word translation and Tajweed rules",
      "Juz, Surah, and Ruku reading tracker",
    ],
    icon: "📖",
    colorGradient: "from-emerald-600 to-teal-800",
    iconBg: "bg-emerald-50 text-emerald-800 border-emerald-200",
    popular: true,
    detailedOverviewBn: "পবিত্র কুরআন মানবজাতির হেদায়েতের চিরন্তন বাণী। এই ফিচারের মাধ্যমে আপনি যেকোনো স্থান থেকে সহজেই কুরআন পাঠ করতে পারবেন, বিখ্যাত কারীদের কণ্ঠে অডিও শুনতে পারবেন এবং আয়াতভিত্তিক তাফসিরের মাধ্যমে আল্লাহর নির্দেশনাবলী গভীরভাবে উপলব্ধি করতে পারবেন।",
    detailedOverviewEn: "The Holy Quran is the divine guide for mankind. This feature provides verified Arabic scripts, authentic translations across major world languages, and scholarly classical commentaries.",
  },
  {
    id: "authentic-hadith",
    route: "/hadith",
    category: "quran-hadith",
    categoryBn: "কুরআন ও তাফসির",
    categoryEn: "Quran & Tafsir",
    titleBn: "সহিহ হাদিস ভাণ্ডার ও সনদ যাচাই",
    titleEn: "Authentic Hadith Collections & Sanad",
    badgeBn: "সিহাহ সিত্তাহ সহ ৪০,০০০+ হাদিস",
    badgeEn: "40,000+ Verified Hadiths",
    descriptionBn: "সহিহ বুখারি, সহিহ মুসলিম, আবু দাউদ, তিরমিজি, নাসায়ী ও ইবনে মাজাহ-এর বিশুদ্ধ হাদিস ও সনদ মান যাচাই।",
    descriptionEn: "Complete primary Hadith collections including Sahih al-Bukhari and Sahih Muslim with authentic Sanad grading and explanations.",
    highlightsBn: [
      "সহিহ, হাসান ও দুর্বল হাদিসের স্পষ্ট মানদণ্ড",
      "বিষয়ভিত্তিক অধ্যায় ও বাব অনুসারে বিন্যাস",
      "প্রতিটি হাদিসের পূর্ণ সনদ ও রাবি পরিচিতি",
    ],
    highlightsEn: [
      "Clear grading: Sahih, Hasan, and scholarly notes",
      "Topic-wise categorization and chapter search",
      "Full chains of narrators (Sanad) and Arabic text",
    ],
    icon: "📜",
    colorGradient: "from-amber-600 to-yellow-800",
    iconBg: "bg-amber-50 text-amber-800 border-amber-200",
    popular: true,
    detailedOverviewBn: "রাসুলুল্লাহ (সা.)-এর সুন্নাহ ইসলামের দ্বিতীয় প্রধান উৎস। সিহাহ সিত্তাহর প্রতিটি কিতাব থেকে খাঁটি হাদিস অধ্যয়ন করুন এবং দৈনন্দিন জীবনে নবীজির সুন্নতি আদর্শ বাস্তবায়ন করুন।",
    detailedOverviewEn: "Study prophetic traditions with rigorous authenticity classification and verified academic translations.",
  },
  {
    id: "prayer-times",
    route: "/prayer-times",
    category: "worship",
    categoryBn: "সালাত ও ইবাদত",
    categoryEn: "Prayer & Worship",
    titleBn: "নির্ভুল নামাজের সময়সূচি ও আজান",
    titleEn: "Accurate Prayer Times with Location-based Adhan",
    badgeBn: "জিপিএস নির্ভুল হিসাব",
    badgeEn: "Live GPS & Audio Adhan",
    descriptionBn: "আপনার বর্তমান অবস্থান অনুযায়ী ৫ ওয়াক্তের সঠিক সময়, নিষিদ্ধ সময় ও তাহাজ্জুদ-ইশরাকের ওয়াক্ত গণনা।",
    descriptionEn: "Precise calculation of the 5 daily prayer times based on your live GPS coordinates, including Tahajjud, Sunrise, and forbidden hours.",
    highlightsBn: [
      "৬৪ জেলা ও বিশ্বব্যাপী সঠিক ওয়াক্ত গণনা",
      "ওয়াক্ত শুরুর সাথে সাথে মধুর আজান অ্যালার্ট",
      "পরবর্তী ওয়াক্তের লাইভ কাউন্টডাউন টাইমার",
    ],
    highlightsEn: [
      "Covers all 64 Bangladesh districts and global cities",
      "Melodious Adhan audio alerts at prayer times",
      "Live dynamic countdown to next upcoming prayer",
    ],
    icon: "🕌",
    colorGradient: "from-emerald-700 to-teal-900",
    iconBg: "bg-emerald-50 text-emerald-800 border-emerald-200",
    popular: true,
    detailedOverviewBn: "সালাত মুমিনের জীবনের মেরুদণ্ড। সঠিক সময়ে নামাজ আদায়ের জন্য জিপিএস ভিত্তিক ওয়াক্ত নির্ধারণ, বিভিন্ন ফিকহি গণনা পদ্ধতি (হানাফি, শাফিয়ি) এবং আজান অ্যালার্মের সুবিধা রয়েছে।",
    detailedOverviewEn: "Never miss a prayer with automated astronomical calculations, Madhab calculation selection, and timely reminder notifications.",
  },
  {
    id: "qibla-compass",
    route: "/qibla-direction",
    category: "tools",
    categoryBn: "টুলস ও কম্পাস",
    categoryEn: "Tools & Compass",
    titleBn: "৩ডি কিবলা কম্পাস ও কাবার দিক",
    titleEn: "3D Qibla Compass pointing to Kaaba",
    badgeBn: "১০০% নির্ভুল দিকনির্দেশ",
    badgeEn: "Real-time Magnetic Compass",
    descriptionBn: "বিশ্বের যেকোনো প্রান্তে দাঁড়িয়ে পবিত্র মক্কার কাবার সঠিক দিক মুহূর্তের মধ্যে জেনে নিন।",
    descriptionEn: "Instantly detect the precise direction of the Holy Kaaba in Makkah with real-time magnetometer orientation and degree metrics.",
    highlightsBn: [
      "রিয়েল-টাইম ম্যাগনেটিক সেন্সর কম্পাস",
      "মক্কার কা'বা পর্যন্ত প্রকৃত দূরত্ব (কিলোমিটার)",
      "ক্যামেরা ভিত্তিক অগমেন্টেড রিয়ালিটি (AR) ভিউ",
    ],
    highlightsEn: [
      "Real-time sensor-based dial alignment",
      "Exact distance to Kaaba in kilometers",
      "Visual degree bearing and calibration assistance",
    ],
    icon: "🧭",
    colorGradient: "from-teal-600 to-emerald-800",
    iconBg: "bg-teal-50 text-teal-800 border-teal-200",
    popular: true,
    detailedOverviewBn: "ভ্রমণরত অবস্থায় বা নতুন জায়গায় সালাতের জন্য কিবলার দিক নির্ধারণ করা অত্যন্ত জরুরি। ডিভাইসের সেন্সর ব্যবহার করে এই কম্পাসটি সরাসরি কাবার দিকে দিক নির্দেশ করে।",
    detailedOverviewEn: "Determine the exact direction of the Qibla wherever you are in the world with precision sensor calibrations.",
  },
  {
    id: "islamic-ai",
    route: "/islamic-ai",
    category: "ai-knowledge",
    categoryBn: "এআই ও শিক্ষা",
    categoryEn: "AI & Knowledge",
    titleBn: "ইসলামিক এআই সহকারী (ChatGPT স্টাইল)",
    titleEn: "Islamic AI Spiritual Reference Assistant",
    badgeBn: "কুরআন ও হাদিস ভেরিফায়েড",
    badgeEn: "Quran & Sunnah Grounded",
    descriptionBn: "যেকোনো ইসলামিক প্রশ্নের প্রামাণ্য উত্তর, দলিল ও মাসআলা তাৎক্ষণিক জেনে নিন ChatGPT-এর মতো আকর্ষণীয় ইন্টারফেসে।",
    descriptionEn: "Ask any Islamic question and receive verified, source-grounded answers cited directly from the Quran, Sahih Hadith, and scholarly consensus.",
    highlightsBn: [
      "ChatGPT-স্টাইল পরিচ্ছন্ন ও আধুনিক চ্যাট ইন্টারফেস",
      "সরাসরি সহিহ বুখারি, মুসলিম ও কুরআনের দলিল",
      "ভয়েস ইনপুট ও অডিওতে উত্তর শোনার সুবিধা",
    ],
    highlightsEn: [
      "ChatGPT-inspired clean distraction-free UI",
      "Authenticated citations and scholarly rulings",
      "Voice input recognition and Text-to-Speech audio",
    ],
    icon: "🤖",
    colorGradient: "from-indigo-600 to-emerald-800",
    iconBg: "bg-indigo-50 text-indigo-800 border-indigo-200",
    popular: true,
    detailedOverviewBn: "দৈনন্দিন জীবনের ফিকহি মাসআলা, নামাজ, রোজা কিংবা দোয়ার বিধান জানতে এআই সহকারীর সাথে সরাসরি কথা বলুন। প্রতিটি উত্তরের সাথে বিশুদ্ধ হাদিসের সনদ ও আয়াত রেফারেন্স প্রদর্শিত হয়।",
    detailedOverviewEn: "Powered by advanced verification logic, the Islamic AI companion provides prompt, respectful, and cited explanations for faith queries.",
  },
  {
    id: "digital-tasbih",
    route: "/tasbih",
    category: "tools",
    categoryBn: "টুলস ও কম্পাস",
    categoryEn: "Tools & Compass",
    titleBn: "ডিজিটাল তাসবীহ ও জিকির ট্র্যাকার",
    titleEn: "Digital Tasbih and Daily Worship Tracker",
    badgeBn: "হ্যাপটিক ও সাউন্ড ফিডব্যাক",
    badgeEn: "Custom Dhikr Targets",
    descriptionBn: "সুবহানাল্লাহ, আলহামদুলিল্লাহ, আল্লাহু আকবার সহ যেকোনো মাসনুন জিকির গণনার আধুনিক ডিজিটাল তাসবীহ।",
    descriptionEn: "Modern digital counter with haptic touch feedback, custom targets (33, 100), and persistent daily worship tracking.",
    highlightsBn: [
      "৩৩, ১০০ কিংবা আনলিমিটেড কাউন্টার অপশন",
      "প্রতি ক্লিকে ভাইব্রেশন ও রিয়েল তাসবীহ ফিল",
      "দৈনিক জিকির হিস্ট্রি ও সেভ রাখার সুবিধা",
    ],
    highlightsEn: [
      "Preset targets: 33, 100, or custom cycles",
      "Gentle haptic feedback and click acoustics",
      "Persistent session logging and progress stats",
    ],
    icon: "📿",
    colorGradient: "from-purple-600 to-emerald-800",
    iconBg: "bg-purple-50 text-purple-800 border-purple-200",
    popular: false,
    detailedOverviewBn: "আল্লাহর জিকিরে অন্তর প্রশান্ত হয়। এই ডিজিটাল তাসবীহটি স্মার্টফোনেই একটি বাস্তব তাসবীহের অভিজ্ঞতা প্রদান করে এবং দৈনিক জিকিরের লক্ষ্যমাত্রা পূরণ করতে সহায়তা করে।",
    detailedOverviewEn: "Keep your tongue moist with the remembrance of Allah using customizable target counters and audio-haptic feedback.",
  },
  {
    id: "ramadan-hub",
    route: "/ramadan",
    category: "worship",
    categoryBn: "সালাত ও ইবাদত",
    categoryEn: "Prayer & Worship",
    titleBn: "মাহে রমজান ক্যালেন্ডার ও আমল গাইড",
    titleEn: "Ramadan 30-Day Schedule & Fasting Guide",
    badgeBn: "৬৪ জেলার ইসলামিক ফাউন্ডেশন সময়",
    badgeEn: "Live Countdown & Sehri-Iftar",
    descriptionBn: "৩০ দিনের পূর্ণাঙ্গ সেহরি ও ইফতারের সময়সূচি, লাইভ কাউন্টডাউন, রোজার নিয়ত, ইফতারের দোয়া ও রোজা ভঙ্গের মাসআলা।",
    descriptionEn: "Complete 30-day Ramadan schedule with district offsets, live countdowns to Sehri/Iftar, essential Duas, and fasting rulings.",
    highlightsBn: [
      "রহমত, মাগফিরাত ও নাজাতের আশরাভিত্তিক তালিকা",
      "সেহরি ও ইফতারের বাকি সময়ের লাইভ প্রগ্রেস বার",
      "রোজা অবস্থায় ইনজেকশন, ড্রপ ও চিকিৎসার মাসআলা",
    ],
    highlightsEn: [
      "Ashra filters: Mercy, Forgiveness, and Deliverance",
      "Real-time countdown bar to next Sehri or Iftar",
      "Authentic rulings on injections, eye drops, and Qada",
    ],
    icon: "🌙",
    colorGradient: "from-amber-600 to-emerald-800",
    iconBg: "bg-amber-50 text-amber-800 border-amber-200",
    popular: true,
    detailedOverviewBn: "পবিত্র রমজান মাসের পূর্ণ বরকত অর্জনের জন্য বাংলাদেশের ৬৪ জেলার সঠিক সময়সূচি, নিত্যপ্রয়োজনীয় দোয়া এবং রোজার সহিহ মাসআলা সংবলিত পূর্ণাঙ্গ রমজান সহকারী।",
    detailedOverviewEn: "Comprehensive Ramadan portal with verified prayer/fasting tables, essential supplications, and scholarly answers to contemporary fasting queries.",
  },
  {
    id: "nearby-mosques",
    route: "/nearby-mosques",
    category: "tools",
    categoryBn: "টুলস ও কম্পাস",
    categoryEn: "Tools & Compass",
    titleBn: "কাছের মসজিদ ও জুমার স্থান সন্ধান",
    titleEn: "Nearby Mosques & Live Direction",
    badgeBn: "ওপেনস্ট্রিটম্যাপ ও জিপিএস",
    badgeEn: "Live Discovery & Walking Time",
    descriptionBn: "আপনার আশেপাশের সকল জামে মসজিদ, দূরত্ব, হাঁটার সময়, ওজু ও জুমার জামাতের সুবিধাসমূহ।",
    descriptionEn: "Discover all Jame mosques and prayer spaces around your current GPS location with distance, walking time, and Google Maps directions.",
    highlightsBn: [
      "১ কিমি, ৩ কিমি, ৫ কিমি ও ১০ কিমি রেঞ্জ ফিল্টার",
      "সরাসরি গুগল ম্যাপসে নেভিগেশন ও দিকনির্দেশনা",
      "মহিলাদের নামাজের জায়গা ও অজুখানার তথ্য",
    ],
    highlightsEn: [
      "Distance filters: 1km, 3km, 5km, and 10km radius",
      "One-click turn-by-turn Google Maps navigation",
      "Women prayer area and Wudu facility indicators",
    ],
    icon: "📍",
    colorGradient: "from-rose-600 to-emerald-800",
    iconBg: "bg-rose-50 text-rose-800 border-rose-200",
    popular: false,
    detailedOverviewBn: "যেকোনো নতুন এলাকায় জামাতে নামাজ আদায়ের জন্য নিকটতম মসজিদ খুঁজে পাওয়া এখন সহজ। জিপিএস অবস্থান ব্যবহার করে সবচেয়ে কাছের মসজিদ এবং সেখানে পৌঁছানোর ম্যাপ প্রদর্শিত হয়।",
    detailedOverviewEn: "Find congregation prayers wherever you travel with localized mosque coordinates and walking directions.",
  },
  {
    id: "comprehensive-tafsir",
    route: "/tafsir",
    category: "quran-hadith",
    categoryBn: "কুরআন ও তাফসির",
    categoryEn: "Quran & Tafsir",
    titleBn: "তাফসিরে ইবনে কাসির ও ক্লাসিক্যাল কিতাব",
    titleEn: "Comprehensive Tafsir & Classical Books",
    badgeBn: "প্রামাণ্য তাফসির গ্রন্থসমূহ",
    badgeEn: "Tafsir Ibn Kathir & Jalalayn",
    descriptionBn: "কুরআনের প্রতিটি আয়াতের শানে নুযূল, প্রেক্ষাপট ও বিশ্বখ্যাত মুফাসসিরগণের গভীর প্রামাণ্য ব্যাখ্যা।",
    descriptionEn: "Verse-by-verse historical context, Shan-e-Nuzul, and authentic classical commentaries by Imam Ibn Kathir and classical scholars.",
    highlightsBn: [
      "আয়াতভিত্তিক সহজ ও বিস্তারিত ব্যাখ্যা",
      "সহিহ হাদিসের আলোকে আয়াতের বিশ্লেষণ",
      "সহজে সূরা ও আয়াত সার্চ করার সুবিধা",
    ],
    highlightsEn: [
      "In-depth verse-by-verse scholarly explanations",
      "Cross-referenced with authentic Hadith traditions",
      "Instant lookup by Surah, Ayah number, or theme",
    ],
    icon: "📚",
    colorGradient: "from-emerald-800 to-teal-950",
    iconBg: "bg-emerald-50 text-emerald-900 border-emerald-200",
    popular: false,
    detailedOverviewBn: "কুরআন কেবল পড়ার জন্য নয়, বোঝার জন্য। তাফসিরে ইবনে কাসির ও তাফসিরে জালালাইনের মতো প্রামাণ্য গ্রন্থের মাধ্যমে কুরআনের মূল বার্তা উপলব্ধি করুন।",
    detailedOverviewEn: "Deepen your understanding of divine revelations with renowned classical Quranic commentaries.",
  },
  {
    id: "knowledge-hub",
    route: "/knowledge",
    category: "ai-knowledge",
    categoryBn: "এআই ও শিক্ষা",
    categoryEn: "AI & Knowledge",
    titleBn: "ইসলামিক জ্ঞান ভাণ্ডার ও কুইজ",
    titleEn: "Islamic Knowledge Library & Quiz",
    badgeBn: "৬টি কালেমা ও কুইজ টেস্ট",
    badgeEn: "6 Kalimas & Interactive Quiz",
    descriptionBn: "৬টি কালেমার আরবি-উচ্চারণ-অর্থ, আকিদা ও ফিকহের মৌলিক পাঠ এবং জ্ঞান যাচাইয়ের ইন্টারেক্টিভ কুইজ।",
    descriptionEn: "Master the 6 Kalimas with authentic pronunciation and virtues, explore fundamental Aqidah and Fiqh lessons, and test knowledge with quizzes.",
    highlightsBn: [
      "৬টি কালেমার অডিও recitation ও অর্থ",
      "ঈমান ও সালাতের মৌলিক ১৪টি ফরজ",
      "৫টি প্রশ্নের তাৎক্ষণিক জ্ঞান যাচাই কুইজ",
    ],
    highlightsEn: [
      "6 Kalimas with full Arabic Tashkeel and audio",
      "14 obligatory pillars of Salah and Iman",
      "Interactive 5-question daily Islamic quiz",
    ],
    icon: "💡",
    colorGradient: "from-blue-600 to-emerald-800",
    iconBg: "bg-blue-50 text-blue-800 border-blue-200",
    popular: true,
    detailedOverviewBn: "প্রতিটি মুসলিমের জন্য প্রয়োজনীয় মৌলিক দ্বীনি জ্ঞানার্জনের এক অনন্য মাধ্যম। কালেমা মুখস্থ করা, ঈমানের স্তম্ভ জানা এবং কুইজের মাধ্যমে নিজের জ্ঞান যাচাই করার সুবিধা রয়েছে।",
    detailedOverviewEn: "Essential foundations of faith, interactive learning modules, and knowledge verification assessments.",
  },
  {
    id: "islamic-calendar",
    route: "/islamic-calendar",
    category: "tools",
    categoryBn: "টুলস ও কম্পাস",
    categoryEn: "Tools & Compass",
    titleBn: "হিজরি ইসলামিক ক্যালেন্ডার ও দিবস",
    titleEn: "Hijri Islamic Calendar & Important Days",
    badgeBn: "১৪৪৭ হিজরি সন",
    badgeEn: "Gregorian to Hijri Converter",
    descriptionBn: "হিজরি সনের মাসসমূহ, চাঁদের হিসাব, শবে বরাত, শবে কদর, ঈদুল ফিতর ও ঈদুল আজহার সঠিক তারিখ।",
    descriptionEn: "Complete Hijri lunar calendar with Gregorian conversions, significant Islamic historical dates, and seasonal worship reminders.",
    highlightsBn: [
      "ইংরেজি ও হিজরি তারিখের নিখুঁত সমন্বয়",
      "আইয়ামে বীজের (১৩, ১৪, ১৫ তারিখ) নফল রোজা সতর্কতা",
      "গুরুত্বপূর্ণ ঐতিহাসিক ইসলামিক দিবসসমূহ",
    ],
    highlightsEn: [
      "Precise Gregorian to lunar Hijri date conversion",
      "Ayyam al-Beed (13, 14, 15) fasting alerts",
      "Major Islamic historical events and milestones",
    ],
    icon: "📅",
    colorGradient: "from-teal-700 to-emerald-900",
    iconBg: "bg-teal-50 text-teal-800 border-teal-200",
    popular: false,
    detailedOverviewBn: "ইসলামিক বর্ষপঞ্জি অনুযায়ী নফল রোজা ও বিশেষ ইবাদতের দিনগুলো আগে থেকেই জানতে হিজরি ক্যালেন্ডার অত্যন্ত সহায়ক।",
    detailedOverviewEn: "Track sacred months, Sunnah fasting days, and global Islamic observances with lunar accuracy.",
  },
  {
    id: "duas-and-amol",
    route: "/duas-and-amol",
    category: "worship",
    categoryBn: "সালাত ও ইবাদত",
    categoryEn: "Prayer & Worship",
    titleBn: "নিত্যপ্রয়োজনীয় মাসনুন দোয়া ও আমল",
    titleEn: "Essential Daily Masnoon Duas & Adhkar",
    badgeBn: "সকাল-সন্ধ্যা ও সুরক্ষার দোয়া",
    badgeEn: "Morning & Evening Supplications",
    descriptionBn: "ঘুম থেকে ওঠা, ঘর থেকে বের হওয়া, বিপদ-আপদ থেকে বাঁচার হিসনুল মুসলিমের বিশুদ্ধ দোয়া ভাণ্ডার।",
    descriptionEn: "Authentic prophetic supplications from Hisnul Muslim for morning, evening, protection against anxiety, and daily routines.",
    highlightsBn: [
      "আরবি নস, বিশুদ্ধ উচ্চারণ ও বাংলা অর্থ",
      "সহিহ বুখারি ও তিরমিজি ভিত্তিক রেফারেন্স",
      "অডিওতে দোয়া শোনার সুব্যবস্থা",
    ],
    highlightsEn: [
      "Arabic script, phonetic transliteration, and meaning",
      "Sourced from Sahih collections and Hisnul Muslim",
      "Crystal clear audio recitation for memorization",
    ],
    icon: "🤲",
    colorGradient: "from-amber-700 to-emerald-900",
    iconBg: "bg-amber-50 text-amber-800 border-amber-200",
    popular: true,
    detailedOverviewBn: "দোয়া হলো ইবাদতের মূল। সকাল-সন্ধ্যার জিকির ও দৈনন্দিন জীবনের প্রতিটি কাজের জন্য রাসুলুল্লাহ (সা.)-এর শেখানো মাসনুন দোয়ার এক বিশাল ভাণ্ডার।",
    detailedOverviewEn: "Comprehensive treasury of daily prophetic Adhkar and Duas that provide spiritual protection and serenity.",
  },
];

export function FeaturesWorkspace({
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
  const [selectedFeature, setSelectedFeature] = useState<FeatureItem | null>(null);

  // Filter features
  const filteredFeatures = useMemo(() => {
    return DEEN_FEATURES.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.titleBn.toLowerCase().includes(q) || item.titleEn.toLowerCase().includes(q);
        const matchDesc = item.descriptionBn.toLowerCase().includes(q) || item.descriptionEn.toLowerCase().includes(q);
        const matchBadge = item.badgeBn.toLowerCase().includes(q) || item.badgeEn.toLowerCase().includes(q);
        return matchTitle || matchDesc || matchBadge;
      }
      return true;
    });
  }, [selectedCategory, searchQuery]);

  // Navigate to feature route
  const handleLaunchFeature = (route: string) => {
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", route);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/50 via-white to-gray-50/70 pb-24 font-sans">
      {/* 1. STICKY TOP CONTROL BAR */}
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
              <Sparkles className="w-3.5 h-3.5 text-[#e9c46a]" />
            </div>
            <span className="text-sm font-black text-gray-900 tracking-tight">
              {isBn ? "দ্বীন ইসলাম সকল ফিচার ও সুবিধাসমূহ" : "Deen Islam Features Hub"}
            </span>
            <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
              ১২+ আধুনিক সুবিধা
            </span>
          </div>

          <div className="text-xs font-bold text-gray-500 hidden sm:block">
            {filteredFeatures.length} {isBn ? "টি ফিচার সক্রিয়" : "Active Features"}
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
              <span>{isBn ? "পূর্ণাঙ্গ ডিজিটাল ইসলামিক সুপার প্ল্যাটফর্ম" : "All-in-One Islamic Super Platform"}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-2 leading-tight flex items-center gap-2">
              <span>{isBn ? "দ্বীন ইসলাম ফিচার ও ইসলামিক সুবিধাসমূহ" : "Deen Islam Platform Features"}</span>
              <span className="text-[#e9c46a] text-xl animate-pulse">✦</span>
            </h1>

            <p className="text-emerald-100/95 text-xs sm:text-sm leading-relaxed mb-5">
              {isBn
                ? "পবিত্র কুরআন তিলাওয়াত, সহিহ হাদিস, লাইভ নামাজের সময়সূচি, কিবলা কম্পাস, ইসলামিক এআই সহ আপনার দৈনন্দিন দ্বীনি জীবনের সকল প্রয়োজনীয় সুবিধা এক প্ল্যাটফর্মে।"
                : "Explore verified, modern Islamic tools engineered to enrich your worship, knowledge, and daily lifestyle according to the Quran and Sunnah."}
            </p>

            {/* Quick Feature Pillars */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 backdrop-blur-md text-[11px] font-semibold text-emerald-100 border border-white/10">
                <BookOpen className="w-3.5 h-3.5 text-[#e9c46a]" />
                <span>{isBn ? "১১৪টি সূরা ও ৪০,০০০+ হাদিস" : "114 Surahs & 40k+ Hadiths"}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 backdrop-blur-md text-[11px] font-semibold text-emerald-100 border border-white/10">
                <Clock className="w-3.5 h-3.5 text-emerald-300" />
                <span>{isBn ? "লাইভ সালাত ও ৩ডি কিবলা" : "Live Prayer Times & 3D Qibla"}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 backdrop-blur-md text-[11px] font-semibold text-emerald-100 border border-white/10">
                <Bot className="w-3.5 h-3.5 text-amber-300" />
                <span>{isBn ? "ChatGPT-স্টাইল ইসলামিক এআই" : "Verified Islamic AI Assistant"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. CATEGORY FILTER TABS & SEARCH BAR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3 mb-6">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "all", labelBn: "সকল ফিচার", labelEn: "All Features", icon: "✨" },
              { id: "quran-hadith", labelBn: "কুরআন ও হাদিস", labelEn: "Quran & Hadith", icon: "📖" },
              { id: "worship", labelBn: "সালাত ও ইবাদত", labelEn: "Prayer & Worship", icon: "🕌" },
              { id: "tools", labelBn: "টুলস ও কম্পাস", labelEn: "Tools & Compass", icon: "🧭" },
              { id: "ai-knowledge", labelBn: "এআই ও শিক্ষা", labelEn: "AI & Knowledge", icon: "💡" },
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

          {/* Quick Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? "ফিচার খুঁজুন (যেমন: কুরআন, নামাজ, কিবলা)..." : "Search tools & features..."}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-[#06513f] focus:ring-1 focus:ring-emerald-200 transition shadow-2xs"
            />
          </div>
        </div>

        {/* 4. FEATURE SHOWCASE GRID (Clean, luxury cards) */}
        {filteredFeatures.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200/90 p-12 text-center shadow-xs">
            <Sparkles className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-800 mb-1">
              {isBn ? "কোনো ফিচার পাওয়া যায়নি" : "No features match your search"}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
              {isBn ? "অন্য কোনো শব্দ দিয়ে পুনরায় অনুসন্ধান করুন।" : "Try searching with different terms or reset filters."}
            </p>
            <button
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 rounded-xl bg-[#06513f] text-white text-xs font-bold shadow-2xs hover:bg-emerald-800 transition"
            >
              {isBn ? "সকল ফিচার প্রদর্শন" : "Show All Features"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredFeatures.map((item) => (
              <div
                key={item.id}
                className="group relative flex flex-col justify-between p-6 rounded-3xl bg-white border border-gray-200/90 hover:border-emerald-300 shadow-2xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
              >
                {/* Top Badge & Category */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{item.icon}</span>
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                        {isBn ? item.categoryBn : item.categoryEn}
                      </span>
                    </div>

                    <span className="text-[10px] font-bold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/80">
                      {isBn ? item.badgeBn : item.badgeEn}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-base sm:text-lg font-bold text-gray-950 group-hover:text-emerald-950 mb-2 leading-snug">
                    {isBn ? item.titleBn : item.titleEn}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-gray-600 leading-relaxed mb-4">
                    {isBn ? item.descriptionBn : item.descriptionEn}
                  </p>

                  {/* Highlights Bullet List */}
                  <div className="space-y-1.5 mb-5 pt-3 border-t border-gray-100">
                    {(isBn ? item.highlightsBn : item.highlightsEn).map((hl, i) => (
                      <div key={i} className="flex items-start gap-2 text-[11px] text-gray-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="leading-tight">{hl}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Bottom Action Bar */}
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedFeature(item)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-emerald-900 transition"
                  >
                    <span>{isBn ? "বিস্তারিত দেখুন" : "View Details"}</span>
                  </button>

                  <button
                    onClick={() => handleLaunchFeature(item.route)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#06513f] hover:bg-emerald-800 text-white text-xs font-bold transition shadow-2xs group-hover:shadow-sm"
                  >
                    <span>{isBn ? "ফিচারে প্রবেশ করুন" : "Open Feature"}</span>
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. DETAILED FEATURE PREVIEW MODAL */}
      {selectedFeature && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-gray-200 relative">
            <button
              onClick={() => setSelectedFeature(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">{selectedFeature.icon}</span>
              <div>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                  {isBn ? selectedFeature.categoryBn : selectedFeature.categoryEn}
                </span>
                <h3 className="text-lg sm:text-xl font-black text-gray-950 mt-1">
                  {isBn ? selectedFeature.titleBn : selectedFeature.titleEn}
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed mb-4 pb-4 border-b border-gray-100">
              {isBn ? selectedFeature.detailedOverviewBn : selectedFeature.detailedOverviewEn}
            </p>

            <div className="space-y-2 mb-6">
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                {isBn ? "ফিচারের মূল বৈশিষ্ট্যসমূহ:" : "Core Feature Highlights:"}
              </h4>
              <div className="space-y-1.5">
                {(isBn ? selectedFeature.highlightsBn : selectedFeature.highlightsEn).map((hl, i) => (
                  <div key={i} className="flex items-start gap-2 p-2.5 rounded-xl bg-gray-50 text-xs text-gray-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <button
                onClick={() => setSelectedFeature(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </button>

              <button
                onClick={() => {
                  setSelectedFeature(null);
                  handleLaunchFeature(selectedFeature.route);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#06513f] hover:bg-emerald-800 text-white text-xs font-bold transition shadow-sm"
              >
                <span>{isBn ? "এখনই ব্যবহার করুন" : "Launch Feature Now"}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
