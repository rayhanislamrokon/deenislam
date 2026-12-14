export type PageSeo = {
  title: string;
  description: string;
  keywords: string[];
  socialImage?: { url: string; width: number; height: number; alt: string };
};

export const SITE_URL = "https://deenislam.app";

export const NON_INDEXABLE_SLUGS = new Set([
  "profile",
  "settings",
  "bookmarks",
  "downloads",
  "notifications",
]);

export const INDEXABLE_SLUGS = new Set([
  "home",
  "quran",
  "hadith",
  "islamic-books",
  "prayer-times",
  "qibla-direction",
  "islamic-ai",
  "daily-prayer",
  "masala",
  "islamic-questions",
  "nearby-mosques",
  "ramadan",
  "islamic-calendar",
  "knowledge",
  "community",
  "deen-islam-team",
  "blogs",
  "tafsir",
  "zakat",
  "islamic-lifestyle",
  "prophets",
  "sahaba",
  "islamic-history",
  "tasbih",
  "duas-and-amol",
  "about-us",
  "features",
  "scholars",
  "help-center",
  "contact",
  "privacy-policy",
  "terms-and-conditions",
]);

// Every top-level route the web application can render. Keeping this list
// explicit prevents a misspelled URL from silently rendering the homepage.
export const VALID_FEATURE_SLUGS = new Set([
  ...INDEXABLE_SLUGS,
  ...NON_INDEXABLE_SLUGS,
  "billing-history",
]);

const common = ["Deen Islam", "Islamic Knowledge", "Muslim Guide"];

const pageSeo: Record<string, PageSeo> = {
  home: {
    title: "Deen Islam | Quran, Hadith, Prayer Times & Islamic App",
    description:
      "Explore Deen Islam, your Islamic lifestyle platform for the Holy Quran, authentic Hadith, Tafsir, Duas, prayer times, Qibla, Islamic books and daily worship.",
    keywords: [
      "Deen Islam",
      "Deen Islam App",
      "Deen Islam Official Website",
      "Deen Islam Quran",
      "Deen Islam Hadith",
      "Deen Islam Prayer Times",
      "Deen Islam Islamic App",
      "Deen Islam Bangla",
      "দ্বীন ইসলাম",
      "দীন ইসলাম",
      "আল কুরআন",
      "বাংলা কুরআন",
      "সহিহ হাদিস",
      "নামাজের সময়সূচি",
      "Al Quran Online",
      "Quran Bangla",
      "Authentic Hadith",
      "Islamic Books",
      "Daily Dua",
      "Prayer Times",
      "Qibla Direction",
      "Tafsir",
      "Zakat Calculator",
      "Islamic Calendar",
    ],
  },

  quran: {
    title: "Al Quran Online - Read & Listen Quran | Deen Islam",
    description:
      "Read and listen to the Holy Quran online with Surah, Juz, Sajdah, Arabic text and Quran translations on Deen Islam.",
    keywords: [
      "Al Quran Online",
      "Holy Quran",
      "Quran Bangla",
      "Quran English",
      "Read Quran",
      "Listen Quran",
      ...common,
    ],
  },
  hadith: {
    title: "Authentic Hadith - Bukhari, Muslim & More | Deen Islam",
    description:
      "Explore authentic Hadith collections including Sahih Bukhari, Sahih Muslim and daily Hadith with references.",
    keywords: [
      "Authentic Hadith",
      "Sahih Bukhari",
      "Sahih Muslim",
      "Hadith Bangla",
      "Hadith of the Day",
      ...common,
    ],
  },
  "islamic-books": {
    title: "Islamic Books Online - Read & Learn | Deen Islam",
    description:
      "Read Islamic books online about Quran, Hadith, Fiqh, Aqidah, Seerah, Islamic history and Muslim life.",
    keywords: [
      "Islamic Books",
      "Islamic Books Online",
      "Fiqh Books",
      "Aqidah",
      "Seerah",
      "Islamic History",
      ...common,
    ],
  },
  "islamic-questions": {
    title: "Islamic Questions & Answers | Deen Islam",
    description: "Ask an Islamic question privately or read published questions and answers on Deen Islam.",
    keywords: ["Islamic questions", "Islamic answers", ...common],
  },
  masala: {
    title: "Islamic Masala & Fiqh Answers | Deen Islam",
    description:
      "Find clear Islamic Masala, daily rulings and Fiqh guidance for worship and everyday Muslim life.",
    keywords: [
      "Islamic Masala",
      "Fiqh",
      "Islamic Rulings",
      "Islamic Questions",
      "Halal Haram",
      ...common,
    ],
  },
  "prayer-times": {
    title: "Namaz Time & Daily Prayer Times | Deen Islam",
    description:
      "Check accurate daily Namaz times for Fajr, Dhuhr, Asr, Maghrib and Isha based on your location.",
    keywords: [
      "Namaz Time",
      "Prayer Times",
      "Salah Time",
      "Fajr Time",
      "Maghrib Time",
      "Bangladesh Prayer Times",
      ...common,
    ],
  },
  "qibla-direction": {
    title: "Qibla Direction Finder & Compass | Deen Islam",
    description:
      "Find the accurate Qibla direction from your current location with the Deen Islam Qibla finder.",
    keywords: [
      "Qibla Direction",
      "Qibla Finder",
      "Qibla Compass",
      "Kaaba Direction",
      ...common,
    ],
  },
  "nearby-mosques": {
    title: "Nearby Mosques - Find a Mosque Near You | Deen Islam",
    description:
      "Discover nearby mosques and prayer locations around your current location with Deen Islam.",
    keywords: [
      "Nearby Mosques",
      "Mosque Near Me",
      "Masjid Near Me",
      "Prayer Location",
      ...common,
    ],
  },
  "islamic-ai": {
    title: "Islamic AI - Ask Islamic Questions | Deen Islam",
    description:
      "Ask Islamic questions and receive helpful answers based on trusted Quran, Hadith and Islamic sources.",
    keywords: [
      "Islamic AI",
      "Ask Islamic Questions",
      "Quran AI",
      "Islamic Assistant",
      ...common,
    ],
  },
  "daily-tasks": {
    title: "Daily Islamic Tasks & Habit Tracker | Deen Islam",
    description:
      "Build better Islamic habits with daily prayer, Quran, Dua, Zikr and good-deed tasks.",
    keywords: [
      "Daily Islamic Tasks",
      "Muslim Habit Tracker",
      "Daily Zikr",
      "Quran Reading",
      "Islamic Habits",
      ...common,
    ],
  },
  ramadan: {
    title: "Ramadan 2027 - Sehri, Iftar & Ramadan Guide | Deen Islam",
    description:
      "Explore Ramadan 2027 Sehri and Iftar times, fasting guidance, duas and daily Ramadan resources.",
    keywords: [
      "Ramadan 2027",
      "Sehri Time",
      "Iftar Time",
      "Ramadan Calendar",
      "Fasting Dua",
      ...common,
    ],
  },
  "islamic-calendar": {
    title: "Islamic Calendar & Hijri Dates | Deen Islam",
    description:
      "View today’s Hijri date, Islamic calendar, important Islamic events and observances.",
    keywords: [
      "Islamic Calendar",
      "Hijri Calendar",
      "Hijri Date",
      "Islamic Events",
      ...common,
    ],
  },
  knowledge: {
    title: "Islamic Knowledge & Learning | Deen Islam",
    description:
      "Learn Quran, Hadith, Aqidah, Fiqh, Seerah, Islamic history and essential knowledge for Muslims.",
    keywords: [
      "Islamic Knowledge",
      "Learn Islam",
      "Islamic Education",
      "Quran and Hadith",
      ...common,
    ],
  },
  "deen-islam-team": {
    title: "Meet the Deen Islam Team | Founder & Contributors",
    description: "Meet Rayhan Islam Rokon and the team behind Deen Islam. Learn how we build Islamic learning and worship tools, and find out how to volunteer.",
    keywords: ["Deen Islam Team", "Rayhan Islam Rokon", "Deen Islam founder", "Deen Islam volunteers", "Islamic learning platform"],
    socialImage: {
      url: "/images/daily-prayer-grand-mosque-hero-v3.png",
      width: 1983,
      height: 793,
      alt: "Mosque and gardens featured on the Deen Islam Team page",
    },
  },
  community: {
    title: "Deen Islam Muslim Community",
    description:
      "Connect with the Deen Islam community and grow through beneficial Islamic learning and reminders.",
    keywords: [
      "Muslim Community",
      "Islamic Community",
      "Deen Islam Community",
      ...common,
    ],
  },
  blogs: {
    title: "Islamic Blogs & Articles | Deen Islam",
    description:
      "Read insightful Islamic blogs, authentic reminders, and beneficial articles on faith, worship, character, and daily life with Deen Islam.",
    keywords: [
      "Islamic Blogs",
      "Deen Islam Blog",
      "Islamic Articles",
      "Islamic Reminders",
      "Muslim Lifestyle Blogs",
      ...common,
    ],
  },
  downloads: {
    title: "Islamic Downloads | Deen Islam",
    description:
      "Access your downloaded Quran, Hadith, Islamic books and resources for convenient offline reading.",
    keywords: [
      "Islamic Downloads",
      "Offline Quran",
      "Download Hadith",
      "Islamic Resources",
      ...common,
    ],
  },
  bookmarks: {
    title: "Saved Islamic Bookmarks | Deen Islam",
    description:
      "Access your saved Quran verses, Hadith, Duas and Islamic learning content in one place.",
    keywords: [
      "Quran Bookmarks",
      "Saved Hadith",
      "Saved Dua",
      "Islamic Bookmarks",
      ...common,
    ],
  },
  settings: {
    title: "Settings | Deen Islam",
    description:
      "Manage your Deen Islam language, Quran reciter, notifications, privacy and account preferences.",
    keywords: [
      "Deen Islam Settings",
      "Quran Reciter",
      "Islamic App Settings",
      ...common,
    ],
  },
  tafsir: {
    title: "Quran Tafsir Online - Quran Explanation | Deen Islam",
    description:
      "Read Quran Tafsir and explanations to understand the meanings, lessons and guidance of the Holy Quran.",
    keywords: [
      "Tafsir",
      "Quran Tafsir",
      "Tafsir Online",
      "Quran Explanation",
      ...common,
    ],
  },
  zakat: {
    title: "Zakat Calculator & Zakat Guide | Deen Islam",
    description:
      "Calculate your Zakat and learn the essential rules, eligibility and guidance for giving Zakat.",
    keywords: [
      "Zakat Calculator",
      "Calculate Zakat",
      "Zakat Rules",
      "Zakat Guide",
      ...common,
    ],
  },
  "islamic-lifestyle": {
    title: "Islamic Lifestyle Guidance | Deen Islam",
    description:
      "Discover practical Islamic lifestyle guidance for worship, character, family and everyday life.",
    keywords: [
      "Islamic Lifestyle",
      "Muslim Lifestyle",
      "Daily Islamic Life",
      ...common,
    ],
  },
  prophets: {
    title: "Stories of the Prophets in Islam | Deen Islam",
    description:
      "Read inspiring and authentic stories of the Prophets and learn timeless lessons from their lives.",
    keywords: [
      "Stories of Prophets",
      "Islamic Prophets",
      "Prophet Stories",
      "Quran Stories",
      ...common,
    ],
  },
  sahaba: {
    title: "Stories of the Sahaba | Deen Islam",
    description:
      "Learn about the noble Companions of Prophet Muhammad ﷺ, their lives, character and sacrifices.",
    keywords: [
      "Sahaba",
      "Companions of Prophet",
      "Sahaba Stories",
      "Islamic History",
      ...common,
    ],
  },
  "islamic-history": {
    title: "Islamic History - Events & Heritage | Deen Islam",
    description:
      "Explore important people, events, civilizations and lessons throughout Islamic history.",
    keywords: [
      "Islamic History",
      "Muslim History",
      "Islamic Heritage",
      "History of Islam",
      ...common,
    ],
  },
  tasbih: {
    title: "Digital Tasbih & Zikr Counter | Deen Islam",
    description:
      "Use the digital Tasbih counter for daily Zikr, Dhikr goals and remembrance of Allah.",
    keywords: [
      "Digital Tasbih",
      "Tasbih Counter",
      "Zikr Counter",
      "Daily Dhikr",
      ...common,
    ],
  },
  "duas-and-amol": {
    title: "Daily Dua, Azkar & Islamic Amol | Deen Islam",
    description:
      "Read daily Duas, Azkar and beneficial Islamic Amol for worship, protection and everyday life.",
    keywords: [
      "Daily Dua",
      "Dua and Azkar",
      "Islamic Amol",
      "Masnoon Dua",
      ...common,
    ],
  },
  "about-us": {
    title: "About Deen Islam - Islamic Learning Platform",
    description:
      "Learn about Deen Islam, our Islamic learning platform, purpose and commitment to useful Quran, Hadith and Muslim lifestyle resources.",
    keywords: ["About Deen Islam", "Islamic Platform", ...common],
  },
  features: {
    title: "Deen Islam Features | Quran, Hadith, Prayer & Islamic Tools",
    description:
      "Explore all powerful features of Deen Islam, including Holy Quran in 195+ languages, authentic Hadiths, accurate prayer times, 3D Qibla and Islamic AI.",
    keywords: ["Deen Islam Features", "Islamic App Features", ...common],
  },
  scholars: {
    title: "Islamic Scholars & Heritage | Deen Islam",
    description:
      "Learn about the great classical scholars of Islam, the four Imams of Fiqh, master Hadith collectors and their timeless contributions.",
    keywords: ["Islamic Scholars", "Classical Scholars", "Imams of Fiqh", ...common],
  },
  "help-center": {
    title: "Deen Islam Help Center",
    description:
      "Get help using Deen Islam features, accounts, Quran, Hadith, prayer tools and Islamic learning resources.",
    keywords: ["Deen Islam Help", "Deen Islam Support", ...common],
  },
  contact: {
    title: "Contact Deen Islam",
    description:
      "Contact the Deen Islam team for account assistance, technical support, feedback and general enquiries.",
    keywords: ["Contact Deen Islam", "Deen Islam Support", ...common],
  },
  "privacy-policy": {
    title: "Privacy Policy | Deen Islam",
    description:
      "Read how Deen Islam collects, uses, protects and manages information across its website and mobile application.",
    keywords: ["Deen Islam Privacy Policy", "Privacy", ...common],
  },
  "terms-and-conditions": {
    title: "Terms and Conditions | Deen Islam",
    description:
      "Read the terms and conditions that govern use of the Deen Islam website, mobile application and related services.",
    keywords: ["Deen Islam Terms", "Terms and Conditions", ...common],
  },
};

export function getSeoForSlug(slug?: string): PageSeo {
  return pageSeo[slug || "home"] || pageSeo.home;
}

export function slugFromPath(pathname: string): string {
  return pathname.split("/").filter(Boolean)[0] || "home";
}
