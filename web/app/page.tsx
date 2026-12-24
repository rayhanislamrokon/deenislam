"use client";
import { dailyProgressKey, readRecentReading, type ReadingEntry } from "./reading-progress";
import { homeLocaleFromPath, homeLocalePaths, type HomeLocale } from "./home-locales";
import { useEffect, useMemo, useState } from "react";
import { FeatureWorkspace } from "./components/FeatureWorkspace";
import { ContentStatusBadge, type ContentDates } from "./components/ContentStatusBadge";
import { DeenIcon } from "./components/DeenIcon";
import { SiteFooter } from "./components/SiteFooter";
import { HomepagePopup } from "./components/HomeEventPopup";
import { SupportingFoundations } from "./components/SupportingFoundations";
import { HOME_LANGUAGES } from "./data/homeLanguages";
import { getSeoForSlug, SITE_URL, slugFromPath } from "./seo";
const QURAN_TRANSLATION_LANGUAGES = new Set([
  "ab",
  "ace",
  "ach",
  "af",
  "alz",
  "am",
  "ar",
  "as",
  "awa",
  "ay",
  "az",
  "ba",
  "ban",
  "bbc",
  "be",
  "bem",
  "ber",
  "bew",
  "bg",
  "bm",
  "bn",
  "bs",
  "bts",
  "btx",
  "ce",
  "cs",
  "de",
  "dv",
  "en",
  "es",
  "eu",
  "fa",
  "fr",
  "gu",
  "ha",
  "he",
  "hi",
  "hu",
  "hy",
  "id",
  "it",
  "ja",
  "jv",
  "ka",
  "kk",
  "km",
  "ko",
  "ku",
  "ml",
  "mr",
  "ms",
  "my",
  "ne",
  "nl",
  "no",
  "om",
  "pa",
  "pl",
  "ps",
  "pt",
  "ro",
  "ru",
  "sd",
  "si",
  "so",
  "sq",
  "sv",
  "sw",
  "ta",
  "te",
  "tg",
  "th",
  "tl",
  "tr",
  "tt",
  "ug",
  "uk",
  "ur",
  "uz",
  "vi",
  "zh",
]);
import {
  loadWebTranslationPack,
  type WebTranslationTable,
} from "./services/webTranslation";
import { detectWebLocale } from "./services/localePreference";
import { shiftPrayerClock, usePrayerTimingOffsets } from "./services/prayerTimingSettings";
const WEB_API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002"
).replace(/\/$/, "");
type HomeEvent = ContentDates & {
  id: string;
  label: string;
  title: string;
  eventDate: string;
  imageUrl?: string;
  link?: string;
  order?: number;
};
const fallbackHomeEvents: HomeEvent[] = [
  {
    id: "fallback",
    label: "Upcoming Islamic Event",
    title: "Milad un Nabi",
    eventDate: "2026-10-08",
    imageUrl: "/images/milad-event-card.png",
  },
];
type DailyFeaturedCard = {
  arabic: string;
  translation: string;
  source: string;
  link: string;
  published: boolean;
  sourceType?: string;
  surahNumber?: number;
  ayahNumber?: number;
  hadithId?: string;
};
type DailyFeaturedContent = {
  ayah: DailyFeaturedCard;
  hadith: DailyFeaturedCard;
};

function dailyHadithHref({ link, hadithId }: DailyFeaturedCard) {
  if (/^\/hadith\/[a-z0-9-]+\/hadith-[a-z0-9._%-]+\/?$/i.test(link)) return link;
  const source = /^https:\/\/hadeethenc\.com\/(?:en|ar)\/browse\/hadith\/(\d+)$/.exec(link);
  if (source) return `/hadith/hadeethenc/hadith-${source[1]}`;
  const legacy = /^(?:source|existing)-([a-z]+)-([\w.:-]+)$/i.exec(hadithId || "");
  if (legacy) return `/hadith/${legacy[1]}/hadith-${encodeURIComponent(legacy[2])}`;
  return /^\/hadith\/[a-z0-9-]+\/?$/i.test(link) ? link : "/hadith";
}
type WebNotice = {
  id: string;
  title: string;
  body: string;
  fullBody?: string;
  createdAt: string;
  unread: boolean;
  imageUrl?: string;
  data?: {
    screen?: string;
    contentId?: string;
    surahNumber?: number;
    ayahNumber?: number;
  };
};
const dailyFeaturedDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  dateStyle: "short",
});

const fallbackDailyFeatured: DailyFeaturedContent = {
  ayah: {
    arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
    translation: "Indeed, with hardship comes ease.",
    source: "Surah Ash-Sharh (94:6)",
    surahNumber: 94,
    ayahNumber: 6,
    link: "/quran",
    published: true,
  },
  hadith: {
    arabic: "مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ",
    translation:
      "Whoever guides someone to goodness will have a reward like the one who does it.",
    source: "Sahih Muslim (1893)",
    link: "/hadith/hadeethenc/hadith-5354",
    published: true,
  },
};
const nav = [
  ["⌂", "Home"],
  ["▣", "Quran"],
  ["▤", "Hadith"],
  ["▥", "Islamic Books"],
  ["☾", "Masala"],
  ["?", "Islamic Questions"],
  ["◷", "Prayer Times"],
  ["◇", "Qibla Direction"],
  ["🕌", "Nearby Mosques"],
  ["✦", "Islamic AI"],
  ["✓", "Daily Prayer"],
  ["☽", "Ramadan"],
  ["▦", "Islamic Calendar"],
  ["♡", "Knowledge"],
  ["👥", "About Us"],
  ["✨", "Features"],
  ["🎓", "Scholars"],
  ["♧", "Community"],
  ["♧", "Deen Islam Team"],
  ["📰", "Blogs"],
  ["❓", "Help Center"],
  ["✉", "Contact"],
  ["🛡", "Privacy Policy"],
  ["📜", "Terms & Conditions"],
  ["⇩", "Downloads"],
  ["🔖", "Bookmarks"],
  ["⚙", "Settings"],
] as const;

const hiddenWebSidebarItems = new Set<string>([
  "Quran",
  "Hadith",
  "Islamic Books",
  "Masala",
  "Prayer Times",
  "Islamic AI",
  "Daily Prayer",
  "Download",
]);

const webSidebarNav = nav.filter(([, label]) => !hiddenWebSidebarItems.has(label));
const mobileNav = [
  { target: "Home", label: "Home", bn: "হোম" },
  { target: "Islamic Books", label: "Library", bn: "লাইব্রেরি" },
  { target: "Islamic AI", label: "AI", bn: "AI", featured: true },
  { target: "Masala", label: "Masala", bn: "মাসআলা" },
  { target: "Profile", label: "Profile", bn: "প্রোফাইল" },
] as const;
const features = [
  ["📖", "Quran", "Read & Listen"],
  ["▤", "Hadith", "Authentic Sayings"],
  ["▣", "Islamic Books", "Knowledge & Growth"],
  ["🤲", "Masala", "Daily Islamic Rulings"],
  ["▦", "Prayer Times", "Stay on Track"],
  ["◆", "Qibla Direction", "Find Qibla"],
  ["✿", "Islamic AI", "Ask & Learn"],
  ["☑", "Daily Prayer", "Build Good Habits"],
  ["📜", "Tafsir", "Quran Explanation"],
  ["◉", "Zakat", "Calculate & Learn"],
  ["☘", "Islamic Lifestyle", "Live With Deen"],
  ["★", "Prophets", "Stories & Lessons"],
  ["♧", "Sahaba", "Noble Companions"],
  ["▧", "Islamic History", "Explore Our Heritage"],
  ["◌", "Tasbih", "Digital Dhikr"],
  ["🤍", "Duas & Amol", "Daily Worship"],
] as const;
const prayerNames = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
type PrayerName = (typeof prayerNames)[number];
const fallbackPrayerTimes: Record<PrayerName, string> = {
  Fajr: "05:12",
  Dhuhr: "12:07",
  Asr: "15:45",
  Maghrib: "18:28",
  Isha: "19:52",
};
const cleanPrayerTime = (value: unknown) =>
  String(value || "").match(/^\d{1,2}:\d{2}/)?.[0] || "";
const prayerDate = (value: string, base: Date, addDay = 0) => {
  const [hour, minute] = value.split(":").map(Number),
    date = new Date(base);
  date.setDate(date.getDate() + addDay);
  date.setHours(hour || 0, minute || 0, 0, 0);
  return date;
};
const displayPrayerTime = (value: string) => {
  const [hour, minute] = value.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute || 0).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
};
const formatCountdown = (milliseconds: number) => {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000)),
    h = Math.floor(seconds / 3600),
    m = Math.floor((seconds % 3600) / 60),
    s = seconds % 60;
  return [h, m, s].map((value) => String(value).padStart(2, "0")).join(":");
};
const tasks = [
  ["prayers", "Five Daily Prayers", "Complete all prayers"],
  ["dua", "Today?s Dua", "Read today?s dua"],
  ["dhikr", "Today?s Zikr", "Complete zikr"],
  ["quran", "Quran Reading", "Read from Juz 1 ? 2"],
  ["question", "Today?s Question", "Answer the question"],
] as const;
const readingStarters: ReadingEntry[] = [
  { key: "quran", title: "Surah Al-Baqarah", href: "/quran/al-baqarah/surah-2", cover: "/images/library/sahih-bukhari.png", detail: "", percent: 0 },
  { key: "riyad-us-saliheen", title: "Riyad us-Saliheen", href: "/islamic-books/riyad-us-saliheen", cover: "/images/library/sahih-muslim.png", detail: "", percent: 0 },
  { key: "hadith-n", title: "40 Hadith Nawawi", href: "/hadith/forty-hadith-nawawi", cover: "/images/library/nawawi.png", detail: "", percent: 0 },
  { key: "al-adab-al-mufrad", title: "Al-Adab Al-Mufrad", href: "/islamic-books", cover: "/images/library/muwatta.png", detail: "", percent: 0 },
];
type DailyProgress = {
  prayers?: { status: string }[];
  tasks?: { type: string; status: string; target?: number; progress?: number; subtitle?: string }[];
};
const extraRoutes = [
  "Profile",
  "Notifications",
  "Billing History",
  "About Us",
  "Features",
  "Scholars",
  "Help Center",
  "Contact",
  "Privacy Policy",
  "Terms & Conditions",
];
const routeFeatures = Array.from(
  new Set([
    "Home",
    ...nav.map((item) => item[1]),
    ...features.map((item) => item[1]),
    ...extraRoutes,
  ]),
);
const featureSlug = (feature: string) =>
  feature === "Home"
    ? ""
    : feature
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
const featureFromPath = (pathname: string) => {
  const slug = pathname.split("/").filter(Boolean)[0] || "";
  return (
    routeFeatures.find((feature) => featureSlug(feature) === slug) || "Home"
  );
};
const applyClientSeo = (pathname: string) => {
  const slug = slugFromPath(pathname);
  const seo = getSeoForSlug(slug);
  const canonical = slug === "home" ? `${SITE_URL}/` : `${SITE_URL}/${slug}`;
  const image = seo.socialImage ?? { url: "/images/deen-islam-social.png", width: 1200, height: 630, alt: seo.title };
  const setMeta = (selector: string, attribute: string, value: string) => {
    const element = document.querySelector<HTMLMetaElement>(selector);
    if (element) element.setAttribute(attribute, value);
  };

  document.title = seo.title;
  setMeta('meta[name="description"]', "content", seo.description);
  setMeta('meta[name="keywords"]', "content", seo.keywords.join(", "));
  setMeta('meta[property="og:title"]', "content", seo.title);
  setMeta('meta[property="og:description"]', "content", seo.description);
  setMeta('meta[property="og:url"]', "content", canonical);
  setMeta('meta[property="og:image"]', "content", new URL(image.url, SITE_URL).href);
  setMeta('meta[property="og:image:width"]', "content", String(image.width));
  setMeta('meta[property="og:image:height"]', "content", String(image.height));
  setMeta('meta[property="og:image:alt"]', "content", image.alt);
  setMeta('meta[name="twitter:title"]', "content", seo.title);
  setMeta('meta[name="twitter:description"]', "content", seo.description);
  setMeta('meta[name="twitter:image"]', "content", new URL(image.url, SITE_URL).href);
  setMeta('meta[name="twitter:image:alt"]', "content", image.alt);
  const canonicalLink = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );
  if (canonicalLink) canonicalLink.href = canonical;
};
type AppLanguage = string;
const bnCopy: Record<string, string> = {
  Home: "হোম",
  Quran: "কুরআন",
  Hadith: "হাদিস",
  "Islamic Books": "ইসলামিক বই",
  "Dua & Azkar": "দোয়া ও আজকার",
  "Prayer Times": "নামাজের সময়",
  "Qibla Direction": "কিবলার দিক",
  "Islamic AI": "ইসলামিক এআই",
  "Daily Prayer": "দৈনিক ইবাদত",
  Ramadan: "রমজান",
  "Islamic Calendar": "ইসলামিক ক্যালেন্ডার",
  Knowledge: "জ্ঞান",
  "About Us": "আমাদের সম্পর্কে",
  Features: "ফিচারসমূহ",
  Scholars: "ইসলামিক আলেমগণ",
  Community: "কমিউনিটি",
  "Deen Islam Team": "দ্বীন ইসলাম টিম",
  Blogs: "ব্লগ",
  "Help Center": "হেল্প সেন্টার",
  "Islamic Questions": "ইসলামিক প্রশ্নোত্তর",
  Contact: "যোগাযোগ",
  "Privacy Policy": "গোপনীয়তা নীতি",
  "Terms & Conditions": "শর্তাবলী",
  Downloads: "ডাউনলোড",
  Bookmarks: "বুকমার্ক",
  Settings: "সেটিংস",
  "Nearby Mosques": "কাছের মসজিদ",
  "Read & Listen": "পড়ুন ও শুনুন",
  "Authentic Sayings": "বিশুদ্ধ বাণী",
  "Knowledge & Growth": "জ্ঞান ও উন্নতি",
  "Daily Supplications": "দৈনিক দোয়া",
  "Stay on Track": "সময়মতো আদায়",
  "Find Qibla": "কিবলা খুঁজুন",
  "Find mosques near you": "কাছাকাছি মসজিদ খুঁজুন",
  "Ask & Learn": "জিজ্ঞাসা ও শিখুন",
  "Build Good Habits": "ভালো অভ্যাস গড়ুন",
  "Continue Reading": "পড়া চালিয়ে যান",
  Continue: "চালিয়ে যান",
  "Five Daily Prayers": "পাঁচ ওয়াক্ত নামাজ",
  "Complete all prayers": "সব নামাজ সম্পন্ন করুন",
  "Today’s Dua": "আজকের দোয়া",
  "Read today’s dua": "আজকের দোয়া পড়ুন",
  "Today’s Zikr": "আজকের জিকির",
  "Complete zikr": "জিকির সম্পন্ন করুন",
  "Quran Reading": "কুরআন পাঠ",
  "Read from Juz 1 – 2": "জুজ ১–২ থেকে পড়ুন",
  "Today’s Question": "আজকের প্রশ্ন",
  "Answer the question": "প্রশ্নের উত্তর দিন",
  "Sehri & Iftar times, duas and special content":
    "সেহরি-ইফতারের সময়, দোয়া ও বিশেষ কনটেন্ট",
  "Important Islamic dates and events": "গুরুত্বপূর্ণ ইসলামিক তারিখ ও অনুষ্ঠান",
  "Learn Islamic knowledge and resources": "ইসলামিক জ্ঞান ও রিসোর্স শিখুন",
  "Daily Ayah": "আজকের আয়াত",
  "Hadith of the Day": "আজকের হাদিস",
  "Quick Links": "দ্রুত লিংক",
  Videos: "ভিডিও",
  Lectures: "লেকচার",
  Articles: "প্রবন্ধ",
};
export default function Home({
  initialFeatureSlug,
  initialLanguage,
}: {
  initialFeatureSlug?: string;
  initialLanguage?: HomeLocale;
} = {}) {
  const [recentReading, setRecentReading] = useState<ReadingEntry[]>([]);
  const [dailyProgress, setDailyProgress] = useState<DailyProgress>({});
  const [active, setActive] = useState<string>(() => {
    if (initialFeatureSlug) {
      return (
        routeFeatures.find((f) => featureSlug(f) === initialFeatureSlug) ||
        "Home"
      );
    }
    if (typeof window !== "undefined") {
      return featureFromPath(window.location.pathname);
    }
    return "Home";
  }),
    [activePrayer, setActivePrayer] = useState<PrayerName>("Dhuhr"),
    [basePrayerTimes, setPrayerTimes] =
      useState<Record<PrayerName, string>>(fallbackPrayerTimes),
    [prayerZone, setPrayerZone] = useState("Asia/Dhaka"),
    [now, setNow] = useState(() => new Date(0)),
    [query, setQuery] = useState(""),
    [dark, setDark] = useState(false),
    [notice, setNotice] = useState(""),
    [profileOpen, setProfileOpen] = useState(false),
    [notificationsOpen, setNotificationsOpen] = useState(false),
    [webNotices, setWebNotices] = useState<WebNotice[]>([]),
    [unread, setUnread] = useState(0),
    [account, setAccount] = useState<{ name: string; email: string } | null>(
      null,
    ),
    [language, setLanguage] = useState<AppLanguage>(initialLanguage ?? "en"),
    [countryCode, setCountryCode] = useState(""),
    [translations, setTranslations] = useState<WebTranslationTable>({}),
    [languageOpen, setLanguageOpen] = useState(false),
    [languageQuery, setLanguageQuery] = useState(""),
    [homeEvents, setHomeEvents] = useState<HomeEvent[]>(fallbackHomeEvents),
    [homeEventIndex, setHomeEventIndex] = useState(0),
    [dailyFeatured, setDailyFeatured] = useState<DailyFeaturedContent>(
      fallbackDailyFeatured,
    );
  const prayerOffsets = usePrayerTimingOffsets(prayerZone);
  const prayerTimes = useMemo(() => Object.fromEntries(prayerNames.map(name => [
    name, shiftPrayerClock(basePrayerTimes[name], prayerOffsets[name]),
  ])) as Record<PrayerName, string>, [basePrayerTimes, prayerOffsets]);
  const notificationDeviceId = () => {
    const key = "deenislam_web_notification_device";
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const value = `web:${crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
    localStorage.setItem(key, value);
    return value;
  };
  const loadWebNotices = async () => {
    try {
      const response = await fetch(
        `${WEB_API}/api/notifications?deviceId=${encodeURIComponent(notificationDeviceId())}&refresh=${Date.now()}`,
        { cache: "no-store" },
      );
      const result = await response.json();
      if (response.ok) {
        setWebNotices(result.data || []);
        setUnread(result.unread || 0);
      }
    } catch {}
  };
  useEffect(() => {
    void loadWebNotices();
    const timer = window.setInterval(() => void loadWebNotices(), 10000);
    return () => window.clearInterval(timer);
  }, []);
  const notificationUrl = (item: WebNotice) => {
    const data = item.data || {};
    if (data.surahNumber)
      return `/quran?surah=${data.surahNumber}${data.ayahNumber ? `&ayah=${data.ayahNumber}` : ""}`;
    if (data.contentId?.trim()) return data.contentId.trim();
    return `/notification/${item.id}`;
  };
  const openWebNotice = (item: WebNotice) => {
    void fetch(
      `${WEB_API}/api/notifications/${encodeURIComponent(item.id)}/read`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: notificationDeviceId() }),
      },
    );
    window.location.href = notificationUrl(item);
  };
  const deleteWebNotice = async (item: WebNotice) => {
    setWebNotices((current) => current.filter((row) => row.id !== item.id));
    if (item.unread) setUnread((value) => Math.max(0, value - 1));
    try {
      await fetch(
        `${WEB_API}/api/notifications/${encodeURIComponent(item.id)}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceId: notificationDeviceId() }),
        },
      );
    } catch {
      void loadWebNotices();
    }
  };
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    let live = true;
    fetch(`${WEB_API}/api/home-events?refresh=${Date.now()}`, {
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((body) => {
        if (live && Array.isArray(body.data) && body.data.length)
          setHomeEvents(body.data);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  const featuredDay = now.getTime() ? dailyFeaturedDate.format(now) : "";
  useEffect(() => {
    if (!featuredDay) return;
    let live = true;
    fetch(
      `${WEB_API}/api/daily-featured-content?language=${encodeURIComponent(language)}&country=${encodeURIComponent(countryCode)}&refresh=${Date.now()}`,
      { cache: "no-store" },
    )
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((body) => {
        if (live && body.data) setDailyFeatured(body.data);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [language, countryCode, featuredDay]);
  useEffect(() => {
    const sectionMap: Record<string, string> = {
      Quran: "quran",
      Tafsir: "tafsir",
      Hadith: "hadith",
      "Islamic Books": "books",
      Blogs: "blogs",
      Masala: "masala",
      "Duas & Amol": window.location.pathname.includes("/amol") ? "amol" : "duas",
      Sahaba: "sahaba",
      Prophets: "prophets",
      "Islamic History": "islamic_history",
      "Islamic Lifestyle": "islamic_lifestyle",
      "Daily Prayer": "daily_prayer",
    };
    const section = sectionMap[active];
    if (!section) return;
    let visitorId = localStorage.getItem("deenislam_web_visitor_id");
    if (!visitorId) {
      visitorId = `web:${typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)}`;
      localStorage.setItem("deenislam_web_visitor_id", visitorId);
    }
    let current = {section,contentId:"",contentTitle:active};
    let viewedAt = Date.now();
    const send = (type: "content_view" | "content_heartbeat" | "content_complete",durationSeconds = 0) =>
      fetch(`${WEB_API}/api/analytics/events`, {
        method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,
        body:JSON.stringify({type,deviceId:visitorId,...current,platform:"web",durationSeconds}),
      }).catch(()=>undefined);
    const syncContext = () => {
      const reader = document.querySelector<HTMLElement>("[data-content-section][data-content-id]");
      const next = {
        section:reader?.dataset.contentSection || (active === "Duas & Amol" && window.location.pathname.includes("/amol") ? "amol" : section),
        contentId:reader?.dataset.contentId || window.location.pathname,
        contentTitle:reader?.dataset.contentTitle || active,
      };
      if(next.section===current.section && next.contentId===current.contentId)return;
      if(current.contentId && Date.now()-viewedAt>=15000) void send("content_complete");
      current=next;viewedAt=Date.now();void send("content_view");
    };
    syncContext();
    const observer=new MutationObserver(syncContext);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["data-content-section","data-content-id","data-content-title"]});
    const timer=window.setInterval(()=>{syncContext();if(document.visibilityState==="visible")void send("content_heartbeat",10);},10000);
    return()=>{
      observer.disconnect();window.clearInterval(timer);
      if(Date.now()-viewedAt>=15000)void send("content_complete");
    };
  }, [active]);
  useEffect(() => {
    setHomeEventIndex((index) =>
      Math.min(index, Math.max(0, homeEvents.length - 1)),
    );
    if (homeEvents.length < 2) return;
    const timer = window.setInterval(
      () => setHomeEventIndex((index) => (index + 1) % homeEvents.length),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [homeEvents.length]);
  useEffect(() => {
    let cancelled = false;
    const recordVisit = async () => {
      try {
        const key = "deenislam_web_visitor_id";
        let visitorId = localStorage.getItem(key);
        if (!visitorId) {
          const randomPart =
            typeof crypto?.randomUUID === "function"
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
          visitorId = `web:${randomPart}`;
          localStorage.setItem(key, visitorId);
        }
        const countryKey = "deenislam_web_country_code";
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        const locale = navigator.language || "";
        let countryCode = sessionStorage.getItem(countryKey) || "";
        if (!/^[A-Z]{2}$/.test(countryCode)) {
          try {
            const response = await fetch("https://api.country.is/", {
              signal: AbortSignal.timeout(3500),
            });
            const payload = await response.json();
            countryCode = String(payload?.country || "").toUpperCase();
            if (/^[A-Z]{2}$/.test(countryCode))
              sessionStorage.setItem(countryKey, countryCode);
          } catch {
            countryCode = timeZone === "Asia/Dhaka" ? "BD" : "";
          }
        }
        if (cancelled) return;
        await fetch(`${WEB_API}/api/analytics/visit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deviceId: visitorId,
            page: window.location.pathname,
            referrer: document.referrer,
            countryCode,
            timeZone,
            locale,
          }),
          keepalive: true,
        }).catch(() => undefined);
      } catch {}
    };
    void recordVisit();
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    let live = true;
    const apply = (data: any) => {
      const timings = data?.data?.timings;
      if (!live || !timings) return;
      const next = { ...fallbackPrayerTimes };
      prayerNames.forEach((name) => {
        next[name] = cleanPrayerTime(timings[name]) || next[name];
      });
      setPrayerTimes(next);
      setPrayerZone(data?.data?.meta?.timezone || "Asia/Dhaka");
    };
    const load = (latitude?: number, longitude?: number) => {
      const date = new Date(),
        stamp = `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
      const url =
        latitude != null && longitude != null
          ? `https://api.aladhan.com/v1/timings/${stamp}?latitude=${latitude}&longitude=${longitude}&method=1`
          : `https://api.aladhan.com/v1/timingsByCity/${stamp}?city=Dhaka&country=Bangladesh&method=1`;
      fetch(url)
        .then((response) => (response.ok ? response.json() : Promise.reject()))
        .then(apply)
        .catch(() => undefined);
    };
    load();
    if (navigator.geolocation)
      navigator.geolocation.getCurrentPosition(
        (position) => load(position.coords.latitude, position.coords.longitude),
        () => undefined,
        { maximumAge: 3600000, timeout: 6000 },
      );
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    try {
      const saved = localStorage.getItem("deenislam_web_user");
      if (saved) setAccount(JSON.parse(saved));
      setDark(localStorage.getItem("deenislam_theme") === "dark");
      const savedLanguage = localStorage.getItem(
        "deenislam_language",
      ) as AppLanguage | null;
      const manual = localStorage.getItem("deenislam_language_manual") === "1";
      if (initialLanguage) localStorage.setItem("deenislam_language", initialLanguage);
      else if (savedLanguage && HOME_LANGUAGES.some((item) => item.code === savedLanguage))
        setLanguage(savedLanguage);
      void detectWebLocale().then((detected) => {
        if (!active) return;
        setCountryCode(detected.country);
        localStorage.setItem("deenislam_web_country_code", detected.country);
        localStorage.setItem("deenislam_calendar_country", detected.country);
        if (!manual && !initialLanguage) {
          setLanguage(detected.language);
          localStorage.setItem("deenislam_language", detected.language);
        }
      });
    } catch {}
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let live = true,
      current: number | null = null,
      reloading = false;
    const receive = (revision: number) => {
      if (!live || !Number.isFinite(revision)) return;
      if (current !== null && revision > current && !reloading) {
        reloading = true;
        window.location.reload();
        return;
      }
      current = Math.max(current ?? 0, revision);
    };
    const check = () =>
      fetch(`${WEB_API}/api/content/version?refresh=${Date.now()}`, {
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((body) => receive(Number(body.data?.revision) || 0))
        .catch(() => undefined);
    void check();
    const timer = window.setInterval(check, 15000);
    const events =
      typeof EventSource !== "undefined"
        ? new EventSource(`${WEB_API}/api/content/events`)
        : null;
    events?.addEventListener("content-version", (event) => {
      try {
        receive(Number(JSON.parse((event as MessageEvent).data).revision) || 0);
      } catch {}
    });
    return () => {
      live = false;
      window.clearInterval(timer);
      events?.close();
    };
  }, []);
  const t = (text: string) =>
    translations[text] || (language === "bn" ? bnCopy[text] : undefined) || text;
  const changeLanguage = (value: AppLanguage) => {
    setLanguage(value);
    setLanguageOpen(false);
    setLanguageQuery("");
    localStorage.setItem("deenislam_language", value);
    localStorage.setItem("deenislam_language_manual", "1");
    if (active === "Home" && HOME_LANGUAGES.some(item => item.code === value)) {
      window.location.assign(homeLocalePaths[value]);
      return;
    }
    document.documentElement.lang = value;
    document.documentElement.dir = [
      "ar",
      "fa",
      "ur",
      "ps",
      "sd",
      "he",
      "yi",
      "ku",
    ].includes(value)
      ? "rtl"
      : "ltr";
  };
  const visibleLanguages = HOME_LANGUAGES.filter((item) =>
    (item.label + " " + item.code)
      .toLowerCase()
      .includes(languageQuery.trim().toLowerCase()),
  );
  useEffect(() => {
    let active = true;
    setTranslations({});
    document.documentElement.lang = language;
    document.documentElement.dir = [
      "ar",
      "fa",
      "ur",
      "ps",
      "sd",
      "he",
      "yi",
      "ku",
    ].includes(language)
      ? "rtl"
      : "ltr";
    loadWebTranslationPack(WEB_API, language).then((pack) => {
      if (active) setTranslations(pack);
    });
    return () => {
      active = false;
    };
  }, [language]);
  const selectedLanguage =
    HOME_LANGUAGES.find((item) => item.code === language) ??
    HOME_LANGUAGES.find((item) => item.code === "en")!;
  const normalizedCountryCode = /^[A-Z]{2}$/.test(countryCode)
    ? countryCode
    : "BD";
  const countryFlag = String.fromCodePoint(
    ...normalizedCountryCode
      .split("")
      .map((letter) => 127397 + letter.charCodeAt(0)),
  );
  const countryName = (() => {
    try {
      return (
        new Intl.DisplayNames([language || "en"], { type: "region" }).of(
          normalizedCountryCode,
        ) || normalizedCountryCode
      );
    } catch {
      return normalizedCountryCode;
    }
  })();
  const currentGregorianDate = now.getTime()
    ? new Intl.DateTimeFormat(language || "en", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(now)
    : "Loading date...";
  const currentHijriDate = now.getTime()
    ? `${new Intl.DateTimeFormat(`${language || "en"}-u-ca-islamic`, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(now)} AH`
    : "";
  useEffect(() => {
    const sync = (updateSeo = true) => {
      const feature = featureFromPath(window.location.pathname);
      const locale = homeLocaleFromPath(window.location.pathname);
      if (locale) setLanguage(locale);
      setActive(feature);
      // Dynamic routes already receive their title/meta tags from
      // generateMetadata on the server. Mutating those tags while React is
      // still hydrating the route head causes a server/client mismatch.
      if (updateSeo && !locale) applyClientSeo(window.location.pathname);
    };
    sync(false);
    const handlePopState = () => sync(true);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
  const toggleTheme = () =>
    setDark((value) => {
      const next = !value;
      localStorage.setItem("deenislam_theme", next ? "dark" : "light");
      return next;
    });
  useEffect(() => {
    if (active !== "Home") return;
    const sync = () => {
      setRecentReading(readRecentReading().slice(0, 4));
      try {
        setDailyProgress(JSON.parse(localStorage.getItem(dailyProgressKey()) || "{}") ?? {});
      } catch {
        setDailyProgress({});
      }
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, [active]);
  const navigate = (feature: string, replace = false) => {
    if (feature === "Home" && HOME_LANGUAGES.some(item => item.code === language)) {
      const home = homeLocalePaths[language];
      if (window.location.pathname.replace(/\/$/, "") !== home) {
        if (replace) window.location.replace(home);
        else window.location.assign(home);
      }
      return;
    }
    setActive(feature);
    const path = feature === "Home" ? "/" : `/${featureSlug(feature)}`;
    if (window.location.pathname !== path)
      window.history[replace ? "replaceState" : "pushState"](
        { feature },
        "",
        path,
      );
    applyClientSeo(path);
  };
  const goBack = () => {
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (parts.length <= 1) {
      navigate("Home");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    let target = "/" + parts.slice(0, -1).join("/");
    if (parts[0] === "quran" || parts[0] === "tafsir") target = `/${parts[0]}`;
    window.history.pushState({}, "", target);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const signOut = () => {
    localStorage.removeItem("deen_islam_auth_token_v2");
    localStorage.removeItem("deenislam_web_user");
    setAccount(null);
    setProfileOpen(false);
    navigate("Profile");
  };
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? [
          ...nav.map((x) => x[1]),
          ...features.map((x) => x[1]),
          ...recentReading.map(entry => entry.title),
        ]
          .filter(
            (x, i, a) => x.toLowerCase().includes(q) && a.indexOf(x) === i,
          )
          .slice(0, 6)
      : [];
  }, [query, recentReading]);
  const act = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(""), 2200);
  };
  useEffect(() => {
    const openProfile = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest(".topbar .profile")) return;
      event.preventDefault();
      event.stopPropagation();
      setProfileOpen(false);
      setNotificationsOpen(false);
      navigate("Profile");
    };
    document.addEventListener("click", openProfile, true);
    return () => document.removeEventListener("click", openProfile, true);
  }, []);
  const nextPrayer = useMemo(() => {
    if (now.getTime() === 0)
      return { name: "Dhuhr" as PrayerName, date: new Date(0) };
    for (const name of prayerNames) {
      const date = prayerDate(prayerTimes[name], now);
      if (date.getTime() > now.getTime()) return { name, date };
    }
    const name: PrayerName = "Fajr";
    return { name, date: prayerDate(prayerTimes[name], now, 1) };
  }, [prayerTimes, now]);
  useEffect(() => setActivePrayer(nextPrayer.name), [nextPrayer.name]);
  const currentHomeEvent = homeEvents[homeEventIndex] || fallbackHomeEvents[0];
  const homeEventDate = new Date(currentHomeEvent.eventDate + "T23:59:59");
  const homeEventDays = Math.max(
    0,
    Math.ceil(
      (homeEventDate.getTime() - Math.max(now.getTime(), Date.now())) /
        86400000,
    ),
  );
  const openHomeEvent = () => {
    if (/^https?:\/\//i.test(currentHomeEvent.link || ""))
      window.location.href = currentHomeEvent.link || "";
    else navigate("Islamic Calendar");
  };
  return (
    <main className={dark ? "app dark" : "app"}>
      <aside className='sidebar'>
        <div className='logo'>
          <img src='/images/sidebar-logo-reference.png' alt='Deen Islam' />
        </div>
        <div className='brand'>
          <strong>DEEN ISLAM</strong>
          <small>MUSLIM GUIDE & PATH</small>
        </div>
        <nav>
          {webSidebarNav.map(([icon, label]) => (
            <button
              key={label}
              className={active === label ? "active" : ""}
              onClick={() => {
                navigate(label);
                act(`${label} selected`);
              }}
            >
              <i>
                <DeenIcon name={label} />
              </i>
              <span className={label === "Islamic Calendar" || label === "Scholars" ? "sidebar-single-line-label" : undefined}>{t(label)}</span>
              <b>›</b>
            </button>
          ))}
        </nav>
        <blockquote>
          “And remind, for indeed the reminder benefits the believers.”
          <small>— Surah Adh-Dhariyat 51:55</small>
        </blockquote>
      </aside>
      <section className='workspace'>
        {active === "Home" && (
          <header className='topbar'>
            <div className='search'>
              <b>⌕</b>
              <input
                aria-label='Search'
                role='combobox'
                aria-expanded={query.trim().length > 0}
                aria-controls='global-search-results'
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  language === "bn"
                    ? "কুরআন, হাদিস, দোয়া ও আরও কিছু খুঁজুন…"
                    : "Search Quran, Hadith, Dua & more…"
                }
              />
              <kbd>Ctrl K</kbd>
              {query.trim().length > 0 && (
                <div
                  className={`results${results.length === 0 ? " empty" : ""}`}
                  id='global-search-results'
                  role='listbox'
                >
                  <div className='results-head'>
                    <span>
                      <strong>Quick results</strong>
                      <small>
                        {results.length > 0
                          ? `${results.length} matches found`
                          : "Try another keyword"}
                      </small>
                    </span>
                    <button
                      type='button'
                      aria-label='Close search results'
                      onClick={() => setQuery("")}
                    >
                      ×
                    </button>
                  </div>
                  {results.length === 0 && (
                    <div className='results-empty'>
                      <DeenIcon name='Search' size={20} />
                      <span>
                        <strong>No result found</strong>
                        <small>
                          Search Quran, Hadith, Dua or another service.
                        </small>
                      </span>
                    </div>
                  )}
                  {results.map((x) => (
                    <button
                      className='result-item'
                      key={x}
                      role='option'
                      aria-selected='false'
                      onClick={() => {
                        setQuery("");
                        navigate(x);
                        act(`Opening ${x}`);
                      }}
                    >
                      <i>
                        <DeenIcon name={x} size={18} strokeWidth={1.9} />
                      </i>
                      <span>
                        <strong>{x}</strong>
                        <small>Open page</small>
                      </span>
                      <b aria-hidden='true'>→</b>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className='top-control notification-control'>
              <button
                className='round badge'
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setProfileOpen(false);
                  if (!notificationsOpen) setUnread(0);
                }}
                aria-label='Notifications'
              >
                <DeenIcon name='Notifications' size={18} strokeWidth={1.9} />
                {unread > 0 && <b>{unread}</b>}
              </button>
              {notificationsOpen && (
                <div className='top-popover notification-popover'>
                  <div className='notification-heading'>
                    <span>
                      <i aria-hidden='true'>
                        <DeenIcon name='Notifications' size={18} strokeWidth={2} />
                      </i>
                      <span>
                        <strong>Notifications</strong>
                        <small>Latest updates and reminders</small>
                      </span>
                    </span>
                    <button
                      className='notification-close'
                      onClick={() => setNotificationsOpen(false)}
                      aria-label='Close notifications'
                    >
                      ×
                    </button>
                  </div>
                  <div className='notification-list'>
                    {webNotices.slice(0, 5).map((item) => (
                      <article
                        className={`notification-item${item.unread ? " is-unread" : ""}`}
                        key={item.id}
                        role='button'
                        tabIndex={0}
                        onClick={() => openWebNotice(item)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ")
                            openWebNotice(item);
                        }}
                      >
                        <i aria-hidden='true'>
                          {item.unread ? "•" : "✓"}
                        </i>
                        <span className='notification-copy'>
                          <b>{item.title}</b>
                          <small>{item.body}</small>
                        </span>
                        <button
                          className='notification-delete'
                          aria-label={`Delete ${item.title}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            void deleteWebNotice(item);
                          }}
                        >
                          ×
                        </button>
                      </article>
                    ))}
                    {!webNotices.length && (
                      <div className='notification-empty'>
                        <i aria-hidden='true'>
                          <DeenIcon name='Notifications' size={21} strokeWidth={1.8} />
                        </i>
                        <b>No notifications yet</b>
                        <small>New Deen Islam updates will appear here.</small>
                      </div>
                    )}
                  </div>
                  <button
                    className='notification-footer'
                    onClick={() => {
                      setNotificationsOpen(false);
                      navigate("Notifications");
                    }}
                  >
                    <span>View all notifications</span>
                    <span aria-hidden='true'>→</span>
                  </button>
                </div>
              )}
            </div>
            <div className='language-menu'>
              <button
                className='language-control'
                aria-label='Select language'
                aria-expanded={languageOpen}
                onClick={() => {
                  setLanguageOpen((value) => !value);
                  setNotificationsOpen(false);
                  setProfileOpen(false);
                }}
              >
                <span>
                  <DeenIcon name='Language' size={15} strokeWidth={2} />
                </span>
                <b>{selectedLanguage.label}</b>
                <small className='mobile-language-code'>{selectedLanguage.short}</small>
                <em aria-hidden='true' />
              </button>
              {languageOpen && (
                <>
                  <button
                    className='language-backdrop'
                    aria-label='Close language menu'
                    onClick={() => setLanguageOpen(false)}
                  />
                  <section className='language-panel'>
                    <header>
                      <div>
                        <span>
                          <DeenIcon name='Language' size={18} />
                        </span>
                        <strong>Select Language</strong>
                      </div>
                      <button
                        aria-label='Close'
                        onClick={() => setLanguageOpen(false)}
                      >
                        ×
                      </button>
                    </header>
                    <label className='language-search'>
                      <DeenIcon name='Search' size={15} />
                      <input
                        autoFocus
                        value={languageQuery}
                        onChange={(event) =>
                          setLanguageQuery(event.target.value)
                        }
                        placeholder='Search language...'
                      />
                    </label>
                    <div className='language-list'>
                      {visibleLanguages.map((item) => (
                        <button
                          key={item.code}
                          className={language === item.code ? "active" : ""}
                          onClick={() => changeLanguage(item.code)}
                        >
                          <span>
                            <b>{item.label}</b>
                            <small>{item.short}</small>
                          </span>
                          {QURAN_TRANSLATION_LANGUAGES.has(item.code) && (
                            <i aria-label='Quran translation available'>
                              {"✓"}
                            </i>
                          )}
                        </button>
                      ))}
                    </div>
                    <footer>
                      {QURAN_TRANSLATION_LANGUAGES.size} Quran translations ·{" "}
                      {"✓"} marked
                    </footer>
                  </section>
                </>
              )}
            </div>
            <div
              className='country-control'
              title={countryName}
              data-country-code={normalizedCountryCode}
              aria-label={`Detected country: ${countryName}`}
            >
              <span aria-hidden='true'>{countryFlag}</span>
              <b>{countryName}</b>
              <small>{normalizedCountryCode}</small>
            </div>
            <button
              className='round theme-toggle'
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              <DeenIcon
                name={dark ? "Dhuhr" : "Isha"}
                size={19}
                strokeWidth={1.9}
              />
            </button>
            <div className='top-control'>
              <button
                className='profile'
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotificationsOpen(false);
                }}
                aria-expanded={profileOpen}
              >
                <i>{account ? account.name.slice(0, 2).toUpperCase() : "GU"}</i>
                <span>
                  <small className='profile-salam'>
                    {language === "bn" ? "আসসালামু আলাইকুম" : "Assalamu Alaikum"}
                  </small>
                  <strong>
                    {account?.name || (language === "bn" ? "গেস্ট ইউজার" : "Guest User")}
                  </strong>
                </span>
                <b>{profileOpen ? "⌃" : "⌄"}</b>
              </button>
              {profileOpen && (
                <div className='top-popover profile-popover'>
                  <header>
                    <i>
                      {account ? account.name.slice(0, 2).toUpperCase() : "GU"}
                    </i>
                    <div>
                      <strong>{account?.name || "Guest User"}</strong>
                      <small>
                        {account?.email || "Sign in to sync your progress"}
                      </small>
                    </div>
                  </header>
                  <nav>
                    <button
                      onClick={() => {
                        navigate("Profile");
                        setProfileOpen(false);
                      }}
                    >
                      <i>♙</i>
                      <span>
                        <b>
                          {account
                            ? "Profile Information"
                            : "Sign In / Create Account"}
                        </b>
                        <small>Account, email and secure access</small>
                      </span>
                      <em>›</em>
                    </button>
                    <button
                      onClick={() => {
                        navigate("Settings");
                        setProfileOpen(false);
                      }}
                    >
                      <i>⚙</i>
                      <span>
                        <b>Settings</b>
                        <small>Language, reciter and preferences</small>
                      </span>
                      <em>›</em>
                    </button>
                    <button
                      onClick={() => {
                        navigate("Billing History");
                        setProfileOpen(false);
                      }}
                    >
                      <i>▤</i>
                      <span>
                        <b>Billing History</b>
                        <small>Purchases and subscription details</small>
                      </span>
                      <em>›</em>
                    </button>
                  </nav>
                  {account ? (
                    <button className='popover-signout' onClick={signOut}>
                      Sign out
                    </button>
                  ) : (
                    <button
                      className='popover-login'
                      onClick={() => {
                        navigate("Profile");
                        setProfileOpen(false);
                      }}
                    >
                      Sign in securely
                    </button>
                  )}
                </div>
              )}
            </div>
          </header>
        )}
        {active === "Home" ? (
          <div className='columns'>
            <div className='maincol'>
              <section className='hero'>
                <div>
                  <h1>
                    {language === "bn" ? (
                      <>
                        প্রতিদিন আপনার
                        <br />
                        দ্বীনকে শক্তিশালী করুন
                      </>
                    ) : (
                      <>
                        Strengthen Your Deen
                        <br />
                        Every Day
                      </>
                    )}
                  </h1>
                  <p>
                    {language === "bn"
                      ? "কুরআন · হাদিস · দোয়া · ইসলামিক বই · জ্ঞান"
                      : "Quran · Hadith · Dua · Islamic Books · Knowledge"}
                    <br />
                    <span>
                      {language === "bn"
                        ? "উন্নত জীবনের জন্য দ্বীনি পথনির্দেশ"
                        : "Guidance for a Better Life"}
                    </span>
                  </p>
                  <button onClick={() => navigate("Quran")}>
                    {language === "bn"
                      ? "কুরআন পড়া শুরু করুন"
                      : "Start Reading Quran"}
                    　→
                  </button>
                </div>
                <blockquote>
                  <b>وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ</b>
                  <span>“My success is only by Allah.”</span>
                  <small>— Surah Hud 11:88</small>
                </blockquote>
              </section>
              <section className='quick-access expanded'>
                <div className='access-heading'>
                  <span>
                    {language === "bn"
                      ? "সব দ্বীনি সেবা"
                      : "All Deen Islam services"}
                  </span>
                </div>
                <div className='features'>
                  {features.map(([, title, sub]) => (
                    <button
                      key={title}
                      onClick={() => {
                        navigate(title);
                        act(`${title} opened`);
                      }}
                    >
                      <i>
                        <DeenIcon name={title} size={25} />
                      </i>
                      <strong>{t(title)}</strong>
                      <small>{t(sub)}</small>
                    </button>
                  ))}
                </div>
              </section>
              <section className='prayer'>
                <div className='next'>
                  <i className='next-prayer-mark'>
                    <DeenIcon name='Prayer Status' size={17} />
                  </i>
                  <i className='next-audio-mark'>
                    <DeenIcon name='Audio' size={17} />
                  </i>
                  <small>{t("Next Prayer")}</small>
                  <h2>
                    <span>{nextPrayer.name}</span>
                    <DeenIcon name='Audio' size={12} />
                  </h2>
                  <b>{displayPrayerTime(prayerTimes[nextPrayer.name])}</b>
                  <p>
                    Starts in　
                    <strong>
                      {formatCountdown(
                        nextPrayer.date.getTime() - now.getTime(),
                      )}
                    </strong>
                  </p>
                  <button onClick={() => navigate("Prayer Times")}>
                    View All Prayer Times　→
                  </button>
                </div>
                <div className='prayers'>
                  {prayerNames.map((name) => (
                    <button
                      key={name}
                      className={activePrayer === name ? "active" : ""}
                      onClick={() => setActivePrayer(name)}
                      aria-pressed={activePrayer === name}
                    >
                      <i>
                        <DeenIcon name={name} size={24} />
                      </i>
                      <span>{t(name)}</span>
                      <b>{displayPrayerTime(prayerTimes[name])}</b>
                    </button>
                  ))}
                </div>
              </section>
              <section className='panel reading-panel'>
                <Heading
                  title={t("Continue Reading")}
                  onClick={() => navigate("Islamic Books")}
                />
                <div className='books'>
                  {[...recentReading, ...readingStarters.filter(starter => !recentReading.some(entry => entry.key === starter.key))].slice(0, 4).map(({ key, title, detail, percent, cover, href }, i) => (
                    <article key={key}>
                      <div className={`cover c${i}`}>
                        {cover || readingStarters.some(starter => starter.key === key) ? <img src={cover || readingStarters.find(starter => starter.key === key)?.cover} alt='' /> : <DeenIcon name="Books" size={25} />}
                      </div>
                      <div>
                        <strong>{t(title)}</strong>
                        {(detail || percent !== undefined) && <small>{[detail, percent === undefined ? "" : `${percent}%`].filter(Boolean).join(" · ")}</small>}
                        {percent !== undefined && <em><i style={{ width: `${percent}%` }} /></em>}
                        <button onClick={() => window.location.assign(href)}>
                          {t("Continue")}
                        </button>
                      </div>
                      <b>•••</b>
                    </article>
                  ))}
                </div>
              </section>
              <section className='panel tasks-panel'>
                <Heading
                  title={t("Daily Prayer")}
                  onClick={() => navigate("Daily Prayer")}
                />
                <div className='tasks'>
                  {tasks.map(([kind, title, sub]) => {
                    const task = dailyProgress.tasks?.find(item => item.type === kind || (kind === "question" && item.type === "reflection"));
                    const total = kind === "prayers" ? dailyProgress.prayers?.length || 5 : task?.target || 1;
                    const done = kind === "prayers" ? dailyProgress.prayers?.filter(item => item.status === "completed").length ?? 0
                      : task?.status === "completed" ? total : Math.min(total, task?.progress ?? 0);
                    return <button key={kind} onClick={() => kind === "prayers" ? navigate("Daily Prayer") : window.location.assign(`/daily-prayer?task=${kind}`)}>
                      <i><DeenIcon name={title} size={23} /></i>
                      <span>
                        <strong>{t(title)}</strong>
                        <small>{task?.subtitle || t(sub)}</small>
                        <b>{done}/{total}</b>
                        <em><u style={{ width: `${100 * done / total}%` }} /></em>
                      </span>
                      <b aria-hidden="true">?</b>
                    </button>;
                  })}
                </div>
              </section>
              <section className='promos'>
                {[
                  [
                    "☾",
                    "Ramadan",
                    "Sehri & Iftar times, duas and special content",
                  ],
                  [
                    "▦",
                    "Islamic Calendar",
                    "Important Islamic dates and events",
                  ],
                  ["▥", "Knowledge", "Learn Islamic knowledge and resources"],
                ].map(([icon, title, sub]) => (
                  <button
                    key={title}
                    onClick={() => {
                      navigate(title);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                      act(`${title} opened`);
                    }}
                    aria-label={`Open ${title}`}
                  >
                    <i>
                      <DeenIcon name={title} size={23} />
                    </i>
                    <span>
                      <strong>{t(title)}</strong>
                      <small>{t(sub)}</small>
                      <b>
                        {language === "bn"
                          ? title === "Islamic Calendar"
                            ? "ক্যালেন্ডার দেখুন →"
                            : "ঘুরে দেখুন →"
                          : title === "Islamic Calendar"
                            ? "View Calendar →"
                            : "Explore →"}
                      </b>
                    </span>
                  </button>
                ))}
              </section>
            </div>
            <aside className='rail'>
              <button
                type='button'
                className='date'
                onClick={() => navigate("Islamic Calendar")}
                aria-label={`Open Islamic Calendar. Today is ${currentGregorianDate}, ${currentHijriDate}`}
              >
                <i>▦</i>
                <div>
                  <strong>{currentGregorianDate}</strong>
                  <span>{currentHijriDate}</span>
                </div>
              </button>
              <section
                className='event eventSlider'
                role='button'
                tabIndex={0}
                aria-label={`${currentHomeEvent.title}, ${currentHomeEvent.eventDate}`}
                onClick={openHomeEvent}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ")
                    openHomeEvent();
                }}
                style={
                  currentHomeEvent.imageUrl
                    ? {
                        backgroundImage: `linear-gradient(90deg,rgba(255,252,245,.99) 0%,rgba(255,252,245,.95) 47%,rgba(255,252,245,.24) 76%),url(${currentHomeEvent.imageUrl})`,
                      }
                    : undefined
                }
              >
                <div key={currentHomeEvent.id} className='eventSlideCopy'>
                  <small>
                    {currentHomeEvent.label || "Upcoming Islamic Event"}
                  </small>
                  <strong>{currentHomeEvent.title}<ContentStatusBadge item={currentHomeEvent} /></strong>
                  <span>
                    {Number.isNaN(homeEventDate.getTime())
                      ? currentHomeEvent.eventDate
                      : homeEventDate.toLocaleDateString(
                          language === "bn" ? "bn-BD" : "en-GB",
                          { day: "numeric", month: "long", year: "numeric" },
                        )}
                  </span>
                </div>
                <b>
                  {homeEventDays} {homeEventDays === 1 ? "Day" : "Days"} Left
                </b>
                <i>♜</i>
              </section>
              {dailyFeatured.ayah.published && (
                <section className='panel railcard daily-ayah-card'>
                  <Heading
                    title={t("Daily Ayah")}
                    onClick={() => navigate("Quran")}
                  />
                  <div className='daily-reading-preview'>
                    <p lang='ar' dir='rtl'>{dailyFeatured.ayah.arabic}</p>
                    <blockquote>“{dailyFeatured.ayah.translation}”</blockquote>
                  </div>
                  <small className='daily-ayah-source'>— {dailyFeatured.ayah.source}</small>
                  <footer className='daily-content-actions'>
                    <a className='daily-content-link' href={dailyFeatured.ayah.surahNumber
                      ? `/quran?surah=${dailyFeatured.ayah.surahNumber}&ayah=${dailyFeatured.ayah.ayahNumber || 1}`
                      : "/quran"}>
                      {language === "bn" ? "আরও পড়ুন →" : "Read More →"}
                    </a>
                  </footer>
                </section>
              )}
              {dailyFeatured.hadith.published && (
                <section className='panel railcard'>
                  <Heading
                    title={t("Hadith of the Day")}
                    onClick={() => navigate("Hadith")}
                  />
                  <a
                    className='daily-reading-preview'
                    href={dailyHadithHref(dailyFeatured.hadith)}
                    aria-label={language === "bn" ? "আজকের হাদিস পড়ুন" : "Read today’s hadith"}
                  >
                    <p lang='ar' dir='rtl'>{dailyFeatured.hadith.arabic}</p>
                    <blockquote>“{dailyFeatured.hadith.translation}”</blockquote>
                  </a>
                  <footer className='daily-content-actions'>
                    <span>▤ {dailyFeatured.hadith.source}</span>
                    <a className='daily-content-link' href={dailyHadithHref(dailyFeatured.hadith)}>
                      {language === "bn" ? "আরও পড়ুন →" : "Read More →"}
                    </a>
                  </footer>
                </section>
              )}
              <section className='aicard'>
                <div>
                  <small>DEEN ISLAM AI</small>
                  <h2>Have an Islamic question?</h2>
                  <p>
                    Get source-based answers from Quran and authentic
                    references.
                  </p>
                  <button onClick={() => navigate("Islamic AI")}>
                    Ask AI →
                  </button>
                </div>
                <img
                  src='/images/deen-ai-robot.png'
                  alt='Deen Islam AI assistant'
                />
                <i>✦</i>
              </section>
              <section className='panel quick'>
                <Heading
                  title={t("Quick Links")}
                  onClick={() => act("All quick links opened")}
                />
                <div>
                  {[["Videos"], ["Lectures"], ["Articles"], ["Community"]].map(
                    ([t]) => (
                      <button key={t} onClick={() => act(`${t} opened`)}>
                        <i>
                          <DeenIcon name={t} size={19} />
                        </i>
                        <span>{language === "bn" ? bnCopy[t] || t : t}</span>
                      </button>
                    ),
                  )}
                </div>
              </section>
            </aside>
          </div>
        ) : (
          <FeatureWorkspace
            feature={active}
            language={language}
            countryCode={normalizedCountryCode}
            onBack={goBack}
            translate={t}
          />
        )}
        {active === "Home" && <SupportingFoundations language={language} />}
        {active === "Home" && <HomepagePopup api={WEB_API} />}
        <SiteFooter navigate={navigate} act={act} />
      </section>
      <nav className='mobile' aria-label='Mobile navigation'>
        {mobileNav.map((item) => (
          <button
            key={item.target}
            className={`${active === item.target ? "active" : ""} ${"featured" in item && item.featured ? "mobile-ai" : ""}`.trim()}
            onClick={() => navigate(item.target)}
            aria-label={item.label}
          >
            <i>
              <DeenIcon name={item.target} />
            </i>
            <span>{language === "bn" ? item.bn : item.label}</span>
          </button>
        ))}
      </nav>
      {notice && <div className='toast'>{notice}</div>}
    </main>
  );
}
function Heading({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <div className='heading'>
      <h2>{title}</h2>
      <button onClick={onClick}>See All</button>
    </div>
  );
}
