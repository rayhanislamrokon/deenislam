"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  HandHeart,
  HeartHandshake,
  HelpCircle,
  Info,
  Landmark,
  Layers,
  MessageCircleQuestion,
  MoonStar,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

export interface QAItem {
  id: number;
  category:
    | "Prayer"
    | "Fasting"
    | "Zakat"
    | "Hajj & Umrah"
    | "Marriage & Family"
    | "Halal & Haram";
  categoryBn: string;
  question: string;
  questionBn: string;
  answer: string;
  answerBn: string;
  reference?: string;
  referenceBn?: string;
}

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002"
).replace(/\/$/, "");

// Complete 30-Question Authentic Q&A Dataset across all 6 Core Topics
export const MASALA_QA_DATA: QAItem[] = [
  // --- 1. PRAYER (5 Questions) ---
  {
    id: 1,
    category: "Prayer",
    categoryBn: "নামাজ",
    question: "What should be done if a mistake is made during the prayer?",
    questionBn: "নামাজে কোনো ভুল বা ত্রুটি হলে কী করণীয়?",
    answer:
      "Depending on the mistake, Sujud al-Sahw (prostration of forgetfulness) or repeating the prayer may apply. If an obligatory (Wajib) element is unintentionally delayed or omitted, perform two prostrations before the final salam. If an essential pillar (Fard) is omitted, it must be performed before the prayer is valid. Consult a qualified scholar for complex rulings.",
    answerBn:
      "ভুলের ধরন অনুযায়ী সাজদায়ে সাহু (ভুল সংশোধনের সিজদা) বা প্রযোজ্য হুকুম কার্যকর হয়। কোনো ওয়াজিব আমল অনিচ্ছাকৃতভাবে বাদ পড়লে বা বিলম্ব হলে শেষ বৈঠকে সাজদায়ে সাহু দিতে হয়। ফরজ বাদ পড়লে তা অবশ্যই আদায় করতে হবে, অন্যথায় নামাজ শুদ্ধ হবে না। জটিল ভুলের জন্য বিজ্ঞ আলেমের পরামর্শ নিন।",
    reference: "Sahih al-Bukhari 401 · Sahih Muslim 572",
    referenceBn: "সহিহ বুখারি ৪০১ · সহিহ মুসলিম ৫৭২",
  },
  {
    id: 2,
    category: "Prayer",
    categoryBn: "নামাজ",
    question: "Does an injection or medical blood test break Wudu?",
    questionBn: "চিকিৎসার জন্য ইনজেকশন বা রক্ত পরীক্ষা করলে কি অজু ভাঙে?",
    answer:
      "Normal intramuscular, subcutaneous, or intravenous injections for medicinal treatment do not break Wudu. Flowing blood that moves past its origin does invalidate Wudu according to Hanafi jurisprudence.",
    answerBn:
      "চিকিৎসার প্রয়োজনে ইনজেকশন বা ইনসুলিন নিলে অজু ভাঙে না। তবে শরীর থেকে রক্ত বের হয়ে যদি ক্ষতস্থান ছাড়িয়ে গড়িয়ে পড়ে, তবে অজু ভেঙে যায়।",
    reference: "Al-Hidayah · Darul Uloom Fatwa",
    referenceBn: "আল-হিদায়া · দারুল উলুম ফতোয়া",
  },
  {
    id: 3,
    category: "Prayer",
    categoryBn: "নামাজ",
    question:
      "What are the 14 essential obligatory conditions and pillars of Salah?",
    questionBn: "নামাজের ১৪টি ফরজ (আহকাম ও আরকান) কী কী?",
    answer:
      "Salah has 7 external conditions (Ahkam) before starting: purity of body, clothes, and place, covering Satr, facing Qibla, prayer time, and intention. It has 7 internal pillars (Arkan): Takbir Tahrimah, standing (Qiyam), recitation (Qira'at), bowing (Ruku), prostrating (Sujud), final sitting (Qa'dah), and Salam.",
    answerBn:
      "নামাজের বাইরের ৭টি ফরজ: শরীর পবিত্র হওয়া, কাপড় পবিত্র হওয়া, নামাজের জায়গা পবিত্র হওয়া, সতর ঢাকা, কিবলামুখী হওয়া, ওয়াক্ত অনুযায়ী নামাজ পড়া ও নিয়ত করা। ভেতরের ৭টি ফরজ: তাকবিরে তাহরিমা, কিয়াম, কিরাত পাঠ, রুকু, সিজদা, শেষ বৈঠক ও সালাম।",
    reference: "Sahih al-Bukhari 757 · Sahih Muslim 397",
    referenceBn: "সহিহ বুখারি ৭৫৭ · সহিহ মুসলিম ৩৯৭",
  },
  {
    id: 4,
    category: "Prayer",
    categoryBn: "নামাজ",
    question:
      "How should missed obligatory prayers (Qada Salah) be calculated and performed?",
    questionBn: "কাজা নামাজ কীভাবে হিসাব ও আদায় করতে হয়?",
    answer:
      "Missed Fard and Witr prayers must be made up. Calculate an honest estimate of the total missed prayers and systematically pray one Qada alongside each daily prayer with the intention: 'I intend to pray the first missed Fajr (or Dhuhr, etc.) upon my responsibility for Allah'.",
    answerBn:
      "জীবনের ছুটে যাওয়া কেবল ৫ ওয়াক্তের ফরজ ও বিতরের ওয়াজিব নামাজের কাজা আদায় করা ওয়াজিব। আনুমানিক হিসাব বের করে প্রতিদিনের ফরজ নামাজের আগে বা পরে একটি করে কাজা নামাজ আদায় করা সহজ ও শরিয়তসম্মত পদ্ধতি।",
    reference: "Sahih al-Bukhari 597 · Sahih Muslim 684",
    referenceBn: "সহিহ বুখারি ৫৯৭ · সহিহ মুসলিম ৬৮৪",
  },
  {
    id: 5,
    category: "Prayer",
    categoryBn: "নামাজ",
    question:
      "What is the ruling on joining the congregational prayer late (Masbooq)?",
    questionBn:
      "জামাতে ইমামের সাথে দেরিতে শরিক হলে (মাসবূক) নামাজ কীভাবে পূর্ণ করবেন?",
    answer:
      "If you join the Imam while he is still in Ruku, you have caught that Rak'ah. If you join after Ruku, wait for the Imam to complete both Salams, then stand up without saying salam and complete your remaining Rak'ahs in their proper order.",
    answerBn:
      "ইমাম রুকুতে থাকা অবস্থায় শরিক হলে সেই রাকাত পাওয়া যায়। রুকুর পরে শরিক হলে ইমাম উভয় সালাম ফেরানোর পর নিজে সালাম না ফিরিয়ে দাঁড়িয়ে যাবেন এবং ছুটে যাওয়া রাকাতগুলো ধারাবাহিকভাবে আদায় করবেন।",
    reference: "Sahih al-Bukhari 636 · Sunan Abi Dawud 893",
    referenceBn: "সহিহ বুখারি ৬৩৬ · সুনানে আবু দাউদ ৮৯৩",
  },

  // --- 2. FASTING (5 Questions) ---
  {
    id: 6,
    category: "Fasting",
    categoryBn: "রোজা",
    question: "What is the ruling on fasting while traveling?",
    questionBn: "সফর বা ভ্রমণের সময় রোজা রাখার বিধান কী?",
    answer:
      "The Quran permits travelers to postpone fasting and make up missed days later (Qada). However, if travel causes no undue hardship, fasting is permissible and rewarded. Reference: Quran 2:185.",
    answerBn:
      "পবিত্র কুরআন মুসাফির বা ভ্রমণকারীকে রোজা মুলতবি রেখে পরবর্তীতে কাজা আদায়ের অনুমতি দিয়েছে (সূরা আল-বাকারা ২:১৮৫)। তবে সফর যদি কষ্টকর না হয় এবং স্বাচ্ছন্দ্য থাকে, তবে রোজা রাখাই উত্তম ও সওয়াবের কাজ।",
    reference: "Surah Al-Baqarah 2:185 · Sahih Muslim 1115",
    referenceBn: "সূরা আল-বাকারা ২:১৮৫ · সহিহ মুসলিম ১১১৫",
  },
  {
    id: 7,
    category: "Fasting",
    categoryBn: "রোজা",
    question: "Does using an eye drop, ear drop, or inhaler break the fast?",
    questionBn: "চোখে ড্রপ বা শ্বাসকষ্টে ইনহেলার ব্যবহারে কি রোজা ভেঙে যায়?",
    answer:
      "According to the International Islamic Fiqh Academy and leading scholars, standard eye drops and ear drops do not break the fast. For asthma inhalers, contemporary scholars recommend using them if medically necessary, with makeup fasting when able.",
    answerBn:
      "আন্তর্জাতিক ইসলামিক ফিকহ একাডেমির সর্বসম্মত সিদ্ধান্ত অনুযায়ী চোখের ড্রপ ব্যবহারে রোজা নষ্ট হয় না। শ্বাসকষ্টের ইনহেলার গ্রহণের ক্ষেত্রে অপারগ হলে তা ব্যবহার করবেন এবং পরবর্তীতে চিকিৎসকের পরামর্শ অনুযায়ী ব্যবস্থা নেবেন।",
    reference: "OIC Islamic Fiqh Academy Resolution No. 93",
    referenceBn: "ওআইসি ফিকহ একাডেমি সিদ্ধান্ত নং ৯৩",
  },
  {
    id: 8,
    category: "Fasting",
    categoryBn: "রোজা",
    question:
      "When does a broken fast require Kaffarah (60 consecutive days) vs single Qada?",
    questionBn:
      "রোজা ভেঙে গেলে কখন কাফফারা (৬০ রোজা) এবং কখন শুধু ১টি কাজা ওয়াজিব হয়?",
    answer:
      "Kaffarah (fasting 60 consecutive days or feeding 60 needy persons) is only required for intentionally eating, drinking, or engaging in intimacy during Ramadan daylight without a valid excuse. Accidental ingestion, medical necessity, or illness only requires a single day of makeup (Qada).",
    answerBn:
      "কোনো ওজর ছাড়া ইচ্ছাকৃতভাবে পানাহার বা স্ত্রী সহবাস করলে ১টি কাজার সাথে ৬০ দিনের ধারাবাহিক কাফফারা ওয়াজিব হয়। অনিচ্ছাকৃতভাবে পানি ঢুকে গেলে বা অসুস্থতার কারণে ভাঙলে কেবল ১টি কাজা ওয়াজিব হয়।",
    reference: "Surah Al-Baqarah 2:187 · Sahih al-Bukhari 1936",
    referenceBn: "সূরা আল-বাকারা ২:১৮৭ · সহিহ বুখারি ১৯৩৬",
  },
  {
    id: 9,
    category: "Fasting",
    categoryBn: "রোজা",
    question:
      "What is the ruling on accidentally eating or drinking while fasting?",
    questionBn: "ভুলবশত কিছু খেয়ে বা পান করে ফেললে রোজার হুকুম কী?",
    answer:
      "Prophet Muhammad ﷺ said: 'Whoever forgets he is fasting and eats or drinks, let him complete his fast, for Allah has fed him and given him drink' (Sahih al-Bukhari 1933). The fast remains completely valid and no makeup is required.",
    answerBn:
      "রাসুলুল্লাহ ﷺ বলেছেন: 'যে ব্যক্তি রোজা স্মরণ না রেখে ভুলবশত খেয়ে বা পান করে ফেলে, সে যেন তার রোজা পূর্ণ করে; কারণ আল্লাহই তাকে খাইয়েছেন ও পান করিয়েছেন' (সহিহ বুখারি ১৯৩৩)। এতে রোজা ভাঙবে না এবং কাজাও দিতে হবে না।",
    reference: "Sahih al-Bukhari 1933 · Sahih Muslim 1155",
    referenceBn: "সহিহ বুখারি ১৯৩৩ · সহিহ মুসলিম ১১৫৫",
  },
  {
    id: 10,
    category: "Fasting",
    categoryBn: "রোজা",
    question: "Can pregnant or nursing mothers postpone their Ramadan fast?",
    questionBn: "গর্ভবতী বা স্তন্যদানকারী মায়েদের রোজা রাখার বিধান কী?",
    answer:
      "Yes, if fasting poses a genuine risk of harm to the mother's health or the baby's nourishment, she is permitted to break or postpone the fast and make up the missed days (Qada) later when health permits.",
    answerBn:
      "যদি রোজা রাখার কারণে নিজের বা সন্তানের ক্ষতির প্রবল আশঙ্কা থাকে, তবে তারা রোজা মুলতবি রাখতে পারবেন এবং পরবর্তীতে সুবিধাজনক সময়ে কাজা আদায় করে নেবেন।",
    reference: "Sunan an-Nasa'i 2274 · Jami' at-Tirmidhi 715",
    referenceBn: "সুনানে আন-নাসায়ী ২২৭৪ · জামে তিরমিজি ৭১৫",
  },

  // --- 3. ZAKAT (5 Questions) ---
  {
    id: 11,
    category: "Zakat",
    categoryBn: "যাকাত",
    question: "When does Zakat become obligatory?",
    questionBn: "যাকাত কখন এবং কার উপর ফরজ হয়?",
    answer:
      "Zakat generally applies when qualifying wealth reaches the Nisab threshold (equivalent to 87.48 grams of gold or 612.36 grams of silver) and, for relevant assets, one complete lunar year (Hawl) has passed above essential living needs.",
    answerBn:
      "যাকাতযোগ্য সম্পদ নিসাব পরিমাণ (সাড়ে ৭ ভরি স্বর্ণ বা সাড়ে ৫২ ভরি রূপার সমমূল্য) পৌঁছালে এবং নিত্যপ্রয়োজনীয় ব্যয়ের অতিরিক্ত হয়ে পূর্ণ এক চান্দ্র বছর (হাওল) নিজের মালিকানায় থাকলে তার উপর ২.৫% যাকাত আদায় করা ফরজ।",
    reference: "Surah At-Tawbah 9:103 · Sahih al-Bukhari 1447",
    referenceBn: "সূরা আত-তাওবাহ ৯:১০৩ · সহিহ বুখারি ১৪৪৭",
  },
  {
    id: 12,
    category: "Zakat",
    categoryBn: "যাকাত",
    question:
      "How is Zakat calculated on gold, silver, bank savings, and business stocks?",
    questionBn:
      "স্বর্ণ, রূপা, ব্যাংক ব্যালেন্স ও ব্যবসার পণ্যের যাকাত কীভাবে হিসাব করবেন?",
    answer:
      "Add the current market cash value of all pure gold, silver, cash in hand, bank balances, and saleable business inventory. Deduct short-term liabilities/immediate debts. If the net amount meets the silver Nisab threshold, pay 2.5% (1/40th) of that total.",
    answerBn:
      "সমস্ত স্বর্ণ, রূপা, নগদ টাকা, সঞ্চয় এবং বিক্রয়যোগ্য পণ্যের বর্তমান বাজারমূল্য যোগ করুন। তাৎক্ষণিক দেনা বাদ দিন। অবশিষ্ট মোট অর্থ নিসাব পরিমাণ হলে তার ২.৫% (শতকরা আড়াই টাকা) যাকাত হিসেবে প্রদান করুন।",
    reference: "Sunan Abi Dawud 1572 · Al-Fiqh al-Islami",
    referenceBn: "সুনানে আবু দাউদ ১৫৭২ · আল-ফিকহুল ইসলামী",
  },
  {
    id: 13,
    category: "Zakat",
    categoryBn: "যাকাত",
    question: "Who are the 8 eligible recipients (Asnaf) of Zakat in Islam?",
    questionBn: "যাকাতের ৮টি খাত বা হকদার কারা?",
    answer:
      "According to Surah At-Tawbah 9:60, Zakat is for: the poor (Fuqara), the destitute (Masakin), Zakat administrators, hearts to be reconciled, freeing captives, those burdened by unavoidable debt, in the cause of Allah (Fi Sabilillah), and stranded travelers.",
    answerBn:
      "সূরা আত-তাওবাহ ৯:৬০ অনুযায়ী যাকাতের ৮টি খাত: ১. অভাবগ্রস্ত দরিদ্র (ফকির), ২. নিঃস্ব মিসকিন, ৩. যাকাত আদায়কারী কর্মকর্তা, ৪. নওমুসলিম বা মন জয় করার জন্য, ৫. দাসমুক্তি, ৬. ঋণগ্রস্ত ব্যক্তি, ৭. আল্লাহর পথে জিহাদ ও দ্বীনের খেদমত, ৮. বিপদগ্রস্ত মুসাফির।",
    reference: "Surah At-Tawbah 9:60 · Sahih Muslim 1063",
    referenceBn: "সূরা আত-তাওবাহ ৯:৬০ · সহিহ মুসলিম ১০৬৩",
  },
  {
    id: 14,
    category: "Zakat",
    categoryBn: "যাকাত",
    question: "What is Sadaqat-ul-Fitr (Fitra) and when must it be paid?",
    questionBn: "সদকাতুল ফিতর (ফিতরা) কার ওপর ওয়াজিব এবং কখন আদায় করতে হয়?",
    answer:
      "Sadaqat-ul-Fitr is an obligatory charity on every Muslim possessing wealth above basic needs on Eid day, paid before the Eid-ul-Fitr prayer to purify the fast from idle talk and provide food for the poor.",
    answerBn:
      "ঈদুল ফিতরের দিন সুবহে সাদিকের সময় যার কাছে প্রয়োজনের অতিরিক্ত নিসাব পরিমাণ সম্পদ থাকে তার ওপর ফিতরা ওয়াজিব। ঈদের নামাজের আগেই তা গরিব-মিসকিনদের মাঝে বণ্টন করা সুন্নাত।",
    reference: "Sahih al-Bukhari 1503 · Sunan Abi Dawud 1609",
    referenceBn: "সহিহ বুখারি ১৫০৩ · সুনানে আবু দাউদ ১৬০৯",
  },
  {
    id: 15,
    category: "Zakat",
    categoryBn: "যাকাত",
    question:
      "Is Zakat due on personal residence, furniture, or private transport?",
    questionBn:
      "বসবাসের বাড়ি, ব্যক্তিগত গাড়ি বা ব্যবহারের আসবাবপত্রে কি যাকাত দিতে হয়?",
    answer:
      "No. Assets used for personal living and necessity—such as your family home, personal clothing, household furniture, private car, and working tools—are completely exempt from Zakat.",
    answerBn:
      "না। বসবাসের বাড়ি, ব্যক্তিগত গাড়ি, পোশাক-পরিচ্ছদ, গৃহস্থালির আসবাব ও কাজের সরঞ্জামের উপর কোনো যাকাত ফরজ নয়।",
    reference: "Sahih al-Bukhari 1464 · Sunan Abi Dawud 1574",
    referenceBn: "সহিহ বুখারি ১৪৬৪ · সুনানে আবু দাউদ ১৫৭৪",
  },

  // --- 4. HAJJ & UMRAH (5 Questions) ---
  {
    id: 16,
    category: "Hajj & Umrah",
    categoryBn: "হজ ও ওমরাহ",
    question: "What is the difference between Hajj and Umrah?",
    questionBn: "হজ ও ওমরার মধ্যে মূল পার্থক্য কী?",
    answer:
      "Hajj is one of the Five Pillars of Islam, obligatory once in a lifetime for those physically and financially able, taking place strictly during prescribed dates in Dhul Hijjah (8th–13th). Umrah is a voluntary Sunnah pilgrimage that can be performed at any time of the year.",
    answerBn:
      "হজ ইসলামের পঞ্চ স্তম্ভের অন্যতম এবং সামর্থ্যবানদের জন্য জীবনে একবার ফরজ, যা কেবল জিলহজ মাসের নির্ধারিত দিনগুলোতে (৮ থেকে ১৩ জিলহজ) সম্পন্ন হয়। অপরদিকে ওমরাহ একটি সুন্নাত ইবাদত যা বছরের যেকোনো সময়ে সম্পাদন করা যায়।",
    reference: "Surah Ali 'Imran 3:97 · Sahih al-Bukhari 1773",
    referenceBn: "সূরা আলে ইমরান ৩:৯৭ · সহিহ বুখারি ১৭৭৩",
  },
  {
    id: 17,
    category: "Hajj & Umrah",
    categoryBn: "হজ ও ওমরাহ",
    question:
      "What are the 3 non-negotiable obligatory pillars (Fard) of Hajj?",
    questionBn: "হজের ৩টি প্রধান ফরজ আমল কী কী?",
    answer:
      "The three obligatory pillars of Hajj are: 1) Entering into Ihram with intention; 2) Wuquf (standing) at the plains of Arafat between midday of 9th Dhul Hijjah and dawn of 10th Dhul Hijjah; 3) Performing Tawaf al-Ziyarah around the Ka'bah.",
    answerBn:
      "হজের ৩টি মূল ফরজ: ১. ইহরাম বাঁধা ও হজের নিয়ত করা; ২. ৯ই জিলহজের দুপুর থেকে ১০ই জিলহজ সুবহে সাদিক পর্যন্ত আরাফাতের ময়দানে অবস্থান (উকূফ) করা; ৩. কা'বা শরিফের তাওয়াফে জিয়ারত সম্পন্ন করা।",
    reference: "Sahih al-Bukhari 1773 · Sahih Muslim 1218",
    referenceBn: "সহিহ বুখারি ১৭৭৩ · সহিহ মুসলিম ১২১৮",
  },
  {
    id: 18,
    category: "Hajj & Umrah",
    categoryBn: "হজ ও ওমরাহ",
    question: "What are the prohibitions of Ihram for pilgrims?",
    questionBn: "ইহরাম অবস্থায় কী কী কাজ নিষিদ্ধ?",
    answer:
      "While in Ihram, pilgrims must not: cut hair or clip nails, apply perfume, hunt wild animals, enter marriage contracts, or engage in sexual relations. Men must avoid wearing stitched garments that conform to the body and covering the head.",
    answerBn:
      "ইহরাম অবস্থায় চুল-দাঁড়ি কাটা বা নখ কাটা, সুগন্ধি ব্যবহার করা, শিকার করা, বিয়ের প্রস্তাব বা চুক্তি করা এবং স্ত্রী সহবাস নিষিদ্ধ। পুরুষদের জন্য সেলাই করা পোশাক পরিধান করা এবং মাথা ঢাকাও নিষিদ্ধ।",
    reference: "Surah Al-Baqarah 2:197 · Sahih al-Bukhari 1542",
    referenceBn: "সূরা আল-বাকারা ২:১৯৭ · সহিহ বুখারি ১৫৪২",
  },
  {
    id: 19,
    category: "Hajj & Umrah",
    categoryBn: "হজ ও ওমরাহ",
    question: "What are the four core steps of performing Umrah?",
    questionBn: "ওমরাহ পালনের চারটি ধারাবাহিক আমল কী কী?",
    answer:
      "The Sunnah procedure of Umrah comprises: 1) Entering Ihram at the Meeqat with Talbiyah; 2) Tawaf around the Ka'bah (7 circuits counter-clockwise); 3) Sa'i between Safa and Marwah (7 laps); 4) Halq (shaving head) or Taqsir (shortening hair).",
    answerBn:
      "ওমরার ৪টি আমল: ১. মীকাত থেকে ইহরাম বাঁধা ও তালবিয়া পাঠ; ২. পবিত্র কা'বা শরিফের তাওয়াফ (৭ চক্কর); ৩. সাফা ও মারওয়া পাহাড়ের মাঝে সায়ী (৭ বার দৌড়ানো/হাঁটা); ৪. মাথা মুণ্ডন করা (হলক) বা চুল ছোট করা (কসর)।",
    reference: "Sahih Muslim 1218 · Sunan an-Nasa'i 2962",
    referenceBn: "সহিহ মুসলিম ১২১৮ · সুনানে আন-নাসায়ী ২৯৬২",
  },
  {
    id: 20,
    category: "Hajj & Umrah",
    categoryBn: "হজ ও ওমরাহ",
    question:
      "Can one perform Hajj or Umrah on behalf of deceased or disabled parents (Hajj Badal)?",
    questionBn:
      "মৃত বা শারীরিকভাবে অক্ষম পিতা-মাতার পক্ষ থেকে বদলি হজ বা ওমরাহ করা যাবে কি?",
    answer:
      "Yes, performing Hajj Badal (substitute pilgrimage) is permissible according to authentic Hadith, provided the person performing it has already performed their own obligatory Hajj first.",
    answerBn:
      "হ্যাঁ, সহিহ হাদিসের ভিত্তিতে বদলি হজ করা সম্পূর্ণ জায়েজ। তবে যে ব্যক্তি বদলি হজ করবেন, তাকে আগে নিজের ফরজ হজ সম্পন্ন করা থাকতে হবে।",
    reference: "Sahih al-Bukhari 1852 · Sunan Abi Dawud 1811",
    referenceBn: "সহিহ বুখারি ১৮৫২ · সুনানে আবু দাউদ ১৮১১",
  },

  // --- 5. MARRIAGE & FAMILY (5 Questions) ---
  {
    id: 21,
    category: "Marriage & Family",
    categoryBn: "পরিবার ও বিবাহ",
    question: "What are the requirements of an Islamic marriage?",
    questionBn: "ইসলামিক বিবাহ শুদ্ধ হওয়ার মূল শর্তাবলি কী কী?",
    answer:
      "An Islamic marriage (Nikah) requires: 1) Mutual consent with clear proposal (Ijab) and acceptance (Qabul); 2) Presence of two sane, adult, trustworthy witnesses; 3) Mahr (dower) as the exclusive financial right of the bride; 4) Consent of the guardian (Wali) according to the majority of scholars.",
    answerBn:
      "শরিয়তসম্মত বিয়ের মৌলিক শর্তাবলি: ১. বর ও কনের আন্তরিক সম্মতিতে স্পষ্ট প্রস্তাব (ইজাব) ও কবুল; ২. দুইজন প্রাপ্তবয়স্ক সৎ পুরুষ সাক্ষী (অথবা একজন পুরুষ ও দুইজন নারী সাক্ষী); ৩. দেনমোহর নির্ধারণ ও প্রদান (যা স্ত্রীর একচ্ছত্র অধিকার); ৪. অভিভাবকের সম্মতি ও ওলিমার আয়োজন।",
    reference: "Surah An-Nisa 4:4 · Sunan Ibn Majah 1879",
    referenceBn: "সূরা আন-নিসা ৪:৪ · সুনানে ইবনে মাজাহ ১৮৭৯",
  },
  {
    id: 22,
    category: "Marriage & Family",
    categoryBn: "পরিবার ও বিবাহ",
    question:
      "What is the ruling on Mahr (dower) and can a husband waive it without consent?",
    questionBn:
      "দেনমোহরের বিধান কী এবং স্বামী কি জোরপূর্বক দেনমোহর মাফ করাতে পারে?",
    answer:
      "Mahr is an obligatory divine right of the wife explicitly mandated in the Quran (Surah An-Nisa 4:4). The husband cannot reduce, waive, or pressure his wife to give up her Mahr. It remains a debt upon him until fully paid.",
    answerBn:
      "দেনমোহর স্ত্রীর একচ্ছত্র পবিত্র আর্থিক অধিকার (সূরা আন-নিসা ৪:৪)। কোনো স্বামী স্ত্রীকে দেনমোহর মাফ করার জন্য মানসিক চাপ দিতে পারবে না; পরিশোধ না করা পর্যন্ত এটি স্বামীর জিম্মায় ঋণ হিসেবে থাকবে।",
    reference: "Surah An-Nisa 4:4 · Sahih al-Bukhari 5087",
    referenceBn: "সূরা আন-নিসা ৪:৪ · সহিহ বুখারি ৫০৮৭",
  },
  {
    id: 23,
    category: "Marriage & Family",
    categoryBn: "পরিবার ও বিবাহ",
    question:
      "What are the rights and duties of parents and keeping kinship ties (Silat ar-Rahim)?",
    questionBn: "পিতা-মাতার হক ও আত্মীয়তার সম্পর্ক বজায় রাখার বিধান কী?",
    answer:
      "Kindness to parents is second only to worship of Allah in the Quran (17:23). Severing kinship ties is severely warned against by Prophet Muhammad ﷺ: 'The one who severs family ties will not enter Paradise' (Sahih al-Bukhari 5984).",
    answerBn:
      "কুরআনে আল্লাহর ইবাদতের পরেই পিতা-মাতার সাথে সদ্ব্যবহারের নির্দেশ দেওয়া হয়েছে (১৭:২৩)। রাসুলুল্লাহ ﷺ বলেছেন: 'আত্মীয়তার সম্পর্ক ছিন্নকারী জান্নাতে প্রবেশ করবে না' (সহিহ বুখারি ৫৯৮৪)।",
    reference: "Surah Al-Isra 17:23 · Sahih al-Bukhari 5984",
    referenceBn: "সূরা আল-ইসরা ১৭:২৩ · সহিহ বুখারি ৫৯৮৪",
  },
  {
    id: 24,
    category: "Marriage & Family",
    categoryBn: "পরিবার ও বিবাহ",
    question:
      "What are the reciprocal rights and responsibilities of husband and wife in Islam?",
    questionBn: "ইসলামে স্বামী-স্ত্রীর পারস্পরিক দায়িত্ব ও অধিকার কী?",
    answer:
      "The husband is responsible for providing food, clothing, shelter, kind treatment, and spiritual leadership. The wife manages the domestic tranquility, honors his trust, and reciprocates with mutual respect, love, and consultation.",
    answerBn:
      "স্বামীর দায়িত্ব হলো স্ত্রীর ভরণপোষণ, বাসস্থান, নিরাপত্তা ও সম্মানজনক জীবন নিশ্চিত করা। স্ত্রীর দায়িত্ব হলো পারিবারিক মর্যাদা রক্ষা করা, স্বামীকে সহযোগিতা করা এবং পারস্পরিক পরামর্শ ও শ্রদ্ধার সাথে সংসার পরিচালনা করা।",
    reference: "Surah Al-Baqarah 2:228 · Sunan Abi Dawud 2144",
    referenceBn: "সূরা আল-বাকারা ২:২২৮ · সুনানে আবু দাউদ ২১৪৪",
  },
  {
    id: 25,
    category: "Marriage & Family",
    categoryBn: "পরিবার ও বিবাহ",
    question:
      "What is the Islamic guideline on Talaq (divorce) and reconciliation?",
    questionBn: "তালাক ও পারিবারিক সমঝোতার বিষয়ে ইসলামিক নির্দেশনা কী?",
    answer:
      "Divorce is the most disliked of permissible actions. Islam outlines steps before divorce: constructive dialogue, counseling by arbiters from both families, observing the Iddah period, and amicable separation without harm or denying rights.",
    answerBn:
      "ইসলামে তালাক হলো বৈধ কাজের মধ্যে সবচেয়ে অপ্রিয়। যেকোনো বিরোধে প্রথমে উভয় পরিবারের মাধ্যমে সমঝোতার চেষ্টা করা, ইদ্দতের বিধান মেনে চলা এবং তিক্ততা পরিহার করে সম্মানজনক ফয়সালা করার নির্দেশ দেওয়া হয়েছে।",
    reference: "Surah An-Nisa 4:35 · Sunan Abi Dawud 2178",
    referenceBn: "সূরা আন-নিসা ৪:৩৫ · সুনানে আবু দাউদ ২১৭৮",
  },

  // --- 6. HALAL & HARAM (5 Questions) ---
  {
    id: 26,
    category: "Halal & Haram",
    categoryBn: "হালাল ও হারাম",
    question: "How can I check whether a food ingredient is halal?",
    questionBn: "কোনো খাবার বা খাদ্যোপাদান হালাল কি না তা কীভাবে যাচাই করবেন?",
    answer:
      "Check the ingredient source (avoid porcine derivatives, non-dhabihah animal fats, and intoxicants), verify credible Halal certification from recognized Islamic bodies, and exercise caution with doubtful substances.",
    answerBn:
      "খাদ্যোপাদানের উৎস যাচাই করুন (শূকরের উপাদান, অপবিত্র প্রাণীর চর্বি ও অ্যালকোহল বর্জনীয়), বিশ্বস্ত ইসলামিক সংস্থার হালাল সার্টিফিকেট দেখুন এবং সন্দেহযুক্ত উপাদান থেকে বিরত থাকুন।",
    reference: "Jami' at-Tirmidhi 2518 · Sahih Muslim 1599",
    referenceBn: "জামে তিরমিজি ২৫১৮ · সহিহ মুসলিম ১৫৯৯",
  },
  {
    id: 27,
    category: "Halal & Haram",
    categoryBn: "হালাল ও হারাম",
    question: "What is the severity of consuming interest (Riba) in Islam?",
    questionBn: "সুদ (রিবা) গ্রহণ ও প্রদানের মারাত্মক ক্ষতি ও বিধান কী?",
    answer:
      "Interest (Riba) in all forms is strictly prohibited (Haram) by the Quran and authentic Sunnah. Allah declares war against those who persist in taking interest (Surah Al-Baqarah 2:278-279). Muslims are directed to engage in ethical trade, partnerships, and interest-free finance.",
    answerBn:
      "সুদ (রিবা) গ্রহণ বা প্রদান করা ইসলামে স্পষ্টভাবে হারাম ও কবিরা গুনাহ। পবিত্র কুরআনে সুদের বিরুদ্ধে যুদ্ধ ঘোষণা করা হয়েছে (সূরা বাকারা ২:২৭৮-২৭৯)। মুসলমানদেরকে সুদমুক্ত সততাভিত্তিক ব্যবসা ও হালাল জীবিকা অর্জনের নির্দেশ দেওয়া হয়েছে।",
    reference: "Surah Al-Baqarah 2:275-279 · Sahih Muslim 1598",
    referenceBn: "সূরা আল-বাকারা ২:২৭৫-২৭৯ · সহিহ মুসলিম ১৫৯৮",
  },
  {
    id: 28,
    category: "Halal & Haram",
    categoryBn: "হালাল ও হারাম",
    question:
      "What are the Islamic ethics of digital business, freelancing, and ecommerce?",
    questionBn:
      "অনলাইন ব্যবসা, ফ্রিল্যান্সিং ও ই-কমার্সে হালাল উপার্জনের শর্তাবলি কী?",
    answer:
      "Digital earnings are halal provided: 1) The product/service is permissible (no gambling, adult content, fraudulent promotion); 2) Specifications and deliverable terms are transparent; 3) Contracts are free from deceit and ambiguity (Gharar).",
    answerBn:
      "অনলাইন উপার্জন হালাল হওয়ার মূল শর্ত: ১. কাজের বিষয়বস্তু শরিয়তসম্মত হতে হবে (জুয়া, অনৈতিক বা প্রতারণামূলক কাজ নয়); ২. কাজের মান ও পারিশ্রমিক স্পষ্ট হতে হবে; ৩. চুক্তিতে কোনো ধোঁকা বা ফাঁকি থাকা যাবে না।",
    reference: "Sahih al-Bukhari 2079 · Sunan Abi Dawud 3499",
    referenceBn: "সহিহ বুখারি ২০৭৯ · সুনানে আবু দাউদ ৩৪৯৯",
  },
  {
    id: 29,
    category: "Halal & Haram",
    categoryBn: "হালাল ও হারাম",
    question:
      "What is the ruling on animal gelatin, food enzymes, and imported meat?",
    questionBn: "পশুর জেলাটিন, খাদ্য এনজাইম ও আমদানিকৃত মাংসের বিধান কী?",
    answer:
      "Gelatin derived from pigs or unslaughtered animals is prohibited. Plant-based (agar-agar) or bovine gelatin with verified Halal Dhabihah certification is permissible. Unverified imported meat from non-Muslim countries requires authentication.",
    answerBn:
      "শূকর বা শরিয়তসম্মতভাবে জবাই না করা পশুর জেলাটিন হারাম। উদ্ভিজ্জ বা হালালভাবে জবাইকৃত পশুর জেলাটিন খাওয়া হালাল। সন্দেহযুক্ত মাংসের ক্ষেত্রে নির্ভরযোগ্য হালাল সনদ নিশ্চিত করা আবশ্যক।",
    reference: "Surah Al-Ma'idah 5:3 · Islamic Fiqh Academy",
    referenceBn: "সূরা আল-মায়িদা ৫:৩ · ইসলামিক ফিকহ একাডেমি",
  },
  {
    id: 30,
    category: "Halal & Haram",
    categoryBn: "হালাল ও হারাম",
    question:
      "What are the core Islamic rules on inheritance distribution (Miras)?",
    questionBn: "উত্তরাধিকার সম্পত্তি (মিরাস) বণ্টনের মৌলিক ইসলামিক নিয়ম কী?",
    answer:
      "Inheritance shares are fixed directly by Allah in the Quran (Surah An-Nisa 4:11-14). Before distribution, funeral expenses and verified debts of the deceased must be settled, and valid bequests (Wasiyyah) up to 1/3 to non-heirs fulfilled.",
    answerBn:
      "মিরাসের অংশ স্বয়ং আল্লাহ কুরআনুল কারিমে নির্ধারণ করে দিয়েছেন (সূরা আন-নিসা ৪:১১-১৪)। সম্পত্তি বণ্টনের পূর্বে মৃতের কাফন-দাফন খরচ ও দেনা পরিশোধ করতে হবে এবং অ-ওয়ারিশদের জন্য সর্বোচ্চ এক-তৃতীয়াংশ অসিয়ত কার্যকর করতে হবে।",
    reference: "Surah An-Nisa 4:11-14 · Sahih al-Bukhari 6732",
    referenceBn: "সূরা আন-নিসা ৪:১১-১৪ · সহিহ বুখারি ৬৭৩২",
  },
];

export function MasalaWorkspace({
  query = "",
  language = "en",
}: {
  query?: string;
  language?: string;
}) {
  const isBn = language.toLowerCase().replace("_", "-").startsWith("bn");

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [search, setSearch] = useState<string>("");
  const [expandedQA, setExpandedQA] = useState<number | null>(1);

  // Question submission modal state
  const [showAskModal, setShowAskModal] = useState<boolean>(false);
  const [askSubmitted, setAskSubmitted] = useState<boolean>(false);
  const [askForm, setAskForm] = useState({
    name: "",
    email: "",
    category: "Prayer",
    question: "",
  });

  // 6 Core Topic Categories
  const filterCategories = useMemo(() => {
    return [
      { name: "Prayer", nameBn: "নামাজ", icon: Landmark },
      { name: "Fasting", nameBn: "রোজা", icon: MoonStar },
      { name: "Zakat", nameBn: "যাকাত", icon: HandHeart },
      { name: "Hajj & Umrah", nameBn: "হজ ও ওমরাহ", icon: Building2 },
      {
        name: "Marriage & Family",
        nameBn: "পরিবার ও বিবাহ",
        icon: HeartHandshake,
      },
      { name: "Halal & Haram", nameBn: "হালাল ও হারাম", icon: Scale },
    ];
  }, []);

  // Filtered Q&A Questions based on search & category
  const filteredQA = useMemo(() => {
    const term = (search || query).trim().toLowerCase();
    return MASALA_QA_DATA.filter((item) => {
      const matchesCat =
        selectedCategory === "All" ||
        item.category.toLowerCase() === selectedCategory.toLowerCase() ||
        item.categoryBn.toLowerCase() === selectedCategory.toLowerCase();

      const matchesSearch =
        !term ||
        `${item.question} ${item.questionBn} ${item.answer} ${item.answerBn} ${item.category} ${item.categoryBn}`
          .toLowerCase()
          .includes(term);

      return matchesCat && matchesSearch;
    });
  }, [search, query, selectedCategory]);

  // Handle Question Submission
  const handleAskSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      !askForm.name.trim() ||
      !askForm.email.trim() ||
      !askForm.question.trim()
    )
      return;

    // Save to localStorage so questions are never lost
    try {
      const saved = JSON.parse(
        localStorage.getItem("deenislam_user_questions") || "[]",
      );
      saved.push({ ...askForm, timestamp: new Date().toISOString() });
      localStorage.setItem("deenislam_user_questions", JSON.stringify(saved));
    } catch {}

    // Post to backend if online
    fetch(`${API}/api/masala/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(askForm),
    }).catch(() => {});

    setAskSubmitted(true);
  };

  const resetAskForm = () => {
    setAskForm({ name: "", email: "", category: "Prayer", question: "" });
    setAskSubmitted(false);
    setShowAskModal(false);
  };

  const scrollToQuestions = () => {
    document
      .getElementById("questions")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className='masala-workspace'>
      {/* 1. HERO SECTION WITH EMBEDDED SEARCH */}
      <header className='masala-hero-banner'>
        <p lang='ar' dir='rtl' className='masala-bismillah'>
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </p>

        <h1 className='masala-hero-title'>
          {isBn ? "ইসলামিক মাসআলা ও সমাধান (Q&A)" : "Islamic Mas'ala (Q&A)"}
        </h1>

        <p className='masala-hero-desc'>
          {isBn
            ? "কুরআন ও বিশুদ্ধ সুন্নাহর আলোকে প্রাত্যহিক জীবনের প্রয়োজনীয় ইসলামিক প্রশ্নোত্তর ও সঠিক সমাধান।"
            : "Find Answers to Important Everyday Islamic Questions Based on the Qur'an and Sunnah"}
        </p>

        {/* EMBEDDED SEARCH FORM */}
        <form
          role='search'
          onSubmit={(e) => {
            e.preventDefault();
            scrollToQuestions();
          }}
          className='masala-hero-search'
        >
          <Search size={20} className='text-gray-400 shrink-0' />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isBn
                ? "মাসআলা বা বিষয় অনুসন্ধান করুন (যেমন: নামাজ, রোজা, যাকাত, হজ)..."
                : "Search for a Mas'ala (e.g. Prayer, Fasting, Zakat, Hajj, Marriage)..."
            }
            aria-label='Search Islamic questions'
            className='masala-hero-search-input'
          />
          {search && (
            <button
              type='button'
              onClick={() => setSearch("")}
              className='p-1 rounded-full text-gray-400 hover:text-gray-600'
              aria-label='Clear search'
            >
              <X size={16} />
            </button>
          )}
          <button type='submit' className='masala-hero-search-btn'>
            {isBn ? "অনুসন্ধান" : "Search"}
          </button>
        </form>

        {/* BADGES */}
        <div className='masala-hero-badges'>
          <span className='masala-hero-badge-item'>
            <BookOpen size={16} />
            <span>
              {isBn ? "বিষয়ভিত্তিক ফিকহ জ্ঞান" : "Topic-based Knowledge"}
            </span>
          </span>
          <span className='masala-hero-badge-item'>
            <ShieldCheck size={16} />
            <span>
              {isBn ? "কুরআন-হাদিসের বিশুদ্ধ দলিল" : "Source-aware Guidance"}
            </span>
          </span>
        </div>
      </header>

      {/* 2. BROWSE BY TOPICS (6 Cards) */}
      <section className='mb-8' aria-labelledby='browse-topics-title'>
        <div className='mb-5 flex items-center justify-between'>
          <h2
            id='browse-topics-title'
            className='flex items-center gap-2.5 font-serif text-xl font-bold text-gray-900 dark:text-emerald-100 md:text-2xl'
          >
            <Layers
              className='text-[#06513f] dark:text-emerald-400'
              size={22}
            />
            <span>{isBn ? "বিষয়ভিত্তিক ক্যাটাগরি" : "Browse by Topics"}</span>
          </h2>
          <span className='masala-topic-badge'>
            {filterCategories.length} {isBn ? "টি ক্যাটাগরি" : "Categories"}
          </span>
        </div>

        <div className='masala-topics-grid'>
          {filterCategories.map((item) => {
            const Icon = item.icon;
            const count = MASALA_QA_DATA.filter(
              (q) => q.category.toLowerCase() === item.name.toLowerCase(),
            ).length;
            const isSelected =
              selectedCategory.toLowerCase() === item.name.toLowerCase();

            return (
              <button
                key={item.name}
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedCategory(isSelected ? "All" : item.name);
                  scrollToQuestions();
                }}
                className={`masala-topic-btn ${isSelected ? "selected" : ""}`}
              >
                <div className='masala-topic-icon'>
                  <Icon size={24} />
                </div>

                <div className='masala-topic-meta'>
                  <h3>{isBn ? item.nameBn : item.name}</h3>
                  <p>{isBn ? "প্রশ্নোত্তর দেখুন" : "View Questions"}</p>
                </div>

                <span className='masala-topic-badge'>{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. QUESTIONS & ANSWERS ACCORDION */}
      <section
        id='questions'
        className='scroll-mt-6 pt-4'
        aria-labelledby='qa-section-heading'
      >
        <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
          <h2
            id='qa-section-heading'
            className='flex items-center gap-2.5 font-serif text-xl font-bold text-gray-900 dark:text-emerald-100 md:text-2xl'
          >
            <MessageCircleQuestion
              className='text-[#06513f] dark:text-emerald-400'
              size={24}
            />
            <span>
              {isBn
                ? "গুরুত্বপূর্ণ প্রশ্নোত্তর ও সমাধান"
                : "Important Questions & Answers"}
            </span>
          </h2>

          <button
            onClick={() => {
              setSelectedCategory("All");
              setSearch("");
            }}
            className='flex items-center gap-2 rounded-full bg-[#e6f4ec] px-4 py-2 text-xs font-bold text-[#06513f] transition hover:bg-[#d4efe0] dark:bg-[#1a4235] dark:text-emerald-300'
          >
            <span>{isBn ? "সব প্রশ্নোত্তর দেখুন" : "View All Q&A"}</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className='masala-qa-list'>
          {filteredQA.map((item) => {
            const isOpen = expandedQA === item.id;
            const displayQuestion = isBn ? item.questionBn : item.question;
            const displayAnswer = isBn ? item.answerBn : item.answer;
            const displayCategory = isBn ? item.categoryBn : item.category;
            const displayRef = isBn
              ? item.referenceBn || item.reference
              : item.reference;

            return (
              <article
                key={item.id}
                className={`masala-qa-article ${isOpen ? "open" : ""}`}
              >
                <button
                  aria-expanded={isOpen}
                  onClick={() => setExpandedQA(isOpen ? null : item.id)}
                  className='masala-qa-trigger'
                >
                  <span className='masala-qa-cat-pill'>{displayCategory}</span>
                  <h3 className='masala-qa-question'>{displayQuestion}</h3>
                  <div className='masala-qa-chevron'>
                    <ChevronDown size={16} />
                  </div>
                </button>

                {isOpen && (
                  <div className='masala-qa-panel'>
                    <p className='masala-qa-answer'>{displayAnswer}</p>

                    {displayRef && (
                      <div className='masala-qa-reference-pill'>
                        <CheckCircle2 size={16} />
                        <span>
                          {isBn ? "দলিল ও সূত্র: " : "Verified Reference: "}
                        </span>
                        <span>{displayRef}</span>
                      </div>
                    )}

                    <div className='masala-qa-disclaimer'>
                      <Info
                        size={16}
                        className='shrink-0 text-[#06513f] dark:text-emerald-400 mt-0.5'
                      />
                      <span>
                        {isBn
                          ? "শৈক্ষিক সারসংক্ষেপ মাত্র। আপনার বিশেষ পরিস্থিতির জন্য বিজ্ঞ মুফতি বা স্থানীয় আলেমদের সরাসরি পরামর্শ গ্রহণ করুন।"
                          : "Educational summary only. Consult reliable fiqh sources and a qualified scholar for a specific personal ruling."}
                      </span>
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {filteredQA.length === 0 && (
            <div className='masala-empty-state'>
              <HelpCircle
                size={44}
                style={{ color: "#167958", marginBottom: 12 }}
              />
              <h3>{isBn ? "কোনো প্রশ্ন পাওয়া যায়নি" : "No questions found"}</h3>
              <p>
                {isBn
                  ? "আপনার অনুসন্ধানের সাথে মিলে এমন কোনো প্রশ্নোত্তর খুঁজে পাওয়া যায়নি।"
                  : "No questions matched your search. Try different keywords or reset filter."}
              </p>
              <button
                type='button'
                className='masala-reset-btn'
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("All");
                }}
              >
                {isBn ? "সব ফিল্টার রিসেট করুন" : "Reset Filters"}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 4. DO YOU HAVE AN ISLAMIC QUESTION? CALLOUT BANNER */}
      <section className='masala-ask-callout'>
        <div className='masala-ask-icon-wrap'>
          <BookOpen size={28} />
        </div>

        <h2>
          {isBn
            ? "আপনার কি কোনো ইসলামিক প্রশ্ন আছে?"
            : "Do You Have an Islamic Question?"}
        </h2>

        <p>
          {isBn
            ? "মাসআলা বা ফিকহি বিষয়ে আপনার প্রশ্নটি পাঠান, পর্যালোচনার পর বিজ্ঞ আলেমদের মাধ্যমে সমাধান তুলে ধরা হবে।"
            : "Send your question about an Islamic Mas'ala for review by a qualified scholar."}
        </p>

        <button
          onClick={() => {
            setShowAskModal(true);
            setAskSubmitted(false);
          }}
          className='masala-ask-btn'
        >
          <span>{isBn ? "প্রশ্ন জিজ্ঞাসা করুন" : "Ask a Question"}</span>
          <ArrowRight size={18} />
        </button>
      </section>

      {/* 5. ASK A QUESTION MODAL DIALOG */}
      {showAskModal && (
        <div
          className='masala-modal-backdrop'
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) resetAskForm();
          }}
        >
          <div
            role='dialog'
            aria-modal='true'
            aria-labelledby='masala-modal-title'
            className='masala-modal-card'
          >
            <div className='masala-modal-head'>
              <h2 id='masala-modal-title'>
                <Sparkles
                  size={20}
                  className='text-[#06513f] dark:text-emerald-400'
                />
                <span>{isBn ? "প্রশ্ন জিজ্ঞাসা করুন" : "Ask a Question"}</span>
              </h2>

              <button
                aria-label='Close'
                onClick={resetAskForm}
                className='masala-modal-close'
              >
                <X size={20} />
              </button>
            </div>

            {askSubmitted ? (
              <div style={{ textAlign: "center", padding: "16px 0" }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    background: "#e6f4ec",
                    color: "#06513f",
                    display: "grid",
                    placeItems: "center",
                    margin: "0 auto 16px",
                  }}
                >
                  <CheckCircle2 size={32} />
                </div>
                <h3
                  style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 800 }}
                >
                  {isBn
                    ? "আপনার প্রশ্নটি গ্রহণ করা হয়েছে!"
                    : "Question Received!"}
                </h3>
                <p
                  style={{
                    fontSize: 14.5,
                    color: "var(--muted)",
                    lineHeight: 1.6,
                  }}
                >
                  {isBn
                    ? `ধন্যবাদ, ${askForm.name}! "${askForm.category}" বিষয়ে আপনার প্রশ্নটি জমা রাখা হয়েছে। বিজ্ঞ আলেমদের যাচাইয়ের পর সমাধান প্রস্তুত করা হবে।`
                    : `Thank you, ${askForm.name}! Your question under "${askForm.category}" has been noted for scholar review.`}
                </p>

                <div
                  style={{
                    background: "rgba(0,0,0,0.03)",
                    padding: 14,
                    borderRadius: 12,
                    margin: "18px 0",
                    textAlign: "left",
                    fontSize: 13,
                  }}
                >
                  <p style={{ margin: "0 0 4px" }}>
                    <strong>{isBn ? "ক্যাটাগরি: " : "Category: "}</strong>
                    {askForm.category}
                  </p>
                  <p style={{ margin: 0 }}>
                    <strong>{isBn ? "প্রশ্ন: " : "Question: "}</strong>
                    {askForm.question}
                  </p>
                </div>

                <button onClick={resetAskForm} className='masala-form-submit'>
                  {isBn ? "সম্পন্ন" : "Done"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleAskSubmit}>
                <div className='masala-form-group'>
                  <label>{isBn ? "আপনার নাম" : "Your Name"}</label>
                  <input
                    required
                    maxLength={100}
                    value={askForm.name}
                    onChange={(e) =>
                      setAskForm({ ...askForm, name: e.target.value })
                    }
                    placeholder={
                      isBn ? "যেমন: আব্দুল্লাহ" : "e.g. Abdullah Rahman"
                    }
                  />
                </div>

                <div className='masala-form-group'>
                  <label>{isBn ? "ইমেইল এড্রেস" : "Email Address"}</label>
                  <input
                    required
                    type='email'
                    value={askForm.email}
                    onChange={(e) =>
                      setAskForm({ ...askForm, email: e.target.value })
                    }
                    placeholder={isBn ? "আপনার ইমেইল..." : "name@example.com"}
                  />
                </div>

                <div className='masala-form-group'>
                  <label>{isBn ? "ক্যাটাগরি নির্বাচন করুন" : "Category"}</label>
                  <select
                    value={askForm.category}
                    onChange={(e) =>
                      setAskForm({ ...askForm, category: e.target.value })
                    }
                  >
                    {filterCategories.map((item) => (
                      <option key={item.name} value={item.name}>
                        {isBn ? `${item.nameBn} (${item.name})` : item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className='masala-form-group'>
                  <label>
                    {isBn ? "আপনার প্রশ্নটি লিখুন" : "Your Question"}
                  </label>
                  <textarea
                    required
                    minLength={10}
                    maxLength={3000}
                    rows={4}
                    value={askForm.question}
                    onChange={(e) =>
                      setAskForm({ ...askForm, question: e.target.value })
                    }
                    placeholder={
                      isBn
                        ? "আপনার প্রশ্নটি বিশদভাবে লিখুন..."
                        : "Write your Islamic question clearly with any relevant context..."
                    }
                  />
                </div>

                <p
                  style={{
                    fontSize: 12,
                    color: "var(--muted)",
                    margin: "0 0 16px",
                  }}
                >
                  {isBn
                    ? "বিজ্ঞ আলেমদের মাধ্যমে ফিকহি যাচাইয়ের পর উত্তর প্রস্তুত করা হয়।"
                    : "Questions are reviewed according to the Holy Quran and authentic Sunnah."}
                </p>

                <button type='submit' className='masala-form-submit'>
                  <Send size={16} />
                  <span>{isBn ? "প্রশ্ন জমা দিন" : "Submit Question"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
