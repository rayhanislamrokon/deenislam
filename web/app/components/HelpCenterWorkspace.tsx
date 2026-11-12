"use client";

import { useState, useMemo, FC } from "react";
import {
  HelpCircle,
  Search,
  ArrowLeft,
  BookOpen,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageSquare,
  Mail,
  Bot,
  Compass,
  Clock,
  Settings,
  Volume2,
  Download,
  ThumbsUp,
  Copy,
  Check,
  X,
  ChevronRight,
  Info,
  Radio,
  Bell,
  SlidersHorizontal,
  Home,
  CheckCheck,
} from "lucide-react";

export interface HelpGuide {
  id: string;
  category: "getting-started" | "quran" | "prayer" | "hadith" | "ai" | "account";
  categoryBn: string;
  categoryEn: string;
  tagBn: string;
  tagEn: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  highlightsBn: string[];
  highlightsEn: string[];
  actionPath: string;
  actionTextBn: string;
  actionTextEn: string;
  icon: string;
  iconBg: string;
  tutorialStepsBn: string[];
  tutorialStepsEn: string[];
}

export interface FaqItem {
  id: number;
  category: string;
  categoryBn: string;
  categoryEn: string;
  questionBn: string;
  questionEn: string;
  answerBn: string;
  answerEn: string;
  referenceBn?: string;
  referenceEn?: string;
}

export interface TroubleshootingItem {
  id: string;
  icon: string;
  titleBn: string;
  titleEn: string;
  solutionBn: string;
  solutionEn: string;
}

const TROUBLESHOOTING_TIPS: TroubleshootingItem[] = [
  {
    id: "tip-adhan",
    icon: "🔔",
    titleBn: "আজান বা সালাত নোটিফিকেশন আসছে না?",
    titleEn: "Not receiving Adhan or prayer alerts?",
    solutionBn: "ডিভাইসের সেটিংসে গিয়ে ব্রাউজার বা অ্যাপের 'Notification' অনুমতি চালু করুন এবং ব্যাটারি অপ্টিমাইজেশন নিষ্ক্রিয় রাখুন যাতে নির্দিষ্ট সময়ে সঠিক অ্যালার্ট পান।",
    solutionEn: "Ensure browser/app Notification permissions are enabled in system settings, and disable aggressive battery savers for accurate timed alerts.",
  },
  {
    id: "tip-qibla",
    icon: "🧭",
    titleBn: "কিবলা কম্পাস সঠিক দিক নির্দেশ করছে না?",
    titleEn: "Qibla compass pointing in wrong direction?",
    solutionBn: "যেকোনো চুম্বক বা ধাতব বস্তু থেকে দূরে থাকুন। আপনার ফোনটিকে বাতাসে অনুভূমিকভাবে ইংরেজি '8' আকারে কয়েকবার ঘোরান যাতে ম্যাগনেটোমিটার ক্যালিব্রেট হয়।",
    solutionEn: "Step away from metallic/magnetic objects. Move your device in a horizontal figure-8 pattern in the air to calibrate the built-in magnetometer.",
  },
  {
    id: "tip-offline",
    icon: "📥",
    titleBn: "ইন্টারনেট ছাড়া অফলাইনে পড়ার নিয়ম কি?",
    titleEn: "How to access content without internet?",
    solutionBn: "কুরআনের যেকোনো সূরা বা প্রিয় দোয়া বুকমার্কে সেভ করে রাখুন। ডাউনলোডকৃত অডিও ফাইলগুলো ক্যাশে সংরক্ষিত থাকে, যা নেট ছাড়াই শোনা যায়।",
    solutionEn: "Save your favorite Ayahs and Duas to Bookmarks. Downloaded audio recitations remain cached and accessible completely offline.",
  },
  {
    id: "tip-font",
    icon: "🌍",
    titleBn: "আরবি বা বাংলা ফন্ট সাইজ বড়-ছোট করবেন কীভাবে?",
    titleEn: "How to adjust Arabic or translation font size?",
    solutionBn: "কুরআন বা হাদিস রিডারের উপরের সেটিংস আইকনে ক্লিক করে ফন্ট সাইজ স্লাইডার দিয়ে আপনার চোখের স্বাচ্ছন্দ্য অনুযায়ী সাইজ পরিবর্তন করুন।",
    solutionEn: "Click the reader settings gear icon on the top toolbar to adjust Arabic and translation font scaling to your reading comfort.",
  },
];

const HELP_GUIDES: HelpGuide[] = [
  {
    id: "getting-started",
    category: "getting-started",
    categoryBn: "শুরু করুন",
    categoryEn: "Quick Start",
    tagBn: "পরিচিতি ও গাইড",
    tagEn: "QUICK START",
    titleBn: "দ্বীন ইসলাম পরিচিতি ও ড্যাশবোর্ড ব্যবহার",
    titleEn: "Getting Started with Deen Islam",
    descBn: "হোম ড্যাশবোর্ডের মাধ্যমে কুরআন, হাদিস, নামাজের সময়সূচি, কিবলা কম্পাস ও দৈনিক ইবাদতের টুলসমূহ সহজে ব্যবহার করুন।",
    descEn: "Navigate through the home dashboard to explore the Holy Quran, authentic Hadith, prayer times, Qibla compass, and daily worship tools.",
    highlightsBn: ["সহজ ইন্টারফেস", "দৈনিক আমল ট্র্যাকার", "১৯৫+ বিশ্বভাষা সমর্থন"],
    highlightsEn: ["Intuitive Dashboard", "Daily Worship Tasks", "195+ Languages"],
    actionPath: "/",
    actionTextBn: "হোম পেজ দেখুন",
    actionTextEn: "Explore Home",
    icon: "🏠",
    iconBg: "bg-emerald-50 text-emerald-800 border-emerald-200",
    tutorialStepsBn: [
      "১. হোম স্ক্রিনের শীর্ষ কার্ড থেকে আপনার জেলা বা শহরের বর্তমান নামাজের সময়সূচি পর্যবেক্ষণ করুন।",
      "২. 'দৈনিক আমল' সেকশনে গিয়ে প্রতিদিনের ৫ ওয়াক্ত নামাজ ও সকাল-সন্ধ্যার জিকির ট্র্যাকিং করুন।",
      "৩. বাম পাশের সাইডবার বা মেনু থেকে কুরআন, হাদিস, রমজান ক্যালেন্ডার ও কিবলা কম্পাসে এক ক্লিকেই প্রবেশ করুন।",
    ],
    tutorialStepsEn: [
      "1. Check real-time prayer countdowns for your city from the top hero widget.",
      "2. Track your daily obligations and morning/evening Adhkar using the Daily Tasks tracker.",
      "3. Use the left navigation sidebar to jump directly into the Quran reader, Hadith library, or Qibla compass.",
    ],
  },
  {
    id: "quran-audio",
    category: "quran",
    categoryBn: "আল-কুরআন",
    categoryEn: "Holy Quran",
    tagBn: "কুরআন ও অডিও",
    tagEn: "HOLY QURAN",
    titleBn: "পবিত্র কুরআন, অনুবাদ ও অডিও তিলাওয়াত",
    titleEn: "Holy Quran, Recitations & Translations",
    descBn: "১১৪টি সূরার বিশুদ্ধ আরবি পাঠ, শব্দে শব্দে অর্থ, ১৯৫+ বিশ্বভাষার অনুবাদ এবং মিশারি রাশিদ ও সুদাইসের স্পষ্ট তিলাওয়াত।",
    descEn: "Read all 114 Surahs with side-by-side translations in 195+ world languages. Listen to world-renowned reciters with verse sync.",
    highlightsBn: ["শব্দে শব্দে অর্থ", "বিখ্যাত ক্বারী নির্বাচন", "আয়াতভিত্তিক অডিও প্লেয়ার"],
    highlightsEn: ["Word by Word Meaning", "World-renowned Qaris", "Verse Sync Audio"],
    actionPath: "/quran",
    actionTextBn: "কুরআন পড়ুন",
    actionTextEn: "Open Holy Quran",
    icon: "📖",
    iconBg: "bg-teal-50 text-teal-800 border-teal-200",
    tutorialStepsBn: [
      "১. কুরআন রিডারে প্রবেশ করে যেকোনো সূরা বা পারা সিলেক্ট করুন।",
      "২. অডিও প্লেয়ার থেকে মিশারি রাশিদ বা আব্দুর রহমান আস-সুদাইসের কণ্ঠে আয়াতভিত্তিক তিলাওয়াত শুনুন।",
      "৩. অনুবাদ অপশন থেকে বাংলা, ইংরেজি বা অন্য যেকোনো ভাষা নির্বাচন করুন।",
    ],
    tutorialStepsEn: [
      "1. Open the Quran reader and select any Surah or Juz from the index.",
      "2. Activate the audio toolbar to listen to synced recitations by Sheikh Mishary Alafasy or Sheikh Al-Sudais.",
      "3. Switch translations to Bengali, English, or any of 195+ languages instantly.",
    ],
  },
  {
    id: "prayer-qibla",
    category: "prayer",
    categoryBn: "সালাত ও কিবলা",
    categoryEn: "Daily Salah",
    tagBn: "নামাজ ও কিবলা",
    tagEn: "DAILY SALAH",
    titleBn: "নির্ভুল নামাজের সময়সূচি ও ৩ডি কিবলা কম্পাস",
    titleEn: "Accurate Prayer Times & 3D Qibla Compass",
    descBn: "আপনার শহরের জন্য সঠিক ফজর, যোহর, আসর, মাগরিব ও ইশার ওয়াক্ত, লাইভ আজান সতর্কতা এবং কাবার সঠিক দিকনির্ণয়।",
    descEn: "Receive exact Fajr, Dhuhr, Asr, Maghrib, and Isha timings customized to your city with live countdowns and precision Qibla.",
    highlightsBn: ["লাইভ আজান অ্যালার্ট", "জিপিএস ভিত্তিক কিবলা", "হিজরি ক্যালেন্ডার সিঙ্ক"],
    highlightsEn: ["Adhan Audio Alerts", "GPS Qibla Compass", "Hijri Calendar Sync"],
    actionPath: "/prayer-times",
    actionTextBn: "নামাজের সময় দেখুন",
    actionTextEn: "View Prayer Times",
    icon: "🕌",
    iconBg: "bg-amber-50 text-amber-800 border-amber-200",
    tutorialStepsBn: [
      "১. ব্রাউজার বা ডিভাইসে জিপিএস লোকেশন পারমিশন এলাউ করুন যাতে স্বয়ংক্রিয়ভাবে আপনার শহরের ওয়াক্ত আসে।",
      "২. কিবলা কম্পাস ওপেন করে ফোনটি সমতল স্থানে রাখুন এবং কাবার আইকনটির সাথে ডায়ালটি সারিবদ্ধ করুন।",
      "৩. পরবর্তী ওয়াক্ত শুরুর লাইভ কাউন্টডাউন টাইমার দেখে যথাসময়ে নামাজের প্রস্তুতি নিন।",
    ],
    tutorialStepsEn: [
      "1. Grant GPS location permissions for automatic real-time calculation for your city.",
      "2. Open the 3D Qibla compass and align the green pointer directly with the Kaaba emblem.",
      "3. Observe the live countdown timer to the next upcoming prayer to prepare in advance.",
    ],
  },
  {
    id: "hadith-tafsir",
    category: "hadith",
    categoryBn: "হাদিস ও সুন্নাহ",
    categoryEn: "Hadith & Tafsir",
    tagBn: "সহিহ হাদিস",
    tagEn: "AUTHENTIC SUNNAH",
    titleBn: "সহিহ হাদিস সংকলন ও ক্লাসিক্যাল তাফসির",
    titleEn: "Authentic Hadith Collections & Classical Tafsir",
    descBn: "সহিহ বুখারি, সহিহ মুসলিম, রিয়াদুস সালেহীন ও ৪০ হাদিস নবাবিয়া থেকে সনদসহ বিশুদ্ধ হাদিস এবং তাফসিরে ইবনে কাসির।",
    descEn: "Study verified Hadiths from Sahih Al-Bukhari, Sahih Muslim, 40 Hadith Nawawi, and Tafsir Ibn Kathir with scholar grades.",
    highlightsBn: ["সহিহ বুখারি ও মুসলিম", "সনদ ও রাবি যাচাই", "ইবনে কাসির তাফসির"],
    highlightsEn: ["Sahih Collections", "Sanad Grading", "Ibn Kathir Commentary"],
    actionPath: "/hadith",
    actionTextBn: "হাদিস পড়ুন",
    actionTextEn: "Browse Hadith",
    icon: "📜",
    iconBg: "bg-blue-50 text-blue-800 border-blue-200",
    tutorialStepsBn: [
      "১. হাদিস পেজে গিয়ে সহিহ বুখারি বা সহিহ মুসলিমের যেকোনো অধ্যায় সিলেক্ট করুন।",
      "২. প্রতিটি হাদিসের নম্বরের পাশে থাকা সনদ মানদণ্ড (সহিহ / হাসান) পরীক্ষা করুন।",
      "৩. প্রয়োজনীয় হাদিস সহজে খুঁজে পেতে বিষয়ভিত্তিক বা কি-ওয়ার্ড সার্চ ব্যবহার করুন।",
    ],
    tutorialStepsEn: [
      "1. Navigate to the Hadith library and choose a collection or chapter.",
      "2. Inspect the authenticity grade (Sahih / Hasan) and narrator chain alongside the Arabic text.",
      "3. Use topic tags or search keywords to locate specific guidance instantly.",
    ],
  },
  {
    id: "islamic-ai",
    category: "ai",
    categoryBn: "ইসলামিক এআই",
    categoryEn: "Islamic AI",
    tagBn: "এআই সহকারী",
    tagEn: "AI ASSISTANT",
    titleBn: "দ্বীন ইসলাম এআই ইসলামিক সহকারী (ChatGPT স্টাইল)",
    titleEn: "Deen Islam AI Spiritual Assistant",
    descBn: "ইসলামিক ইতিহাস, দৈনন্দিন মাসআলা, দোয়া বা বিধান সম্পর্কিত যেকোনো প্রশ্ন করুন; সরাসরি কুরআন ও সুন্নাহর রেফারেন্স সহ উত্তর পাবেন।",
    descEn: "Ask any Islamic question about prayer, fasting, zakat, or rulings and receive source-grounded answers cited from Quran and Sunnah.",
    highlightsBn: ["সরাসরি আয়াত ও হাদিস রেফারেন্স", "ভয়েস ও টেক্সট ইনপুট", "ChatGPT পরিচ্ছন্ন ইন্টারফেস"],
    highlightsEn: ["Direct Dalil Citations", "Voice & Text Input", "ChatGPT-style Interface"],
    actionPath: "/islamic-ai",
    actionTextBn: "এআই সাথে কথা বলুন",
    actionTextEn: "Chat with Islamic AI",
    icon: "🤖",
    iconBg: "bg-indigo-50 text-indigo-800 border-indigo-200",
    tutorialStepsBn: [
      "১. ইসলামিক এআই পেজে গিয়ে ইনপুট বক্সে আপনার যেকোনো ইসলামিক প্রশ্ন লিখুন বা মাইকে কথা বলুন।",
      "২. এআই কুরআন ও সহিহ হাদিসের বিশুদ্ধ দলিল যাচাই করে বিস্তারিত উত্তর উপস্থাপন করবে।",
      "৩. উত্তরের অডিও শুনতে 'শুনুন' বাটনে চাপুন কিংবা সংরক্ষণ করতে 'বুকমার্ক' করুন।",
    ],
    tutorialStepsEn: [
      "1. Type your question or use the microphone voice input in the sleek bottom composer.",
      "2. The assistant synthesizes verified Quranic and Hadith proofs in structured points.",
      "3. Use the action toolbar to listen to speech (TTS) or copy the answer with a single click.",
    ],
  },
  {
    id: "account-settings",
    category: "account",
    categoryBn: "অ্যাকাউন্ট ও অফলাইন",
    categoryEn: "Preferences",
    tagBn: "সেটিংস ও ব্যাকআপ",
    tagEn: "PREFERENCES",
    titleBn: "বুকমার্ক, অফলাইন ডাউনলোড ও সেটিংস কাস্টমাইজেশন",
    titleEn: "Account, Saved Bookmarks & Offline Use",
    descBn: "পছন্দের আয়াত ও দোয়া বুকমার্কে সংরক্ষণ করুন, ইন্টারনেট ছাড়াই শুনতে সূরা ডাউনলোড করুন এবং ভাষা ও থিম কাস্টমাইজ করুন।",
    descEn: "Save your favorite Ayahs and Duas to personal Bookmarks. Download audio for offline access and customize your preferences.",
    highlightsBn: ["অফলাইন সূরা ডাউনলোড", "সংরক্ষিত বুকমার্ক লিস্ট", "ডার্ক/লাইট থিম মোড"],
    highlightsEn: ["Offline Audio Cache", "Saved Bookmarks", "Dark / Light Themes"],
    actionPath: "/settings",
    actionTextBn: "সেটিংস খুলুন",
    actionTextEn: "Open Settings",
    icon: "⚙️",
    iconBg: "bg-purple-50 text-purple-800 border-purple-200",
    tutorialStepsBn: [
      "১. যেকোনো আয়াত বা দোয়ার পাশে থাকা বুকমার্ক আইকনে ক্লিক করে সেভ করুন।",
      "২. বাম পাশের সাইডবারে 'Bookmarks' অপশন থেকে আপনার সংরক্ষিত সকল বিষয় যেকোনো সময় খুঁজে পাবেন।",
      "৩. সেটিংস থেকে ডার্ক বা লাইট থিম এবং পছন্দমতো গণনা মেথড পরিবর্তন করুন।",
    ],
    tutorialStepsEn: [
      "1. Click the bookmark icon beside any Ayah or Hadith to pin it to your profile.",
      "2. Access all your saved favorites from the 'Bookmarks' menu item anytime.",
      "3. Switch between dark and light themes and adjust prayer calculation standards.",
    ],
  },
];

const FAQS_DATA: FaqItem[] = [
  {
    id: 1,
    category: "quran",
    categoryBn: "আল-কুরআন",
    categoryEn: "Holy Quran",
    questionBn: "কুরআনের অনুবাদ বা ক্বারী কীভাবে পরিবর্তন করব?",
    questionEn: "How do I change the Quran translation or reciter?",
    answerBn: "কুরআন রিডারে যান অথবা সেটিংস অপশন খুলুন। কুরআন রিডারের ওপরের টুলবার থেকে 'Translation' ড্রপডাউন চাপলে ১৯৫টিরও বেশি ভাষা থেকে আপনার কাঙ্ক্ষিত অনুবাদ নির্বাচন করতে পারবেন। ক্বারী পরিবর্তন করতে মিশারি রাশিদ, শাইখ সুদাইস বা আব্দুল বাসিতের কণ্ঠ নির্বাচন করুন।",
    answerEn: "Open the Quran reader or visit Settings. In the Quran reader toolbar, select your preferred language translation from over 195+ world languages. To change the reciter, choose from top Qaris such as Sheikh Mishary Rashid Alafasy, Sheikh Abdul Rahman Al-Sudais, or Sheikh Abdul Basit.",
    referenceBn: "কুরআন রিডার টুলবার • ১৯৫+ আন্তর্জাতিক অনুবাদ",
    referenceEn: "Quran Reader Toolbar • 195+ Languages",
  },
  {
    id: 2,
    category: "prayer",
    categoryBn: "সালাত ও কিবলা",
    categoryEn: "Daily Salah",
    questionBn: "নামাজের সময়সূচি কীভাবে নির্ধারিত হয়?",
    questionEn: "How are prayer times calculated for my location?",
    answerBn: "দ্বীন ইসলাম আপনার ডিভাইসের অবস্থান শনাক্ত করে স্বয়ংক্রিয়ভাবে সঠিক নামাজের সময়সূচি নির্ধারণ করে। আপনি সেটিংস থেকে মুসলিম ওয়ার্ল্ড লীগ, উম্মুল কুরা (মক্কা), ইসলামিক সোসাইটি অব নর্থ আমেরিকা বা করাচি মেথড নির্বাচন করতে পারেন।",
    answerEn: "Deen Islam automatically detects your device location or allows you to select your city manually. Calculation methods comply with recognized Islamic authorities including Muslim World League (MWL), Umm al-Qura University (Makkah), Islamic Society of North America (ISNA), and Karachi University.",
    referenceBn: "জিপিএস অ্যাস্ট্রোনমিক্যাল গণনা পদ্ধতি",
    referenceEn: "Astronomical Coordinates Standard",
  },
  {
    id: 3,
    category: "account",
    categoryBn: "অ্যাকাউন্ট ও অফলাইন",
    categoryEn: "Preferences",
    questionBn: "ইন্টারনেট ছাড়া অফলাইনে দ্বীন ইসলাম ব্যবহার করা যায় কি?",
    questionEn: "Can I use Deen Islam offline without an active internet connection?",
    answerBn: "হ্যাঁ! আপনি যেসকল সূরা ডাউনলোড করবেন এবং আপনার সংরক্ষিত বুকমার্কগুলো ডিভাইসে ক্যাশ হিসেবে সেভ থাকে। ফলে ইন্টারনেট সংযোগ ছাড়াই আপনি যেকোনো সময় তা তেলাওয়াত ও অধ্যয়ন করতে পারবেন।",
    answerEn: "Yes! Surahs and Hadith files that you have downloaded, along with your saved Bookmarks, are stored locally on your device and can be accessed without internet connectivity whenever you are offline.",
    referenceBn: "লোকাল ব্রাউজার স্টোরেজ ক্যাশিং",
    referenceEn: "Local Storage Offline Cache",
  },
  {
    id: 4,
    category: "quran",
    categoryBn: "আল-কুরআন",
    categoryEn: "Holy Quran",
    questionBn: "আয়াত, হাদিস বা দোয়া কীভাবে বুকমার্ক করব?",
    questionEn: "How do I save Quran verses, Hadiths, or Duas to my bookmarks?",
    answerBn: "যেকোনো আয়াত, হাদিস বা দোয়ার পাশে থাকা বুকমার্ক (হার্ট বা রিবন) আইকনে ক্লিক করলেই তা আপনার তালিকায় যুক্ত হয়ে যাবে। বাম পাশের সাইডবার থেকে 'Bookmarks' অপশনে গিয়ে যেকোনো সময় তা খুঁজে পাবেন।",
    answerEn: "Tap the bookmark (heart/ribbon) icon beside any Ayah, Hadith, or Dua. Your saved items are organized in your profile and can be viewed anytime under 'Bookmarks' in the left sidebar menu.",
    referenceBn: "ওয়ান-ক্লিক বুকমার্কিং সিস্টেম",
    referenceEn: "One-Click Quick Save",
  },
  {
    id: 5,
    category: "ai",
    categoryBn: "ইসলামিক এআই",
    categoryEn: "Islamic AI",
    questionBn: "ইসলামিক এআই কি বিশুদ্ধ ইসলামিক উৎসের ওপর নির্ভরশীল?",
    questionEn: "Is Islamic AI verified against authentic Islamic sources?",
    answerBn: "হ্যাঁ। দ্বীন ইসলাম এআই শুধুমাত্র পবিত্র কুরআন, সহিহ হাদিস গ্রন্থসমূহ (বুখারি, মুসলিম, তিরমিজি, আবু দাউদ) এবং প্রামাণ্য তাফসির গ্রন্থ থেকে তথ্য সংগ্রহ করে উত্তর প্রদান করে। প্রতিটি উত্তরের সাথে মূল রেফারেন্স উল্লেখ করা থাকে।",
    answerEn: "Yes. Deen Islam AI is strictly instructed to ground its answers in verified Islamic sources, including the Holy Quran, Sahih Hadiths (Bukhari, Muslim, Abu Dawood, Tirmidhi, etc.), and classical Tafsir works. Every answer includes direct source references.",
    referenceBn: "কুরআন ও সুন্নাহ গ্রাউন্ডেড ইঞ্জিন",
    referenceEn: "Source-grounded Verification Engine",
  },
  {
    id: 6,
    category: "account",
    categoryBn: "অ্যাকাউন্ট ও অফলাইন",
    categoryEn: "Preferences",
    questionBn: "ভাষা বা দেশ কীভাবে পরিবর্তন করব?",
    questionEn: "How can I update my language or country preferences?",
    answerBn: "ওয়েবসাইটের উপরের বারে থাকা ভাষা বা দেশ নির্বাচক বাটনে ক্লিক করে মুহূর্তেই আপনার পছন্দের ১৯৫টির বেশি ভাষা ও দেশ নির্বাচন করতে পারবেন।",
    answerEn: "Click the language selector or country dropdown located in the top navigation bar. Deen Islam supports more than 195 global and regional languages, adapting interface copy, translations, and localized prayer schedules instantly.",
    referenceBn: "আন্তর্জাতিক ১৯৫+ ভাষা সমর্থন",
    referenceEn: "Global Locale Switcher",
  },
  {
    id: 7,
    category: "prayer",
    categoryBn: "সালাত ও কিবলা",
    categoryEn: "Daily Salah",
    questionBn: "৩ডি কিবলা কম্পাস কীভাবে নির্ভুল দিক নির্দেশ করে?",
    questionEn: "How does the 3D Qibla Compass determine direction?",
    answerBn: "আপনার স্মার্টফোন বা ল্যাপটপের ডিজিটাল ম্যাগনেটোমিটার সেন্সর এবং বর্তমান জিপিএস কোঅর্ডিনেট ব্যবহার করে মক্কার পবিত্র কাবার গ্রেট-সার্কেল দিক নির্ভুলভাবে নির্ণয় করা হয়।",
    answerEn: "It computes the great-circle geodesic azimuth from your exact GPS coordinates to the Holy Kaaba in Makkah, coupled with the device's real-time magnetometer orientation.",
    referenceBn: "ম্যাগনেটিক অ্যাজিমুথ গণনা",
    referenceEn: "Geodesic Great-Circle Math",
  },
  {
    id: 8,
    category: "account",
    categoryBn: "অ্যাকাউন্ট ও অফলাইন",
    categoryEn: "Preferences",
    questionBn: "দ্বীন ইসলামে ব্যবহারকারীর ব্যক্তিগত তথ্যের নিরাপত্তা কীভাবে সংরক্ষিত হয়?",
    questionEn: "How is user privacy and data security handled?",
    answerBn: "দ্বীন ইসলাম ব্যবহারকারীর ব্যক্তিগত গোপনীয়তাকে সর্বোচ্চ অগ্রাধিকার দেয়। আপনার অবস্থান শুধুমাত্র নামাজের সময় ও কিবলা গণনার জন্য লোকাল ডিভাইসে ব্যবহার হয়; কোনো ব্যক্তিগত তথ্য বিক্রি বা তৃতীয় পক্ষের কাছে শেয়ার করা হয় না।",
    answerEn: "Deen Islam operates with privacy-first standards. Location coordinates are strictly processed locally on your client device for prayer and Qibla math; no personal data is sold or exploited.",
    referenceBn: "প্রাইভেসি-ফার্স্ট নীতি ও নিরাপত্তা",
    referenceEn: "Zero-tracking Privacy Protocol",
  },
];

export function HelpCenterWorkspace({
  language = "en",
  onBack,
  translate,
}: {
  language?: string;
  onBack?: () => void;
  translate?: (text: string) => string;
}) {
  const isBn = language === "bn";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [openFaq, setOpenFaq] = useState<number | null>(1);
  const [selectedGuideForTutorial, setSelectedGuideForTutorial] = useState<HelpGuide | null>(null);
  const [helpfulFeedback, setHelpfulFeedback] = useState<Record<number, boolean>>({});
  const [copiedFaqId, setCopiedFaqId] = useState<number | null>(null);

  // Navigate helper
  const navigateTo = (path: string) => {
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", path);
      window.dispatchEvent(new PopStateEvent("popstate"));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Filter guides
  const filteredGuides = useMemo(() => {
    return HELP_GUIDES.filter((guide) => {
      const matchCat =
        selectedCategory === "all" ||
        selectedCategory === guide.category ||
        selectedCategory === "guides";

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const mTitle = guide.titleBn.toLowerCase().includes(q) || guide.titleEn.toLowerCase().includes(q);
        const mDesc = guide.descBn.toLowerCase().includes(q) || guide.descEn.toLowerCase().includes(q);
        const mHigh = (isBn ? guide.highlightsBn : guide.highlightsEn).some((h) => h.toLowerCase().includes(q));
        return matchCat && (mTitle || mDesc || mHigh);
      }
      return matchCat;
    });
  }, [selectedCategory, searchQuery, isBn]);

  // Filter FAQs
  const filteredFaqs = useMemo(() => {
    return FAQS_DATA.filter((faq) => {
      const matchCat =
        selectedCategory === "all" ||
        selectedCategory === "faqs" ||
        selectedCategory === faq.category;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const mQ = faq.questionBn.toLowerCase().includes(q) || faq.questionEn.toLowerCase().includes(q);
        const mA = faq.answerBn.toLowerCase().includes(q) || faq.answerEn.toLowerCase().includes(q);
        return matchCat && (mQ || mA);
      }
      return matchCat;
    });
  }, [selectedCategory, searchQuery]);

  // Copy FAQ text
  const handleCopyFaq = (faq: FaqItem) => {
    const q = isBn ? faq.questionBn : faq.questionEn;
    const a = isBn ? faq.answerBn : faq.answerEn;
    navigator.clipboard?.writeText(`প্রশ্ন: ${q}\n\nউত্তর: ${a}\n\n— দ্বীন ইসলাম সহায়তা কেন্দ্র`);
    setCopiedFaqId(faq.id);
    setTimeout(() => setCopiedFaqId(null), 2500);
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
              <HelpCircle className="w-3.5 h-3.5 text-[#e9c46a]" />
            </div>
            <span className="text-sm font-black text-gray-900 tracking-tight">
              {isBn ? "দ্বীন ইসলাম সহায়তা ও গাইড কেন্দ্র" : "Deen Islam Help & Support Hub"}
            </span>
            <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
              ২৪/৭ সহায়তা উপলব্ধ
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigateTo("/islamic-ai")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-900 transition shadow-2xs"
            >
              <Bot className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">{isBn ? "এআই সহায়তা" : "Ask AI"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
        {/* 2. GRAND ARCHITECTURAL HERO BANNER */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#043328] via-[#06513f] to-[#0a4838] text-white p-6 sm:p-9 shadow-xl mb-7 border border-emerald-700/50">
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-0 right-1/3 w-48 h-48 bg-[#e9c46a]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl mx-auto text-center">
            {/* Arabic Bismillah */}
            <div className="text-[#e9c46a] font-serif text-lg sm:text-xl tracking-widest mb-2 font-medium opacity-90">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[11px] font-bold text-emerald-200 uppercase tracking-wider mb-3 border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-[#e9c46a]" />
              <span>{isBn ? "দ্বীন ইসলাম হেল্প ও সাপোর্ট পোর্টাল" : "Official Deen Islam Help & Guidance Portal"}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-3 leading-tight">
              {isBn ? "আমরা আপনাকে কীভাবে সাহায্য করতে পারি?" : "How Can We Help You Today?"}
            </h1>

            <p className="text-emerald-100/95 text-xs sm:text-sm leading-relaxed mb-6 max-w-2xl mx-auto">
              {isBn
                ? "পবিত্র কুরআন তিলাওয়াত, নামাজের সময়সূচি, কিবলা কম্পাস, অফলাইন ব্যবহার ও সাধারণ সমস্যার দ্রুত সমাধানের সুস্পষ্ট গাইডলাইন।"
                : "Explore complete step-by-step feature guides, verified troubleshooting instructions, and answers to common Islamic app inquiries."}
            </p>

            {/* Prominent High-Contrast Search Bar */}
            <div className="relative max-w-xl mx-auto mb-5">
              <Search className="w-5 h-5 text-gray-400 absolute left-4 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isBn
                    ? "কী জানতে চান লিখুন (যেমন: কুরআন ক্বারী, আজান, কিবলা, অফলাইন)..."
                    : "Search help guides, prayer settings, offline downloads, reciters..."
                }
                className="w-full pl-12 pr-10 py-3.5 bg-white text-gray-900 rounded-2xl text-xs sm:text-sm placeholder-gray-400 outline-none focus:ring-4 focus:ring-emerald-400/30 shadow-lg font-medium transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-3.5 p-1 rounded-lg text-gray-400 hover:text-gray-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick Keyword Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] text-emerald-100">
              <span className="opacity-70 font-semibold">{isBn ? "জনপ্রিয় বিষয়:" : "Quick Topics:"}</span>
              {[
                { labelBn: "আজান নোটিফিকেশন", labelEn: "Adhan Alerts", q: "adhan" },
                { labelBn: "কুরআন ক্বারী নির্বাচন", labelEn: "Quran Reciters", q: "reciter" },
                { labelBn: "কিবলা কম্পাস", labelEn: "Qibla Compass", q: "qibla" },
                { labelBn: "অফলাইন ডাউনলোড", labelEn: "Offline Use", q: "offline" },
              ].map((pill, idx) => (
                <button
                  key={idx}
                  onClick={() => setSearchQuery(pill.q)}
                  className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 transition text-emerald-100 font-medium"
                >
                  {isBn ? pill.labelBn : pill.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. TROUBLESHOOTING & INSTANT FIXES WIDGET */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs sm:text-sm font-black text-gray-900 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>{isBn ? "সচরাচর সমস্যার দ্রুত সমাধান (Instant Troubleshooting)" : "Instant Fixes & Troubleshooting"}</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {TROUBLESHOOTING_TIPS.map((tip) => (
              <div
                key={tip.id}
                className="p-4 rounded-2xl bg-white border border-gray-200/90 hover:border-emerald-300 shadow-2xs hover:shadow-sm transition"
              >
                <div className="text-2xl mb-2">{tip.icon}</div>
                <h4 className="text-xs sm:text-sm font-bold text-gray-900 mb-1.5 leading-snug">
                  {isBn ? tip.titleBn : tip.titleEn}
                </h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  {isBn ? tip.solutionBn : tip.solutionEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 4. CATEGORY TABS */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-gray-200 mb-6 scrollbar-none">
          {[
            { id: "all", labelBn: "সকল বিষয়", labelEn: "All Topics", icon: "✨" },
            { id: "getting-started", labelBn: "শুরু করুন", labelEn: "Getting Started", icon: "🚀" },
            { id: "quran", labelBn: "কুরআন ও অডিও", labelEn: "Quran & Audio", icon: "📖" },
            { id: "prayer", labelBn: "নামাজ ও কিবলা", labelEn: "Prayer & Qibla", icon: "🕌" },
            { id: "hadith", labelBn: "হাদিস ও সুন্নাহ", labelEn: "Hadith & Sunnah", icon: "📜" },
            { id: "ai", labelBn: "ইসলামিক এআই", labelEn: "Islamic AI", icon: "🤖" },
            { id: "account", labelBn: "সেটিংস ও অফলাইন", labelEn: "Account & Offline", icon: "⚙️" },
            { id: "faqs", labelBn: "প্রশ্নোত্তর (FAQ)", labelEn: "FAQs", icon: "❓" },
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

        {/* 5. FEATURE KNOWLEDGE GUIDES SECTION */}
        {selectedCategory !== "faqs" && (
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-700" />
                <span>{isBn ? "বিষয়ভিত্তিক ফিচার ও ব্যবহার নির্দেশিকা" : "Featured Knowledge & Guides"}</span>
              </h2>
              <span className="text-xs text-gray-500 font-semibold">
                {filteredGuides.length} {isBn ? "টি গাইড উপলব্ধ" : "Guides available"}
              </span>
            </div>

            {filteredGuides.length === 0 ? (
              <div className="bg-white rounded-3xl border border-gray-200/90 p-10 text-center shadow-xs">
                <p className="text-xs text-gray-500 mb-2">
                  {isBn ? "কোনো নির্দেশিকা পাওয়া যায়নি।" : "No guides match your search criteria."}
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="px-4 py-1.5 rounded-xl bg-[#06513f] text-white text-xs font-bold"
                >
                  {isBn ? "ফিল্টার রিসেট করুন" : "Reset Filter"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredGuides.map((guide) => (
                  <div
                    key={guide.id}
                    className="group flex flex-col justify-between p-6 rounded-3xl bg-white border border-gray-200/90 hover:border-emerald-300 shadow-2xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                  >
                    <div>
                      {/* Top Header */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-2xl">{guide.icon}</span>
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                          {isBn ? guide.tagBn : guide.tagEn}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="text-sm sm:text-base font-bold text-gray-950 group-hover:text-emerald-950 mb-2 leading-snug">
                        {isBn ? guide.titleBn : guide.titleEn}
                      </h3>

                      {/* Description */}
                      <p className="text-xs text-gray-600 leading-relaxed mb-4">
                        {isBn ? guide.descBn : guide.descEn}
                      </p>

                      {/* Highlights */}
                      <div className="space-y-1 mb-5 pt-3 border-t border-gray-100">
                        {(isBn ? guide.highlightsBn : guide.highlightsEn).map((hl, i) => (
                          <div key={i} className="flex items-center gap-2 text-[11px] text-gray-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{hl}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => setSelectedGuideForTutorial(guide)}
                        className="text-xs font-semibold text-gray-500 hover:text-emerald-800 transition"
                      >
                        {isBn ? "টিউটোরিয়াল পড়ুন" : "Tutorial"}
                      </button>

                      <button
                        onClick={() => navigateTo(guide.actionPath)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#06513f] hover:bg-emerald-800 text-white text-xs font-bold transition shadow-2xs group-hover:shadow-sm"
                      >
                        <span>{isBn ? guide.actionTextBn : guide.actionTextEn}</span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 6. FREQUENTLY ASKED QUESTIONS (FAQ) ACCORDION */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-amber-600" />
              <span>{isBn ? "সাধারণ প্রশ্নোত্তর (Frequently Asked Questions)" : "Frequently Asked Questions (FAQ)"}</span>
            </h2>
            <span className="text-xs text-gray-500 font-semibold">
              {filteredFaqs.length} {isBn ? "টি প্রশ্নোত্তর" : "Answers"}
            </span>
          </div>

          <div className="space-y-3">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaq === faq.id || !!searchQuery.trim();
              const hasGivenFeedback = helpfulFeedback[faq.id] !== undefined;

              return (
                <div
                  key={faq.id}
                  className="bg-white rounded-2xl border border-gray-200/90 overflow-hidden shadow-2xs transition"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen && !searchQuery.trim() ? null : faq.id)}
                    className="w-full flex items-center justify-between p-4 sm:p-5 text-left transition hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3 pr-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-gray-900 leading-snug">
                        {isBn ? faq.questionBn : faq.questionEn}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md hidden sm:inline">
                        {isBn ? faq.categoryBn : faq.categoryEn}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-emerald-700" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-gray-700 leading-relaxed border-t border-gray-100/80 bg-gray-50/40">
                      <p className="mb-3">{isBn ? faq.answerBn : faq.answerEn}</p>

                      {faq.referenceBn && (
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 bg-emerald-100/70 px-2.5 py-1 rounded-lg border border-emerald-200/80 mb-3">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                          <span>{isBn ? faq.referenceBn : faq.referenceEn}</span>
                        </div>
                      )}

                      {/* Helpful Feedback & Copy Action Bar */}
                      <div className="flex items-center justify-between pt-3 border-t border-gray-200/60 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-gray-500 font-semibold">
                            {isBn ? "উত্তরটি কি সহায়ক হয়েছে?" : "Was this answer helpful?"}
                          </span>
                          <button
                            onClick={() =>
                              setHelpfulFeedback((prev) => ({ ...prev, [faq.id]: true }))
                            }
                            className={`p-1.5 rounded-lg border transition ${
                              helpfulFeedback[faq.id] === true
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-white hover:bg-gray-100 text-gray-600 border-gray-200"
                            }`}
                            title="Helpful"
                          >
                            <ThumbsUp className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          onClick={() => handleCopyFaq(faq)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:text-emerald-950"
                        >
                          {copiedFaqId === faq.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{isBn ? "কপি হয়েছে" : "Copied"}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{isBn ? "কপি করুন" : "Copy"}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 7. CONTACT & LIVE SUPPORT DOCK */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#043328] to-[#06513f] text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-emerald-700/60">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#e9c46a] uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4 text-[#e9c46a]" />
              <span>{isBn ? "সরাসরি সহায়তা ও পরামর্শ" : "Direct Support & Assistance"}</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white mb-2">
              {isBn ? "আরও কোনো প্রশ্ন বা সহায়তা প্রয়োজন?" : "Still Need Personalized Assistance?"}
            </h3>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-lg leading-relaxed">
              {isBn
                ? "আমাদের সাপোর্ট টিম আপনাকে সাহায্য করতে সর্বদা প্রস্তুত। সরাসরি ইমেইল করুন অথবা ইসলামিক এআই সহকারীর সাথে আলোচনা করুন।"
                : "Our dedicated team is ready to help. Reach out via email or consult directly with Deen Islam AI for instant authentic guidance."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="mailto:info@deenislam.com"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 text-xs font-bold transition shadow-sm"
            >
              <Mail className="w-4 h-4 text-emerald-700" />
              <span>{isBn ? "ইমেইল পাঠান" : "Email Support"}</span>
            </a>

            <button
              onClick={() => navigateTo("/islamic-ai")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600/60 hover:bg-emerald-600 border border-emerald-400/40 text-white text-xs font-bold transition shadow-sm"
            >
              <Bot className="w-4 h-4 text-[#e9c46a]" />
              <span>{isBn ? "ইসলামিক এআই" : "Ask Islamic AI"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 8. TUTORIAL PREVIEW MODAL */}
      {selectedGuideForTutorial && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-gray-200 relative">
            <button
              onClick={() => setSelectedGuideForTutorial(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-2">
              <span className="text-2xl">{selectedGuideForTutorial.icon}</span>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                {isBn ? selectedGuideForTutorial.tagBn : selectedGuideForTutorial.tagEn}
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-black text-gray-950 mb-2 leading-snug">
              {isBn ? selectedGuideForTutorial.titleBn : selectedGuideForTutorial.titleEn}
            </h3>

            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-5 pb-4 border-b border-gray-100">
              {isBn ? selectedGuideForTutorial.descBn : selectedGuideForTutorial.descEn}
            </p>

            <div className="space-y-3 mb-6">
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-700" />
                <span>{isBn ? "কীভাবে ব্যবহার করবেন (ধাপে ধাপে):" : "Step-by-Step Instructions:"}</span>
              </h4>
              <div className="space-y-2">
                {(isBn
                  ? selectedGuideForTutorial.tutorialStepsBn
                  : selectedGuideForTutorial.tutorialStepsEn
                ).map((step, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs text-gray-800 leading-relaxed font-medium">
                    {step}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <button
                onClick={() => setSelectedGuideForTutorial(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </button>

              <button
                onClick={() => {
                  const path = selectedGuideForTutorial.actionPath;
                  setSelectedGuideForTutorial(null);
                  navigateTo(path);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#06513f] hover:bg-emerald-800 text-white text-xs font-bold transition shadow-sm"
              >
                <span>{isBn ? "সরাসরি ফিচারে যান" : "Go to Feature"}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
