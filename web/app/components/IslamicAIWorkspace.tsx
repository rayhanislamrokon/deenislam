"use client";

import { useState, useEffect, useRef, useMemo, FC } from "react";
import './islamic-ai-sidebar.css';
import {
  Sparkles,
  Send,
  ArrowUp,
  Mic,
  MicOff,
  Copy,
  Check,
  Bookmark,
  Plus,
  History,
  BookOpen,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  Trash2,
  X,
  Volume2,
  VolumeX,
  User,
  AlertCircle,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  RotateCcw,
  PenSquare,
} from "lucide-react";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  source?: string;
  sources?: string[];
  category?: string;
}

// Curated authentic Islamic QA Knowledge Base for instant high-quality responses
interface QAItem {
  id: string;
  keywords: string[];
  category: "prayer" | "fasting" | "zakat" | "duas" | "purity" | "family";
  categoryBn: string;
  categoryEn: string;
  categoryIcon: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  answerBn: string;
  answerEn: string;
  sourceBn: string;
  sourceEn: string;
  sources: string[];
}

const ISLAMIC_KNOWLEDGE_BASE: QAItem[] = [
  {
    id: "qa-tahajjud",
    keywords: [
      "তাহাজ্জুদ",
      "tahajjud",
      "tahajut",
      "tahajjud prayer",
      "tahajjut",
    ],
    category: "prayer",
    categoryBn: "নামাজ ও সালাত",
    categoryEn: "Prayer",
    categoryIcon: "🌙",
    titleBn: "তাহাজ্জুদ নামাজের সঠিক নিয়ম ও ফজিলত",
    titleEn: "Rules and virtues of Tahajjud prayer",
    subtitleBn: "রাতের শেষ তৃতীয়াংশে নফল সালাতের সুন্নতি তরিকা",
    subtitleEn: "Sunnah method of night prayer before dawn",
    answerBn: `**তাহাজ্জুদ নামাজের গুরুত্ব ও পূর্ণাঙ্গ নিয়মাবলী:**

১. **ওয়াক্ত ও সময়:** এশার নামাজের পর রাতের শেষ তৃতীয়াংশে তাহাজ্জুদ আদায় করা সর্বোত্তম। ঘুমানোর পর শেষ রাতে জেগে এই নামাজ পড়া সুন্নতে মুয়াক্কাদা।
২. **রাকাত সংখ্যা:** সর্বনিম্ন ২ রাকাত, সর্বোচ্চ সাধারণত ৮ থেকে ১২ রাকাত। রাসুলুল্লাহ (সা.) সাধারণত বিতর সহ ১১ বা ১৩ রাকাত আদায় করতেন।
৩. **পদ্ধতি:** দুই রাকাত করে সাধারণ নফল নামাজের মতোই সূরা ফাতিহার সাথে যেকোনো সূরা মিলিয়ে দীর্ঘ রুকু ও সেজদার সাথে আদায় করতে হয়।
৪. **ফজিলত:** রাসুলুল্লাহ (সা.) ইরশাদ করেছেন: *"ফরজ নামাজের পর সর্বোত্তম নামাজ হলো রাতের নামাজ (তাহাজ্জুদ)।"*
৫. **দোয়া কবুল:** রাতের শেষ তৃতীয়াংশে মহান আল্লাহ প্রথম আসমানে অবতীর্ণ হয়ে বান্দাদের আহ্বান করেন: *"কে আছো যে আমার কাছে ক্ষমা চাইবে, আমি তাকে ক্ষমা করব? কে আছো কিছু চাইবে, আমি তাকে দান করব?"*

*সিদ্ধান্ত: নিয়মিত তাহাজ্জুদ সালাত একজন মুমিনের আত্মিক উন্নতি ও জান্নাতের উচ্চ মর্যাদা লাভের শ্রেষ্ঠ মাধ্যম।*`,
    answerEn: `**Tahajjud Prayer Rules & Virtues:**

1. **Timing:** Best prayed during the last third of the night after sleeping and waking before Fajr.
2. **Units (Rakats):** Minimum 2 rakats, usually prayed in sets of 2 rakats up to 8 or 12 rakats.
3. **Virtue:** The Prophet (PBUH) said: *"The best prayer after the obligatory prayers is the night prayer (Tahajjud)."*
4. **Acceptance of Dua:** Allah descends to the lowest heaven in the last third of the night, asking: *"Who is calling upon Me, that I may answer him? Who is asking of Me, that I may give him? Who is seeking My forgiveness, that I may forgive him?"*

*Conclusion: Regular Tahajjud brings spiritual serenity, divine forgiveness, and elevated stations in Jannah.*`,
    sourceBn: "সহিহ বুখারি ১১৪৫, সহিহ মুসলিম ১১৬৩",
    sourceEn: "Sahih al-Bukhari 1145, Sahih Muslim 1163",
    sources: ["Sahih al-Bukhari 1145", "Sahih Muslim 1163"],
  },
  {
    id: "qa-roza-injection",
    keywords: [
      "রোজা",
      "ইনজেকশন",
      "ভ্যাকসিন",
      "ইনসুলিন",
      "injection",
      "insulin",
      "fasting injection",
      "roza injection",
    ],
    category: "fasting",
    categoryBn: "রোজা ও রমজান",
    categoryEn: "Fasting",
    categoryIcon: "💉",
    titleBn: "রোজা অবস্থায় ইনজেকশন বা ইনসুলিন গ্রহণের বিধান",
    titleEn: "Do injections, insulin or blood tests break the fast?",
    subtitleBn: "চিকিৎসা ও ডায়াবেটিসের জন্য ইনজেকশন ব্যবহারের ফতোয়া",
    subtitleEn: "Islamic rulings on medical injections during Ramadan",
    answerBn: `**রোজা অবস্থায় ইনজেকশন বা ইনসুলিন গ্রহণের বিধান:**

১. **সাধারণ চিকিৎসা ইনজেকশন:** রোগমুক্তির জন্য মাংসে বা চামড়ার নিচে যে ইনজেকশন বা অ্যান্টিবায়োটিক প্রয়োগ করা হয়, তার দ্বারা **রোজা ভাঙবে না**। কারণ এটি খাদ্য বা পানীয়ের বিকল্প নয় এবং সরাসরি পাকস্থলীতে প্রবেশ করে না।
২. **ইনসুলিন:** ডায়াবেটিস রোগীদের জন্য চামড়ার নিচে ইনসুলিন প্রয়োগ করলে **রোজা সম্পূর্ণ শুদ্ধ থাকবে**।
৩. **পুষ্টিকর স্যালাইন:** যদি এমন স্যালাইন বা গ্লুকোজ পুশ করা হয় যা সরাসরি খাদ্য বা পুষ্টির অভাব পূরণ করে ক্ষুধা-তৃষ্ণা নিবারণ করে, তবে তা রোজা অবস্থায় নেওয়া মাকরুহ বা রোজা ভেঙে যাওয়ার কারণ হতে পারে।
৪. **রক্ত পরীক্ষা:** রক্ত পরীক্ষার জন্য সামান্য রক্ত সিরিঞ্জ দিয়ে বের করলে রোজা ভঙ্গ হয় না।

*সিদ্ধান্ত: আন্তর্জাতিক ইসলামিক ফিকাহ একাডেমি ও বিশ্বখ্যাত মুফতিগণের সর্বসম্মত ফতোয়া অনুযায়ী সাধারণ ঔষধি ইনজেকশন ও ইনসুলিনে রোজা ভঙ্গ হয় না।*`,
    answerEn: `**Ruling on Injections & Insulin While Fasting:**

1. **Non-nutritional Injections:** Intramuscular or subcutaneous injections (antibiotics, painkillers, vaccines) **do not break the fast**, as they are not food or drink and do not reach the stomach.
2. **Insulin:** Diabetics taking subcutaneous insulin retain their fast completely valid.
3. **Nutritional IV Drips:** Glucose or nutritional infusions that substitute for food and drink invalidate the fast.
4. **Blood Tests:** Drawing blood for lab tests does not invalidate the fast.

*Conclusion: International Islamic Fiqh Academy Resolution No. 93 confirms medical injections and insulin do not invalidate the fast.*`,
    sourceBn: "ইসলামিক ফিকাহ একাডেমি সিদ্ধান্ত ৯৩, ফাতাওয়া দারুল উলুম",
    sourceEn: "Islamic Fiqh Academy Resolution 93, Fatawa Darul Uloom",
    sources: ["Islamic Fiqh Academy Resolution 93", "Fatawa Darul Uloom"],
  },
  {
    id: "qa-zakat-calc",
    keywords: [
      "যাকাত",
      "হিসাব",
      "নেসাব",
      "zakat",
      "nisab",
      "zakat calculation",
    ],
    category: "zakat",
    categoryBn: "যাকাত ও সদকা",
    categoryEn: "Zakat",
    categoryIcon: "💰",
    titleBn: "যাকাত কার ওপর ফরজ এবং কীভাবে হিসাব করতে হয়?",
    titleEn: "Who must pay Zakat and how to calculate it?",
    subtitleBn: "নেসাবের স্বর্ণ-রৌপ্য মানদণ্ড ও ২.৫% হিসাবের নিয়ম",
    subtitleEn: "Nisab thresholds and calculation formula",
    answerBn: `**যাকাত হিসাব করার সঠিক ইসলামিক নিয়ম:**

১. **নেসাবের পরিমাণ:** সাড়ে সাত তোলা (৮৭.৪৮ গ্রাম) সোনা অথবা সাড়ে বায়ান্ন তোলা (৬১২.৩৬ গ্রাম) রূপা বা এর সমমূল্যের নগদ অর্থ/ব্যবসায়িক পণ্য।
২. **সময়সীমা:** নেসাব পরিমাণ সম্পদের ওপর পূর্ণ এক চান্দ্রবছর (১ হিজরি বছর) মালিকানা থাকতে হবে।
৩. **যাকাতের হার:** মোট উদ্বৃত্ত সম্পদের **২.৫% (শতকরা আড়াই টাকা বা ৪০ ভাগের ১ ভাগ)**।
৪. **যেসব সম্পদে যাকাত দিতে হয়:** নগদ টাকা, ব্যাংক ব্যালেন্স, স্বর্ণ-রৌপ্য অলংকার, ব্যবসার পণ্য ও শেয়ার।
৫. **যেসব সম্পদে যাকাত নেই:** বসবাসের বাড়ি, ব্যবহারের পোশাক, আসবাবপত্র ও ব্যক্তিগত বাহন।

*হিসাবের সূত্র: (নগদ টাকা + সোনা-রূপা + ব্যবসায়িক পণ্য - তাৎক্ষণিক ঋণ) × ২.৫%।*`,
    answerEn: `**Zakat Calculation & Nisab:**

1. **Nisab Threshold:** 87.48 grams of gold or 612.36 grams of silver (or equivalent cash/trade assets).
2. **Holding Period:** Must be held for one full lunar year (Hawl) above basic living needs and debts.
3. **Rate:** **2.5%** of total net qualifying wealth.
4. **Qualifying Assets:** Cash, savings, gold/silver jewelry, business inventory, shares.
5. **Exempt Assets:** Primary residence, personal vehicle, clothing, daily household furniture.

*Formula: (Total Liquid Assets + Gold/Silver + Merchandise - Immediate Debts) × 2.5%.*`,
    sourceBn: "সূরা আত-তাওবা: ৬০, সহিহ বুখারি: ১৪৫৪",
    sourceEn: "Surah At-Tawbah 60, Sahih al-Bukhari 1454",
    sources: ["Surah At-Tawbah 60", "Sahih al-Bukhari 1454"],
  },
  {
    id: "qa-anxiety",
    keywords: [
      "দুশ্চিন্তা",
      "হতাশা",
      "অশান্তি",
      "টেনশন",
      "anxiety",
      "stress",
      "depression",
      "peace of mind",
      "dushchinta",
    ],
    category: "duas",
    categoryBn: "দোয়া ও জিকির",
    categoryEn: "Duas",
    categoryIcon: "🤲",
    titleBn: "মানসিক অশান্তি ও দুশ্চিন্তা দূর করার সুন্নতি দোয়া",
    titleEn: "Authentic dua for anxiety, grief and distress",
    subtitleBn: "মানসিক শান্তির জন্য রাসুলুল্লাহ (সা.)-এর আমল",
    subtitleEn: "Prophetic supplications for heart peace and ease",
    answerBn: `**দুশ্চিন্তা ও মানসিক প্রশান্তির জন্য রাসুলুল্লাহ (সা.)-এর সুন্নতি আমল ও দোয়া:**

১. **প্রধান মাসনুন দোয়া:**
اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ
*উচ্চারণ:* "আল্লাহুম্মা ইন্নি আউযুবিকা মিনাল হাম্মি ওয়াল হাযানি, ওয়াল আজযি ওয়াল কাসালি, ওয়াল বুখলি ওয়াল জুবনি, ওয়া দ্বালা'ইদ দাইনি ওয়া গালাবাতির রিজাল।"
*অর্থ:* "হে আল্লাহ! আমি আপনার আশ্রয় চাই দুশ্চিন্তা ও শোক থেকে, অক্ষমতা ও অলসতা থেকে, কৃপণতা ও কাপুরুষতা থেকে, ঋণের বোঝা ও মানুষের দমন-পীড়ন থেকে।"

২. **ইউনুস (আ.)-এর দোয়া (দোয়ায়ে ইউনুস):**
لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ
*উচ্চারণ:* "লা ইলাহা ইল্লা আনতা সুবহানাকা ইন্নি কুনতু মিনায যালিমিন।"
*ফজিলত:* বিপদগ্রস্ত ব্যক্তি এই দোয়া পাঠ করলে আল্লাহ তার কষ্ট মোচন করেন।

*কুরআনের বাণী: "জেনে রেখো, আল্লাহর জিকির দ্বারাই অন্তরসমূহ শান্তি পায়।" (সূরা আর-রাদ: ২৮)*`,
    answerEn: `**Dua for Relief from Anxiety, Grief & Distress:**

1. **Prophetic Supplication:**
اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ
*Pronunciation:* "Allahumma inni a'udhu bika minal-hammi wal-hazani, wal-'ajzi wal-kasali, wal-bukhli wal-jubni, wa dala'id-dayni wa ghalabatir-rijal."
*Meaning:* "O Allah, I seek refuge in You from grief and sadness, from weakness and laziness, from miserliness and cowardice, from being overcome by debt and overpowered by men."

2. **Dua of Prophet Yunus (AS):**
لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ
*Pronunciation:* "La ilaha illa Anta subhanaka inni kuntu minaz-zalimin."
*Meaning:* "There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers."

*Quranic Reminder: "Unquestionably, by the remembrance of Allah hearts are assured." (Surah Ar-Ra'd 13:28)*`,
    sourceBn: "সহিহ বুখারি ২৮৯৩, জামে তিরমিজি ৩৫০৫, সূরা আর-রাদ ২৮",
    sourceEn:
      "Sahih al-Bukhari 2893, Jami` at-Tirmidhi 3505, Surah Ar-Ra'd 13:28",
    sources: [
      "Sahih al-Bukhari 2893",
      "Jami` at-Tirmidhi 3505",
      "Surah Ar-Ra'd 13:28",
    ],
  },
  {
    id: "qa-ghusl",
    keywords: [
      "গোসল",
      "ফরজ গোসল",
      "gosol",
      "ghusl",
      "janabat",
      "foroj gosol",
      "mandatory steps of ghusl",
    ],
    category: "purity",
    categoryBn: "পবিত্রতা ও গোসল",
    categoryEn: "Purity",
    categoryIcon: "💧",
    titleBn: "ফরজ গোসলের সঠিক সুন্নত পদ্ধতি কি কি?",
    titleEn: "What are the mandatory steps of Ghusl?",
    subtitleBn: "গোসলের ৩টি মূল ফরজ ও পূর্ণাঙ্গ সুন্নত ধারাবাহিকতা",
    subtitleEn: "3 mandatory elements and complete Sunnah sequence",
    answerBn: `**ফরজ গোসলের সহিহ সুন্নত পদ্ধতি:**

**ফরজ গোসলের ৩টি মূল ফরজ কাজ:**
১. গড়গড়া সহকারে ভালো করে কুলি করা।
২. নাকের নরম স্থান পর্যন্ত পানি পৌঁছানো ও পরিষ্কার করা।
৩. সমস্ত শরীর এমনভাবে ধোয়া যেন একটি পশমের গোড়াও শুকনো না থাকে।

**পূর্ণাঙ্গ সুন্নত তরিকা (সহিহ বুখারি ২৪৮ অনুযায়ী):**
১. মনে মনে পবিত্রতার নিয়ত করা এবং 'বিসমিল্লাহ' বলা।
২. উভয় হাত কবজি পর্যন্ত ৩ বার ধোয়া।
৩. শরীরের কোথাও অপবিত্রতা থাকলে তা ধুয়ে ফেলা ও লজ্জাস্থান ধোয়া।
৪. নামাজের ওজুর মতো পূর্ণাঙ্গ ওজু করা।
৫. মাথায় ৩ বার পানি ঢেলে চুলের গোড়ায় পানি পৌঁছানো।
৬. প্রথমে ডান কাঁধে এবং পরে বাম কাঁধে পানি ঢেলে সারা শরীর ভালোভাবে ঘষে ধোয়া।
৭. পরিশেষে গোসলের স্থান থেকে সামান্য সরে এসে উভয় পা ভালোভাবে ধোয়া।

*সিদ্ধান্ত: ফরজ ৩টি কাজ সম্পন্ন হলেই শরীর পবিত্র হয়ে যাবে, তবে সুন্নত তরিকা অনুসরণ করা অধিক সওয়াবের।*`,
    answerEn: `**Authentic Sunnah Steps for Ghusl (Ritual Bath):**

**3 Mandatory Elements (Fard):**
1. Rinsing the mouth thoroughly.
2. Sniffing water into the nostrils and cleaning.
3. Washing the entire body thoroughly without leaving a single dry spot.

**Complete Sunnah Sequence (Bukhari 248):**
1. Form intention (Niyyah) in the heart and say Bismillah.
2. Wash both hands up to wrists thrice.
3. Wash private parts and remove any impurity.
4. Perform complete Wudu as for prayer.
5. Pour water over the head 3 times, ensuring water reaches hair roots.
6. Wash the right side of the body, then the left side, rubbing thoroughly.
7. Step away and wash both feet.

*Conclusion: Fulfilling the 3 mandatory acts achieves ritual purity; following the complete Sunnah brings maximum reward.*`,
    sourceBn: "সহিহ বুখারি ২৪৮, সহিহ মুসলিম ৩১৬",
    sourceEn: "Sahih al-Bukhari 248, Sahih Muslim 316",
    sources: ["Sahih al-Bukhari 248", "Sahih Muslim 316"],
  },
  {
    id: "qa-rizq",
    keywords: [
      "রিজিক",
      "বরকত",
      "আয়",
      "rizik",
      "sustenance",
      "wealth",
      "barkat",
    ],
    category: "duas",
    categoryBn: "দোয়া ও জিকির",
    categoryEn: "Duas",
    categoryIcon: "✨",
    titleBn: "রিজিকে বরকত ও প্রাচুর্য লাভের কোরআনিক আমল",
    titleEn: "Which Quranic deeds bring blessings in Rizq?",
    subtitleBn: "অভাব দূর করা ও হালাল উপার্জনে বরকতের পথ",
    subtitleEn: "Divine keys to sustained prosperity and barakah",
    answerBn: `**রিজিকে বরকত ও প্রাচুর্য লাভের কোরআনিক ও সুন্নতি আমল:**

১. **অধিক পরিমাণে ইস্তেগফার:** মহান আল্লাহ বলেন: *"তোমাদের রবের কাছে ক্ষমা প্রার্থনা করো, নিশ্চয়ই তিনি পরম ক্ষমাশীল। তিনি তোমাদের জন্য আকাশ থেকে প্রচুর বৃষ্টি বর্ষণ করবেন এবং ধন-সম্পদ ও সন্তান-সন্ততি দ্বারা তোমাদের সমৃদ্ধ করবেন।"* (সূরা নূহ: ১০-১২)
২. **তাকওয়া ও আল্লাহর ওপর ভরসা:** *"যে ব্যক্তি আল্লাহকে ভয় করে, আল্লাহ তার জন্য মুক্তির পথ তৈরি করে দেন এবং তাকে এমন উৎস থেকে রিজিক দেন যা সে কল্পনাও করেনি।"* (সূরা তালাক: ২-৩)
৩. **আত্মীয়তার সম্পর্ক বজায় রাখা:** রাসুলুল্লাহ (সা.) বলেছেন: *"যে ব্যক্তি চায় তার রিজিক প্রশস্ত হোক এবং আয়ু বৃদ্ধি পাক, সে যেন তার আত্মীয়তার সম্পর্ক বজায় রাখে।"* (সহিহ বুখারি: ২০৬৭)
৪. **ফজরের পর দোয়া:**
اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا
*অর্থ:* "হে আল্লাহ! আমি আপনার কাছে উপকারী জ্ঞান, পবিত্র রিজিক এবং কবুলযোগ্য আমল প্রার্থনা করছি।"

*সিদ্ধান্ত: হালাল উপার্জন এবং নিয়মিত দান-সদকা রিজিকের প্রশস্ততার সবচেয়ে কার্যকরী সুন্নতি চাবিকাঠি।*`,
    answerEn: `**Proven Ways for Abundance and Barakah in Rizq (Sustenance):**

1. **Frequent Istighfar (Repentance):** Allah states: *"Ask forgiveness of your Lord. Indeed, He is ever a Perpetual Forgiver. He will send rain from the sky upon you in showers and increase you in wealth and children."* (Surah Nuh 71:10-12)
2. **Taqwa & Trust in Allah:** *"And whoever fears Allah - He will make for him a way out and provide for him from where he does not expect."* (Surah At-Talaq 65:2-3)
3. **Maintaining Kinship:** The Prophet (PBUH) said: *"Whoever loves that his sustenance be expanded and his lifespan prolonged, let him maintain the ties of kinship."* (Sahih al-Bukhari 2067)
4. **Daily Morning Dua:**
اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا
*Pronunciation:* "Allahumma inni as'aluka 'ilman nafi'an, wa rizqan tayyiban, wa 'amalan mutaqabbalan."
*Meaning:* "O Allah, I ask You for beneficial knowledge, good pure provision, and accepted deeds."

*Conclusion: Earning through Halal means and giving regular charity are the divine keys to sustained prosperity.*`,
    sourceBn: "সূরা নূহ ১০-১২, সূরা তালাক ২-৩, সহিহ বুখারি ২০৬৭",
    sourceEn: "Surah Nuh 10-12, Surah At-Talaq 2-3, Sahih al-Bukhari 2067",
    sources: ["Surah Nuh 10-12", "Surah At-Talaq 2-3", "Sahih al-Bukhari 2067"],
  },
];

// Topic Categories
const TOPIC_CATEGORIES = [
  { id: "all", labelBn: "সকল বিষয়", labelEn: "All Topics", icon: "✨" },
  { id: "prayer", labelBn: "নামাজ ও সালাত", labelEn: "Prayer", icon: "🕌" },
  { id: "fasting", labelBn: "রোজা ও রমজান", labelEn: "Fasting", icon: "🌙" },
  { id: "zakat", labelBn: "যাকাত ও সদকা", labelEn: "Zakat", icon: "💰" },
  { id: "duas", labelBn: "দোয়া ও জিকির", labelEn: "Duas", icon: "🤲" },
  { id: "purity", labelBn: "পবিত্রতা ও গোসল", labelEn: "Purity", icon: "💧" },
  { id: "family", labelBn: "পরিবার ও জীবন", labelEn: "Family", icon: "👨‍👩‍👧" },
];

/**
 * Clean Markdown & Islamic Calligraphy Renderer
 */
const FormattedMessage: FC<{
  text: string;
  isAssistant: boolean;
  isBn: boolean;
}> = ({ text, isAssistant, isBn }) => {
  if (!isAssistant) {
    return (
      <div className='text-white text-sm sm:text-[15px] leading-relaxed font-normal whitespace-pre-wrap select-text'>
        {text}
      </div>
    );
  }

  const renderInline = (str: string) => {
    const parts = str.split(/(\*\*.*?\*\*|\*.*?\*|"[^"]+")/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className='font-bold text-gray-900'>
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("*") && part.endsWith("*")) {
        return (
          <em key={i} className='italic text-gray-700'>
            {part.slice(1, -1)}
          </em>
        );
      }
      if (part.startsWith('"') && part.endsWith('"')) {
        return (
          <span key={i} className='font-semibold text-emerald-900'>
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const lines = text.split("\n");

  return (
    <div className='space-y-3 text-sm sm:text-[15px] text-gray-800 leading-relaxed select-text font-normal'>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className='h-1' />;

        // 1. Arabic Block
        const arabicMatches = trimmed.match(/[\u0600-\u06FF]/g);
        if (
          arabicMatches &&
          arabicMatches.length > 12 &&
          !trimmed.match(/^(\d+|[০-৯]+)[.)]/)
        ) {
          return (
            <div
              key={idx}
              className='my-3 p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 text-center shadow-2xs'
            >
              <div
                dir='rtl'
                className='font-serif text-lg sm:text-2xl text-[#043328] font-bold leading-loose tracking-wide py-1 selection:bg-amber-200'
              >
                {trimmed}
              </div>
            </div>
          );
        }

        // 2. Headings
        const isHeading =
          trimmed.startsWith("**") &&
          (trimmed.endsWith("**") ||
            trimmed.endsWith(":**") ||
            trimmed.endsWith("**:**")) &&
          !trimmed.match(/^(\d+|[০-৯]+)[.)]/);

        if (isHeading) {
          const cleanHeading = trimmed
            .replace(/\*\*/g, "")
            .replace(/:$/, "")
            .trim();
          return (
            <div
              key={idx}
              className='text-base sm:text-lg font-bold text-gray-900 pt-2 pb-1'
            >
              {cleanHeading}
            </div>
          );
        }

        // 3. Numbered Steps
        const stepMatch = trimmed.match(/^(\d+|[০-৯]+)[.)]\s+(.*)$/);
        if (stepMatch) {
          const stepNum = stepMatch[1];
          const stepContent = stepMatch[2];
          return (
            <div key={idx} className='flex items-start gap-3 my-1.5 pl-1'>
              <span className='font-bold text-gray-900 shrink-0 select-none'>
                {stepNum}.
              </span>
              <div className='flex-1 text-gray-800 leading-relaxed'>
                {renderInline(stepContent)}
              </div>
            </div>
          );
        }

        // 4. Pronunciation
        if (
          trimmed.startsWith("*উচ্চারণ:*") ||
          trimmed.startsWith("*Pronunciation:*")
        ) {
          return (
            <div
              key={idx}
              className='my-1.5 pl-3 border-l-2 border-emerald-500 text-xs sm:text-sm text-gray-700 italic'
            >
              <span className='font-semibold text-emerald-800 not-italic mr-1.5'>
                {isBn ? "উচ্চারণ:" : "Pronunciation:"}
              </span>
              {renderInline(
                trimmed.replace(/^\*(উচ্চারণ|Pronunciation):\*\s*/, ""),
              )}
            </div>
          );
        }

        // 5. Meaning
        if (trimmed.startsWith("*অর্থ:*") || trimmed.startsWith("*Meaning:*")) {
          return (
            <div
              key={idx}
              className='my-1.5 pl-3 border-l-2 border-amber-500 text-xs sm:text-sm text-gray-800'
            >
              <span className='font-semibold text-amber-900 mr-1.5'>
                {isBn ? "অর্থ:" : "Meaning:"}
              </span>
              {renderInline(trimmed.replace(/^\*(অর্থ|Meaning):\*\s*/, ""))}
            </div>
          );
        }

        // 6. Conclusion
        if (
          trimmed.startsWith("*সিদ্ধান্ত:*") ||
          trimmed.startsWith("*Conclusion:*") ||
          trimmed.startsWith("*হিসাবের সূত্র:*") ||
          trimmed.startsWith("*Formula:*")
        ) {
          const cleanText = trimmed
            .replace(
              /^\*(সিদ্ধান্ত|Conclusion|হিসাবের সূত্র|Formula):\*\s*/,
              "",
            )
            .replace(/\*$/, "");
          return (
            <div
              key={idx}
              className='my-3 p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 flex items-start gap-2.5 text-xs sm:text-sm text-gray-800 shadow-2xs'
            >
              <ShieldCheck className='w-4 h-4 text-emerald-700 shrink-0 mt-0.5' />
              <div className='flex-1 leading-relaxed'>
                <span className='font-bold text-gray-900 mr-1.5'>
                  {isBn ? "সিদ্ধান্ত:" : "Ruling / Conclusion:"}
                </span>
                {renderInline(cleanText)}
              </div>
            </div>
          );
        }

        // 7. Regular paragraph
        return (
          <p key={idx} className='leading-relaxed'>
            {renderInline(trimmed)}
          </p>
        );
      })}
    </div>
  );
};

export function IslamicAIWorkspace({
  language = "en",
  onBack,
}: {
  language?: string;
  onBack?: () => void;
}) {
  const isBn = language === "bn";

  // Sidebar toggle state (like ChatGPT)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Messages state - starts completely fresh or with empty prompt
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bookmarkedId, setBookmarkedId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showCreditPopup, setShowCreditPopup] = useState(false);
  const creditCloseRef = useRef<HTMLButtonElement>(null);
  // No free or locally fabricated credits are available.
  const credits = 0;
  useEffect(() => {
    if (!showCreditPopup) return;
    const previous = document.activeElement as HTMLElement | null;
    creditCloseRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowCreditPopup(false);
      if (event.key === 'Tab') { event.preventDefault(); creditCloseRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [showCreditPopup]);

  // Keep server HTML and the first browser render identical. Browser-only
  // saved state is restored after hydration, never while rendering.
  const [chatHistory, setChatHistory] = useState<
    { id: string; title: string; msgs: ChatMessage[]; date: string }[]
  >([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("deen_ai_saved_sessions_v2") || "[]");
      if (Array.isArray(saved)) setChatHistory(saved.filter(session =>
        session && typeof session.id === 'string' && typeof session.title === 'string' &&
        typeof session.date === 'string' && Array.isArray(session.msgs) && session.msgs.every((message: any) =>
          message && typeof message.id === 'string' && typeof message.text === 'string' &&
          ['user','assistant'].includes(message.role) && typeof message.timestamp === 'string')
      ));
    } catch {}
  }, []);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [inputText]);

  // Filter suggested questions
  const filteredQuestions = useMemo(() => {
    if (selectedCategory === "all") return ISLAMIC_KNOWLEDGE_BASE;
    return ISLAMIC_KNOWLEDGE_BASE.filter(
      (q) => q.category === selectedCategory,
    );
  }, [selectedCategory]);

  // Match or generate smart authentic Islamic answer
  const generateIslamicAnswer = async (
    userPrompt: string,
  ): Promise<{ text: string; source: string; sources: string[] }> => {
    const qLower = userPrompt.toLowerCase().trim();

    // 1. Check local authentic knowledge base
    for (const item of ISLAMIC_KNOWLEDGE_BASE) {
      if (item.keywords.some((kw) => qLower.includes(kw.toLowerCase()))) {
        return {
          text: isBn ? item.answerBn : item.answerEn,
          source: isBn ? item.sourceBn : item.sourceEn,
          sources: item.sources,
        };
      }
    }

    // 2. Try server backend API if available
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: userPrompt }],
          language,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.data?.text) {
          return {
            text: data.data.text,
            source:
              data.data.source ||
              (isBn
                ? "পবিত্র কুরআন ও সহিহ সুন্নাহ"
                : "Quran & authentic Sunnah"),
            sources: data.data.sources || ["Quran", "Sunnah"],
          };
        }
      }
    } catch {}

    // 3. Fallback High-Quality Synthesis for any general Islamic question
    if (isBn) {
      return {
        text: `**আপনার প্রশ্নের ইসলামিক বিশ্লেষণ:**

আলহামদুলিল্লাহ, ইসলামে প্রতিটি বিষয়ের জন্য পবিত্র কুরআন ও সুন্নাহর সুস্পষ্ট দিকনির্দেশনা রয়েছে। 

১. **মূল নীতি:** ইসলামের যেকোনো ফিকহি বা আমলি বিষয়ে পবিত্র কুরআন ও রাসুলুল্লাহ (সা.)-এর সহিহ হাদিসের আলোকে সঠিক বিধান নির্ধারণ করা হয়।
২. **পবিত্র কুরআনের বাণী:** *"তোমরা যদি না জানো, তবে জ্ঞানীদের (আলেমদের) জিজ্ঞেস করো।"* (সূরা আন-নাহল: ৪৩)
৩. **করণীয় পরামর্শ:** যেকোনো সন্দেহযুক্ত বা ব্যক্তিগত স্পর্শকাতর মাসআলার ক্ষেত্রে স্থানীয় বিজ্ঞ ও বিশ্বস্ত মুফতির সাথে সরাসরি পরামর্শ করা উত্তম।

*সিদ্ধান্ত: নিয়মিত কুরআন ও হাদিসের জ্ঞান অর্জন দ্বীনের সঠিক পথে অবিচল থাকার প্রধান উপায়।*`,
        source: "পবিত্র কুরআন (সূরা আন-নাহল: ৪৩), ফিকহি উসূল",
        sources: ["Surah An-Nahl 43", "Islamic Fiqh Principles"],
      };
    }

    return {
      text: `**Islamic Guidance on Your Inquiry:**

Alhamdulillah, Islam provides clear principles for all aspects of faith, worship, and daily life based upon the Holy Quran and prophetic Sunnah.

1. **Foundational Principle:** In Islamic jurisprudence, rulings are derived from authentic Quranic verses, Sahih Hadiths, and scholarly consensus (Ijma).
2. **Quranic Reminder:** *"So ask the people of the message if you do not know."* (Surah An-Nahl 16:43)
3. **Scholarly Advice:** For complex or situation-specific legal verdicts (Fatwas), it is always best to consult with a qualified, trustworthy local Islamic scholar.

*Conclusion: Continual seeking of knowledge based on authentic sources strengthens conviction and practice.*`,
      source: "Holy Quran (Surah An-Nahl 16:43), Fiqh Foundations",
      sources: ["Surah An-Nahl 16:43", "Fiqh Foundations"],
    };
  };

  // Handle Send Message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;
    if (credits <= 0) {
      setShowCreditPopup(true);
      return;
    }
    // Add user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setIsTyping(true);
    setErrorMessage("");

    // Natural delay for realistic AI research experience
    setTimeout(async () => {
      try {
        const answer = await generateIslamicAnswer(text);
        const botMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          text: answer.text,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          source: answer.source,
          sources: answer.sources,
        };

        const updatedMessages = [...newMessages, botMsg];
        setMessages(updatedMessages);

        // Save to chat history
        const sessionTitle = text.slice(0, 40);
        const newSession = {
          id: `session-${Date.now()}`,
          title: sessionTitle,
          msgs: updatedMessages,
          date: new Date().toLocaleDateString(),
        };

        const updatedHistory = [
          newSession,
          ...chatHistory.filter((s) => s.title !== sessionTitle),
        ].slice(0, 25);
        setChatHistory(updatedHistory);
        try {
          localStorage.setItem(
            "deen_ai_saved_sessions_v2",
            JSON.stringify(updatedHistory),
          );
        } catch {}
      } catch (e) {
        setErrorMessage(
          isBn
            ? "উত্তর দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।"
            : "Failed to retrieve response. Please retry.",
        );
      } finally {
        setIsTyping(false);
      }
    }, 700);
  };

  // Voice Recognition Handler
  const toggleVoiceInput = () => {
    if (typeof window === "undefined") return;

    const w = window as any;
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage(
        isBn
          ? "আপনার ব্রাউজার ভয়েস ইনপুট সমর্থন করে না।"
          : "Voice input not supported in this browser.",
      );
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = isBn ? "bn-BD" : "en-US";
    rec.continuous = false;
    rec.interimResults = false;

    rec.onstart = () => setIsListening(true);
    rec.onresult = (event: any) => {
      const speech = event.results?.[0]?.[0]?.transcript;
      if (speech) {
        setInputText(speech);
        handleSendMessage(speech);
      }
      setIsListening(false);
    };
    rec.onerror = () => {
      setIsListening(false);
      setErrorMessage(
        isBn
          ? "ভয়েস শনাক্ত করা যায়নি। মাইক্রোফোন পারমিশন চেক করুন।"
          : "Microphone error or speech not recognized.",
      );
    };
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    rec.start();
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

  // Copy helper
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Bookmark helper
  const handleBookmark = (id: string, text: string) => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("deen_bookmarks_v1") || "[]",
      );
      const item = {
        id,
        text: text.slice(0, 100),
        fullText: text,
        type: "Islamic AI",
        date: new Date().toISOString(),
      };
      localStorage.setItem(
        "deen_bookmarks_v1",
        JSON.stringify([item, ...saved]),
      );
      setBookmarkedId(id);
      setTimeout(() => setBookmarkedId(null), 2500);
    } catch {}
  };

  // Start New Chat (ChatGPT style)
  const handleNewChat = () => {
    setMessages([]);
    setInputText("");
    setErrorMessage("");
    setShowHistory(false);
    if (speakingId) {
      window.speechSynthesis?.cancel();
      setSpeakingId(null);
    }
  };

  const [deleteTarget, setDeleteTarget] = useState<{id: string} | null>(null);
  const deleteDialogRef = useRef<HTMLElement>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!deleteTarget) return;
    const previous = document.activeElement as HTMLElement | null;
    cancelDeleteRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDeleteTarget(null);
      if (event.key === 'Tab') {
        const buttons = deleteDialogRef.current?.querySelectorAll<HTMLButtonElement>('button');
        if (!buttons?.length) return;
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [deleteTarget]);
  const deleteSession = (id: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setDeleteTarget({id});
  };
  const clearHistory = () => setDeleteTarget({id: 'all'});
  const confirmDeleteHistory = () => {
    if (!deleteTarget) return;
    const next = deleteTarget.id === 'all' ? [] : chatHistory.filter(session => session.id !== deleteTarget.id);
    try {
      localStorage.setItem("deen_ai_saved_sessions_v2", JSON.stringify(next));
      setChatHistory(next);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
      setErrorMessage('Unable to delete saved history. Please try again.');
    }
  };

  return (
    <div className='flex h-[calc(100vh-68px)] min-h-[640px] bg-white text-gray-900 overflow-hidden font-sans rounded-2xl border border-gray-200/90 shadow-sm my-1'>
      {showCreditPopup && <div className='fixed inset-0 z-[10000] flex items-center justify-center bg-black/45 p-5 backdrop-blur-sm' onClick={() => setShowCreditPopup(false)}>
        <section role='dialog' aria-modal='true' aria-labelledby='ai-credit-title' aria-describedby='ai-credit-description' className='w-full max-w-sm rounded-2xl border border-emerald-100 bg-white p-7 text-center shadow-2xl' onClick={event => event.stopPropagation()}>
          <AlertCircle className='mx-auto mb-4 h-10 w-10 text-emerald-700' />
          <h2 id='ai-credit-title' className='text-xl font-bold text-gray-900'>{isBn ? 'ক্রেডিট নেই' : 'No credits available'}</h2>
          <p id='ai-credit-description' className='mt-3 text-sm leading-relaxed text-gray-600'>{isBn ? 'আপনার ব্যালেন্স ০ ক্রেডিট। চ্যাট করতে ক্রেডিট প্রয়োজন।' : 'Your balance is 0 credits. You need credits to send a message.'}</p>
          <button ref={creditCloseRef} type='button' onClick={() => setShowCreditPopup(false)} className='mt-6 w-full rounded-xl bg-emerald-800 px-4 py-3 font-bold text-white hover:bg-emerald-900'>{isBn ? 'ঠিক আছে' : 'Okay'}</button>
        </section>
      </div>}
      {deleteTarget && <div className='fixed inset-0 z-[10000] flex items-center justify-center bg-black/45 p-5 backdrop-blur-sm' onClick={() => setDeleteTarget(null)}>
        <section ref={deleteDialogRef} role='dialog' aria-modal='true' aria-labelledby='ai-delete-title' aria-describedby='ai-delete-description' className='w-full max-w-sm rounded-3xl border border-gray-100 bg-white p-7 text-center shadow-2xl' onClick={event => event.stopPropagation()}>
          <div className='mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50'><Trash2 className='h-7 w-7 text-red-700'/></div>
          <h2 id='ai-delete-title' className='text-xl font-bold text-gray-900'>{deleteTarget.id === 'all' ? 'Clear chat history?' : 'Delete this chat?'}</h2>
          <p id='ai-delete-description' className='mt-3 text-sm leading-relaxed text-gray-500'>{deleteTarget.id === 'all' ? 'All saved conversations will be permanently removed from this browser.' : 'This conversation will be permanently removed from your history.'}</p>
          {deleteTarget.id !== 'all' && <div className='mt-5 flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3 text-left'><MessageSquare className='h-4 w-4 shrink-0 text-gray-500'/><span className='truncate text-sm font-semibold text-gray-700'>{chatHistory.find(session => session.id === deleteTarget.id)?.title}</span></div>}
          <p className='mb-6 mt-4 text-xs text-gray-400'>This action cannot be undone.</p>
          <div className='flex gap-3'>
            <button ref={cancelDeleteRef} type='button' onClick={() => setDeleteTarget(null)} className='flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-bold text-gray-700'>Cancel</button>
            <button type='button' onClick={confirmDeleteHistory} className='flex-1 rounded-xl bg-red-700 px-3 py-3 text-sm font-bold text-white hover:bg-red-800'>{deleteTarget.id === 'all' ? 'Delete all' : 'Delete chat'}</button>
          </div>
        </section>
      </div>}
      {/* 1. CHATGPT STYLE LEFT SIDEBAR */}
      {isSidebarOpen && (
        <aside className='ai-history-sidebar w-64 sm:w-72 bg-[#f9f9f9] border-r border-gray-200/80 flex flex-col justify-between shrink-0 transition-all duration-300 z-20'>
          {/* Sidebar Top: New Chat & Close */}
          <div className='p-3 border-b border-gray-200/60 flex items-center justify-between gap-2'>
            <button
              onClick={handleNewChat}
              className='flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-gray-100 border border-gray-200 text-xs font-semibold text-gray-800 transition shadow-2xs group'
            >
              <PenSquare className='w-4 h-4 text-emerald-700 group-hover:scale-105 transition-transform' />
              <span>{isBn ? "নতুন চ্যাট" : "New chat"}</span>
            </button>

            <button
              onClick={() => setIsSidebarOpen(false)}
              className='p-2 rounded-xl text-gray-500 hover:text-gray-800 hover:bg-gray-200/70 transition'
              title={isBn ? "সাইডবার লুকান" : "Close sidebar"}
            >
              <PanelLeftClose className='w-4 h-4' />
            </button>
          </div>

          {/* Sidebar Middle: Chat History Sessions */}
          <div className='flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin'>
            <div className='px-2 py-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider'>
              {isBn ? "পূর্ববর্তী চ্যাটসমূহ" : "Recent Inquiries"}
            </div>

            {chatHistory.length === 0 ? (
              <div className='p-4 text-center text-xs text-gray-400'>
                {isBn ? "কোনো চ্যাট ইতিহাস নেই" : "No recent chats"}
              </div>
            ) : (
              chatHistory.map((s) => (
                <div
                  key={s.id}
                  onClick={() => setMessages(s.msgs)}
                  className='group relative flex items-center justify-between px-3 py-3 rounded-xl hover:bg-gray-200/70 cursor-pointer text-sm font-bold text-gray-800 transition'
                >
                  <div className='flex items-center gap-2.5 truncate pr-6'>
                    <MessageSquare className='w-4 h-4 text-gray-500 group-hover:text-emerald-700 shrink-0' />
                    <span className='truncate' title={s.title}>{s.title}</span>
                  </div>

                  <button
                    onClick={(e) => deleteSession(s.id, e)}
                    className='opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-600 transition'
                    title={isBn ? "মুছুন" : "Delete"}
                  >
                    <Trash2 className='w-3.5 h-3.5' />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Sidebar Bottom: History Controls */}
          <div className='p-3 border-t border-gray-200/70 space-y-2 bg-[#f4f4f4]/60'>
            <div className='flex items-center gap-2 p-2.5 rounded-xl bg-white border border-gray-200 text-xs shadow-2xs'>
              <span className='font-bold text-gray-800'>
                {credits} {isBn ? "ক্রেডিট" : "Credits"}
              </span>
            </div>
            {/* Clear All History if exists */}
            {chatHistory.length > 0 && (
              <button
                onClick={clearHistory}
                className='w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold text-gray-500 hover:text-red-600 transition'
              >
                <Trash2 className='w-3 h-3' />
                <span>{isBn ? "সকল হিস্ট্রি মুছুন" : "Clear all history"}</span>
              </button>
            )}
          </div>
        </aside>
      )}
      {/* 2. CHATGPT STYLE MAIN CHAT CANVAS */}
      <main className='flex-1 flex flex-col h-full bg-white relative overflow-hidden'>
        {/* Minimalist ChatGPT Top Bar */}
        <header className='h-14 border-b border-gray-100 flex items-center justify-between px-4 shrink-0 bg-white/95 backdrop-blur-md z-10'>
          <div className='flex items-center gap-3'>
            {!isSidebarOpen && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                className='p-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition'
                title={isBn ? "সাইডবার খুলুন" : "Open sidebar"}
              >
                <PanelLeftOpen className='w-4 h-4' />
              </button>
            )}

            {/* Back to Home Button */}
            {onBack && (
              <button
                onClick={onBack}
                className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 hover:text-emerald-950 hover:bg-gray-100 transition'
              >
                <ArrowLeft className='w-3.5 h-3.5' />
                <span>{isBn ? "হোমে ফিরুন" : "Back to Home"}</span>
              </button>
            )}


          </div>

          <div className='flex items-center gap-2'>
            {/* Model / Engine Dropdown Pill (Like ChatGPT's GPT-4 selector) */}
            <div className='flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-gray-100 cursor-pointer transition select-none'>
              <span className='font-bold text-sm text-gray-900 flex items-center gap-1.5'>
                <span>Deen Islam AI</span>
                <span className='text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.2 rounded-md font-semibold'>
                  1.0
                </span>
              </span>
              <ChevronDown className='w-3.5 h-3.5 text-gray-400' />
            </div>


          </div>
        </header>

        {/* Scrollable Center Canvas */}
        <div className='flex-1 overflow-y-auto px-4 sm:px-6 py-6 scrollbar-thin flex flex-col justify-between'>
          {/* EMPTY STATE - ICONIC CHATGPT GREETING & PROMPTS */}
          {messages.length === 0 ? (
            <div className='max-w-2xl mx-auto my-auto text-center py-8'>
              {/* Deen Islam Gold Emblem & Bismillah */}
              <div className='w-12 h-12 rounded-2xl bg-gradient-to-br from-[#06513f] to-emerald-800 text-white flex items-center justify-center mx-auto mb-4 shadow-sm border border-emerald-600/40'>
                <Sparkles className='w-6 h-6 text-[#e9c46a]' />
              </div>

              <div className='text-emerald-800 font-serif text-sm tracking-widest mb-1 opacity-80'>
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </div>

              <h2 className='text-2xl sm:text-3xl font-bold text-gray-900 mb-2'>
                {isBn
                  ? "আজকে কী বিষয়ে জানতে চান?"
                  : "What can I help you learn today?"}
              </h2>

              <p className='text-xs sm:text-sm text-gray-500 mb-6 max-w-lg mx-auto'>
                {isBn
                  ? "পবিত্র কুরআন ও সহিহ হাদিসের আলোকে নামাজ, রোজা, যাকাত ও দৈনন্দিন মাসআলার প্রামাণ্য উত্তর।"
                  : "Authentic answers cited directly from the Holy Quran, Sahih Hadith, and Islamic jurisprudence."}
              </p>

              {/* Category Pills */}
              <div className='flex items-center justify-center gap-1.5 flex-wrap mb-6'>
                {TOPIC_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition ${
                      selectedCategory === cat.id
                        ? "bg-[#06513f] text-white shadow-2xs"
                        : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{isBn ? cat.labelBn : cat.labelEn}</span>
                  </button>
                ))}
              </div>

              {/* 4 Iconic ChatGPT Prompt Suggestion Cards (2x2 Grid) */}
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-left'>
                {filteredQuestions.slice(0, 4).map((q) => (
                  <button
                    key={q.id}
                    onClick={() =>
                      handleSendMessage(isBn ? q.titleBn : q.titleEn)
                    }
                    className='p-3.5 rounded-2xl border border-gray-200/90 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all text-left shadow-2xs hover:shadow-xs group'
                  >
                    <div className='flex items-center justify-between mb-1'>
                      <span className='text-sm font-semibold text-gray-900 group-hover:text-emerald-950'>
                        {isBn ? q.titleBn : q.titleEn}
                      </span>
                    </div>
                    <p className='text-xs text-gray-500 line-clamp-1'>
                      {isBn ? q.subtitleBn : q.subtitleEn}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* ACTIVE CONVERSATION STREAM (ChatGPT Style) */
            <div className='max-w-3xl mx-auto w-full space-y-6 pb-6'>
              {messages.map((m) => {
                const isAssistant = m.role === "assistant";

                if (!isAssistant) {
                  // User Message (Right-aligned, clean dark emerald bubble)
                  return (
                    <div key={m.id} className='flex justify-end'>
                      <div className='max-w-[85%] sm:max-w-[75%] rounded-[24px] rounded-tr-md bg-[#06513f] text-white px-5 py-3.5 shadow-xs'>
                        <FormattedMessage
                          text={m.text}
                          isAssistant={false}
                          isBn={isBn}
                        />
                      </div>
                    </div>
                  );
                }

                // Assistant Message (Left-aligned, open canvas with avatar, like ChatGPT)
                return (
                  <div
                    key={m.id}
                    className='flex items-start gap-3.5 sm:gap-4 my-2'
                  >
                    {/* Bot Avatar */}
                    <div className='w-8 h-8 rounded-full bg-gradient-to-br from-[#06513f] to-emerald-800 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs border border-emerald-600/30'>
                      <Sparkles className='w-4 h-4 text-[#e9c46a]' />
                    </div>

                    <div className='flex-1 space-y-2'>
                      {/* Bot Message Body */}
                      <FormattedMessage
                        text={m.text}
                        isAssistant={true}
                        isBn={isBn}
                      />

                      {/* Sources Pill & ChatGPT-style action icons */}
                      <div className='flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-gray-500'>
                        {m.source ? (
                          <div className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 text-[11px] font-medium border border-gray-200/60'>
                            <BookOpen className='w-3.5 h-3.5 text-emerald-700' />
                            <span>{m.source}</span>
                          </div>
                        ) : (
                          <div />
                        )}

                        {/* Action Toolbar */}
                        <div className='flex items-center gap-1 opacity-80 hover:opacity-100 transition'>
                          <button
                            onClick={() => toggleSpeech(m.id, m.text)}
                            className='p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition'
                            title={isBn ? "শুনুন" : "Read aloud"}
                          >
                            {speakingId === m.id ? (
                              <VolumeX className='w-4 h-4 text-emerald-700' />
                            ) : (
                              <Volume2 className='w-4 h-4' />
                            )}
                          </button>

                          <button
                            onClick={() => handleCopy(m.id, m.text)}
                            className='p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition'
                            title={isBn ? "কপি" : "Copy"}
                          >
                            {copiedId === m.id ? (
                              <Check className='w-4 h-4 text-emerald-600' />
                            ) : (
                              <Copy className='w-4 h-4' />
                            )}
                          </button>

                          <button
                            onClick={() => handleBookmark(m.id, m.text)}
                            className='p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition'
                            title={isBn ? "সংরক্ষণ" : "Bookmark"}
                          >
                            {bookmarkedId === m.id ? (
                              <CheckCircle2 className='w-4 h-4 text-emerald-600' />
                            ) : (
                              <Bookmark className='w-4 h-4' />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Typing Loader Indicator */}
              {isTyping && (
                <div className='flex items-start gap-4 my-2'>
                  <div className='w-8 h-8 rounded-full bg-gradient-to-br from-[#06513f] to-emerald-800 text-white flex items-center justify-center shrink-0 mt-0.5 animate-pulse'>
                    <Sparkles className='w-4 h-4 text-[#e9c46a]' />
                  </div>
                  <div className='flex items-center gap-2 text-xs text-gray-400 py-2'>
                    <div className='flex gap-1'>
                      <span
                        className='w-2 h-2 rounded-full bg-emerald-600 animate-bounce'
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className='w-2 h-2 rounded-full bg-emerald-600 animate-bounce'
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className='w-2 h-2 rounded-full bg-emerald-600 animate-bounce'
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                    <span>
                      {isBn
                        ? "উত্তরের দলিল সংগ্রহ করা হচ্ছে..."
                        : "Searching authentic references..."}
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* 3. ICONIC CHATGPT FLOATING COMPOSER */}
        <div className='p-3 sm:p-4 bg-gradient-to-t from-white via-white/95 to-transparent shrink-0'>
          <div className='max-w-3xl mx-auto w-full'>
            {errorMessage && (
              <div className='flex items-center justify-between gap-2 px-3.5 py-2 mb-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 animate-in fade-in'>
                <div className='flex items-center gap-2'>
                  <AlertCircle className='w-4 h-4 text-amber-700 shrink-0' />
                  <span>{errorMessage}</span>
                </div>

              </div>
            )}

            {/* Quick Contextual Follow-up Chips (When chatting) */}
            {messages.length > 0 && (
              <div className='flex items-center gap-1.5 overflow-x-auto pb-2 mb-1 scrollbar-none'>
                {[
                  {
                    labelBn: "হাদিসের সম্পূর্ণ সনদ দিন",
                    labelEn: "Provide Hadith citation",
                  },
                  {
                    labelBn: "সংক্ষেপে ৩ লাইনে সারসংক্ষেপ",
                    labelEn: "3-point summary",
                  },
                  {
                    labelBn: "বাস্তব জীবনে আমল করার নিয়ম",
                    labelEn: "Practical steps",
                  },
                  {
                    labelBn: "সংশ্লিষ্ট কুরআনের আয়াত দিন",
                    labelEn: "Cite related Quran verses",
                  },
                ].map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() =>
                      handleSendMessage(isBn ? chip.labelBn : chip.labelEn)
                    }
                    className='px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 text-xs text-gray-700 transition shrink-0'
                  >
                    {isBn ? chip.labelBn : chip.labelEn}
                  </button>
                ))}
              </div>
            )}

            {/* The Classic Pill Composer */}
            <div className='relative flex items-center bg-[#f4f4f4] hover:bg-[#ededed] focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-600/30 border border-gray-300/80 rounded-[28px] px-4 py-2 shadow-sm transition-all'>
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={
                  isBn
                    ? "আপনার ইসলামিক প্রশ্ন লিখুন (যেমন: তাহাজ্জুদ, ওজুর নিয়ম, রোজা, যাকাত)..."
                    : "Message Deen Islam AI... (e.g. Tahajjud rules, Ghusl steps, Zakat, Duas)"
                }
                className='flex-1 bg-transparent text-sm sm:text-[15px] text-gray-900 placeholder-gray-500 outline-none resize-none max-h-40 py-1 font-normal leading-relaxed'
              />

              <div className='flex items-center gap-1 ml-2 shrink-0'>
                {/* Voice Input Button */}
                <button
                  onClick={toggleVoiceInput}
                  className={`p-2 rounded-full transition ${
                    isListening
                      ? "bg-red-500 text-white animate-pulse"
                      : "text-gray-500 hover:text-gray-800 hover:bg-gray-200/80"
                  }`}
                  title={isBn ? "ভয়েসে বলুন" : "Voice input"}
                >
                  {isListening ? (
                    <MicOff className='w-4 h-4' />
                  ) : (
                    <Mic className='w-4 h-4' />
                  )}
                </button>

                {/* ChatGPT Signature Circular Send Button */}
                <button
                  onClick={() => handleSendMessage()}
                  disabled={isTyping || !inputText.trim()}
                  className='w-8 h-8 rounded-full flex items-center justify-center transition-all bg-[#06513f] hover:bg-emerald-800 disabled:bg-gray-300 text-white disabled:text-gray-400 shadow-2xs'
                  title={isBn ? "পাঠান" : "Send"}
                >
                  <ArrowUp className='w-4 h-4 stroke-[2.5]' />
                </button>
              </div>
            </div>

            {/* Subtitle Disclaimer */}
            <p className='text-center text-[11px] text-gray-400 mt-2 px-4'>
              {isBn
                ? "পবিত্র কুরআন ও সহিহ সুন্নাহ ভিত্তিক সমাধান • জরুরি ফতোয়ার জন্য স্থানীয় বিজ্ঞ আলেমের পরামর্শ নিন।"
                : "Islamic AI can make mistakes. Verify important religious rulings with a qualified scholar."}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
