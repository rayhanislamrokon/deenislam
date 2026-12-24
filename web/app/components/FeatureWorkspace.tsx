"use client";
import { dailyProgressKey, saveRecentReading } from "../reading-progress";
import { shiftPrayerClock, usePrayerTimingSettings } from "../services/prayerTimingSettings";
import { ContentStatusBadge, type ContentDates } from "./ContentStatusBadge";
import { ArrowLeft, ArrowRight, Banknote, Bookmark, ChartNoAxesCombined, Coins, HandCoins, Info, LayoutGrid, List, Medal, Package, Plus, ReceiptText, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import PasswordInput from "./PasswordInput";
import { HadithWorkspace } from "./HadithWorkspace";
import { TafsirWorkspace } from "./TafsirWorkspace";
import { IslamicHistoryWorkspace } from "./IslamicHistoryWorkspace";
import { BlogWorkspace } from "./BlogWorkspace";
import { MasalaWorkspace } from "./MasalaWorkspace";
import { IslamicQuestions } from "./IslamicQuestions";
import { QiblaWorkspace } from "./QiblaWorkspace";
import { NearbyMosquesWorkspace } from "./NearbyMosquesWorkspace";
import { RamadanWorkspace } from "./RamadanWorkspace";
import { IslamicAIWorkspace } from "./IslamicAIWorkspace";
import { KnowledgeWorkspace } from "./KnowledgeWorkspace";
import { FeaturesWorkspace } from "./FeaturesWorkspace";
import { CommunityWorkspace } from "./CommunityWorkspace";
import DeenIslamTeam from "./DeenIslamTeam";
import BookmarksLibrary from "./BookmarksLibrary";
import countryCurrencies from "../data/countryCurrencies.json";
import { ScholarsWorkspace } from "./ScholarsWorkspace";
import { HelpCenterWorkspace } from "./HelpCenterWorkspace";
import { DeenIcon } from "./DeenIcon";
import { RewardedWebAd } from "./RewardedWebAd";
import "./sahaba-library.css";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void; auto_select?: boolean; cancel_on_tap_outside?: boolean }) => void;
          renderButton: (element: HTMLElement, options: Record<string, string | number | boolean>) => void;
        };
      };
    };
  }
}

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/$/, "");
const descriptionText = (value = "") =>
  value
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();

const normalizeRichHtml = (value = "") => {
  const decoded = value
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&");

  const looksLikeMarkdown =
    !/<(?:h[1-6]|p|div|ul|ol|li|blockquote|strong|em|b|i|a|br|img)\b/i.test(decoded) &&
    /(^|\n)\s*(?:#{1,4}\s+|[-*]\s+|\d+[.)]\s+)/m.test(decoded);
  const formatted = looksLikeMarkdown
    ? decoded
        .split(/\n{2,}/)
        .map((block) => {
          const text = block.trim();
          const heading = text.match(/^(#{1,4})\s+([\s\S]+)$/);
          if (heading) return `<h${heading[1].length}>${heading[2]}</h${heading[1].length}>`;
          const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean);
          if (lines.every((line) => /^[-*]\s+/.test(line)))
            return `<ul>${lines.map((line) => `<li>${line.replace(/^[-*]\s+/, "")}</li>`).join("")}</ul>`;
          if (lines.every((line) => /^\d+[.)]\s+/.test(line)))
            return `<ol>${lines.map((line) => `<li>${line.replace(/^\d+[.)]\s+/, "")}</li>`).join("")}</ol>`;
          return `<p>${text.replace(/\n/g, "<br>")}</p>`;
        })
        .join("")
    : decoded;

  // Admin content is trusted, but remove executable markup before rendering it
  // in the public reader.
  return formatted
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(?:href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\1/gi, "");
};

const normalizeDailyTaskContent = (value = "", title = "") => {
  let content = value.trim();
  if (!content) return "";

  if (/<(?:h[1-6]|p|div|ul|ol|li|blockquote|strong|em|b|i|a|br|img)\b/i.test(content)) {
    return normalizeRichHtml(content);
  }

  // Older saved cards can contain Markdown flattened into a single line.
  content = content
    .replace(/\s+(#{2,4})\s+(Lessons|Additional Lessons|References|Key Guidance|Overview)\s*/gi, "\n$1 $2\n")
    .replace(/\s+-\s+(?=[A-Z0-9])/g, "\n- ")
    .replace(/\r\n?/g, "\n");

  if (title) {
    const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    content = content.replace(new RegExp(`^\\s*#\\s*${escapedTitle}\\s*`, "i"), "");
  }

  const html: string[] = [];
  let listItems: string[] = [];
  const flushList = () => {
    if (!listItems.length) return;
    html.push(`<ul>${listItems.map((item) => `<li>${item}</li>`).join("")}</ul>`);
    listItems = [];
  };

  content
    .split("\n")
    .map((line) => line.trim())
    .forEach((line) => {
      if (!line) {
        flushList();
        return;
      }
      const heading = line.match(/^(#{1,4})\s+(.+)$/);
      if (heading) {
        flushList();
        const level = Math.min(heading[1].length, 4);
        html.push(`<h${level}>${heading[2]}</h${level}>`);
        return;
      }
      const bullet = line.match(/^[-*]\s+(.+)$/);
      if (bullet) {
        listItems.push(bullet[1]);
        return;
      }
      flushList();
      html.push(`<p>${line}</p>`);
    });
  flushList();

  return normalizeRichHtml(html.join(""));
};

const hasRichHtml = (value = "") =>
  /<(?:h[1-6]|p|div|ul|ol|li|blockquote|strong|em|b|i|a|br|img|table|thead|tbody|tr|th|td)\b/i.test(
    normalizeRichHtml(value),
  );

type ConfirmTone = "default" | "danger" | "location";
const deenConfirm = ({
  title,
  message,
  confirmText = "Continue",
  cancelText = "Cancel",
  tone = "default",
}: {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: ConfirmTone;
}) =>
  new Promise<boolean>((resolve) => {
    const old = document.querySelector(".deen-confirm-backdrop");
    old?.remove();
    const backdrop = document.createElement("div");
    backdrop.className = `deen-confirm-backdrop tone-${tone}`;
    const modal = document.createElement("section");
    modal.className = "deen-confirm-modal";
    modal.setAttribute("role", "alertdialog");
    modal.setAttribute("aria-modal", "true");
    const close = document.createElement("button");
    close.className = "deen-confirm-close";
    close.type = "button";
    close.setAttribute("aria-label", "Close dialog");
    close.textContent = "×";
    const brand = document.createElement("div");
    brand.className = "deen-confirm-brand";
    brand.innerHTML = "<i>☾</i><b>DEEN ISLAM</b>";
    const icon = document.createElement("span");
    icon.className = "deen-confirm-icon";
    icon.textContent = tone === "danger" ? "!" : tone === "location" ? "⌖" : "✓";
    const eyebrow = document.createElement("small");
    eyebrow.textContent = tone === "danger" ? "PLEASE CONFIRM" : tone === "location" ? "LOCATION ACCESS" : "CONFIRM ACTION";
    const heading = document.createElement("h2");
    heading.textContent = title;
    const copy = document.createElement("p");
    copy.textContent = message;
    const actions = document.createElement("div");
    actions.className = "deen-confirm-actions";
    const cancel = document.createElement("button");
    cancel.className = "deen-confirm-cancel";
    cancel.type = "button";
    cancel.textContent = cancelText;
    const confirmButton = document.createElement("button");
    confirmButton.className = "deen-confirm-accept";
    confirmButton.type = "button";
    confirmButton.textContent = confirmText;
    actions.append(cancel, confirmButton);
    modal.append(close, brand, icon, eyebrow, heading, copy, actions);
    backdrop.append(modal);
    document.body.append(backdrop);
    document.body.classList.add("dialog-open");
    const finish = (answer: boolean) => {
      document.removeEventListener("keydown", onKey);
      backdrop.classList.add("closing");
      document.body.classList.remove("dialog-open");
      window.setTimeout(() => backdrop.remove(), 140);
      resolve(answer);
    };
    close.onclick = () => finish(false);
    cancel.onclick = () => finish(false);
    confirmButton.onclick = () => finish(true);
    backdrop.onmousedown = (event) => {
      if (event.target === backdrop) finish(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        finish(false);
      }
    };
    document.addEventListener("keydown", onKey);
    window.setTimeout(() => cancel.focus(), 0);
  });
type Props = {
  feature: string;
  onBack: () => void;
  language?: string;
  countryCode?: string;
  translate?: (text: string) => string;
};
type WebNotification = {
  id: string;
  title: string;
  body: string;
  fullBody?: string;
  createdAt: string;
  unread: boolean;
  imageUrl?: string;
  data?: {
    contentId?: string;
    url?: string;
    surahNumber?: number;
    ayahNumber?: number;
  };
};
type Surah = {
  contentUpdatedAt?: string;
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  ayahs?: Ayah[];
};
type Ayah = {
  numberInSurah: number;
  text: string;
  translation: string;
  transliteration: string;
  juz?: number;
  page?: number;
};
type Dua = ContentDates & {
  id: string;
  key: string;
  name: string;
  description: string;
  arabic: string;
  pronunciation: string;
  meaning: string;
  source: string;
  category: string;
  language: string;
  hasTranslation: boolean;
};
type AmolBook = ContentDates & {
  id: string;
  slug: string;
  title: string;
  author?: string;
  category?: string;
  language?: string;
  description?: string;
  content?: string;
  coverImageUrl?: string;
  sourceUrl?: string;
  pages?: Array<{ number: number; title?: string; description?: string; reference?: string; text?: string; markdown?: string }>;
};
type LibraryBook = ContentDates & {
  id: string;
  slug: string;
  title: string;
  author?: string;
  category?: string;
  language?: string;
  coverImageUrl?: string;
  sourceUrl?: string;
  publicDomain?: boolean;
  description?: string;
  content?: string;
  pages?: Array<{
    number: number;
    title?: string;
    reference?: string;
    description?: string;
    text?: string;
    markdown?: string;
    imageUrl?: string;
    imageWidth?: number;
    imageHeight?: number;
    pages?: Array<{ number: number; originalPage?: number; text?: string; markdown?: string; imageUrl?: string; imageWidth?: number; imageHeight?: number }>;
  }>;
  extraction?: { sourceFile?: string; method?: string };
};
type LifestyleItem = ContentDates & {
  id: string;
  slug: string;
  kind: "category" | "chapter";
  section: string;
  parentCategorySlug: string;
  title: string;
  subtitle: string;
  icon?: string;
  order?: number;
  pages?: Array<{
    number: number;
    title?: string;
    description?: string;
    reference?: string;
    pages?: Array<{ number: number; text?: string; markdown?: string }>;
  }>;
  quran?: {
    surah?: string;
    reference?: string;
    arabic?: string;
    meaning?: string;
    lesson?: string;
    url?: string;
  } | null;
  introduction?: string[];
  lessons?: string[];
  actions?: string[];
  mistakes?: string[];
  checklist?: string[];
  practice?: string;
  reflection?: string;
  summary?: string;
  sources?: Array<{ label: string; note?: string; url?: string }>;
  language?: string;
  hasTranslation?: boolean;
};
const knowledge: Record<string, string[]> = {
  "Islamic Books": [
    "Riyad as-Salihin",
    "The Sealed Nectar",
    "40 Hadith Nawawi",
    "Al-Adab Al-Mufrad",
    "Hisnul Muslim",
    "Stories of the Prophets",
  ],
  Books: [
    "Riyad as-Salihin",
    "The Sealed Nectar",
    "40 Hadith Nawawi",
    "Al-Adab Al-Mufrad",
    "Hisnul Muslim",
    "Tafsir Ibn Kathir",
  ],
  Community: [
    "Global Muslim Ummah Support",
    "Islamic Q&A Discussions",
    "Daily Halal Lifestyle Sharing",
    "Local Mosque Community Circles",
    "Charity & Sadaqah Jariyah Projects",
    "Ramadan & Eid Community Gatherings",
  ],
  Features: [
    "Holy Quran with 195+ Language Translations",
    "Authentic Hadith Collections & Sanad Grades",
    "Accurate Prayer Times with Location-based Adhan",
    "3D Qibla Compass pointing to Kaaba",
    "Islamic AI Spiritual Reference Assistant",
    "Digital Tasbih and Daily Worship Tracker",
    "Comprehensive Tafsir & Classical Books",
    "Offline Audio Downloads & Surah Sync",
  ],
  Scholars: [
    "Imam Abu Hanifa (RA) - Fiqh Hanafi",
    "Imam Malik ibn Anas (RA) - Fiqh Maliki",
    "Imam Al-Shafi'i (RA) - Fiqh Shafi'i",
    "Imam Ahmad ibn Hanbal (RA) - Fiqh Hanbali",
    "Imam Al-Bukhari & Imam Muslim - Hadith Masters",
    "Imam An-Nawawi - Classical Scholar of Sunnah",
    "Ibn Kathir - Master of Quranic Tafsir",
  ],
  Masala: [
    "Purification",
    "Salah",
    "Fasting",
  ],
  "Duas & Amol": [
    "Morning and Evening Amol",
    "Protection Duas",
    "Daily Sunnah Duas",
    "Ramadan Amol",
    "Friday Amol",
    "Selected Quranic Duas",
  ],
  Prophets: [
    "Adam (AS)",
    "Nuh (AS)",
    "Ibrahim (AS)",
    "Musa (AS)",
    "Isa (AS)",
    "Muhammad ﷺ",
  ],
  Sahaba: [
    "Abu Bakr (RA)",
    "Umar ibn Al-Khattab (RA)",
    "Uthman ibn Affan (RA)",
    "Ali ibn Abi Talib (RA)",
    "Bilal ibn Rabah (RA)",
    "Aisha (RA)",
  ],
  "Islamic History": [
    "The Seerah",
    "The Rightly Guided Caliphs",
    "Preservation of the Quran",
    "Golden Age of Scholarship",
    "Islam in Andalusia",
    "Important Islamic Events",
  ],
  "Islamic Lifestyle": [
    "Aqidah",
    "Fiqh of Worship",
    "Family and Character",
    "Halal Living",
    "Islamic Manners",
    "Community Responsibility",
  ],
  "Daily Tasks": [
    "Five daily prayers",
    "Read Quran",
    "Morning Adhkar",
    "Evening Adhkar",
    "Learn one Hadith",
    "Make daily Dua",
  ],
  "Daily Prayer": [
    "Fajr",
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha",
    "Daily Salah Progress",
  ],
  Blogs: [
    "The Importance of Daily Istighfar and Repentance",
    "How to Build Focus and Khushu in Daily Salah",
    "The Virtues of Reciting Surah Al-Kahf on Friday",
    "Understanding the Wisdom Behind Tests and Hardships",
    "Mindful Muslim Living in the Digital Age",
    "The Etiquette of Making Dua and Times of Acceptance",
  ],
};
const hadiths = [
  {
    title: "Actions are by intentions",
    text: "Actions are judged by intentions, and every person will have what they intended.",
    source: "Sahih al-Bukhari 1",
  },
  {
    title: "Love for your brother",
    text: "None of you truly believes until he loves for his brother what he loves for himself.",
    source: "Sahih al-Bukhari 13",
  },
  {
    title: "The best among you",
    text: "The best among you are those who learn the Quran and teach it.",
    source: "Sahih al-Bukhari 5027",
  },
  {
    title: "Speak good",
    text: "Whoever believes in Allah and the Last Day should speak good or remain silent.",
    source: "Sahih al-Bukhari 6018",
  },
];
function deviceId() {
  let id = localStorage.getItem("deenislam_web_device");
  if (!id) {
    id = "web:" + crypto.randomUUID();
    localStorage.setItem("deenislam_web_device", id);
  }
  return id;
}
async function json(path: string, init?: RequestInit) {
  const token = localStorage.getItem("deen_islam_auth_token_v2");
  const res = await fetch(API + path, {
    cache: "no-store",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || "Unable to load data");
  return body;
}
export function FeatureWorkspace({
  feature,
  onBack,
  language = "en",
  countryCode = "BD",
  translate = (text) => text,
}: Props) {
  const [q, setQ] = useState("");
  const account = feature === "Profile" || feature === "Settings",
    ai = feature === "Islamic AI",
    quran = feature === "Quran",
    tafsir = feature === "Tafsir",
    showHeader = quran || feature === "Tafsir" || feature === "Tasbih";
  return (
    <section
      className={
        account
          ? "feature-page account-page"
          : ai
            ? "feature-page ai-feature-page"
            : quran
              ? "feature-page quran-feature-page"
              : tafsir
                ? "feature-page tafsir-feature-page"
              : "feature-page"
      }
    >
      {showHeader && (
        <header>
          <button onClick={onBack} aria-label='Back to home'>
            <b>‹</b>
            <span>{translate("Home")}</span>
          </button>
          <div>
            {quran ? (
              <>
                <h1>{translate("Quran")}</h1>
                <small>QURAN KAREEM</small>
              </>
            ) : (
              <>
                <small>DEEN ISLAM WEB</small>
                <h1>{feature}</h1>
              </>
            )}
          </div>
          <label>
            <span>⌕</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search ${feature}…`}
            />
          </label>
        </header>
      )}
      <div className='feature-body'>
        <Feature
          feature={feature}
          query={q}
          onQueryChange={setQ}
          language={language}
          countryCode={countryCode}
          onBack={onBack}
          translate={translate}
        />
      </div>
    </section>
  );
}
function Feature({
  feature,
  query,
  onQueryChange,
  language,
  countryCode,
  onBack,
  translate,
}: {
  feature: string;
  query: string;
  onQueryChange: (value: string) => void;
  language: string;
  countryCode: string;
  onBack: () => void;
  translate: (text: string) => string;
}) {
  if (feature === "Tafsir")
    return (
      <TafsirWorkspace query={query} language={language} onBack={onBack} />
    );
  if (feature === "Islamic History")
    return <IslamicHistoryWorkspace query={query} language={language} />;
  if (feature === "Quran")
    return (
      <Quran
        tafsir={false}
        query={query}
        onQueryChange={onQueryChange}
        language={language}
        translate={translate}
      />
    );
  if (feature === "Hadith")
    return <HadithWorkspace query={query} language={language} />;
  if (feature === "Blogs")
    return (
      <BlogWorkspace
        query={query}
        language={language}
        onBack={onBack}
        translate={translate}
      />
    );
  if (feature === "Masala") return <MasalaWorkspace query={query} language={language} />;
  if (feature === "Islamic Questions") return <IslamicQuestions language={language} />;
  if (feature === "Duas & Amol")
    return <DuasAmol query={query} language={language} />;
  if (feature === "Daily Tasks" || feature === "Daily Prayer")
    return <DailyTasks />;
  if (feature === "Prayer Times") return <Prayer tracker={false} />;
  if (feature === "Qibla Direction") return <QiblaWorkspace language={language} onBack={onBack} />;
  if (feature === "Nearby Mosques" || feature === "Mosques")
    return <NearbyMosquesWorkspace language={language} onBack={onBack} query={query} />;
  if (feature === "Ramadan" || feature === "ramadan")
    return <RamadanWorkspace language={language} onBack={onBack} />;
  if (feature === "Tasbih") return <Tasbih />;
  if (feature === "Zakat") return <Zakat countryCode={countryCode} />;
  if (feature === "Prophets")
    return <Prophets language={language} onBack={onBack} />;
  if (feature === "Islamic AI" || feature === "islamic-ai")
    return <IslamicAIWorkspace language={language} onBack={onBack} />;
  if (feature === "Knowledge" || feature === "knowledge")
    return <KnowledgeWorkspace language={language} onBack={onBack} query={query} />;
  if (feature === "Features" || feature === "features")
    return <FeaturesWorkspace language={language} onBack={onBack} query={query} />;
  if (feature === "Community" || feature === "community")
    return <CommunityWorkspace language={language} onBack={onBack} query={query} />;
  if (feature === "Deen Islam Team")
    return <DeenIslamTeam />;
  if (feature === "Scholars" || feature === "scholars")
    return <ScholarsWorkspace language={language} onBack={onBack} query={query} />;
  if (feature === "Islamic Lifestyle")
    return <Lifestyle query={query} language={language} />;
  if (feature === "Bookmarks") return <BookmarksLibrary onBack={onBack} />;
  if (feature === "Downloads")
    return <Saved type={feature} />;
  if (feature === "Profile" || feature === "Settings")
    return <Account language={language} />;
  if (feature === "Islamic Books")
    return <IslamicBooks query={query} language={language} />;
  if (feature === "Sahaba")
    return <SahabaLibrary query={query} language={language} onBack={onBack} />;
  if (feature === "Islamic Calendar")
    return <IslamicCalendar onBack={onBack} language={language} />;
  if (feature === "Notifications")
    return <NotificationsInbox onBack={onBack} />;
  if (feature === "About Us")
    return <ManagedInfoPage endpoint='/api/about-content' fallbackTitle='About DeenIslam' fallbackSubtitle='Your daily Islamic companion' fallbackBody={ABOUT_US_FALLBACK_HTML} />;
  if (feature === "Privacy Policy")
    return <ManagedInfoPage endpoint='/api/privacy-content' fallbackTitle='Your Privacy Matters' fallbackSubtitle='Clear information about your data, cookies and choices' fallbackBody={PRIVACY_POLICY_FALLBACK_HTML} />;
  if (feature === "Terms & Conditions")
    return <ManagedInfoPage endpoint='/api/terms-content' fallbackTitle='Terms & Conditions' fallbackSubtitle='Guidelines and policies for using DeenIslam' fallbackBody={TERMS_CONDITIONS_FALLBACK_HTML} />;
  if (feature === "Help Center")
    return <HelpCenterWorkspace language={language} onBack={onBack} translate={translate} />;
  if (feature === "Contact")
    return <SupportContent feature={feature} />;
  return <Knowledge title={feature} query={query} />;
}

type CalendarEvent = ContentDates & {
  id: string;
  title: string;
  label?: string;
  eventDate: string;
  description?: string;
  imageUrl?: string;
  link?: string;
};

const calendarCountries = [
  { code: "BD", name: "Bangladesh", locale: "bn-BD", method: "HJCoSA" },
  { code: "SA", name: "Saudi Arabia", locale: "en-SA", method: "UAQ" },
  { code: "TR", name: "Türkiye", locale: "tr-TR", method: "DIYANET" },
  { code: "AE", name: "United Arab Emirates", locale: "en-AE", method: "UAQ" },
  { code: "QA", name: "Qatar", locale: "en-QA", method: "UAQ" },
  { code: "KW", name: "Kuwait", locale: "en-KW", method: "UAQ" },
  { code: "PK", name: "Pakistan", locale: "en-PK", method: "HJCoSA" },
  { code: "IN", name: "India", locale: "en-IN", method: "HJCoSA" },
  { code: "ID", name: "Indonesia", locale: "id-ID", method: "MATHEMATICAL" },
  { code: "MY", name: "Malaysia", locale: "ms-MY", method: "MATHEMATICAL" },
  { code: "EG", name: "Egypt", locale: "en-EG", method: "HJCoSA" },
  { code: "JO", name: "Jordan", locale: "en-JO", method: "HJCoSA" },
  { code: "GB", name: "United Kingdom", locale: "en-GB", method: "HJCoSA" },
  { code: "US", name: "United States", locale: "en-US", method: "HJCoSA" },
  { code: "CA", name: "Canada", locale: "en-CA", method: "HJCoSA" },
  { code: "AU", name: "Australia", locale: "en-AU", method: "HJCoSA" },
] as const;

type HijriCalendarDay = {
  day: string;
  month: { en: string; ar: string };
  year: string;
  holidays?: string[];
};

function IslamicCalendar({ onBack, language }: { onBack: () => void; language: string }) {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(() => new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [countryCode, setCountryCode] = useState("BD");
  const [hijriDays, setHijriDays] = useState<Record<string, HijriCalendarDay>>({});
  const [calendarLoading, setCalendarLoading] = useState(false);

  useEffect(() => {
    json(`/api/home-events?refresh=${Date.now()}`)
      .then((body) => setEvents(Array.isArray(body.data) ? body.data : []))
      .catch(() => setEvents([]));
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("deenislam_calendar_country");
    if (saved && calendarCountries.some((country) => country.code === saved))
      setCountryCode(saved);
  }, []);

  const country = calendarCountries.find((item) => item.code === countryCode) || calendarCountries[0];

  useEffect(() => {
    let active = true;
    setCalendarLoading(true);
    fetch(
      `https://api.aladhan.com/v1/gToHCalendar/${month.getMonth() + 1}/${month.getFullYear()}?calendarMethod=${country.method}`,
      { cache: "no-store" },
    )
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((body) => {
        if (!active || !Array.isArray(body.data)) return;
        const next: Record<string, HijriCalendarDay> = {};
        body.data.forEach((row: { gregorian?: { date?: string }; hijri?: HijriCalendarDay }) => {
          const value = row.gregorian?.date?.split("-");
          if (!value || value.length !== 3 || !row.hijri) return;
          next[`${value[2]}-${value[1]}-${value[0]}`] = row.hijri;
        });
        setHijriDays(next);
      })
      .catch(() => { if (active) setHijriDays({}); })
      .finally(() => { if (active) setCalendarLoading(false); });
    return () => { active = false; };
  }, [month, country.method]);

  const locale = language === "bn" && countryCode === "BD" ? "bn-BD" : country.locale;
  const dateKey = (date: Date) => {
    const year = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${m}-${day}`;
  };
  const hijri = (date: Date, options: Intl.DateTimeFormatOptions) => {
    const apiDate = hijriDays[dateKey(date)];
    if (apiDate) {
      if (options.day && options.month && options.year)
        return `${apiDate.day} ${apiDate.month.en} · ${apiDate.month.ar} · ${apiDate.year} AH`;
      if (options.month && options.year)
        return `${apiDate.month.en} · ${apiDate.month.ar} · ${apiDate.year} AH`;
      if (options.day) return apiDate.day;
    }
    try {
      return new Intl.DateTimeFormat(`${locale}-u-ca-islamic`, options).format(date);
    } catch {
      return "";
    }
  };
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: Array<Date | null> = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const selectedEvents = events.filter((event) => event.eventDate === dateKey(selected));
  const upcoming = events
    .filter((event) => event.eventDate >= dateKey(today))
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    .slice(0, 5);
  const sameDay = (a: Date, b: Date) => dateKey(a) === dateKey(b);
  const moveMonth = (offset: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setMonth(next);
    setSelected(next);
  };

  return (
    <div className='islamic-calendar-page'>
      <button type='button' className='calendar-back' onClick={onBack}><span style={{ display: 'inline-flex', flexDirection: 'row', alignItems: 'center', gap: 8, whiteSpace: 'nowrap', verticalAlign: 'middle' }}><ArrowLeft size={16} aria-hidden='true' style={{ flexShrink: 0 }} /><span>Back to home</span></span></button>
      <section className='calendar-hero'>
        <div>
          <small>ISLAMIC CALENDAR</small>
          <h1>{today.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h1>
          <p>{hijri(today, { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        <div className='calendar-country-control'>
          <label htmlFor='calendar-country'>Country</label>
          <select
            id='calendar-country'
            value={countryCode}
            onChange={(event) => {
              setCountryCode(event.target.value);
              localStorage.setItem("deenislam_calendar_country", event.target.value);
            }}
          >
            {calendarCountries.map((item) => <option value={item.code} key={item.code}>{item.name}</option>)}
          </select>
          <small>{calendarLoading ? "Updating calendar…" : `${country.name} · ${country.method}`}</small>
        </div>
      </section>
      <div className='calendar-layout'>
        <section className='calendar-card'>
          <header>
            <button onClick={() => moveMonth(-1)} aria-label='Previous month'>‹</button>
            <div>
              <h2>{month.toLocaleDateString(locale, { month: "long", year: "numeric" })}</h2>
              <span>{hijri(month, { month: "long", year: "numeric" })}</span>
            </div>
            <button onClick={() => moveMonth(1)} aria-label='Next month'>›</button>
          </header>
          <div className='calendar-weekdays'>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <b key={day}>{day}</b>)}
          </div>
          <div className='calendar-grid'>
            {cells.map((date, index) => date ? (
              <button
                key={dateKey(date)}
                className={`${sameDay(date, today) ? "today " : ""}${sameDay(date, selected) ? "selected " : ""}${events.some((event) => event.eventDate === dateKey(date)) ? "has-event" : ""}`.trim()}
                onClick={() => setSelected(date)}
              >
                <strong>{date.getDate()}</strong>
                <small>{hijri(date, { day: "numeric" })}</small>
                <i />
              </button>
            ) : <span key={`blank-${index}`} />)}
          </div>
        </section>
        <aside className='calendar-side'>
          <section className='selected-date-card'>
            <small>SELECTED DATE</small>
            <h2>{selected.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}</h2>
            <p>{hijri(selected, { day: "numeric", month: "long", year: "numeric" })}</p>
            {selectedEvents.length ? selectedEvents.map((event) => (
              <button key={event.id} onClick={() => { if (event.link) window.location.href = event.link; }}>
                <i>✦</i><span><b>{event.title}<ContentStatusBadge item={event} /></b><small>{event.description || event.label || "Islamic event"}</small></span>
              </button>
            )) : <div className='calendar-no-event'>No event scheduled for this date.</div>}
          </section>
          <section className='upcoming-events-card'>
            <header><span><small>COMING UP</small><h2>Islamic events</h2></span><b>{upcoming.length}</b></header>
            {upcoming.length ? upcoming.map((event) => {
              const date = new Date(`${event.eventDate}T12:00:00`);
              return <button key={event.id} onClick={() => { setMonth(new Date(date.getFullYear(), date.getMonth(), 1)); setSelected(date); }}>
                <time><b>{date.getDate()}</b><small>{date.toLocaleDateString(locale, { month: "short" })}</small></time>
                <span><strong>{event.title}<ContentStatusBadge item={event} /></strong><small>{event.label || hijri(date, { day: "numeric", month: "long" })}</small></span>
                <em>›</em>
              </button>;
            }) : <p>No upcoming events.</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}

function NotificationsInbox({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<WebNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const notificationDeviceId = () => {
    const key = "deenislam_web_notification_device";
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const value = `web:${crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
    localStorage.setItem(key, value);
    return value;
  };

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await json(
        `/api/notifications?deviceId=${encodeURIComponent(notificationDeviceId())}&refresh=${Date.now()}`,
      );
      setItems(Array.isArray(result.data) ? result.data : []);
    } catch (value) {
      setError(value instanceof Error ? value.message : "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const destination = (item: WebNotification) => {
    const data = item.data || {};
    if (data.surahNumber)
      return `/quran?surah=${data.surahNumber}${data.ayahNumber ? `&ayah=${data.ayahNumber}` : ""}`;
    return data.contentId?.trim() || data.url?.trim() || `/notification/${item.id}`;
  };

  const open = (item: WebNotification) => {
    setItems((current) =>
      current.map((row) => (row.id === item.id ? { ...row, unread: false } : row)),
    );
    void json(`/api/notifications/${encodeURIComponent(item.id)}/read`, {
      method: "PATCH",
      body: JSON.stringify({ deviceId: notificationDeviceId() }),
    });
    window.location.href = destination(item);
  };

  const remove = async (item: WebNotification) => {
    setItems((current) => current.filter((row) => row.id !== item.id));
    try {
      await json(`/api/notifications/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
        body: JSON.stringify({ deviceId: notificationDeviceId() }),
      });
    } catch {
      void load();
    }
  };

  const visible = filter === "unread" ? items.filter((item) => item.unread) : items;
  const unreadCount = items.filter((item) => item.unread).length;

  return (
    <div className='notifications-page'>
      <button className='notifications-back' onClick={onBack}>
        <span aria-hidden='true'>←</span> Back to home
      </button>
      <section className='notifications-hero'>
        <div>
          <i aria-hidden='true'>
            <DeenIcon name='Notifications' size={27} strokeWidth={1.8} />
          </i>
          <span>
            <small>YOUR UPDATES</small>
            <h1>Notifications</h1>
            <p>Important updates, reminders and messages from Deen Islam.</p>
          </span>
        </div>
        <b>{unreadCount}<small>Unread</small></b>
      </section>
      <section className='notifications-toolbar'>
        <div>
          <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All <b>{items.length}</b></button>
          <button className={filter === "unread" ? "active" : ""} onClick={() => setFilter("unread")}>Unread <b>{unreadCount}</b></button>
        </div>
        <button className='notifications-refresh' onClick={() => void load()} disabled={loading}>↻ <span>{loading ? "Loading…" : "Refresh"}</span></button>
      </section>
      {error && <div className='notifications-error'>{error}</div>}
      <div className='notifications-feed'>
        {!loading && visible.map((item) => (
          <article className={item.unread ? "unread" : ""} key={item.id}>
            <button className='notification-open-area' onClick={() => open(item)}>
              <i aria-hidden='true'>
                <DeenIcon name='Notifications' size={21} strokeWidth={1.8} />
              </i>
              <span>
                <span className='notification-meta'>
                  {item.unread && <b>NEW</b>}
                  <time>{new Date(item.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</time>
                </span>
                <strong>{item.title}</strong>
                <small>{item.body}</small>
              </span>
              <em aria-hidden='true'>→</em>
            </button>
            <button className='notifications-delete' onClick={() => void remove(item)} aria-label={`Delete ${item.title}`}>×</button>
          </article>
        ))}
        {loading && <div className='notifications-state'><i className='notifications-spinner' /><b>Loading notifications…</b></div>}
        {!loading && !visible.length && (
          <div className='notifications-state'>
            <i><DeenIcon name='Notifications' size={28} strokeWidth={1.6} /></i>
            <h2>{filter === "unread" ? "You’re all caught up" : "No notifications yet"}</h2>
            <p>{filter === "unread" ? "There are no unread notifications." : "New updates and reminders will appear here."}</p>
          </div>
        )}
      </div>
    </div>
  );
}

type ManagedInfoContent = { title: string; subtitle: string; body: string };


const PRIVACY_POLICY_FALLBACK_HTML = `
  <h2>1. Introduction & Overview</h2>
  <p>Welcome to <strong>Deen Islam</strong> ("we", "our", or "us"), accessible from <strong>https://deenislam.app</strong>. Deen Islam is dedicated to providing an authentic, educational, and respectful Islamic companion for Muslims worldwide. Protecting your personal information and respecting your privacy is of paramount importance to us. This Privacy Policy details the types of information we collect, how it is processed and protected, and your rights concerning your data.</p>

  <h2>2. Consent</h2>
  <p>By using our website and application, you hereby consent to our Privacy Policy and agree to its terms.</p>

  <h2>3. Information We Collect</h2>
  <p>We believe in data minimization. The information we collect falls into the following categories:</p>
  <ul>
    <li><strong>Log Files &amp; Technical Data:</strong> Like most modern web platforms, Deen Islam uses standard log files. This information includes internet protocol (IP) addresses, browser type, Internet Service Provider (ISP), date and time stamp, referring/exit pages, and approximate clicks. These are not linked to personally identifiable information and are strictly used for analyzing trends, administering the site, tracking user movement, and ensuring server security.</li>
    <li><strong>Approximate Location Data:</strong> With your permission, Deen Islam processes approximate geographical coordinates to calculate accurate Islamic prayer times (Fajr, Dhuhr, Asr, Maghrib, Isha), determine the Qibla compass direction towards the Kaaba, and locate nearby mosques. Your precise location is never sold, broadcast, or used for unrelated tracking.</li>
    <li><strong>User Settings &amp; Worship Preferences:</strong> Any bookmarks, reading history, Tasbih counts, or preferred language selections are saved locally on your device or linked securely to your account if signed in.</li>
    <li><strong>Voluntary Correspondence:</strong> If you contact us directly via our Contact form or support email (info@deenislam.com), we receive your name, email address, and message contents to respond to your inquiry.</li>
  </ul>

  <h2>4. Cookies, Web Beacons &amp; Third-Party Advertising</h2>
  <p>Deen Islam uses "cookies" to optimize your browsing experience by storing visitor preferences and recording session state. In addition, third-party vendors and advertising partners may place and read cookies on your browser:</p>
  
  <h3>Google AdSense &amp; DoubleClick DART Cookies</h3>
  <ul>
    <li>Google is a third-party vendor on our site. It uses cookies, known as DART cookies, to serve advertisements to visitors based on their visit to <em>https://deenislam.app</em> and other sites across the Internet.</li>
    <li>Google's use of advertising cookies enables it and its partners to serve ads to our users based on their visits to our site and/or other sites on the Internet.</li>
    <li>Visitors may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> or by reviewing the Google Privacy &amp; Terms at <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">https://policies.google.com/technologies/ads</a>.</li>
  </ul>

  <h3>Third-Party Ad Networks</h3>
  <p>Third-party ad servers or networks use technologies such as cookies, JavaScript, or Web Beacons in their respective advertisements and links that appear on Deen Islam. They automatically receive your IP address when this occurs. These technologies are used to measure the effectiveness of advertising campaigns and to personalize advertising content. You may consult the respective privacy policies of these third-party ad servers or opt out through the Digital Advertising Alliance at <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">https://www.aboutads.info/choices/</a> or the Network Advertising Initiative at <a href="https://optout.networkadvertising.org/" target="_blank" rel="noopener noreferrer">https://optout.networkadvertising.org/</a>.</p>

  <h2>5. Web Analytics &amp; Performance Telemetry</h2>
  <p>We use trusted analytics tools including <strong>Google Analytics</strong> (ID: G-EG5N3GPH9E) and <strong>Microsoft Clarity</strong> (ID: yyf3uuhd7i) to understand how visitors navigate our pages, optimize page load speed, and improve accessibility. These tools capture anonymized metrics such as page response times, navigation paths, and interactions. We do not track or record sensitive personal inputs.</p>

  <h2>6. Data Security &amp; Retention</h2>
  <p>We employ administrative, technical, and physical security measures to safeguard your information against unauthorized access, loss, or alteration. We retain collected information only as long as necessary to provide requested services, resolve disputes, and maintain regulatory compliance.</p>

  <h2>7. GDPR Privacy Rights (Data Protection Rights)</h2>
  <p>If you are a resident of the European Economic Area (EEA) or UK, you are entitled to the following rights under the General Data Protection Regulation (GDPR):</p>
  <ul>
    <li><strong>The right to access:</strong> You have the right to request copies of your personal data.</li>
    <li><strong>The right to rectification:</strong> You have the right to request correction of inaccurate or incomplete information.</li>
    <li><strong>The right to erasure:</strong> You have the right to request deletion of your personal data under certain conditions.</li>
    <li><strong>The right to restrict processing:</strong> You have the right to request restriction of processing of your personal data.</li>
    <li><strong>The right to data portability:</strong> You have the right to receive your data in a structured, commonly used, machine-readable format.</li>
  </ul>

  <h2>8. CCPA / CPRA Privacy Rights (Do Not Sell My Personal Information)</h2>
  <p>Under the California Consumer Privacy Act (CCPA) and California Privacy Rights Act (CPRA), California consumers have the right to request disclosure of categories and specific pieces of personal data collected, request deletion of personal information, and request that a business not sell or share their personal information. <strong>Deen Islam does not sell personal information to third parties.</strong></p>

  <h2>9. Children's Privacy Protection (COPPA)</h2>
  <p>Protecting children's privacy online is especially important to us. Deen Islam does not knowingly collect any personally identifiable information from children under the age of 13. If you believe your child provided this kind of information on our website, please contact us immediately and we will promptly remove such records.</p>

  <h2>10. Updates to This Privacy Policy</h2>
  <p>We may update our Privacy Policy periodically to reflect changes in our practices or applicable legal requirements. Any modifications will be posted directly on this page with an updated revision date.</p>

  <h2>11. Contact Us</h2>
  <p>If you have any questions, suggestions, or requests regarding this Privacy Policy, please contact us:</p>
  <ul>
    <li><strong>Email:</strong> <a href="mailto:info@deenislam.com">info@deenislam.com</a></li>
    <li><strong>Organization:</strong> Deen Islam Editorial Board</li>
    <li><strong>Location:</strong> Dhaka, Bangladesh</li>
    <li><strong>Website:</strong> <a href="https://deenislam.app">https://deenislam.app</a></li>
  </ul>
`;

const TERMS_CONDITIONS_FALLBACK_HTML = `
  <h2>1. Agreement to Terms</h2>
  <p>These Terms &amp; Conditions constitute a legally binding agreement made between you and <strong>Deen Islam</strong> ("we", "us", or "our"), concerning your access to and use of the <strong>https://deenislam.app</strong> website and related services. By accessing the site, you acknowledge that you have read, understood, and agreed to be bound by all of these terms.</p>

  <h2>2. Authentic Islamic Resources &amp; Religious Disclaimer</h2>
  <p>Deen Islam provides verified Islamic resources including the Holy Quran, Hadith collections, prayer times, Qibla calculation, Tafsir, and Islamic books. While all content is researched and referenced against classical, authentic Islamic sources (including Sahih al-Bukhari, Sahih Muslim, and classical Tafsir), <strong>Deen Islam is an educational and worship companion tool, not a formal legislative Islamic council or mufti</strong>. For binding legal fatwas, complex personal inheritance disputes, or judicial matters, users should consult qualified local scholars and Islamic institutions.</p>

  <h2>3. Permissible Use &amp; Code of Conduct</h2>
  <p>You agree to use Deen Islam exclusively for lawful, ethical, and spiritual purposes. You agree not to:</p>
  <ul>
    <li>Engage in unauthorized copying, automated scraping, or data mining of our database without written authorization.</li>
    <li>Upload or transmit harmful viruses, spam, or malicious code that impairs system operation.</li>
    <li>Post disrespectful, defamatory, obscene, or hateful remarks in our community spaces.</li>
    <li>Attempt to bypass any security measures, rate-limiting algorithms, or access controls.</li>
  </ul>

  <h2>4. Intellectual Property Rights</h2>
  <p>The design, typography, layout, graphics, user interface, software source code, and curated database structure of Deen Islam are owned by or licensed to Deen Islam and are protected by international copyright and intellectual property laws. Sacred texts (the Holy Quran and Sunnah) belong to the global heritage of mankind and are presented for educational and religious devotion.</p>

  <h2>5. Third-Party Links &amp; Advertisements</h2>
  <p>Our website may display advertisements served by third-party partners (such as Google AdSense) or contain links to external websites. We do not endorse or assume responsibility for the content, privacy policies, or practices of any third-party websites or services.</p>

  <h2>6. Limitation of Liability</h2>
  <p>In no event shall Deen Islam, its directors, developers, or content contributors be liable for any indirect, consequential, exemplary, incidental, special, or punitive damages arising from your use of the website, tools, prayer times, or educational material.</p>

  <h2>7. Modifications to the Service and Terms</h2>
  <p>We reserve the right to modify or discontinue any part of our service or update these terms at our discretion. Your continued use of the platform after changes are posted constitutes acceptance of the modified terms.</p>

  <h2>8. Contact Us</h2>
  <p>For questions or notices regarding these Terms &amp; Conditions, please contact us at <a href="mailto:info@deenislam.com">info@deenislam.com</a>.</p>
`;

const ABOUT_US_FALLBACK_HTML = `
  <h2>1. Who We Are</h2>
  <p><strong>Deen Islam</strong> is a modern, comprehensive, and authentic Islamic digital platform designed to help Muslims worldwide stay deeply connected with Islam in their everyday lives. Built with devotion, precision, and state-of-the-art web technology, Deen Islam unites essential Islamic knowledge, worship tools, and daily guidance into one clean, accessible, and user-friendly experience.</p>

  <h2>2. Our Mission &amp; Vision</h2>
  <p>Our mission is to make authentic Islamic knowledge and practical worship utilities accessible to every Muslim, anywhere, at any time. In a fast-paced digital world, we strive to provide a serene, distraction-free environment that inspires believers to learn the Holy Quran, practice the Sunnah, pray on time, and build lasting spiritual habits.</p>

  <h2>3. What We Offer</h2>
  <ul>
    <li><strong>Al-Quran Online:</strong> Complete 114 Surahs with Arabic calligraphy, phonetics, verse-by-verse audio recitations by renowned Qaris (Mishary Alafasy, Abdul Basit, Al-Sudais), and translations in 195+ world languages.</li>
    <li><strong>Authentic Hadith Collections:</strong> Verified hadith from primary canonical compilations including Sahih al-Bukhari, Sahih Muslim, Sunan an-Nasa'i, Sunan Abi Dawud, Jami' at-Tirmidhi, and Sunan Ibn Majah with sanad authentication and chapter taxonomy.</li>
    <li><strong>Accurate Prayer Times &amp; 3D Qibla Compass:</strong> Real-time prayer calculation algorithms customized for all global cities, based on major authorities (Muslim World League, Umm Al-Qura Makkah, ISNA, Karachi, Egypt).</li>
    <li><strong>Islamic Books &amp; Tafsir Library:</strong> Classical and contemporary treatises on Adab, Fiqh, Aqidah, Seerah, and Quranic exegesis (Tafsir Ibn Kathir).</li>
    <li><strong>Daily Worship Utilities:</strong> Digital Tasbih counter, Hijri calendar events, Ramadan Sehri &amp; Iftar schedules, daily Ayah &amp; Hadith reminders, and Duas from Hisnul Muslim.</li>
  </ul>

  <h2>4. Scholarly Authenticity &amp; Editorial Standards</h2>
  <p>Every piece of religious content on Deen Islam is cross-referenced against authentic classical texts and verified by our editorial board. We adhere strictly to the Ahlus Sunnah wal Jama'ah tradition, emphasizing peace, knowledge, upright moral character (Adab), and genuine devotion to Allah and His Messenger ﷺ.</p>

  <h2>5. High Technology &amp; Family-Friendly Ethical Standards</h2>
  <p>Deen Islam is engineered for blazing-fast performance, full mobile responsiveness, and high accessibility. We strictly enforce family-friendly, ethical advertising standards, ensuring that any advertisements shown on our platform adhere to strict Google AdSense family safety guidelines.</p>

  <h2>6. Editorial Team &amp; Contact</h2>
  <p>Deen Islam is maintained by an independent team of Islamic content researchers, software engineers, and community contributors based in Dhaka, Bangladesh, serving a worldwide Ummah.</p>
  <ul>
    <li><strong>Email:</strong> <a href="mailto:info@deenislam.com">info@deenislam.com</a></li>
    <li><strong>Support &amp; Feedback:</strong> <a href="/contact">Visit our Contact Page</a></li>
    <li><strong>Official Website:</strong> <a href="https://deenislam.app">https://deenislam.app</a></li>
  </ul>
`;

function ManagedInfoPage({
  endpoint,
  fallbackTitle,
  fallbackSubtitle,
  fallbackBody = "",
}: {
  endpoint: string;
  fallbackTitle: string;
  fallbackSubtitle: string;
  fallbackBody?: string;
}) {
  const [content, setContent] = useState<ManagedInfoContent>({
    title: fallbackTitle,
    subtitle: fallbackSubtitle,
    body: fallbackBody || "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const response = await fetch(`${API}${endpoint}?refresh=${Date.now()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const result = await response.json();
        if (response.ok && result.data && result.data.body) {
          setContent({
            title: result.data.title || fallbackTitle,
            subtitle: result.data.subtitle || fallbackSubtitle,
            body: result.data.body,
          });
        }
      }
    } catch (reason) {
      if (!fallbackBody) {
        setError(reason instanceof Error ? reason.message : "Unable to load content");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [endpoint]);

  return (
    <div className='managed-info-page'>
      <section className='managed-hero'>
        <span className='managed-hero-badge'>☾ DEEN ISLAM OFFICIAL</span>
        <h1>{content.title}</h1>
        <p>{content.subtitle}</p>
        <div className='managed-hero-meta'>
          <span>Verified Islamic Document</span>
          <span>·</span>
          <span>Last Updated: October 2026</span>
        </div>
      </section>

      <div className='managed-content-wrapper'>
        <article className='managed-rich-card'>
          {loading ? (
            <div className='managed-loading-state'>
              <i className='managed-spinner' />
              <p>Loading verified content…</p>
            </div>
          ) : error ? (
            <div className='managed-error-state'>
              <p>{error}</p>
              <button type='button' onClick={() => void load()}>
                Try Again
              </button>
            </div>
          ) : (
            <div
              className='managed-rich-content deen-rich-content'
              dangerouslySetInnerHTML={{ __html: content.body }}
            />
          )}
        </article>

        <section className='managed-contact-footer'>
          <div>
            <h3>Have questions regarding this document?</h3>
            <p>Our legal and support team is available to assist you with any inquiries.</p>
          </div>
          <a href='mailto:info@deenislam.com' className='managed-email-btn'>
            Contact Support →
          </a>
        </section>
      </div>
    </div>
  );
}

function SupportContent({ feature }: { feature: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [sent, setSent] = useState(false);

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setNotice("");
    setSent(false);
    try {
      const response = await fetch(`${API}/api/contact-support`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject,
          message,
          source: "Website",
          website: "",
        }),
      });
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json"))
        throw new Error(
          "Contact service is unavailable. Please try again later.",
        );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Unable to send your message.");
      setSent(true);
      setNotice(
        result.message || "Your message has been sent successfully.",
      );
      setSubject("");
      setMessage("");
    } catch (reason) {
      setNotice(
        reason instanceof Error ? reason.message : "Unable to send your message.",
      );
    } finally {
      setSending(false);
    }
  };

  if (feature === "Contact") {
    return (
      <div className='support-page contact-page'>
        <section className='contact-hero'>
          <span className='managed-hero-badge'>✉ GET IN TOUCH</span>
          <h1>We would love to hear from you</h1>
          <p>Send feedback, report an issue or ask for assistance. Our team is here for you.</p>
        </section>
        <div className='support-contact-grid'>
          <section className='contact-info'>
            <div>
              <small>DIRECT SUPPORT</small>
              <h2>Contact Information</h2>
              <p>Our dedicated support team is ready to help with your questions, feedback and technical inquiries.</p>
            </div>
            <div className='contact-methods'>
              <a href='mailto:info@deenislam.com'>
                <span style={{ fontSize: "24px" }}>✉</span>
                <span>
                  <small style={{ color: "#7a9b8c", display: "block" }}>EMAIL US ANYTIME</small>
                  <b>info@deenislam.com</b>
                </span>
              </a>
            </div>
            <aside style={{ padding: "16px", borderRadius: "12px", background: "#f1f8f4", border: "1px solid #d8ede1" }}>
              <b style={{ color: "#06573c", display: "block", marginBottom: "4px" }}>⚡ Typical Response Time</b>
              <span style={{ fontSize: "13px", color: "#4c6c5c" }}>We typically review and respond within 24–48 hours.</span>
            </aside>
          </section>

          <form className='contact-form' onSubmit={sendMessage}>
            <div>
              <small style={{ color: "#9e7311", fontWeight: 800 }}>SUPPORT TICKET</small>
              <h2 style={{ margin: "6px 0 10px", fontSize: "20px", color: "#06573c" }}>Send us a message</h2>
              <p style={{ margin: 0, fontSize: "13.5px", color: "#557265" }}>
                Complete the form below and your message will be delivered securely to our team.
              </p>
            </div>

            <div className='contact-form-row'>
              <label>
                Your Name
                <input
                  required
                  minLength={2}
                  placeholder='e.g. Abdullah Rahman'
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <label>
                Email Address
                <input
                  required
                  type='email'
                  placeholder='you@example.com'
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
            </div>

            <label>
              Subject
              <input
                required
                minLength={3}
                placeholder='How can we assist you?'
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              />
            </label>

            <label>
              Message
              <textarea
                required
                minLength={10}
                rows={5}
                placeholder='Describe your question, issue or feedback in detail...'
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
            </label>

            {notice && (
              <p
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  fontSize: "13px",
                  fontWeight: 600,
                  background: sent ? "#e4f4ea" : "#feebe8",
                  color: sent ? "#08754f" : "#c53030",
                }}
              >
                {notice}
              </p>
            )}

            <button type='submit' disabled={sending}>
              {sending ? "Sending message…" : "Send Message"}
              <span aria-hidden='true'>→</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className='managed-info-page'>
      <section className='managed-hero'>
        <span className='managed-hero-badge'>☾ DEEN ISLAM OFFICIAL</span>
        <h1>{feature}</h1>
        <p>Official legal terms and service documentation for Deen Islam.</p>
        <div className='managed-hero-meta'>
          <span>Verified Islamic Document</span>
          <span>·</span>
          <span>Last Updated: October 2026</span>
        </div>
      </section>

      <div className='managed-content-wrapper'>
        <article className='managed-rich-card'>
          <div className='managed-rich-content'>
            <h2>Acceptance of Terms</h2>
            <p>
              By accessing and using Deen Islam, you agree to comply with and be bound by these terms, conditions, and applicable laws. If you do not agree with any part of these terms, please discontinue use of the service.
            </p>

            <h2>Service & Authentic Islamic Resources</h2>
            <p>
              Deen Islam provides educational, prayer-support, and authentic Islamic knowledge resources. While content is thoroughly referenced against verified classical sources, it is not a substitute for formal scholarly rulings from local Islamic councils.
            </p>

            <h2>Acceptable Use & User Conduct</h2>
            <p>
              You agree to use Deen Islam for lawful, spiritual, and educational purposes. You may not attempt unauthorized access, disrupt service operations, or scrape copyrighted assets.
            </p>

            <h2>Account Security & Privacy</h2>
            <p>
              You are responsible for safeguarding your credentials and personal settings. Deen Islam adheres to strict privacy standards to ensure your personal data remains confidential.
            </p>

            <h2>Contact Information</h2>
            <p>
              Questions regarding these terms can be directed to our team at{" "}
              <a href='mailto:info@deenislam.com'>info@deenislam.com</a>.
            </p>
          </div>
        </article>

        <section className='managed-contact-footer'>
          <div>
            <h3>Have questions regarding this document?</h3>
            <p>Our legal and support team is available to assist you with any inquiries.</p>
          </div>
          <a href='mailto:info@deenislam.com' className='managed-email-btn'>
            Contact Support →
          </a>
        </section>
      </div>
    </div>
  );
}

function getBookCoverTheme(title: string, category = ""): {
  bgGradient: string;
  accentColor: string;
  borderColor: string;
  arabicTitle?: string;
  icon: string;
} {
  const lower = (title + " " + category).toLowerCase();
  if (lower.includes("riyad") || lower.includes("saliheen") || lower.includes("hadith")) {
    return {
      bgGradient: "linear-gradient(145deg, #042e20 0%, #0a583e 50%, #032117 100%)",
      accentColor: "#f7e394",
      borderColor: "rgba(247, 227, 148, 0.45)",
      arabicTitle: /riyad.*(?:saliheen|salihin)/i.test(title) ? "رياض الصالحين" : undefined,
      icon: "🕌",
    };
  }
  if (lower.includes("adab") || lower.includes("manner") || lower.includes("pdf")) {
    return {
      bgGradient: "linear-gradient(145deg, #350b18 0%, #63162e 50%, #24050d 100%)",
      accentColor: "#fce79f",
      borderColor: "rgba(252, 231, 159, 0.45)",
      icon: "📜",
    };
  }
  if (lower.includes("knowledge") || lower.includes("path") || lower.includes("ilm")) {
    return {
      bgGradient: "linear-gradient(145deg, #091d3d 0%, #163b74 50%, #061124 100%)",
      accentColor: "#fce79f",
      borderColor: "rgba(252, 231, 159, 0.45)",
      icon: "📖",
    };
  }
  return {
    bgGradient: "linear-gradient(145deg, #2e1a06 0%, #59330c 50%, #1d1002 100%)",
    accentColor: "#f5d582",
    borderColor: "rgba(245, 213, 130, 0.45)",
    icon: "📚",
  };
}

function BookCoverVisual({
  item,
  onBookmark,
}: {
  item: LibraryBook;
  onBookmark: (e: React.MouseEvent) => void;
}) {
  const theme = getBookCoverTheme(item.title, item.category || "");
  const [saved, setSaved] = useState(false);

  return (
    <div
      className='app-book-cover'
      style={{
        background: theme.bgGradient,
      }}
    >
      {/* 3D Spine & Sheen Overlays */}
      <div className='book-spine-crease' />
      <div className='book-cover-sheen' />

      {/* Actual Cover image or Majestic Islamic Artwork */}
      {item.coverImageUrl ? (
        <img src={item.coverImageUrl} alt={item.title} className='book-actual-img' />
      ) : (
        <div className='book-ornamental-frame' style={{ borderColor: theme.borderColor }}>
          {/* 4 Corner Arabesque Stars */}
          <span className='corner-ornament corner-tl' style={{ color: theme.accentColor }}>✦</span>
          <span className='corner-ornament corner-tr' style={{ color: theme.accentColor }}>✦</span>
          <span className='corner-ornament corner-bl' style={{ color: theme.accentColor }}>✦</span>
          <span className='corner-ornament corner-br' style={{ color: theme.accentColor }}>✦</span>

          {/* Top Bismillah in Calligraphy */}
          <div className='cover-bismillah' style={{ color: theme.accentColor }}>
            بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </div>

          <div className='cover-header-tag' style={{ color: theme.accentColor }}>
            ★ DEEN ISLAM CLASSICS ★
          </div>

          {/* Center Medallion & Full Title */}
          <div className='cover-center-content'>
            <div className='cover-medallion-icon' style={{ borderColor: theme.borderColor }}>
              <span className='cover-icon-symbol'>{theme.icon}</span>
            </div>

            <h4 className='cover-main-title' style={{ color: theme.accentColor }}>
              {item.title}
            </h4>

            {theme.arabicTitle && (
              <div className='cover-arabic-title' style={{ color: theme.accentColor }}>
                {theme.arabicTitle}
              </div>
            )}
          </div>

          {/* Cover author */}
          <div className='cover-bottom-meta'>
            <div className='cover-author-text' style={{ color: theme.accentColor }}>
              {item.author || "DeenIslam Editorial"}
            </div>
          </div>
        </div>
      )}

      {/* Floating Category Tag */}
      <span className='cover-category-badge'>
        {item.category || "Islamic Book"}
      </span>

      {/* Glassmorphic Bookmark Button */}
      <button
        type='button'
        className={`cover-bookmark-btn ${saved ? "saved" : ""}`}
        aria-label={`Bookmark ${item.title}`}
        onClick={(event) => {
          event.stopPropagation();
          setSaved(!saved);
          onBookmark(event);
        }}
        title='Save to Bookmarks'
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill={saved ? "#d4af37" : "none"} stroke={saved ? "#d4af37" : "#ffffff"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
      </button>
    </div>
  );
}

function IslamicBooks({
  query,
  language,
}: {
  query: string;
  language: string;
}) {
  const [rows, setRows] = useState<LibraryBook[]>([]),
    [reload, setReload] = useState(0),
    [selected, setSelected] = useState<LibraryBook | null>(null),
    [selectedPart, setSelectedPart] = useState<number | null>(null),
    [selectedPage, setSelectedPage] = useState(0),
    [search, setSearch] = useState(""),
    [grid, setGrid] = useState(true),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    json(
      `/api/books?language=${encodeURIComponent(language)}&refresh=${Date.now()}`,
    )
      .then((body) => {
        if (active)
          setRows(
            (Array.isArray(body.data) ? body.data : []).filter(
              (item: LibraryBook) =>
                item.slug !== "daily-adab-pdf-demo" &&
                !["Sahaba", "Male Sahaba", "Female Sahabiyat", "Amol"].includes(
                  item.category || "",
                ),
            ),
          );
      })
      .catch(
        (reason) =>
          active &&
          setError(
            reason instanceof Error ? reason.message : "Unable to load books.",
          ),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [language, reload]);
  const shown = useMemo(() => {
    const value = (search || query).trim().toLowerCase();
    return rows.filter(
      (item) =>
        !value ||
        `${item.title} ${item.author || ""} ${item.category || ""}`
          .toLowerCase()
          .includes(value),
    );
  }, [rows, query, search]);
  const loadingFirstBooks = loading && rows.length === 0;
  const statusTime = Date.now();
  const bookRequest = useRef(0);
  const partSlugs = (book: LibraryBook) => {
    const used = new Set<string>();
    return (book.pages?.length ? book.pages : [{ title: book.title }]).map((part, index) => {
      const base = (part.title || book.title || `part-${index + 1}`).normalize('NFKC').toLowerCase().replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-+|-+$/g, '') || `part-${index + 1}`;
      let slug = base, suffix = 2;
      while (used.has(slug)) slug = `${base}-${suffix++}`;
      used.add(slug);
      return slug;
    });
  };
  const bookUrl = (book: LibraryBook, part?: number, page = 0) => '/islamic-books/' + encodeURIComponent(book.slug) + (part === undefined ? '' : '/' + encodeURIComponent(partSlugs(book)[part]) + '/page-' + (page + 1));
  const navigateBook = (part: number | null, page = 0) => {
    if (!selected) return;
    setSelectedPart(part); setSelectedPage(page);
    const href = bookUrl(selected, part ?? undefined, page);
    window.history.pushState({}, '', href);
    saveRecentReading({ key: selected.slug, title: selected.title, detail: part === null ? "" : `Part ${part + 1} ? Page ${page + 1}`, href, cover: selected.coverImageUrl ?? "" });
  };
  const open = async (item: LibraryBook, updateUrl = true, routePart: number | string | null = null, routePage = 0) => {
    if (!item.slug) return;
    const request = ++bookRequest.current;
    setLoading(true); setError('');
    try {
      const body = await json('/api/books/' + encodeURIComponent(item.slug) + '?language=' + encodeURIComponent(language) + '&refresh=' + Date.now());
      if (request !== bookRequest.current) return;
      const book = body.data as LibraryBook;
      if (!book?.slug) throw Error('Book not found.');
      const count = book.pages?.length || 1;
      const resolved = typeof routePart === 'string' ? partSlugs(book).indexOf(routePart) : routePart;
      if (resolved === -1) throw Error('Book part not found.');
      const part = resolved === null ? (count === 1 ? 0 : null) : Math.min(Math.max(0, resolved), count - 1);
      const partData = part !== null ? book.pages?.[part] : undefined;
      const pages = partData?.pages?.length || 1;
      const page = Math.min(Math.max(0, routePage), pages - 1);
      setSelected(book); setSelectedPart(part); setSelectedPage(page);
      const url = bookUrl(book, part ?? undefined, page);
      saveRecentReading({ key: book.slug, title: book.title, detail: part === null ? "" : `Part ${part + 1} ? Page ${page + 1}`, href: url, cover: book.coverImageUrl ?? "" });
      if (updateUrl) window.history.pushState({}, '', url);
      else if (window.location.pathname !== url) window.history.replaceState({}, '', url);
    } catch (reason) {
      if (request === bookRequest.current) { setSelected(null); setError(reason instanceof Error ? reason.message : 'Unable to open book.'); }
    } finally { if (request === bookRequest.current) setLoading(false); }
  };
  useEffect(() => {
    const syncPath = () => {
      const path = window.location.pathname.split('/').filter(Boolean);
      if (path[0] !== 'islamic-books') return;
      if (!path[1]) { bookRequest.current++; setSelected(null); setSelectedPart(null); setSelectedPage(0); setError(''); return; }
      try {
        const slug = decodeURIComponent(path[1]);
        const part = /^part-[1-9][0-9]*$/.test(path[2] || '') ? Number(path[2].slice(5)) - 1 : path[2] ? decodeURIComponent(path[2]) : null;
        const page = /^page-[1-9][0-9]*$/.test(path[3] || '') ? Number(path[3].slice(5)) - 1 : 0;
        void open({ slug } as LibraryBook, false, part, page);
      } catch { setError('Invalid book URL.'); }
    };
    syncPath(); window.addEventListener('popstate', syncPath);
    return () => { bookRequest.current++; window.removeEventListener('popstate', syncPath); };
  }, [language, reload]);
  if (selected) {
    const isPdfBook =
      selected.category === "PDF Books" || Boolean(selected.extraction?.sourceFile);
    const parts = selected.pages?.length
      ? selected.pages.map((part) => ({
          title: part.title || selected.title,
          description: part.description || "",
          reference: part.reference || "",
          pages: part.pages?.length
            ? part.pages.map(page => ({ content: page.text || page.markdown || "", imageUrl: page.imageUrl || "", imageWidth: page.imageWidth || 0, imageHeight: page.imageHeight || 0 }))
            : [{ content: part.text || part.markdown || "", imageUrl: part.imageUrl || "", imageWidth: part.imageWidth || 0, imageHeight: part.imageHeight || 0 }],
        }))
      : [{ title: selected.title, description: "", reference: selected.sourceUrl || "", pages: [{ content: selected.content || "", imageUrl: "", imageWidth: 0, imageHeight: 0 }] }];
    const activePart = selectedPart ?? (parts.length === 1 ? 0 : null);
    if (activePart !== null) {
      const part = parts[activePart], activePage = part.pages[selectedPage], content = activePage?.content || "";
      return <div data-content-section={isPdfBook ? "pdf_books" : "books"} data-content-id={`${selected.slug || selected.title}/part-${activePart + 1}/page-${selectedPage + 1}`} data-content-title={`${selected.title} ? ${part.title}`} className={`amol-reader sahaba-detail-reader islamic-book-reading${isPdfBook ? " pdf-book-reader" : ""}`}>
        <button className='section-back' onClick={() => {
          setSelectedPage(0);
          if (parts.length === 1) {
            setSelected(null);
            window.history.pushState({}, "", "/islamic-books");
          } else navigateBook(null);
        }}>← {parts.length === 1 ? "All Books" : "All parts"}</button>
        <article>
          <header className='amol-reader-head sahaba-detail-head'>
            {selected.coverImageUrl ? <img src={selected.coverImageUrl} alt={selected.title} /> : <i className='amol-reader-mark'>◆</i>}
            <div><small>{selected.category || "ISLAMIC BOOK"}{parts.length > 1 ? ` · PART ${activePart + 1}` : ""}</small><h2>{parts.length === 1 ? selected.title : part.title}<ContentStatusBadge item={selected} contentKey={`book:${selected.id || selected.slug}`} reading /></h2><b>{selected.author || "DeenIslam Editorial"}</b></div>
          </header>
          {selectedPage === 0 && selected.description && !isPdfBook && (
            <div className='amol-reader-intro book-reader-description'>
              {/<[a-z][\s\S]*>/i.test(selected.description)
                ? <div className='deen-rich-content' dangerouslySetInnerHTML={{ __html: selected.description }} />
                : <p>{selected.description}</p>}
            </div>
          )}
          <div className='amol-reader-content'><section><span>PAGE {selectedPage + 1} OF {part.pages.length}</span>{activePage?.imageUrl ? <img className='pdf-source-page' src={activePage.imageUrl} alt={`${selected.title} — page ${selectedPage + 1}`} /> : /<[a-z][\s\S]*>/i.test(content) ? <div className='deen-rich-content' dangerouslySetInnerHTML={{ __html: content }} /> : content.split(/\n{2,}/).filter(Boolean).map((paragraph,index)=><p key={index}>{paragraph.replace(/^#{1,6}\s+/,"")}</p>)}{part.reference && <aside><b>Reference</b><p>{part.reference}</p></aside>}</section></div>
          <nav className='sahaba-page-nav'><button disabled={selectedPage===0} onClick={()=>navigateBook(activePart, Math.max(0,selectedPage-1))}>← Previous page</button><span>{selectedPage+1} / {part.pages.length}</span><button disabled={selectedPage===part.pages.length-1} onClick={()=>navigateBook(activePart, Math.min(part.pages.length-1,selectedPage+1))}>Next page →</button></nav>
        </article>
      </div>;
    }
    const visibleParts = parts.flatMap((part, index) => {
      const pageText = part.pages.map(page => descriptionText(page.content));
      if (!part.pages.some((page, pageIndex) => page.imageUrl || pageText[pageIndex] || /<img\b/i.test(page.content))) return [];
      const summary = descriptionText(part.description) || pageText.find(Boolean) || descriptionText(selected.description);
      return [{ ...part, index, summary: summary.length > 200 ? summary.slice(0, 200).trimEnd() + "…" : summary }];
    });
    return <div className='amol-reader amol-overview sahaba-detail-reader islamic-book-overview'>
      <button className='section-back' onClick={() => { setSelected(null); window.history.pushState({},"","/islamic-books"); }}>← All Books</button>
      <header className='amol-profile sahaba-detail-profile'>
        {selected.coverImageUrl ? <img src={selected.coverImageUrl} alt={selected.title} /> : <div className='book-detail-fallback'>◆</div>}
        <div className='book-overview-copy'><span className='book-overview-label'>ISLAMIC BOOK LIBRARY</span><h2>{selected.title}<ContentStatusBadge item={selected} contentKey={`book:${selected.id || selected.slug}`} reading /></h2><b>{selected.author || 'DeenIslam Editorial'}</b><p>{descriptionText(selected.description) || "Read this Islamic book part by part."}</p><small>{visibleParts.length} {visibleParts.length===1?"PART":"PARTS"} · {visibleParts.reduce((total, part) => total + part.pages.length, 0)} PAGES</small></div>
      </header>
      <div className='amol-parts'>{visibleParts.map((part) => (
        <button key={part.index} onClick={() => navigateBook(part.index, 0)}>
          <span>PART {part.index + 1} · {part.pages.length} {part.pages.length === 1 ? "PAGE" : "PAGES"}</span>
          <h3>{part.title}</h3>
          {part.summary && <p>{part.summary}</p>}
          <footer>Open book part <b>›</b></footer>
        </button>
      ))}</div>
    </div>;
  }
  return (
    <div className='app-books'>
      {/* 1. HERO BANNER */}
      <div className='app-books-hero'>
        <div className='books-hero-content'>
          <span className='books-hero-eyebrow'>
            <span className='star-gold'>★</span> DEEN ISLAM AUTHENTIC CLASSICAL LIBRARY
          </span>
          <h2>Islamic Books &amp; Classical Literature</h2>
          <p>
            Explore and study authenticated Islamic books, classical Hadith collections, Tafsir, and comprehensive guides with verified sources.
          </p>
        </div>

        <div className='books-hero-stats'>
          {!loadingFirstBooks && (
            <div className='books-count-chip'>
              <span className='livePulseDot' />
              <b>{shown.length}</b>
              {loading ? <span role='status'>Refreshing…</span> : "Books Available"}
            </div>
          )}

          <div className='books-view-toggle'>
            <button
              type='button'
              className={grid ? "active" : ""}
              onClick={() => setGrid(true)}
              aria-label='Grid view'
              title='Grid view'
            >
              ▦
            </button>
            <button
              type='button'
              className={!grid ? "active" : ""}
              onClick={() => setGrid(false)}
              aria-label='List view'
              title='List view'
            >
              ▤
            </button>
          </div>
        </div>
      </div>

      {/* 2. SEARCH & QUICK CATEGORY FILTERS */}
      <div className='app-books-filter-suite'>
        <div className='books-search-wrapper'>
          <span className='search-icon'>🔍</span>
          <input
            type='search'
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder='Search books by title, author, or category...'
            aria-label='Search Islamic books'
          />
          {search && (
            <button
              type='button'
              className='clear-search-btn'
              onClick={() => setSearch("")}
              aria-label='Clear search'
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {loadingFirstBooks && (
        <div className='books-loading' role='status'>
          <span className='books-loading-book' aria-hidden='true'>
            <span />
          </span>
          <span>Loading books…</span>
        </div>
      )}
      <Status loading={false} error={error} />
      {error && <button className="section-back" disabled={loading} onClick={() => setReload(value => value + 1)}>Retry loading books</button>}

      {/* 3. BOOK CARDS GRID / LIST */}
      <div className={grid ? "app-books-grid" : "app-books-list"} aria-busy={loadingFirstBooks}>
        {shown.map((item) => (
          <article key={item.id || item.slug} onClick={() => open(item)}>
            {/* Visual Cover */}
            <BookCoverVisual
              item={item}
              onBookmark={(event) => {
                bookmark(item.title, "Islamic Books");
              }}
            />

            {/* Book Details */}
            <section className='app-book-details'>
              <div className='book-title-row'>
                <h3 title={item.title}>
                  <button
                    type='button'
                    className='book-title-button'
                    onClick={(event) => {
                      event.stopPropagation();
                      open(item);
                    }}
                  >
                    {item.title}
                  </button>
                </h3>
                <ContentStatusBadge item={item} now={statusTime} contentKey={`book:${item.id || item.slug}`} />
              </div>

              <div className='book-author-row'>
                <span className='author-icon'>✍️</span>
                <span className='author-name'>{item.author || "DeenIslam Editorial"}</span>
              </div>

              {descriptionText(item.description) && (
                <p className='app-book-description'>
                  {descriptionText(item.description)}
                </p>
              )}

            </section>
          </article>
        ))}
      </div>

      {!loading && !error && !shown.length && (
        <div className='empty-state'>
          <b>⌕</b>
          <h2>No books found</h2>
          <p>Try searching by title, author, or category.</p>
        </div>
      )}
    </div>
  );
}

const SAHABA_WEB_COVERS: Record<string, string> = {
  "sahabi-abu-bakr-as-siddiq": "sahabi-abu-bakr.png",
  "sahabi-umar-ibn-al-khattab": "sahabi-umar.png",
  "sahabi-uthman-ibn-affan": "sahabi-uthman.png",
  "sahabi-ali-ibn-abi-talib": "sahabi-ali.png",
  "sahabi-bilal-ibn-rabah": "sahabi-bilal.png",
  "sahabi-salman-al-farisi": "sahabi-salman.png",
  "sahabiyah-khadijah-bint-khuwaylid": "sahabiyah-khadijah.png",
  "sahabiyah-aisha-bint-abi-bakr": "sahabiyah-aisha.png",
  "sahabiyah-fatima-az-zahra": "sahabiyah-fatimah.png",
  "sahabiyah-asma-bint-abi-bakr": "sahabiyah-asma.png",
  "sahabiyah-umm-salama": "sahabiyah-umm-salama.png",
  "sahabiyah-nusaybah-bint-kab": "sahabiyah-nusaybah.png",
};
function SahabaLibrary({
  query,
  language,
  onBack,
}: {
  query: string;
  language: string;
  onBack: () => void;
}) {
  const [rows, setRows] = useState<LibraryBook[]>([]),
    [selected, setSelected] = useState<LibraryBook | null>(null),
    [selectedPart, setSelectedPart] = useState<number | null>(null),
    [selectedPage, setSelectedPage] = useState(0),
    [group, setGroup] = useState<"All" | "Male" | "Female">("All"),
    [search, setSearch] = useState(""),
    [grid, setGrid] = useState(true),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    json(
      `/api/books?section=sahaba&language=${encodeURIComponent(language)}&refresh=${Date.now()}`,
    )
      .then((body) => {
        if (active)
          setRows(
            (Array.isArray(body.data) ? body.data : []).filter(
              (item: LibraryBook) =>
                ["Sahaba", "Male Sahaba", "Female Sahabiyat"].includes(
                  item.category || "",
                ),
            ),
          );
      })
      .catch(
        (reason) =>
          active &&
          setError(
            reason instanceof Error ? reason.message : "Unable to load Sahaba.",
          ),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [language]);
  const openBiography = async (item: LibraryBook, updateUrl = true) => {
    setLoading(true);
    setError("");
    try {
      const body = await json(
        `/api/books/${encodeURIComponent(item.slug)}?language=${encodeURIComponent(language)}&refresh=${Date.now()}`,
      );
      setSelected(body.data);
      setSelectedPart(null);
      setSelectedPage(0);
      if (updateUrl)
        window.history.pushState({}, "", `/sahaba/${item.slug}`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to open biography.",
      );
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (!rows.length) return;
    const syncPath = () => {
      const parts = window.location.pathname.split("/").filter(Boolean);
      if (parts[0] !== "sahaba" || !parts[1]) {
        setSelected(null);
        setSelectedPart(null);
        return;
      }
      const item = rows.find((row) => row.slug === decodeURIComponent(parts[1]));
      if (item && selected?.slug !== item.slug) void openBiography(item, false);
    };
    syncPath();
    window.addEventListener("popstate", syncPath);
    return () => window.removeEventListener("popstate", syncPath);
  }, [rows, selected?.slug]);
  const shown = useMemo(() => {
    const value = (search || query).trim().toLowerCase();
    return rows.filter(
      (item) =>
        (group === "All" ||
          (group === "Male" && item.category === "Male Sahaba") ||
          (group === "Female" && item.category === "Female Sahabiyat")) &&
        (!value ||
          `${item.title} ${item.author || ""} ${item.category || ""}`
            .toLowerCase()
            .includes(value)),
    );
  }, [rows, group, query, search]);
  const cover = (item: LibraryBook) =>
    item.coverImageUrl ||
    `/images/sahaba/${SAHABA_WEB_COVERS[item.slug] || (item.category === "Female Sahabiyat" ? "sahabiyat-female-cover.png" : "sahaba-male-cover.png")}`;
  if (selected) {
    const parts = selected.pages?.length
      ? selected.pages.map((page) => ({
          title: page.title || "",
          description: page.description || "",
          reference: page.reference || "",
          pages: page.pages?.length
            ? page.pages.map(item => item.markdown || item.text || "")
            : [page.markdown || page.text || ""],
        }))
      : [{ title: selected.title, description: "", reference: selected.sourceUrl || "", pages: [selected.content || ""] }];
    if (selectedPart !== null) {
      const active = parts[selectedPart], activeContent = active.pages[selectedPage] || "";
      const richContent = normalizeRichHtml(activeContent);
      return (
        <div className='amol-reader sahaba-detail-reader'>
          <button className='section-back' onClick={() => setSelectedPart(null)}>
            ← All parts
          </button>
          <article>
            <header className='amol-reader-head sahaba-detail-head'>
              <img src={cover(selected)} alt={selected.title} />
              <div>
                <small>{selected.category || "SAHABA"} · BIOGRAPHY</small>
                <h2>{active.title || selected.title}<ContentStatusBadge item={selected} contentKey={`sahaba:${selected.id || selected.slug}`} reading /></h2>
                <b>{selected.author || "DeenIslam Editorial"}</b>
              </div>
            </header>
            <div className='amol-reader-content'>
              <section>
                <span>PART {selectedPart + 1} · PAGE {selectedPage + 1} OF {active.pages.length}</span>
                {hasRichHtml(activeContent) ? (
                  <div
                    className='admin-rich-content deen-rich-content'
                    dangerouslySetInnerHTML={{ __html: richContent }}
                  />
                ) : (
                  activeContent.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => (
                    <p key={index}>{paragraph.replace(/^#{1,6}\s+/, "").replace(/\*\*/g, "")}</p>
                  ))
                )}
                {active.reference && <aside><b>Source</b><p>{active.reference}</p></aside>}
              </section>
            </div>
            <nav className='sahaba-page-nav'>
              <button disabled={selectedPage === 0} onClick={() => setSelectedPage(value => Math.max(0, value - 1))}>← Previous page</button>
              <span>{selectedPage + 1} / {active.pages.length}</span>
              <button disabled={selectedPage === active.pages.length - 1} onClick={() => setSelectedPage(value => Math.min(active.pages.length - 1, value + 1))}>Next page →</button>
            </nav>
          </article>
        </div>
      );
    }
    return (
      <div className='amol-reader amol-overview sahaba-detail-reader'>
        <button className='section-back' onClick={() => {
          setSelected(null);
          window.history.pushState({}, "", "/sahaba");
        }}>
          ← All Sahaba
        </button>
        <header className='amol-profile sahaba-detail-profile'>
          <img src={cover(selected)} alt={selected.title} />
          <h2>{selected.title}<ContentStatusBadge item={selected} contentKey={`sahaba:${selected.id || selected.slug}`} reading /></h2>
          <p>{selected.description || "Read the complete biography and lessons."}</p>
          <small>{parts.length} {parts.length === 1 ? "PART" : "PARTS"}</small>
        </header>
        <div className='amol-parts'>
          {parts.map((part, index) => (
            <button key={index} onClick={() => { setSelectedPart(index); setSelectedPage(0); }}>
              <span>PART {index + 1} · {part.pages.length} {part.pages.length === 1 ? "PAGE" : "PAGES"}</span>
              <h3>{part.title || selected.title}</h3>
              <p>{part.description || part.pages.join(" ").replace(/<[^>]+>/g, " ").replace(/^#{1,6}\s+/gm, "").replace(/[\*_>`-]/g, "").replace(/\s+/g, " ").trim().slice(0, 260) || selected.description}</p>
              <footer>Read full biography <b>›</b></footer>
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className='app-books sahaba-library'>
      <button type='button' className='sahaba-back' onClick={onBack}>
        <b>‹</b> Back
      </button>
      <div className='prophets-heading sahaba-heading'>
        <i>✦</i>
        <div>
          <h2>Sahaba</h2>
          <p>Companions of Prophet Muhammad ﷺ</p>
        </div>
        <span>{rows.length}</span>
      </div>
      <label className='sahaba-search'>
        <b>⌕</b>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder='Search Sahaba by name...'
        />
        {search && (
          <button
            type='button'
            aria-label='Clear search'
            onClick={() => setSearch("")}
          >
            ×
          </button>
        )}
      </label>
      <div className='sahaba-tabs'>
        <button
          className={group === "All" ? "active" : ""}
          onClick={() => setGroup("All")}
        >
          All
        </button>
        <button
          className={group === "Male" ? "active" : ""}
          onClick={() => setGroup("Male")}
        >
          Male Sahaba
        </button>
        <button
          className={group === "Female" ? "active" : ""}
          onClick={() => setGroup("Female")}
        >
          Female Sahabiyat
        </button>
      </div>
      <header>
        <div>
          <h2>
            {group === "All"
              ? "Sahaba"
              : group === "Male"
                ? "Male Sahaba"
                : "Female Sahabiyat"}
          </h2>
          <p>{shown.length} available biographies</p>
        </div>
        <div className="sahaba-view-switch" role="group" aria-label="Biography layout">
          <button
            className={grid ? "active" : ""}
            onClick={() => setGrid(true)}
            aria-label='Grid view'
            aria-pressed={grid}
          >
            <LayoutGrid size={17} />
          </button>
          <button
            className={!grid ? "active" : ""}
            onClick={() => setGrid(false)}
            aria-label='List view'
            aria-pressed={!grid}
          >
            <List size={17} />
          </button>
        </div>
      </header>
      <Status loading={loading} error={error} />
      <div
        className={
          grid ? "app-books-grid sahaba-grid" : "app-books-list sahaba-list"
        }
      >
        {shown.map((item) => (
          <article
            key={item.id || item.slug}
          >
            <div className='app-book-cover'>
              <img src={cover(item)} alt="" loading="lazy" />
              <span>{item.category}</span>
              <button
                aria-label={`Bookmark ${item.title}`}
                onClick={(event) => {
                  event.stopPropagation();
                  bookmark(item.title, "Sahaba");
                }}
              >
                <Bookmark size={16} />
              </button>
            </div>
            <section>
              <h3><button type="button" className="sahaba-open-biography" onClick={() => void openBiography(item)}>{item.title}</button><ContentStatusBadge item={item} contentKey={`sahaba:${item.id || item.slug}`} /></h3>
              <p>{item.author || "DeenIslam Editorial"}</p>
              <small>{item.language || language.toUpperCase()}</small>
            </section>
          </article>
        ))}
      </div>
      {!loading && !error && !shown.length && (
        <div className='empty-state'>
          <b>⌕</b>
          <h2>No biographies found</h2>
          <p>Try another name or group.</p>
        </div>
      )}
    </div>
  );
}

function Lifestyle({ query, language }: { query: string; language: string }) {
  const [items, setItems] = useState<LifestyleItem[]>([]),
    [category, setCategory] = useState<LifestyleItem | null>(null),
    [chapter, setChapter] = useState<LifestyleItem | null>(null),
    [partIndex, setPartIndex] = useState<number | null>(null),
    [pageIndex, setPageIndex] = useState<number | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    json(
      `/api/islamic-lifestyle?language=${encodeURIComponent(language)}&refresh=${Date.now()}`,
    )
      .then((body) => {
        if (live) setItems(Array.isArray(body.data) ? body.data : []);
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [language]);
  const categories = useMemo(
    () =>
      items.filter(
        (item) =>
          item.kind === "category" &&
          `${item.title} ${item.subtitle} ${item.section}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [items, query],
  );
  const chapters = useMemo(
    () =>
      items.filter(
        (item) =>
          item.kind === "chapter" && item.parentCategorySlug === category?.slug,
      ),
    [items, category],
  );
  const push = (path: string) => {
    window.history.pushState({}, "", path);
    window.scrollTo({ top: 0 });
  };
  const lifestyleParts = chapter?.pages || [];
  const activePart = partIndex === null ? undefined : lifestyleParts[partIndex];
  const activePages = activePart?.pages || [];
  const activePage = pageIndex === null ? undefined : activePages[pageIndex];
  const activePageHtml = activePage?.markdown || activePage?.text || "";
  const chapterPath = `/islamic-lifestyle/${category?.slug || ""}/${chapter?.slug || ""}`;
  function openPart(index: number | null) {
    setPartIndex(index);
    const firstPage = index !== null && lifestyleParts[index]?.pages?.length;
    setPageIndex(firstPage ? 0 : null);
    const partPath = index === null ? chapterPath : `${chapterPath}/${index + 1}`;
    push(firstPage ? `${partPath}/1` : partPath);
  }
  function openPage(index: number) {
    if (partIndex === null) return;
    setPageIndex(index);
    push(`${chapterPath}/${partIndex + 1}/${index + 1}`);
  }
  useEffect(() => {
    if (!items.length) return;
    const sync = () => {
      const parts = window.location.pathname.split("/").filter(Boolean);
      if (parts[0] !== "islamic-lifestyle") return;
      const nextCategory =
        items.find(
          (item) => item.kind === "category" && item.slug === parts[1],
        ) || null;
      setCategory(nextCategory);
      const nextChapter = nextCategory && items.find(
        (item) => item.kind === "chapter" && item.slug === parts[2] &&
          item.parentCategorySlug === nextCategory.slug,
      );
      setChapter(nextChapter || null);
      const nextPartIndex = /^\d+$/.test(parts[3] || "") ? Number(parts[3]) - 1 : -1;
      const nextPart = nextChapter ? nextChapter.pages?.[nextPartIndex] : undefined;
      const nextPageIndex = /^\d+$/.test(parts[4] || "") ? Number(parts[4]) - 1 : -1;
      setPartIndex(nextPart ? nextPartIndex : null);
      const pages = nextPart?.pages || [];
      setPageIndex(pages[nextPageIndex] ? nextPageIndex : pages.length ? 0 : null);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [items]);
  const chapterNotes = chapter && (
    <>
    <LifestyleSection
      title='Practical action plan'
      rows={chapter.actions}
      checked
    />
    <LifestyleSection
      title='Common mistakes to avoid'
      rows={chapter.mistakes}
    />
    <LifestyleSection
      title='Daily self-check'
      rows={chapter.checklist}
      checked
    />
    {chapter.practice && (
      <aside>
        <b>PUT IT INTO PRACTICE</b>
        <p>{chapter.practice}</p>
      </aside>
    )}
    {chapter.reflection && (
      <aside className='reflection'>
        <b>REFLECT</b>
        <p>{chapter.reflection}</p>
      </aside>
    )}
    {chapter.summary && (
      <section>
        <h3>Chapter summary</h3>
        <p>{chapter.summary}</p>
      </section>
    )}
    {chapter.sources?.length ? (
      <section>
        <h3>Sources & study notes</h3>
        {chapter.sources.map((source) => (
          <a
            key={source.label}
            href={source.url || "#"}
            target='_blank'
            rel='noreferrer'
          >
            <b>{source.label}</b>
            <span>{source.note}</span>
          </a>
        ))}
      </section>
    ) : null}
    </>
  );
  if (chapter)
    return (
      <div className={`lifestyle-reader${lifestyleParts.length ? " lifestyle-reader--structured" : ""}${activePage ? " lifestyle-reader--reading" : ""}`}>
        <button
          className='section-back'
          onClick={() => {
            if (activePart) return openPart(null);
            setChapter(null);
            push(`/islamic-lifestyle/${category?.slug || ""}`);
          }}
        >
          ← {activePart ? "All parts" : category?.title || "Islamic Lifestyle"}
        </button>
        <article>
          {!activePage && (
            <header className='lifestyle-chapter-hero'>
              <p className='lifestyle-chapter-context'>{activePart ? chapter.title : category?.title || "Islamic Lifestyle"}</p>
              <h2>{activePart ? activePart.title || `Part ${(partIndex ?? 0) + 1}` : chapter.title}<ContentStatusBadge item={chapter} contentKey={`lifestyle:${chapter.id}`} reading /></h2>
              {!activePart && chapter.subtitle && <p className='lifestyle-lead'>{chapter.subtitle}</p>}
              {activePart?.reference && <p className='lifestyle-lead'>{activePart.reference}</p>}
            </header>
          )}
          {lifestyleParts.length > 0 && !activePart && (
            <section className='lifestyle-directory' aria-label="Parts">
              <h3>Choose a part</h3>
              <div className='lifestyle-chapters'>
                {lifestyleParts.map((part, index) => (
                  <button key={index} type="button" onClick={() => openPart(index)}>
                    <i aria-hidden="true">{String(index + 1).padStart(2, "0")}</i>
                    <span>
                      <strong>{part.title || `Part ${index + 1}`}</strong>
                      <small>{part.description || part.reference || `${part.pages?.length || 0} ${part.pages?.length === 1 ? "page" : "pages"}`}</small>
                    </span>
                    <b aria-hidden="true">›</b>
                  </button>
                ))}
              </div>
            </section>
          )}
          {activePart && !activePage && <p>No pages published in this part yet.</p>}
          {activePage && pageIndex !== null && partIndex !== null && (
            <section className='lifestyle-part-reader' aria-labelledby="lifestyle-reading-title">
              <header>
                <div className='lifestyle-reading-meta'>
                  <span>{chapter.title}</span>
                  <span>Page {pageIndex + 1} of {activePages.length}</span>
                </div>
                <h2 id="lifestyle-reading-title">{activePart?.title || `Part ${partIndex + 1}`}</h2>
                {activePart?.reference && <p>{activePart.reference}</p>}
              </header>
              <div className='deen-rich-content' dangerouslySetInnerHTML={{ __html: activePageHtml }} />
              {activePages.length > 1 && (
                <footer>
                  <button type="button" disabled={pageIndex <= 0} onClick={() => openPage(pageIndex - 1)}>← Previous page</button>
                  <button type="button" disabled={pageIndex >= activePages.length - 1} onClick={() => openPage(pageIndex + 1)}>Next page →</button>
                </footer>
              )}
            </section>
          )}
          {!lifestyleParts.length && chapter.quran?.arabic && (
            <blockquote>
              <b dir='rtl'>{chapter.quran.arabic}</b>
              {chapter.quran.meaning && <p>{chapter.quran.meaning}</p>}
              <small>{chapter.quran.reference}</small>
            </blockquote>
          )}
          {!lifestyleParts.length && <LifestyleSection
            title='Detailed explanation'
            rows={chapter.introduction}
          />}
          {!lifestyleParts.length && <LifestyleSection
            title='Key lessons'
            rows={chapter.lessons}
            numbered
          />}
          {!lifestyleParts.length && chapterNotes}
        </article>
      </div>
    );
  if (category)
    return (
      <div className='lifestyle-category'>
        <button
          className='section-back'
          onClick={() => {
            setCategory(null);
            push("/islamic-lifestyle");
          }}
        >
          ← All lifestyle guides
        </button>
        <div className='feature-hero'>
          <span>ISLAMIC LIFESTYLE GUIDANCE</span>
          <h2>{category.title}<ContentStatusBadge item={category} contentKey={"lifestyle:" + category.id} reading /></h2>
          <p>{category.subtitle}</p>
        </div>
        <div className='lifestyle-chapters'>
          {chapters.map((item, index) => (
            <button
              key={item.id}
              onClick={() => {
                setChapter(item);
                setPartIndex(null);
                setPageIndex(null);
                push(`/islamic-lifestyle/${category.slug}/${item.slug}`);
              }}
            >
              <i>{String(item.order || index + 1).padStart(2, "0")}</i>
              <span>
                <strong>{item.title}<ContentStatusBadge item={item} contentKey={`lifestyle:${item.id}`} /></strong>
                <small>{item.subtitle}</small>
              </span>
              <b>›</b>
            </button>
          ))}
        </div>
        {!chapters.length ? (
          <div className='empty-state'>
            <h2>No chapters published yet</h2>
            <p>
              New admin-managed chapters will appear here in both App and Web.
            </p>
          </div>
        ) : null}
      </div>
    );
  const sections = Array.from(
    new Set(categories.map((item) => item.section || "General Muslim Life")),
  );
  return (
    <div className='lifestyle-hub'>
      <a className='sahaba-back' href='/'>
        <b>‹</b> Back to Home
      </a>
      <div className='feature-hero'>
        <span>ONE SHARED APP & WEB LIBRARY</span>
        <h2>Islamic Lifestyle</h2>
        <p>
          {items.length} admin-managed guides and chapters ·{" "}
          {language.toUpperCase()} translation when available.
        </p>
      </div>
      <Status loading={loading} error={error} />
      {sections.map((section) => (
        <section key={section}>
          <h2>{section}</h2>
          <div className='lifestyle-grid'>
            {categories
              .filter(
                (item) => (item.section || "General Muslim Life") === section,
              )
              .map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setCategory(item);
                    push(`/islamic-lifestyle/${item.slug}`);
                  }}
                >
                  <i>{item.icon || "◆"}</i>
                  <strong>{item.title}<ContentStatusBadge item={item} contentKey={`lifestyle:${item.id}`} /></strong>
                  <p>{item.subtitle}</p>
                  <b>Read full guide →</b>
                </button>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
function LifestyleSection({
  title,
  rows,
  numbered = false,
  checked = false,
}: {
  title: string;
  rows?: string[];
  numbered?: boolean;
  checked?: boolean;
}) {
  if (!rows?.length) return null;
  return (
    <section>
      <h3>{title}</h3>
      {rows.map((row, index) => (
        <p className='lifestyle-row' key={row}>
          <i>{checked ? "✓" : numbered ? index + 1 : "•"}</i>
          <span>{row}</span>
        </p>
      ))}
    </section>
  );
}
const WEB_SAJDAH_AYAHS = new Set([
  "7:206",
  "13:15",
  "16:50",
  "17:109",
  "19:58",
  "22:18",
  "22:77",
  "25:60",
  "27:26",
  "32:15",
  "38:24",
  "41:38",
  "53:62",
  "84:21",
  "96:19",
]);
function groupAyahsByPage(ayahs: Ayah[]) {
  const pages = new Map<number, Ayah[]>();
  for (const ayah of ayahs) {
    const page = Math.max(1, Math.ceil(ayah.numberInSurah / 10));
    pages.set(page, [...(pages.get(page) || []), ayah]);
  }
  return [...pages.entries()];
}
function WebFullQuran({
  language,
  translate,
}: {
  language: string;
  translate: (text: string) => string;
}) {
  const [juzs, setJuzs] = useState<
      Array<{ number: number; sections: Array<Surah & { ayahs: Ayah[] }> }>
    >([]),
    [nextJuz, setNextJuz] = useState(1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const sentinel = useRef<HTMLDivElement | null>(null);
  const loadNext = async () => {
    if (busy || nextJuz > 30) return;
    const number = nextJuz;
    setBusy(true);
    setError("");
    try {
      const response = await json(
        `/api/quran/juz/${number}?language=${encodeURIComponent(language)}`,
      );
      setJuzs((current) =>
        current.some((item) => item.number === number)
          ? current
          : [...current, response.data],
      );
      setNextJuz(number + 1);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to load Quran pages.",
      );
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    setJuzs([]);
    setNextJuz(1);
    setError("");
  }, [language]);
  useEffect(() => {
    if (nextJuz === 1 && !juzs.length && !busy) void loadNext();
  }, [nextJuz, juzs.length, busy]);
  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadNext();
      },
      { rootMargin: "500px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [nextJuz, busy]);
  return (
    <div className='web-mushaf'>
      <header>
        <small>{translate("Full Arabic Mushaf").toUpperCase()}</small>
        <h2>القرآن الكريم</h2>
        <p>
          {translate("Al-Fatihah to An-Nas")} · {translate("Arabic only")} ·{" "}
          {translate("Scroll to continue reading")}
        </p>
      </header>
      {juzs.map((juz) => (
        <section className='web-mushaf-juz' key={juz.number}>
          <div className='web-juz-divider'>
            <i />
            <b>
              {translate("Juz").toUpperCase()} {juz.number} · الجزء {juz.number}
            </b>
            <i />
          </div>
          {juz.sections.map((section) => (
            <article
              className='web-mushaf-surah'
              key={`${juz.number}-${section.number}`}
            >
              {section.number !== 1 &&
              section.number !== 9 &&
              section.ayahs[0]?.numberInSurah === 1 ? (
                <div className='web-bismillah' aria-label='Bismillah' />
              ) : null}
              <div className='web-mushaf-pages'>
                {groupAyahsByPage(section.ayahs).map(([page, pageAyahs]) => (
                  <section
                    className='web-mushaf-page'
                    key={`${section.number}-page-${page}`}
                  >
                    <header className='web-page-banner'>
                      <div className='web-page-orb'>
                        <small>{translate("Juz")}</small>
                        <b>{juz.number}</b>
                      </div>
                      <div className='web-page-surah'>
                        <strong dir='rtl'>{section.name}</strong>
                        <b>{translate("Surah")} {section.englishName}</b>
                        <small>
                          {translate("Page").toUpperCase()} {page} {translate("of").toUpperCase()} 604
                        </small>
                      </div>
                      <div className='web-page-orb'>
                        <small>{translate("Page")}</small>
                        <b>{page}</b>
                      </div>
                    </header>
                    <div className='web-page-flow'>
                      <div className='web-page-crown'>— ❖ —</div>
                      {pageAyahs.map((ayah) => {
                        const sajdah = WEB_SAJDAH_AYAHS.has(
                          `${section.number}:${ayah.numberInSurah}`,
                        );
                        return (
                          <section
                            className='web-mushaf-ayah'
                            key={`${section.number}-${ayah.numberInSurah}`}
                          >
                            <span className='web-ayah-count'>
                              <i>{ayah.numberInSurah}</i>
                            </span>
                            <p dir='rtl'>
                              {ayah.text}
                              {sajdah ? <mark> ۩ SAJDAH</mark> : null}
                            </p>
                            <button
                              className='web-ayah-audio'
                              aria-label={`Play ayah ${ayah.numberInSurah}`}
                            >
                              ◖
                            </button>
                          </section>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </article>
          ))}
        </section>
      ))}
      <div className='web-mushaf-loader' ref={sentinel}>
        {busy ? (
          <span className='loader' />
        ) : error ? (
          <>
            <p>{error}</p>
            <button onClick={() => void loadNext()}>
              {translate("Try again")}
            </button>
          </>
        ) : nextJuz > 30 ? (
          <b>صَدَقَ اللَّهُ الْعَظِيمُ</b>
        ) : null}
      </div>
    </div>
  );
}
function Quran({
  tafsir,
  query,
  onQueryChange,
  language,
  translate,
}: {
  tafsir: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  language: string;
  translate: (text: string) => string;
}) {
  const [list, setList] = useState<Surah[]>([]),
    [selected, setSelected] = useState<Surah | null>(null),
    [selectedJuz, setSelectedJuz] = useState<{
      number: number;
      sections: Array<Surah & { ayahs: Ayah[] }>;
    } | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [browseMode, setBrowseMode] = useState<
      "quran" | "surah" | "juz" | "sajdah"
    >("quran");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    json("/api/quran/surahs?language=" + encodeURIComponent(language))
      .then((x) => {
        if (active) setList(x.data || []);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language]);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    setLoading(true);
    setError("");
    json(
      "/api/quran/surahs/" +
        selected.number +
        "?language=" +
        encodeURIComponent(language),
    )
      .then((x) => {
        if (active) setSelected(x.data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language]);
  const shown = useMemo(
    () =>
      list.filter((s) =>
        `${s.number} ${s.englishName} ${s.name} ${s.englishNameTranslation}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [list, query],
  );
  const surahSlug = (s: Surah) =>
    s.englishName
      .toLowerCase()
      .replace(/^surah\s+/, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const open = async (s: Surah, push = true) => {
    setLoading(true);
    setError("");
    try {
      const x = await json(
        `/api/quran/surahs/${s.number}?language=${encodeURIComponent(language)}`,
      );
      setSelected(x.data);
      if (push) {
        const base = tafsir ? "tafsir" : "quran";
        window.history.pushState(
          {},
          "",
          `/${base}/${surahSlug(s)}/surah-${s.number}`,
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load Surah");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (!list.length) return;
    const base = tafsir ? "tafsir" : "quran";
    const sync = () => {
      const parts = window.location.pathname.split("/").filter(Boolean);
      if (parts[0] !== base) return;
      const requestedSurah = Number(new URLSearchParams(window.location.search).get("surah"));
      if (requestedSurah) {
        const match = list.find((item) => item.number === requestedSurah);
        if (match && selected?.number !== match.number) void open(match, false);
        return;
      }
      if (!parts[1]) {
        setSelected(null);
        return;
      }
      const number = Number((parts[2] || "").replace(/^surah-/, "")),
        match = list.find(
          (item) =>
            (number && item.number === number) || surahSlug(item) === parts[1],
        );
      if (match && selected?.number !== match.number) void open(match, false);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [list, tafsir, language]);
  useEffect(() => {
    if (!selected) return;
    const ayah = Number(new URLSearchParams(window.location.search).get("ayah"));
    if (!ayah) return;
    const timer = window.setTimeout(() => {
      document.getElementById(`ayah-${selected.number}-${ayah}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [selected]);
  useEffect(() => {
    if (!selected || tafsir || !Array.isArray(selected.ayahs)) return;
    const ayahs = selected.ayahs;
    const href = `/quran/${surahSlug(selected)}/surah-${selected.number}`;
    const target = Number(new URLSearchParams(window.location.search).get("ayah"));
    const save = (ayah: number) => saveRecentReading({
      key: "quran", title: `Surah ${selected.englishName}`, detail: `Ayah ${ayah}`,
      href: `${href}?ayah=${ayah}`, cover: "",
      percent: Math.min(100, Math.round(100 * ayah / Math.max(1, ayahs.length))),
    });
    save(target || 1);
    let reachedTarget = !target;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).map(entry => Number(entry.target.id.split("-").pop())).sort((a, b) => a - b);
      if (!reachedTarget && visible.includes(target)) reachedTarget = true;
      if (reachedTarget && visible[0]) save(visible[0]);
    }, { rootMargin: "-25% 0px -55% 0px" });
    ayahs.forEach((ayah: { numberInSurah: number }) => {
      const element = document.getElementById(`ayah-${selected.number}-${ayah.numberInSurah}`);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [selected, tafsir]);
  const closeSurah = () => {
    setSelected(null);
    window.history.pushState({}, "", tafsir ? "/tafsir" : "/quran");
  };
  const openJuz = async (number: number) => {
    setLoading(true);
    setError("");
    try {
      const response = await json(
        `/api/quran/juz/${number}?language=${encodeURIComponent(language)}`,
      );
      setSelectedJuz(response.data);
      window.history.pushState({}, "", `/quran/juz-${number}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load Juz");
    } finally {
      setLoading(false);
    }
  };
  if (selectedJuz)
    return (
      <div className='reader juz-reader'>
        <button
          className='section-back'
          onClick={() => {
            setSelectedJuz(null);
            window.history.pushState({}, "", "/quran");
          }}
        >
          ← {translate("All Juz")}
        </button>
        <div className='reader-title'>
          <span>{selectedJuz.number}</span>
          <div>
            <h2>{translate("Juz")} {selectedJuz.number}</h2>
            <p>{selectedJuz.sections.length} {translate("Surahs")}</p>
          </div>
          <b>الجزء {selectedJuz.number}</b>
        </div>
        {selectedJuz.sections.map((section) => (
          <section className='juz-reader-section' key={section.number}>
            <header>
              <div>
                <strong>{section.englishName}</strong>
                <small>{section.englishNameTranslation}</small>
              </div>
              <b>{section.name}</b>
            </header>
            {section.ayahs.map((ayah) => (
              <article key={`${section.number}-${ayah.numberInSurah}`}>
                <span>
                  {section.number}:{ayah.numberInSurah}
                </span>
                <p dir='rtl'>{ayah.text}</p>
                {ayah.transliteration && <em>{ayah.transliteration}</em>}
                <strong>{ayah.translation}</strong>
                <div>
                  <button
                    onClick={() =>
                      bookmark(
                        `${section.englishName} ${ayah.numberInSurah}`,
                        "Quran",
                      )
                    }
                  >
                    ♡ {translate("Bookmark")}
                  </button>
                  <button
                    onClick={() =>
                      download(
                        `${section.englishName} ${ayah.numberInSurah}`,
                        ayah.text + "\n" + ayah.translation,
                      )
                    }
                  >
                    ⇩ {translate("Save offline")}
                  </button>
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>
    );
  if (selected)
    return (
      <div className='reader surah-reader'>
        <div className='reader-title'>
          <span>{selected.number}</span>
          <div>
            <h2>{selected.englishName}<ContentStatusBadge item={{ updatedAt: selected.contentUpdatedAt }} contentKey={`surah:${selected.number}:${language}`} existing reading /></h2>
            <p>
              {selected.englishNameTranslation} · {selected.numberOfAyahs}{" "}
              {translate("Ayahs")}
            </p>
          </div>
          <b>{selected.name}</b>
        </div>
        {selected.ayahs?.map((a) => (
          <article id={`ayah-${selected.number}-${a.numberInSurah}`} key={a.numberInSurah}>
            <span>
              {selected.number}:{a.numberInSurah}
            </span>
            <p dir='rtl'>{a.text}</p>
            {a.transliteration && <em>{a.transliteration}</em>}
            <strong>{a.translation}</strong>
            {tafsir && (
              <aside>
                <b>Tafsir note</b>
                <p>
                  Detailed verified Tafsir content for this Ayah will load from
                  the managed library when available.
                </p>
              </aside>
            )}
            <div>
              <button
                onClick={() =>
                  bookmark(
                    `${selected.englishName} ${a.numberInSurah}`,
                    "Quran",
                  )
                }
              >
                ♡ {translate("Bookmark")}
              </button>
              <button
                onClick={() =>
                  download(
                    `${selected.englishName} ${a.numberInSurah}`,
                    a.text + "\n" + a.translation,
                  )
                }
              >
                ⇩ {translate("Save offline")}
              </button>
            </div>
          </article>
        ))}
      </div>
    );
  const browseTabs = [
    { key: "quran", icon: "◉", label: "Quran" },
    { key: "surah", icon: "▤", label: "Surah" },
    { key: "juz", icon: "◈", label: "Juz" },
    { key: "sajdah", icon: "⌁", label: "Sajdah" },
  ] as const;
  const juzBoundaries = [
    ["1", "Al-Fatihah 1", "Al-Baqarah 141"],
    ["2", "Al-Baqarah 142", "Al-Baqarah 252"],
    ["3", "Al-Baqarah 253", "Ali Imran 92"],
    ["4", "Ali Imran 93", "An-Nisa 23"],
    ["5", "An-Nisa 24", "An-Nisa 147"],
    ["6", "An-Nisa 148", "Al-Ma’idah 81"],
    ["7", "Al-Ma’idah 82", "Al-An’am 110"],
    ["8", "Al-An’am 111", "Al-A’raf 87"],
    ["9", "Al-A’raf 88", "Al-Anfal 40"],
    ["10", "Al-Anfal 41", "At-Tawbah 92"],
    ["11", "At-Tawbah 93", "Hud 5"],
    ["12", "Hud 6", "Yusuf 52"],
    ["13", "Yusuf 53", "Ibrahim 52"],
    ["14", "Al-Hijr 1", "An-Nahl 128"],
    ["15", "Al-Isra 1", "Al-Kahf 74"],
    ["16", "Al-Kahf 75", "Taha 135"],
    ["17", "Al-Anbiya 1", "Al-Hajj 78"],
    ["18", "Al-Mu’minun 1", "Al-Furqan 20"],
    ["19", "Al-Furqan 21", "An-Naml 55"],
    ["20", "An-Naml 56", "Al-Ankabut 45"],
    ["21", "Al-Ankabut 46", "Al-Ahzab 30"],
    ["22", "Al-Ahzab 31", "Ya-Sin 27"],
    ["23", "Ya-Sin 28", "Az-Zumar 31"],
    ["24", "Az-Zumar 32", "Fussilat 46"],
    ["25", "Fussilat 47", "Al-Jathiyah 37"],
    ["26", "Al-Ahqaf 1", "Adh-Dhariyat 30"],
    ["27", "Adh-Dhariyat 31", "Al-Hadid 29"],
    ["28", "Al-Mujadilah 1", "At-Tahrim 12"],
    ["29", "Al-Mulk 1", "Al-Mursalat 50"],
    ["30", "An-Naba 1", "An-Nas 6"],
  ];
  const juzSurahCounts = [
    2, 1, 2, 2, 1, 2, 2, 2, 2, 2, 3, 2, 3, 2, 2, 3, 2, 3, 3, 3, 5, 4, 4, 3, 5,
    6, 7, 9, 11, 37,
  ];
  const sajdahSurahs = new Set([
    7, 13, 16, 17, 19, 22, 25, 27, 32, 38, 41, 53, 84, 96,
  ]);
  const modeRows =
    browseMode === "sajdah"
      ? shown.filter((s) => sajdahSurahs.has(s.number))
      : shown;
  const submitQuranSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    if (!value) {
      setBrowseMode("quran");
      return;
    }
    setBrowseMode("surah");
    const exact = shown.find(
      (surah) =>
        String(surah.number) === value ||
        surah.englishName.toLowerCase() === value.toLowerCase() ||
        surah.name === value,
    );
    if (exact) void open(exact);
  };
  return (
    <>
      <Status loading={loading} error={error} />
      <nav className='quran-browse-tabs' aria-label='Browse Quran by'>
        {browseTabs.map((tab) => (
          <button
            type='button'
            key={tab.key}
            className={browseMode === tab.key ? "active" : ""}
            onClick={() => setBrowseMode(tab.key)}
            aria-pressed={browseMode === tab.key}
          >
            <i>{tab.icon}</i>
            <span>{translate(tab.label)}</span>
          </button>
        ))}
      </nav>
      <form className='quran-inline-search' onSubmit={submitQuranSearch}>
        <span aria-hidden='true'>⌕</span>
        <input
          value={query}
          onChange={(event) => {
            onQueryChange(event.target.value);
            if (event.target.value.trim()) setBrowseMode("surah");
          }}
          placeholder={translate("Search Surah or Quran…")}
          aria-label={translate("Search Surah or Quran")}
        />
        {query && (
          <button className='quran-search-clear' type='button' onClick={() => {onQueryChange("");setBrowseMode("quran")}} aria-label={translate("Clear search")}>
            ×
          </button>
        )}
        <button className='quran-search-submit' type='submit'>
          {translate("Search")}
        </button>
      </form>
      {browseMode === "quran" ? (
        <WebFullQuran language={language} translate={translate} />
      ) : browseMode === "juz" ? (
        <div className='juz-card-grid'>
          {juzBoundaries.map((item, index) => (
            <article
              className='web-juz-card'
              key={item[0]}
              onClick={() => void openJuz(Number(item[0]))}
            >
              <header>
                <i>{item[0]}</i>
                <div>
                  <div>
                    <strong>
                      {translate("Juz")} {item[0]} / {translate("Para")} {item[0]}
                    </strong>
                    <span>{juzSurahCounts[index]} {translate("Surahs")}</span>
                    <button
                      type='button'
                      aria-label={`Bookmark Juz ${item[0]}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        bookmark(`Juz ${item[0]}`, "Quran");
                      }}
                    >
                      ♡
                    </button>
                  </div>
                  <b>{item[1]}</b>
                  <small>to {item[2]}</small>
                </div>
              </header>
              <section>
                <span>{translate("Progress")}</span>
                <b>0%</b>
              </section>
              <em>
                <i />
              </em>
              <footer>
                <button
                  type='button'
                  onClick={(event) => {
                    event.stopPropagation();
                    void openJuz(Number(item[0]));
                  }}
                >
                  ▤ {translate("Read")}
                </button>
                <button
                  type='button'
                  onClick={(event) => {
                    event.stopPropagation();
                    void openJuz(Number(item[0]));
                  }}
                >
                  ◉ {translate("Listen")}
                </button>
                <button
                  type='button'
                  onClick={(event) => {
                    event.stopPropagation();
                    download(`Juz ${item[0]}`, `${item[1]} to ${item[2]}`);
                  }}
                >
                  ⇩ {translate("Download")}
                </button>
              </footer>
            </article>
          ))}
        </div>
      ) : (
        <div className='surah-card-grid'>
          {modeRows.map((s) => (
            <article
              className='web-surah-card'
              key={s.number}
              onClick={() => void open(s)}
            >
              <header>
                <i>{s.number}</i>
                <div>
                  <div>
                    <strong>{s.englishName}<ContentStatusBadge item={{ updatedAt: s.contentUpdatedAt }} contentKey={`surah:${s.number}:${language}`} existing /></strong>
                    <span>{s.numberOfAyahs} {translate("Ayahs")}</span>
                    <button
                      type='button'
                      aria-label={`Bookmark ${s.englishName}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        bookmark(s.englishName, "Quran");
                      }}
                    >
                      ♡
                    </button>
                  </div>
                  <b dir='rtl'>{s.name}</b>
                  {browseMode === "sajdah" && (
                    <small>{translate("Contains a Sajdah verse")}</small>
                  )}
                </div>
              </header>
              <section>
                <span>{translate("Progress")}</span>
                <b>0%</b>
              </section>
              <em>
                <i />
              </em>
              <footer>
                <button
                  type='button'
                  onClick={(event) => {
                    event.stopPropagation();
                    void open(s);
                  }}
                >
                  ▤ {translate("Read")}
                </button>
                <button
                  type='button'
                  onClick={(event) => {
                    event.stopPropagation();
                    void open(s);
                  }}
                >
                  ◉ {translate("Listen")}
                </button>
                <button
                  type='button'
                  onClick={(event) => {
                    event.stopPropagation();
                    download(
                      s.englishName,
                      `${s.name}\n${s.englishNameTranslation}`,
                    );
                  }}
                >
                  ⇩ {translate("Download")}
                </button>
              </footer>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
type DuasAmolSection = "hub" | "duas" | "amol";

const duasAmolNavigationEvent = "deenislam-duas-amol-navigation";

function subscribeToDuasAmolNavigation(sync: () => void) {
  window.addEventListener("popstate", sync);
  window.addEventListener(duasAmolNavigationEvent, sync);
  return () => {
    window.removeEventListener("popstate", sync);
    window.removeEventListener(duasAmolNavigationEvent, sync);
  };
}

function readDuasAmolSection(): DuasAmolSection {
  const [, section] = window.location.pathname.split("/").filter(Boolean);
  return section === "duas" || section === "amol" ? section : "hub";
}

function serverDuasAmolSection(): DuasAmolSection {
  return "hub";
}

function DuasAmol({ query, language }: { query: string; language: string }) {
  const section = useSyncExternalStore(
    subscribeToDuasAmolNavigation,
    readDuasAmolSection,
    serverDuasAmolSection,
  );
  const open = (next: DuasAmolSection) => {
    window.history.pushState(
      {},
      "",
      next === "hub" ? "/duas-and-amol" : "/duas-and-amol/" + next,
    );
    window.dispatchEvent(new Event(duasAmolNavigationEvent));
  };
  if (section === "duas")
    return (
      <div className='duas-amol-section'>
        <Duas query={query} language={language} />
      </div>
    );
  if (section === "amol")
    return (
      <div className='duas-amol-section'>
        <AmolLibrary
          query={query}
          language={language}
          onBack={() => open("hub")}
        />
      </div>
    );
  return (
    <div className='duas-amol-hub'>
      <a className='sahaba-back' href='/'>
        <b>‹</b> Back to Home
      </a>
      <div className='duas-amol-hero'>
        <small>DAILY SPIRITUAL COMPANION</small>
        <h2>
          Remember Allah
          <br />
          every day
        </h2>
        <p>
          Build a peaceful routine through authentic duas and meaningful daily
          deeds from the same backend used by the app.
        </p>
        <div>
          <span>✓ Authentic sources</span>
          <span>✓ Daily guidance</span>
        </div>
      </div>
      <header>
        <div>
          <h2>Choose a path</h2>
          <p>Continue your spiritual journey</p>
        </div>
        <b>2 sections</b>
      </header>
      <div className='duas-amol-choices'>
        <button onClick={() => open("duas")}>
          <i>🤲</i>
          <span>
            <small>SUPPLICATIONS</small>
            <strong>Duas</strong>
            <p>
              Arabic, pronunciation, meaning and trusted sources, using the
              complete App Dua library.
            </p>
            <b>Open Duas →</b>
          </span>
        </button>
        <button onClick={() => open("amol")}>
          <i>✦</i>
          <span>
            <small>DAILY GOOD DEEDS</small>
            <strong>Amol</strong>
            <p>
              Sunnah practices, worship and beneficial deeds with step-by-step
              guidance.
            </p>
            <b>Open Amol →</b>
          </span>
        </button>
      </div>
    </div>
  );
}
function AmolLibrary({
  query,
  language,
  onBack,
}: {
  query: string;
  language: string;
  onBack: () => void;
}) {
  const [rows, setRows] = useState<AmolBook[]>([]),
    [selected, setSelected] = useState<AmolBook | null>(null),
    [selectedPart, setSelectedPart] = useState<number | null>(null),
    [localQuery, setLocalQuery] = useState(""),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    json(
      "/api/books?category=Amol&language=" +
        encodeURIComponent(language) +
        "&refresh=" +
        Date.now(),
    )
      .then((x) => {
        if (active)
          setRows(
            (Array.isArray(x.data) ? x.data : []).filter(
              (item: AmolBook) => item.category === "Amol",
            ),
          );
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [language]);
  const shown = useMemo(
    () =>
      rows.filter((item) =>
        (
          item.title +
          " " +
          (item.author || "") +
          " " +
          (item.description || "")
        )
          .toLowerCase()
          .includes((localQuery || query).trim().toLowerCase()),
      ),
    [rows, query, localQuery],
  );
  const open = async (item: AmolBook) => {
    setLoading(true);
    setError("");
    try {
      const x = await json(
        "/api/books/" +
          encodeURIComponent(item.slug) +
          "?language=" +
          encodeURIComponent(language) +
          "&refresh=" +
          Date.now(),
      );
      setSelected(x.data);
      setSelectedPart(null);
      window.history.pushState({}, "", "/duas-and-amol/amol/" + item.slug);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open Amol");
    } finally {
      setLoading(false);
    }
  };
  if (selected) {
    const parts = selected.pages?.length
      ? selected.pages.map((page) => ({
          title: page.title || "",
          description: page.description || "",
          reference: page.reference || "",
          content: page.markdown || page.text || "",
        }))
      : [{ title: "", description: "", reference: "", content: selected.content || "" }];
    if (selectedPart === null) {
      return (
        <div className='amol-reader amol-overview'>
          <button
            className='section-back'
            onClick={() => {
              setSelected(null);
              window.history.pushState({}, "", "/duas-and-amol/amol");
            }}
          >
            ← All Amol
          </button>
          <header className='amol-profile'>
            <i>✦</i>
            <h2>{selected.title}<ContentStatusBadge item={selected} contentKey={`amol:${selected.id || selected.slug}`} reading /></h2>
            <p>{selected.description || "Authentic daily deeds and beneficial guidance."}</p>
            <small>{parts.length} {parts.length === 1 ? "PART" : "PARTS"}</small>
          </header>
          <div className='amol-parts'>
            {parts.map((part, index) => {
              const clean = part.content
                .replace(/<[^>]+>/g, " ")
                .replace(/^#{1,6}\s+/gm, "")
                .replace(/[\*_>`-]/g, "")
                .replace(/\s+/g, " ")
                .trim();
              const sectionHeading = part.content.match(/^#{2,6}\s+(.+)$/m)?.[1]?.trim();
              const partTitle = part.title || sectionHeading || (parts.length === 1 ? selected.title : `${selected.title} · Part ${index + 1}`);
              const preview = clean
                .replace(new RegExp(`^${selected.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i"), "")
                .trim();
              return (
                <button key={index} onClick={() => setSelectedPart(index)}>
                  <span>PART {index + 1}</span>
                  <h3>{partTitle}</h3>
                  <p>{part.description || preview || selected.description || "Open this part to read the complete guidance."}</p>
                  <aside>
                    <small>AUTHENTIC AMOL GUIDE</small>
                    <b>{part.reference || selected.sourceUrl || selected.author || "DeenIslam Editorial"}</b>
                  </aside>
                  <footer>Read full guide <b>›</b></footer>
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    const activePart = parts[selectedPart];
    const activePage = activePart?.content || "";
    return (
      <div className='amol-reader amol-guide-reader'>
        <button
          className='section-back'
          onClick={() => setSelectedPart(null)}
        >
          ← All parts
        </button>
        <article>
          <header className='amol-reader-head'>
            <div className='amol-reader-mark'>✦</div>
            <div>
              <small>{selected.category || "AMOL"} · DAILY GUIDANCE</small>
              <h2>{selected.title}<ContentStatusBadge item={selected} contentKey={`amol:${selected.id || selected.slug}`} reading /></h2>
              <b>{selected.author || "DeenIslam Editorial"}</b>
              {activePart?.title && <p>{activePart.title}</p>}
            </div>
          </header>
          {selected.description && (
            <p className='amol-reader-intro'>{selected.description}</p>
          )}
          <div className='amol-reader-content'>
              <section>
                <span>PART {selectedPart + 1} OF {parts.length}</span>
                {/<[a-z][\s\S]*>/i.test(activePage) ? (
                  <div className='deen-rich-content' dangerouslySetInnerHTML={{ __html: activePage }} />
                ) : (
                  activePage
                    .split(/\n{2,}/)
                    .filter(Boolean)
                    .map((paragraph, n) => (
                      <p key={n}>{paragraph.replace(/^#{1,6}\s+/, "")}</p>
                    ))
                )}
                {(activePart?.reference || selected.sourceUrl) && (
                  <aside>
                    <small>VERIFIED SOURCE</small>
                    <b>{activePart?.reference || selected.sourceUrl}</b>
                  </aside>
                )}
              </section>
          </div>
        </article>
      </div>
    );
  }
  return (
    <div className='amol-app'>
      <button className='section-back' onClick={onBack}>
        ← Duas & Amol
      </button>
      <div className='amol-heading'>
        <i>✦</i>
        <div>
          <h2>Amol</h2>
          <p>Daily deeds and authentic guidance</p>
        </div>
        <span>{rows.length}</span>
      </div>
      <label className='amol-search'>
        <b>⌕</b>
        <input
          value={localQuery}
          onChange={(event) => setLocalQuery(event.target.value)}
          placeholder='Search Amol...'
        />
        <button
          type='button'
          aria-label='Clear search'
          className={localQuery ? "show" : ""}
          onClick={() => setLocalQuery("")}
        >
          ×
        </button>
      </label>
      <Status loading={loading} error={error} />
      <div className='amol-list'>
        {shown.map((item, index) => (
          <button
            key={item.slug || item.id || index}
            onClick={() => void open(item)}
          >
            <div className='amol-row'>
              <i>{String(index + 1).padStart(2, "0")}</i>
              <div>
                <h3>{item.title}<ContentStatusBadge item={item} contentKey={`amol:${item.id || item.slug}`} /></h3>
                <b>{item.author || "DeenIslam Editorial"}</b>
                <p>{item.description || "Open to read the complete Amol and guidance."}</p>
              </div>
              <span>›</span>
            </div>
          </button>
        ))}
      </div>
      {!loading && !error && !shown.length ? (
        <div className='empty-state'>
          <h2>No Amol found</h2>
          <p>Try searching with another word.</p>
        </div>
      ) : null}
    </div>
  );
}
const duaListPath = "/duas-and-amol/duas";
const duaDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function duaCategoryName(category?: string) {
  return !category || category === "General" || category === "App collection" ? "Dua & Azkar" : category;
}

function Duas({ query, language }: { query: string; language: string }) {
  const detail = useSyncExternalStore(
    subscribeToDuasAmolNavigation,
    () => window.location.pathname.split("/").filter(Boolean)[2] || "",
    () => "",
  );
  const [rows, setRows] = useState<Dua[]>([]),
    [localQuery, setLocalQuery] = useState(""),
    [selectedCategory, setSelectedCategory] = useState<string | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const selected = useMemo(() => {
    if (!detail) return null;
    if (detail !== "daily") {
      return rows.find(item => encodeURIComponent(item.key || item.id) === detail) || null;
    }
    const choices = rows.filter(item => item.arabic && (item.key || item.id))
      .sort((a, b) => (a.key || a.id).localeCompare(b.key || b.id));
    const day = Date.parse(duaDate.format(new Date())) / 86400000;
    return choices[day % choices.length] || null;
  }, [detail, rows]);
  const openDua = (item?: Dua) => {
    const key = item?.key || item?.id;
    window.history.pushState({}, "", key ? `${duaListPath}/${encodeURIComponent(key)}` : duaListPath);
    window.dispatchEvent(new Event(duasAmolNavigationEvent));
  };
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    json(
      "/api/duas/admin-content?language=" +
        encodeURIComponent(language) +
        "&refresh=" +
        Date.now(),
    )
      .then((x) => {
        if (active) setRows(Array.isArray(x.data) ? x.data : []);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language]);
  const shown = useMemo(() => {
    const value = (localQuery || query).trim().toLowerCase();
    return rows.filter((item) => {
      const category = duaCategoryName(item.category);
      return (!selectedCategory || category === selectedCategory) && (!value ||
          (
            item.name +
            " " +
            descriptionText(item.meaning) +
            " " +
            item.pronunciation +
            " " +
            item.source
          )
            .toLowerCase()
            .includes(value));
    });
  }, [rows, query, localQuery, selectedCategory]);
  const categories = useMemo(() => {
    const values = new Map<string, { count: number; latest: Dua }>();
    rows.forEach((item) => {
      const category = duaCategoryName(item.category);
      const current = values.get(category);
      const updatedAt = Date.parse(item.updatedAt ?? "") || 0;
      const previousUpdate = Date.parse(current?.latest.updatedAt ?? "") || 0;
      values.set(category, {
        count: (current?.count ?? 0) + 1,
        latest: !current || updatedAt > previousUpdate ? item : current.latest,
      });
    });
    return [...values.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);
  const shortDescription = descriptionText(selected?.description);
  if (selected)
    return (
      <div className='dua-reader'>
        <button type='button' className='section-back' onClick={() => openDua()}><ArrowLeft size={16} aria-hidden='true' /><span>All Duas</span></button>
        <article className='dua-full-card'>
          <header className='dua-reader-title'><small>DAILY SUPPLICATION</small><h2>{selected.name}<ContentStatusBadge item={selected} contentKey={`dua:${selected.key || selected.id}`} reading /></h2></header>
          <p className='dua-full-arabic' dir='rtl'>{selected.arabic}</p>
          {selected.pronunciation && <section className='dua-pronunciation'><small>PRONUNCIATION</small><em>{descriptionText(selected.pronunciation)}</em></section>}
          <section className='dua-meaning-section'><small>MEANING</small><p className='dua-full-meaning'>{descriptionText(selected.meaning)}</p></section>
          {shortDescription && <section className='dua-description-card' aria-labelledby='dua-description-heading'>
            <h3 id='dua-description-heading'>About this dua</h3>
            <p>{shortDescription}</p>
          </section>}
          {selected.source && <aside><small>AUTHENTIC SOURCE</small><b>{selected.source}</b></aside>}
          <footer><button onClick={() => bookmark(selected.name, "Dua & Azkar")}>♡ Bookmark</button><button onClick={() => navigator.clipboard?.writeText(`${selected.arabic}\n${descriptionText(selected.pronunciation || "")}\n${descriptionText(selected.meaning)}`)}>Copy Dua</button></footer>
        </article>
      </div>
    );
  if (detail) return (
    <div className='dua-app'>
      <button type='button' className='section-back' onClick={() => openDua()}>← All Duas</button>
      <Status loading={loading} error={error || (!loading ? "This dua is unavailable." : "")} />
    </div>
  );
  if (!selectedCategory) {
    const categoryRows = categories.filter(([name]) => name.toLowerCase().includes(localQuery.toLowerCase()));
    return <div className='dua-app'>
      <div className='dua-category-hero'><i>🤲</i><div><small>DUA LIBRARY</small><h2>Find the right Dua</h2><p>Browse authentic supplications by category and stay connected with Allah.</p></div></div>
      <label className='amol-search'><b>⌕</b><input value={localQuery} onChange={(event) => setLocalQuery(event.target.value)} placeholder='Search categories...' /><button type='button' aria-label='Clear search' className={localQuery ? "show" : ""} onClick={() => setLocalQuery("")}>×</button></label>
      <div className='dua-category-title'><div><h3>Categories</h3><p>Choose a collection to continue</p></div><b>{categoryRows.length}</b></div>
      <Status loading={loading} error={error} />
      {!loading && !error && !categoryRows.length ? <div className='empty-state'><h2>No matching collections</h2><p>Try another search or check back for new content.</p></div> : null}
      <div className='dua-categories'>
        {categoryRows.map(([name, { count, latest }], index) => (
          <button key={name} onClick={() => { setSelectedCategory(name); setLocalQuery(""); }}>
            <i>{index % 3 === 0 ? "🤲" : index % 3 === 1 ? "✦" : "☾"}</i>
            <div><h3>{name}<ContentStatusBadge item={latest} contentKey={`dua:${latest.key || latest.id}`} /></h3><b>{count} {count === 1 ? "Dua" : "Duas"}</b><p>Arabic, pronunciation and meaning</p></div>
            <span>›</span>
          </button>
        ))}
      </div>
    </div>;
  }
  return (
    <div className='dua-app'>
      <div className='dua-heading'>
        <button type='button' onClick={() => {setSelectedCategory(null);setLocalQuery("")}}>‹</button><div><h2>{selectedCategory}</h2><p>Supplications and authentic remembrance</p></div><span>{shown.length}</span>
      </div>
      <label className='amol-search'>
        <b>⌕</b><input value={localQuery} onChange={(event) => setLocalQuery(event.target.value)} placeholder='Search Duas...' />
        <button type='button' aria-label='Clear search' className={localQuery ? "show" : ""} onClick={() => setLocalQuery("")}>×</button>
      </label>
      <Status loading={loading} error={error} />
      <div className='dua-list'>
        {shown.map((item, index) => (
          <button
            key={item.id || item.key || item.name + "-" + index}
            onClick={() => openDua(item)}
          >
            <i>{String(index + 1).padStart(2, "0")}</i>
            <div><h3>{item.name}<ContentStatusBadge item={item} contentKey={`dua:${item.key || item.id}`} /></h3><b dir='rtl'>{descriptionText(item.arabic)}</b><p>{descriptionText(item.meaning)}</p></div><span>›</span>
          </button>
        ))}
      </div>
      {!loading && !error && !shown.length ? (
        <div className='empty-state'>
          <b>🤲</b>
          <h2>No matching Dua found</h2>
          <p>Try another name, meaning or source.</p>
        </div>
      ) : null}
    </div>
  );
}
function Hadith({ query }: { query: string }) {
  const rows = hadiths.filter((h) =>
    (h.title + h.text + h.source).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className='content-grid'>
      {rows.map((h, i) => (
        <article className='content-card' key={h.source}>
          <span>HADITH {i + 1}</span>
          <h2>{h.title}</h2>
          <p>{h.text}</p>
          <b>{h.source}</b>
          <footer>
            <button onClick={() => bookmark(h.title, "Hadith")}>
              ♡ Bookmark
            </button>
            <button onClick={() => navigator.clipboard?.writeText(h.text)}>
              Copy
            </button>
          </footer>
        </article>
      ))}
    </div>
  );
}
function Prayer({ tracker }: { tracker: boolean }) {
  const fallback = {
    Fajr: "04:37",
    Sunrise: "05:53",
    Dhuhr: "11:46",
    Asr: "15:09",
    Maghrib: "17:40",
    Isha: "18:55",
  };
  const [baseTimes, setTimes] = useState<Record<string, string>>(fallback),
    [place, setPlace] = useState("Dhaka, Bangladesh"),
    [zone, setZone] = useState("Asia/Dhaka"),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [method, setMethod] = useState(1),
    [settingsOpen, setSettingsOpen] = useState(false),
    [now, setNow] = useState(new Date()),
    [alarms, setAlarms] = useState<Record<string, boolean>>({
      Fajr: true,
      Dhuhr: true,
      Asr: true,
      Maghrib: true,
      Isha: true,
    }),
    [prayed, setPrayed] = useState<Record<string, boolean>>({});
  const { offsets, endOffsets } = usePrayerTimingSettings(zone);
  const prayerRequest = useRef(0);
  const times = useMemo(() => Object.fromEntries(Object.entries(baseTimes).map(([name, value]) => [
    name, shiftPrayerClock(value, offsets[name === "NextFajr" ? "Fajr" : name]),
  ])), [baseTimes, offsets]);
  const names = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"],
    clean = (value: string) => String(value || "").split(" ")[0],
    format = (value: string) => {
      const [h, m] = clean(value).split(":").map(Number);
      if (!Number.isFinite(h)) return "--:--";
      return new Date(2000, 0, 1, h, m).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
    },
    dateStamp = (d = new Date()) => {
      return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
    };
  const applyTimes = (body: any, label: string) => {
    const value = body?.data?.timings;
    if (!value) throw new Error();
    setTimes(
      Object.fromEntries(
        Object.entries(value).map(([key, time]) => [key, clean(String(time))]),
      ),
    );
    setZone(
      body?.data?.meta?.timezone ||
        Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
    setPlace(label);
  };
  const loadPrayerTimes = async (endpoint: string, query: string, label: string) => {
    const id = ++prayerRequest.current;
    const request = async (stamp: string) => {
      const response = await fetch(`https://api.aladhan.com/v1/${endpoint}/${stamp}?${query}&method=${method}`);
      if (!response.ok) throw new Error("Prayer times unavailable");
      return response.json();
    };
    const body = await request(dateStamp());
    if (id !== prayerRequest.current) return;
    applyTimes(body, label);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    void request(dateStamp(tomorrow)).then(next => {
      const fajr = clean(next?.data?.timings?.Fajr);
      if (id === prayerRequest.current && fajr) setTimes(previous => ({ ...previous, NextFajr: fajr }));
    }).catch(() => {});
  };
  const loadDhaka = () => {
    setLoading(true);
    setError("");
    loadPrayerTimes("timingsByCity", "city=Dhaka&country=Bangladesh", "Dhaka, Bangladesh")
      .catch(() =>
        setError(
          "Live prayer times are unavailable. Showing saved Dhaka times.",
        ),
      )
      .finally(() => setLoading(false));
  };
  const locate = async () => {
    if (!(await deenConfirm({
      title: "Use your current location?",
      message: "Your coordinates will only be shared with Aladhan to calculate accurate local prayer times.",
      confirmText: "Use my location",
      cancelText: "Not now",
      tone: "location",
    }))) return;
    setLoading(true);
    navigator.geolocation?.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        loadPrayerTimes("timings", `latitude=${latitude}&longitude=${longitude}`, "Your current location")
          .catch(() => setError("Local prayer times could not be updated."))
          .finally(() => setLoading(false));
      },
      () => {
        setError(
          "Location permission was not granted. Showing Dhaka prayer times.",
        );
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 900000 },
    );
  };
  useEffect(() => {
    loadDhaka();
  }, [method]);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const prayerDate = (value: string, addDay = false) => {
      const [h, m] = clean(value).split(":").map(Number),
        date = new Date(now);
      date.setHours(h, m, 0, 0);
      if (addDay) date.setDate(date.getDate() + 1);
      return date;
    },
    upcoming = names
      .map((name) => ({ name, date: prayerDate(times[name]) }))
      .find((item) => item.date > now) || {
      name: "Fajr",
      date: prayerDate(times.NextFajr || times.Fajr, true),
    },
    currentIndex = Math.max(0, names.indexOf(upcoming.name));
  const duration = (ms: number) => {
      const seconds = Math.max(0, Math.floor(ms / 1000)),
        h = Math.floor(seconds / 3600),
        m = Math.floor((seconds % 3600) / 60),
        s = seconds % 60;
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    },
    endTime = (index: number) => {
      const name = names[index];
      const nextKey = name === "Fajr" ? "Sunrise" : names[index + 1] || (baseTimes.NextFajr ? "NextFajr" : "Fajr");
      const customEnd = endOffsets[name];
      const next = (customEnd === undefined ? times : baseTimes)[nextKey];
      return format(shiftPrayerClock(shiftPrayerClock(clean(next), -1), customEnd));
    };
  const gregorian = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(now),
    hijri = (() => {
      try {
        return new Intl.DateTimeFormat("en-GB-u-ca-islamic", {
          timeZone: zone,
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(now);
      } catch {
        return "";
      }
    })();
  return (
    <div className='prayer-app'>
      <header className='prayer-date'>
        <button onClick={locate} disabled={loading}>
          ⌖
        </button>
        <div>
          <b>{place}</b>
          <h2>{gregorian}</h2>
          <span>{hijri}</span>
        </div>
        <button onClick={() => setSettingsOpen(true)}>⚙</button>
      </header>
      {error && <p className='prayer-notice'>{error}</p>}
      <section className='prayer-hero'>
        <div className='prayer-pattern'>✦　·　✦　·　✦　·　✦</div>
        <header>
          <div>
            <small>NEXT PRAYER</small>
            <h2>{upcoming.name}</h2>
          </div>
          <button
            className={names.every((name) => alarms[name]) ? "" : "off"}
            aria-label='Toggle all prayer alarms'
            onClick={() =>
              setAlarms((value) =>
                Object.fromEntries(
                  names.map((name) => [
                    name,
                    !names.every((key) => value[key]),
                  ]),
                ),
              )
            }
          >
            <DeenIcon name='Notifications' size={19} />
          </button>
        </header>
        <strong>{loading ? "Updating…" : format(times[upcoming.name])}</strong>
        <p>
          Starts in <b>{duration(upcoming.date.getTime() - now.getTime())}</b>
        </p>
        <div className='prayer-timeline'>
          <i />
          <i className='filled' style={{ width: `${currentIndex * 20}%` }} />
          {names.map((name, index) => (
            <span
              className={
                index === currentIndex
                  ? "active"
                  : index < currentIndex
                    ? "done"
                    : ""
              }
              key={name}
            >
              <b>
                {index < currentIndex ? (
                  "✓"
                ) : (
                  <DeenIcon
                    name={name}
                    size={index === currentIndex ? 23 : 19}
                  />
                )}
              </b>
              <small>{name}</small>
            </span>
          ))}
        </div>
      </section>
      <section className='prayer-list'>
        {names.map((name, index) => {
          const active = name === upcoming.name;
          return (
            <article className={active ? "active" : ""} key={name}>
              {active && <i className='active-bar' />}
              <span className='prayer-icon'>
                <DeenIcon name={name} size={21} />
              </span>
              <div>
                <h3>{name}</h3>
                <section>
                  <span>
                    <small>START</small>
                    <b>{format(times[name])}</b>
                  </span>
                  <i>→</i>
                  <span>
                    <small>END</small>
                    <b>{endTime(index)}</b>
                  </span>
                </section>
                {tracker && (
                  <label>
                    <input
                      type='checkbox'
                      checked={!!prayed[name]}
                      onChange={(event) =>
                        setPrayed((value) => ({
                          ...value,
                          [name]: event.target.checked,
                        }))
                      }
                    />{" "}
                    Mark as prayed
                  </label>
                )}
              </div>
              <button
                className={alarms[name] ? "alarm-on" : "alarm-off"}
                aria-label={`${name} alarm ${alarms[name] ? "on" : "off"}`}
                onClick={() =>
                  setAlarms((value) => ({ ...value, [name]: !value[name] }))
                }
              >
                <DeenIcon name='Notifications' size={20} />
              </button>
            </article>
          );
        })}
      </section>
      <aside className='prayer-restricted'>
        <i>◒</i>
        <div>
          <b>Voluntary prayer restricted</b>
          <span>After completing Asr until sunset</span>
        </div>
        <section>
          <small>SUNSET</small>
          <b>{format(times.Maghrib)}</b>
        </section>
      </aside>
      <h3 className='prayer-additional-title'>Additional Times</h3>
      <article className='prayer-sunrise'>
        <i>☀</i>
        <div>
          <b>Sunrise</b>
          <span>Sunrise time for your current location</span>
        </div>
        <strong>{format(times.Sunrise)}</strong>
      </article>
      {settingsOpen && (
        <div className='prayer-modal'>
          <section>
            <header>
              <div>
                <small>PRAYER SETTINGS</small>
                <h3>Calculation Method</h3>
              </div>
              <button onClick={() => setSettingsOpen(false)}>×</button>
            </header>
            {(
              [
                [1, "University of Islamic Sciences, Karachi"],
                [2, "Islamic Society of North America"],
                [3, "Muslim World League"],
              ] as const
            ).map(([value, label]) => (
              <button
                className={method === value ? "active" : ""}
                key={value}
                onClick={() => {
                  setMethod(value);
                  setSettingsOpen(false);
                }}
              >
                <span>{label}</span>
                {method === value && <b>✓</b>}
              </button>
            ))}
            <button
              className='prayer-close'
              onClick={() => setSettingsOpen(false)}
            >
              Close
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
type WebDailyTask = {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  instruction?: string;
  detailArabic?: string;
  detailMeaning?: string;
  duaPronunciation?: string;
  duaSource?: string;
  duas?: Array<{ id?: string; title: string; arabic?: string; pronunciation?: string; meaning?: string; source?: string }>;
  contentId?: string;
  surahNumber?: number;
  surahName?: string;
  startAyah?: number;
  ayahCount?: number;
  ayahs?: Array<{
    number: number;
    arabic: string;
    pronunciation: string;
    meaning: string;
  }>;
  tafsirSourceName?: string;
  tafsirAyahs?: Array<{ number: number; arabic?: string; pronunciation?: string; meaning?: string; text: string }>;
  hadithPronunciation?: string;
  hadithExplanation?: string;
  hadithEssence?: string;
  hadithSource?: string;
  rewardPoints: number;
  target?: number;
  progress?: number;
  status: "pending" | "inProgress" | "completed";
};
type WebDailyPrayer = {
  id: string;
  name: string;
  time: string;
  status: "completed" | "current" | "upcoming";
};
const dailyFallbackTasks: WebDailyTask[] = [
  {
    id: "dua",
    type: "dua",
    title: "Today's Dua",
    subtitle: "Rabbi zidni ilma",
    instruction: "Read 3 times",
    rewardPoints: 10,
    status: "pending",
  },
  {
    id: "dhikr",
    type: "dhikr",
    title: "Today's Dhikr",
    subtitle: "SubhanAllahi wa bihamdihi",
    rewardPoints: 20,
    status: "pending",
    progress: 0,
    target: 100,
  },
  {
    id: "quran",
    type: "quran",
    title: "Quran Reading",
    subtitle: "Surah Al-Mulk · Ayah 1–15",
    rewardPoints: 30,
    status: "pending",
  },
  {
    id: "lesson",
    type: "lesson",
    title: "Learn Something New",
    subtitle: "Read a short Islamic lesson",
    rewardPoints: 10,
    status: "pending",
  },
  {
    id: "goodDeed",
    type: "goodDeed",
    title: "Do a Good Deed",
    subtitle: "Help someone today",
    rewardPoints: 15,
    status: "pending",
  },
  {
    id: "reflection",
    type: "reflection",
    title: "Daily Reflection",
    subtitle: "Write a short reflection",
    rewardPoints: 10,
    status: "pending",
  },
];
const dailyFallbackPrayers: WebDailyPrayer[] = [
  "Fajr",
  "Dhuhr",
  "Asr",
  "Maghrib",
  "Isha",
].map((name, index) => ({
  id: name.toLowerCase(),
  name,
  time: ["5:12 AM", "12:28 PM", "3:52 PM", "6:47 PM", "8:14 PM"][index],
  status: index === 0 ? "current" : "upcoming",
}));
function DailyTasks() {
  const [planDates, setPlanDates] = useState<ContentDates>({});
  const now = new Date(),
    today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`,
    storage = dailyProgressKey(now),
    [tasks, setTasks] = useState<WebDailyTask[]>(dailyFallbackTasks),
    [prayers, setPrayers] = useState<WebDailyPrayer[]>(dailyFallbackPrayers),
    [focus, setFocus] = useState(
      "Small sincere deeds bring us closer to Allah.",
    ),
    [greetingTitle, setGreetingTitle] = useState("Assalamu Alaikum"),
    [greetingSubtitle, setGreetingSubtitle] = useState(
      "May Allah make today easy for you",
    ),
    [quote, setQuote] = useState(
      "And whoever remembers Allah, indeed, the heart finds rest.",
    ),
    [quoteReference, setQuoteReference] = useState("Surah Ar-Ra’d (13:28)"),
    [filter, setFilter] = useState<"all" | "pending" | "completed">("all"),
    [activeTask, setActiveTask] = useState<WebDailyTask | null>(null),
    [reflection, setReflection] = useState(""),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let saved: any = {};
    try {
      saved = JSON.parse(localStorage.getItem(storage) || "{}");
      if (saved.tasks) setTasks(saved.tasks);
      if (saved.prayers) setPrayers(saved.prayers);
      if (saved.focus) setFocus(saved.focus);
    } catch {}
    json(`/api/daily-prayer/today?date=${today}`)
      .then((body) => {
        const plan = body.data;
        if (!plan?.tasks?.length)
          throw Error("No published Daily Prayer plan is available yet.");
        setPlanDates({ createdAt: plan.createdAt, updatedAt: plan.updatedAt });
        const oldTasks = new Map(
            (saved.tasks || []).map((item: WebDailyTask) => [item.id, item]),
          ),
          oldPrayers = new Map(
            (saved.prayers || []).map((item: WebDailyPrayer) => [
              item.id,
              item,
            ]),
          );
        setTasks(
          plan.tasks.map((item: any, index: number) => {
            const id = String(item.id || `task-${index}`),
              old = oldTasks.get(id) as WebDailyTask | undefined;
            return {
              id,
              type: String(item.type || "goodDeed"),
              title: String(item.title || "Daily task"),
              subtitle: String(item.subtitle || ""),
              instruction: item.instruction
                ? String(item.instruction)
                : undefined,
              detailArabic: item.detailArabic
                ? String(item.detailArabic)
                : undefined,
              detailMeaning: item.detailMeaning
                ? String(item.detailMeaning)
                : undefined,
              duaPronunciation: item.duaPronunciation ? String(item.duaPronunciation) : undefined,
              duaSource: item.duaSource ? String(item.duaSource) : undefined,
              duas: Array.isArray(item.duas) ? item.duas : undefined,
              contentId: item.contentId ? String(item.contentId) : undefined,
              surahNumber: item.surahNumber
                ? Number(item.surahNumber)
                : undefined,
              surahName: item.surahName ? String(item.surahName) : undefined,
              startAyah: item.startAyah ? Number(item.startAyah) : undefined,
              ayahCount: item.ayahCount ? Number(item.ayahCount) : undefined,
              ayahs: Array.isArray(item.ayahs) ? item.ayahs : undefined,
              tafsirSourceName: item.tafsirSourceName ? String(item.tafsirSourceName) : undefined,
              tafsirAyahs: Array.isArray(item.tafsirAyahs) ? item.tafsirAyahs : undefined,
              hadithPronunciation: item.hadithPronunciation ? String(item.hadithPronunciation) : undefined,
              hadithExplanation: item.hadithExplanation ? String(item.hadithExplanation) : undefined,
              hadithEssence: item.hadithEssence ? String(item.hadithEssence) : undefined,
              hadithSource: item.hadithSource ? String(item.hadithSource) : undefined,
              rewardPoints: Number(item.rewardPoints) || 0,
              target: item.target ? Number(item.target) : undefined,
              progress: old?.progress ?? (item.target ? 0 : undefined),
              status: old?.status || "pending",
            };
          }),
        );
        if (plan.prayers?.length)
          setPrayers(
            plan.prayers.map((item: any, index: number) => {
              const id = String(item.id || item.name || index).toLowerCase(),
                old = oldPrayers.get(id) as WebDailyPrayer | undefined;
              return {
                id,
                name: String(item.name || dailyFallbackPrayers[index]?.name),
                time: String(item.time || dailyFallbackPrayers[index]?.time),
                status: old?.status || item.status || "upcoming",
              };
            }),
          );
        setFocus(String(plan.focusText || focus));
        setGreetingTitle(String(plan.greetingTitle || "Assalamu Alaikum"));
        setGreetingSubtitle(
          String(plan.greetingSubtitle || "May Allah make today easy for you"),
        );
        setQuote(
          String(
            plan.quote ||
              "And whoever remembers Allah, indeed, the heart finds rest.",
          ),
        );
        setQuoteReference(String(plan.quoteReference || ""));
      })
      .catch((reason) =>
        setError(reason.message || "Today's plan could not be loaded."),
      )
      .finally(() => setLoading(false));
    return () => {};
  }, []);
  useEffect(() => {
    if (!loading)
      localStorage.setItem(storage, JSON.stringify({ tasks, prayers, focus }));
  }, [tasks, prayers, focus, loading, storage]);
  const openedHomeTask = useRef(false);
  useEffect(() => {
    if (loading || openedHomeTask.current) return;
    openedHomeTask.current = true;
    const type = new URLSearchParams(window.location.search).get("task");
    const task = tasks.find(item => item.type === type || (type === "question" && item.type === "reflection"));
    if (task) setActiveTask(task);
  }, [loading, tasks]);
  const completeTask = (task: WebDailyTask) => {
    if (task.type === "dhikr") {
      setActiveTask(task);
      return;
    }
    setTasks((rows) =>
      rows.map((item) =>
        item.id === task.id
          ? {
              ...item,
              status: item.status === "completed" ? "pending" : "completed",
              progress: item.status === "completed" ? 0 : item.target,
            }
          : item,
      ),
    );
  };
  const prayerClick = (index: number) =>
    setPrayers((rows) =>
      rows.map((item, i) => ({
        ...item,
        status:
          i <= index ? "completed" : i === index + 1 ? "current" : "upcoming",
      })),
    );
  const completedTasks = tasks.filter((item) => item.status === "completed"),
    completedPrayers = prayers.filter(
      (item) => item.status === "completed",
    ).length,
    completed = Math.min(8, completedTasks.length + completedPrayers),
    points = completedTasks.reduce((sum, item) => sum + item.rewardPoints, 0),
    visible = tasks.filter(
      (item) =>
        filter === "all" ||
        (filter === "completed"
          ? item.status === "completed"
          : item.status !== "completed"),
    ),
    percent = Math.round((completed / 8) * 100);
  const incrementTargetedDhikr = (task: WebDailyTask) =>
    setTasks((rows) =>
      rows.map((item) => {
        if (item.id !== task.id) return item;
        const progress = Math.min(item.target || 100, (item.progress || 0) + 1);
        return {
          ...item,
          progress,
          status: progress >= (item.target || 100) ? "completed" : "inProgress",
        };
      }),
    );
  if (activeTask?.type === "dhikr") {
    const task = tasks.find((item) => item.id === activeTask.id) || activeTask,
      target = task.target || 100,
      count = task.progress || 0,
      progress = Math.min(100, (count / target) * 100);
    return (
      <section className='daily-target-tasbih'>
        <button onClick={() => setActiveTask(null)}>
          ← Back to Daily Prayer
        </button>
        <header>
          <small>TODAY'S TARGETED TASBIH</small>
          <h2>{task.subtitle || task.title}</h2>
          <p dir='rtl'>سُبْحَانَ اللَّهِ وَبِحَمْدِهِ</p>
          <span>Target: {target}</span>
        </header>
        <button
          className='daily-target-counter'
          onClick={() => incrementTargetedDhikr(task)}
        >
          <i
            style={{
              background: `conic-gradient(#efc963 ${progress * 3.6}deg,#dcebe3 0)`,
            }}
          />
          <strong>{count}</strong>
          <span>of {target}</span>
          <small>TAP TO COUNT</small>
        </button>
        <footer>
          <button
            onClick={() =>
              setTasks((rows) =>
                rows.map((item) =>
                  item.id === task.id
                    ? {
                        ...item,
                        progress: Math.max(0, (item.progress || 0) - 1),
                        status: "inProgress",
                      }
                    : item,
                ),
              )
            }
          >
            − Undo
          </button>
          <b>{Math.round(progress)}% complete</b>
          <button
            onClick={async () =>
              (await deenConfirm({
                title: "Reset this Dhikr count?",
                message: "The current count will return to zero. You can start counting again immediately.",
                confirmText: "Reset count",
                tone: "danger",
              })) &&
              setTasks((rows) =>
                rows.map((item) =>
                  item.id === task.id
                    ? { ...item, progress: 0, status: "pending" }
                    : item,
                ),
              )
            }
          >
            ↻ Reset
          </button>
        </footer>
      </section>
    );
  }
  if (activeTask) {
    const task = tasks.find((item) => item.id === activeTask.id) || activeTask,
      detail =
        task.type === "dua"
          ? {
              eyebrow: "TODAY'S DUA",
              arabic: "رَبِّ زِدْنِي عِلْمًا",
              text: "My Lord, increase me in knowledge.",
              note:
                task.instruction ||
                "Read this dua three times with attention and sincerity.",
            }
          : task.type === "quran"
            ? {
                eyebrow: "QURAN READING",
                arabic: "تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ",
                text: task.subtitle,
                note: "Read today's selected verses slowly and reflect on their message.",
              }
            : task.type === "lesson"
              ? {
                  eyebrow: "DAILY LESSON",
                  arabic: "طَلَبُ الْعِلْمِ عِبَادَةٌ",
                  text: "Seeking beneficial knowledge is an act of worship.",
                  note: "Learn one beneficial lesson today and try to apply it in your character.",
                }
              : task.type === "goodDeed"
                ? {
                    eyebrow: "GOOD DEED",
                    arabic: "وَأَحْسِنُوا",
                    text: "Indeed, Allah loves those who do good.",
                    note: "Help someone, give quietly, or make another person's day easier.",
                  }
                : {
                    eyebrow: "DAILY REFLECTION",
                    arabic: "فَاذْكُرُونِي أَذْكُرْكُمْ",
                    text: "Remember Me; I will remember you.",
                    note: "Pause for a moment and write what you are grateful for today.",
                  },
      displayDetail = {
        ...detail,
        arabic:
          task.detailArabic ||
          (["dua", "quran", "lesson", "goodDeed", "reflection"].includes(task.type)
            ? detail.arabic
            : ""),
        text: task.detailMeaning || detail.text,
        note: task.instruction || detail.note,
      };
    return (
      <section className='daily-detail'>
        <button
          className='daily-detail-back'
          onClick={() => setActiveTask(null)}
        >
          ← Back to Daily Prayer
        </button>
        <header>
          <small>{displayDetail.eyebrow}</small>
          <h2>{task.title}</h2>
          <p>{task.subtitle}</p>
        </header>
        <article>
          {task.type === "quran" && task.ayahs?.length ? (
            <div className='daily-ayah-list'>
              <div className='daily-surah-heading'>
                <h3>{task.surahName || task.title}</h3>
                <span>{task.ayahs.length} Ayahs</span>
              </div>
              {task.ayahs.map((ayah) => (
                <section className='daily-ayah-card' key={ayah.number}>
                  <b>{ayah.number}</b>
                  <p className='daily-ayah-arabic' dir='rtl'>{ayah.arabic}</p>
                  {ayah.pronunciation ? <p className='daily-ayah-pronunciation'>{ayah.pronunciation}</p> : null}
                  <p className='daily-ayah-meaning'>{ayah.meaning}</p>
                </section>
              ))}
              <p>{displayDetail.note}</p>
            </div>
          ) : task.type === "tafsir" && task.tafsirAyahs?.length ? (
            <div className='daily-ayah-list'>
              <div className='daily-surah-heading'>
                <h3>{task.surahName || task.title}</h3>
                <span>{task.tafsirAyahs.length} Tafsir entries</span>
              </div>
              {task.tafsirSourceName ? <p className='daily-tafsir-source'>{task.tafsirSourceName}</p> : null}
              {task.tafsirAyahs.map((ayah) => (
                <section className='daily-ayah-card' key={ayah.number}>
                  <b>{ayah.number}</b>
                  {ayah.arabic ? <p className='daily-ayah-arabic' dir='rtl'>{ayah.arabic}</p> : null}
                  {ayah.pronunciation ? <p className='daily-ayah-pronunciation'>{ayah.pronunciation}</p> : null}
                  {ayah.meaning ? <p className='daily-ayah-meaning'>{ayah.meaning}</p> : null}
                  <div className='daily-tafsir-text'><strong>Tafsir</strong><p>{ayah.text}</p></div>
                </section>
              ))}
              <p>{displayDetail.note}</p>
            </div>
          ) : task.type === "dua" ? (
            <div className='daily-hadith-detail'>
              {(task.duas?.length ? task.duas : [{ title: task.title, arabic: displayDetail.arabic, pronunciation: task.duaPronunciation, meaning: displayDetail.text, source: task.duaSource }]).map((dua, index) => (
                <section className='daily-ayah-card' key={dua.id || `${dua.title}-${index}`}>
                  <b>{index + 1}</b>
                  <h3>{dua.title}</h3>
                  {dua.arabic ? <p className='daily-hadith-arabic' dir='rtl'>{dua.arabic}</p> : null}
                  {dua.pronunciation ? <section><strong>Pronunciation</strong><p className='daily-hadith-pronunciation'>{dua.pronunciation}</p></section> : null}
                  {dua.meaning ? <section><strong>Meaning</strong><p className='daily-hadith-meaning'>{dua.meaning}</p></section> : null}
                  {dua.source ? <section><strong>Source</strong><p>{dua.source}</p></section> : null}
                </section>
              ))}
              {displayDetail.note ? <section><strong>Instruction</strong><p>{displayDetail.note}</p></section> : null}
            </div>
          ) : task.type === "hadith" ? (
            <div className='daily-hadith-detail'>
              {displayDetail.arabic ? <p className='daily-hadith-arabic' dir='rtl'>{displayDetail.arabic}</p> : null}
              {task.hadithPronunciation ? <section><strong>Pronunciation</strong><p className='daily-hadith-pronunciation'>{task.hadithPronunciation}</p></section> : null}
              <section><strong>Meaning</strong><p className='daily-hadith-meaning'>{displayDetail.text}</p></section>
              {task.hadithExplanation ? <section><strong>Detailed explanation</strong><p>{task.hadithExplanation}</p></section> : null}
              {task.hadithEssence ? <section><strong>Essence &amp; benefits</strong><p className='daily-hadith-essence'>{task.hadithEssence}</p></section> : null}
            </div>
          ) : (
            <div className='daily-task-document'>
              {displayDetail.arabic &&
              !/(^|\s)#{1,4}\s/.test(displayDetail.text) &&
              !/<h[1-4]\b/i.test(displayDetail.text) ? (
                <span dir='rtl'>{displayDetail.arabic}</span>
              ) : null}
              <div
                className='daily-task-rich-copy deen-rich-content'
                dangerouslySetInnerHTML={{
                  __html: normalizeDailyTaskContent(displayDetail.text, task.title),
                }}
              />
              {displayDetail.note ? <p className='daily-task-note'>{displayDetail.note}</p> : null}
            </div>
          )}
          {task.type === "reflection" && (
            <textarea
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              placeholder='Write your reflection here…'
            />
          )}
          {task.type === "quran" && (
            <div className='daily-reading-actions'>
              <button>▻ Read</button>
              <button>♬ Listen</button>
              <button>⇩ Save</button>
            </div>
          )}
          <footer>
            <b>★ +{task.rewardPoints} points</b>
            <button
              onClick={() => {
                completeTask(task);
                setActiveTask(null);
              }}
            >
              {task.status === "completed"
                ? "Mark as pending"
                : "Complete task"}
            </button>
          </footer>
        </article>
      </section>
    );
  }
  return (
    <div className='daily-reference-web'>
      {error && (
        <p className='daily-notice'>{error} Showing your saved plan.</p>
      )}
      <section className='daily-reference-hero'>
        <a className='daily-reference-back' href='/'>
          <b>‹</b> Back to Home
        </a>
        <div className='daily-greeting'>
          <h2>{greetingTitle}<ContentStatusBadge item={planDates} contentKey={"daily-plan:" + today} reading /></h2>
          <p>{greetingSubtitle} 💚</p>
          <time>
            <DeenIcon name='Islamic Calendar' size={22} />
            <span>
              {new Date().toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              <b>
                {new Intl.DateTimeFormat("en-GB-u-ca-islamic", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }).format(new Date())}
              </b>
            </span>
          </time>
        </div>
        <div className='daily-hero-actions'>
          <button aria-label='Notifications'>
            <DeenIcon name='Notifications' size={22} />
          </button>
          <button aria-label='Profile'>●</button>
        </div>
        <blockquote>
          “{quote}”
          {quoteReference && <small>— {quoteReference}</small>}
        </blockquote>
      </section>
      <section className='daily-reference-progress'>
        <div className='daily-reference-main'>
          <i>◎</i>
          <div>
            <header>
              <h3>Today’s Progress</h3>
              <b>{completed} of 8 completed</b>
            </header>
            <section>
              <span style={{ width: `${percent}%` }} />
              <b>{percent}%</b>
            </section>
            <p>🌱 Keep going! A better you is closer</p>
          </div>
        </div>
        <aside>
          “Small steps
          <br />
          every day
          <br />
          make a big
          <br />
          difference.”<span>🌿</span>
        </aside>
      </section>
      <section className='daily-reference-stats'>
        <article>
          <i>🔥</i>
          <b>7</b>
          <span>Day Streak</span>
        </article>
        <article>
          <i>⭐</i>
          <b>{points}</b>
          <span>Total Points</span>
        </article>
        <article>
          <i>▥</i>
          <b>Level 2</b>
          <span>Seeker of Deen</span>
        </article>
        <article>
          <i>📖</i>
          <b>3</b>
          <span>Quran Days</span>
        </article>
      </section>
      <header className='daily-reference-heading'>
        <h3>Today’s Tasks</h3>
        <nav>
          {(["all", "pending", "completed"] as const).map((value, index) => (
            <button
              className={filter === value ? "active" : ""}
              onClick={() => setFilter(value)}
              key={value}
            >
              {index === 0 ? "Today" : index === 1 ? "This Week" : "All"}
            </button>
          ))}
        </nav>
        <button aria-label='Task list'>☷</button>
      </header>
      <button
        className='daily-reference-prayer'
        onClick={() => prayerClick(Math.min(4, completedPrayers))}
      >
        <i>
          <DeenIcon name='Five Daily Prayers' size={42} />
        </i>
        <section>
          <header>
            <h4>5 Daily Prayers</h4>
            <b>{completedPrayers}/5　›</b>
          </header>
          <p>Complete all 5 daily salah</p>
          <div>
            {prayers.map((item) => (
              <span
                key={item.id}
                className={item.status === "completed" ? "done" : ""}
              >
                {item.status === "completed" ? "✓" : "○"} {item.name}
              </span>
            ))}
          </div>
        </section>
      </button>
      <section className='daily-reference-tasks'>
        {visible.map((task) => {
          const icon =
            task.type === "quran"
              ? "Quran"
              : task.type === "dua"
                ? "Duas & Amol"
                : task.type === "lesson"
                  ? "Knowledge"
                  : task.type === "dhikr"
                    ? "Tasbih"
                    : "Daily Prayer";
          return (
            <button
              className={`daily-reference-task ${task.type}`}
              onClick={() =>
                task.type === "dhikr" ? completeTask(task) : setActiveTask(task)
              }
              key={task.id}
            >
              <i>
                <DeenIcon name={icon} size={34} />
              </i>
              <section>
                <h4>{task.title}</h4>
                <p>{task.subtitle}</p>
                {task.target ? (
                  <small>Target: {task.target} times</small>
                ) : null}
              </section>
              <b className={task.status === "completed" ? "done" : ""}>
                {task.status === "completed" ? "Done" : "Not done"}
              </b>
              <span>›</span>
            </button>
          );
        })}
        {!visible.length && (
          <p className='daily-empty'>No tasks in this filter.</p>
        )}
      </section>
      <section className='daily-reference-motivation'>
        <strong>
          Every good deed
          <br />
          is a step closer
          <br />
          to Allah
        </strong>
        <button>Keep Going　›</button>
      </section>
    </div>
  );
}
function Qibla({ language = "en", onBack }: { language?: string; onBack?: () => void }) {
  return <QiblaWorkspace language={language} onBack={onBack} />;
}
type WebTasbih = {
  id: string;
  label: string;
  arabic: string;
  meaning: string;
  target: number;
  custom?: boolean;
};
type WebTasbihHistory = {
  id: string;
  label: string;
  count: number;
  target: number;
  date: string;
};
const tasbihPresets: WebTasbih[] = [
  {
    id: "subhanallah",
    label: "SubhanAllah",
    arabic: "سُبْحَانَ اللَّهِ",
    meaning: "Glory be to Allah",
    target: 33,
  },
  {
    id: "alhamdulillah",
    label: "Alhamdulillah",
    arabic: "الْحَمْدُ لِلَّهِ",
    meaning: "All praise is for Allah",
    target: 33,
  },
  {
    id: "allahu-akbar",
    label: "Allahu Akbar",
    arabic: "اللَّهُ أَكْبَرُ",
    meaning: "Allah is the Greatest",
    target: 34,
  },
  {
    id: "la-ilaha-illallah",
    label: "La ilaha illAllah",
    arabic: "لَا إِلَهَ إِلَّا اللَّهُ",
    meaning: "There is no god but Allah",
    target: 100,
  },
];
function Tasbih() {
  const [tab, setTab] = useState<"all" | "mine" | "history">("all"),
    [mineFilter, setMineFilter] = useState<"all" | "favorites" | "custom">(
      "all",
    ),
    [selectedId, setSelectedId] = useState("subhanallah"),
    [counts, setCounts] = useState<Record<string, number>>({}),
    [custom, setCustom] = useState<WebTasbih[]>([]),
    [favorites, setFavorites] = useState<string[]>([]),
    [history, setHistory] = useState<WebTasbihHistory[]>([]),
    [settings, setSettings] = useState(false),
    [adding, setAdding] = useState(false),
    [editingId, setEditingId] = useState<string | null>(null),
    [vibrate, setVibrate] = useState(true),
    [sound, setSound] = useState(false),
    [ready, setReady] = useState(false);
  const [name, setName] = useState(""),
    [arabic, setArabic] = useState(""),
    [meaning, setMeaning] = useState(""),
    [newTarget, setNewTarget] = useState(33);
  const items = [
      ...tasbihPresets.map(
        (item) => custom.find((saved) => saved.id === item.id) || item,
      ),
      ...custom.filter(
        (item) => !tasbihPresets.some((preset) => preset.id === item.id),
      ),
    ],
    selected = items.find((item) => item.id === selectedId) || items[0],
    count = counts[selected.id] || 0,
    progress = Math.min(100, Math.round((count / selected.target) * 100)),
    total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("deenislam_web_tasbih_v2") || "{}",
      );
      setCounts(
        saved.counts || {
          subhanallah: Number(localStorage.getItem("deenislam_tasbih") || 0),
        },
      );
      setCustom(saved.custom || []);
      setFavorites(
        saved.favorites ?? ["subhanallah", "alhamdulillah", "allahu-akbar"],
      );
      setHistory(saved.history || []);
      setSelectedId(saved.selectedId || "subhanallah");
      setVibrate(saved.vibrate !== false);
      setSound(saved.sound === true);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      localStorage.setItem(
        "deenislam_web_tasbih_v2",
        JSON.stringify({
          counts,
          custom,
          favorites,
          history,
          selectedId,
          vibrate,
          sound,
        }),
      );
  }, [counts, custom, favorites, history, selectedId, vibrate, sound, ready]);
  const addCount = () => {
    const next = count + 1;
    setCounts((value) => ({ ...value, [selected.id]: next }));
    const today = new Date().toISOString().slice(0, 10);
    setHistory((rows) => {
      const old = rows.find((row) => row.id === selected.id + today);
      return old
        ? rows.map((row) => (row.id === old.id ? { ...row, count: next } : row))
        : [
            {
              id: selected.id + today,
              label: selected.label,
              count: next,
              target: selected.target,
              date: today,
            },
            ...rows,
          ];
    });
    if (vibrate && navigator.vibrate)
      navigator.vibrate(next % selected.target === 0 ? [35, 40, 80] : 12);
    if (sound && next % selected.target === 0 && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(
        new SpeechSynthesisUtterance("Target completed"),
      );
    }
  };
  const reset = async () => {
    if (!count || await deenConfirm({
      title: `Reset ${selected.label}?`,
      message: "Your current Tasbih count will return to zero.",
      confirmText: "Reset counter",
      tone: "danger",
    }))
      setCounts((value) => ({ ...value, [selected.id]: 0 }));
  };
  const openAdd = () => {
    setEditingId(null);
    setName("");
    setArabic("");
    setMeaning("");
    setNewTarget(33);
    setAdding(true);
  };
  const openEdit = (item: WebTasbih) => {
    setEditingId(item.id);
    setName(item.label);
    setArabic(item.arabic);
    setMeaning(item.meaning);
    setNewTarget(item.target);
    setAdding(true);
  };
  const createTasbih = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const updated = {
      id: editingId || `custom-${Date.now()}`,
      label: name.trim(),
      arabic: arabic.trim() || "ذِكْر",
      meaning: meaning.trim() || "My personal Tasbih",
      target: Math.max(1, newTarget),
      custom: true,
    };
    if (editingId) {
      const preset = tasbihPresets.some((item) => item.id === editingId);
      setCustom((value) =>
        preset
          ? [updated, ...value.filter((item) => item.id !== editingId)]
          : value.map((item) => (item.id === editingId ? updated : item)),
      );
    } else {
      setCustom((value) => [updated, ...value]);
      setSelectedId(updated.id);
      setTab("mine");
    }
    setAdding(false);
    setEditingId(null);
  };
  const removeCustom = async (id: string) => {
    if (!(await deenConfirm({
      title: "Delete this custom Tasbih?",
      message: "This custom Tasbih and its saved count will be removed from your collection.",
      confirmText: "Delete Tasbih",
      tone: "danger",
    }))) return;
    setCustom((value) => value.filter((item) => item.id !== id));
    setFavorites((value) => value.filter((itemId) => itemId !== id));
    setCounts((value) => {
      const next = { ...value };
      delete next[id];
      return next;
    });
    if (selectedId === id) setSelectedId("subhanallah");
    setAdding(false);
    setEditingId(null);
  };
  const visible =
    tab !== "mine"
      ? items
      : items.filter(
          (item) =>
            mineFilter === "all" ||
            (mineFilter === "favorites" && favorites.includes(item.id)) ||
            (mineFilter === "custom" && item.custom),
        );
  return (
    <div className='tasbih-app'>
      <section className='tasbih-hero'>
        <header>
          <div>
            <small>DIGITAL DHIKR</small>
            <h2>Tasbih</h2>
            <p>Remember Allah, one count at a time</p>
          </div>
          <div className='tasbih-hero-actions'>
            <span>
              <b>{total}</b>
              <small>Total today</small>
            </span>
            <button
              onClick={() => setSettings(true)}
              aria-label='Tasbih settings'
            >
              ⚙
            </button>
          </div>
        </header>
        <div className='tasbih-active'>
          <small>CURRENT TASBIH</small>
          <p dir='rtl'>{selected.arabic}</p>
          <h3>{selected.label}</h3>
          <span>{selected.meaning}</span>
        </div>
        <button
          className='tasbih-counter'
          onClick={addCount}
          aria-label='Tap to count'
        >
          <i
            style={{
              background: `conic-gradient(#efc963 ${progress * 3.6}deg,rgba(255,255,255,.14) 0)`,
            }}
          />
          <strong>{count}</strong>
          <span>of {selected.target}</span>
          <small>TAP TO COUNT</small>
        </button>
        <div className='tasbih-progress'>
          <span style={{ width: `${progress}%` }} />
          <b>{progress}% complete</b>
        </div>
        <nav>
          <button
            onClick={() =>
              setCounts((value) => ({
                ...value,
                [selected.id]: Math.max(0, count - 1),
              }))
            }
            disabled={!count}
          >
            −<small>Undo</small>
          </button>
          <button onClick={reset}>
            ↻<small>Reset</small>
          </button>
          <button
            onClick={() => document.documentElement.requestFullscreen?.()}
          >
            ⛶<small>Focus</small>
          </button>
        </nav>
      </section>
      <nav className='tasbih-tabs'>
        <button
          className={tab === "all" ? "active" : ""}
          onClick={() => setTab("all")}
        >
          All Tasbih
        </button>
        <button
          className={tab === "mine" ? "active" : ""}
          onClick={() => setTab("mine")}
        >
          My Tasbih
        </button>
        <button
          className={tab === "history" ? "active" : ""}
          onClick={() => setTab("history")}
        >
          History
        </button>
      </nav>
      {tab === "history" ? (
        <TasbihHistoryPanel
          rows={history}
          items={items}
          total={total}
          onClear={() => setHistory([])}
          onDelete={(id) =>
            setHistory((value) => value.filter((row) => row.id !== id))
          }
          onOpen={(id) => {
            setSelectedId(id);
            setTab("all");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : (
        <section className='tasbih-library'>
          {tab === "mine" && (
            <>
              <div className='tasbih-mine-stats'>
                <article>
                  <i>▦</i>
                  <b>{items.length}</b>
                  <span>Total Tasbih</span>
                </article>
                <article>
                  <i>✓</i>
                  <b>
                    {
                      items.filter(
                        (item) => (counts[item.id] || 0) >= item.target,
                      ).length
                    }
                  </b>
                  <span>Completed Today</span>
                </article>
                <article>
                  <i>★</i>
                  <b>{favorites.length}</b>
                  <span>Favorites</span>
                </article>
              </div>
              <article className='tasbih-continue'>
                <header>
                  <small>CONTINUE TASBIH</small>
                  <button onClick={() => setTab("all")}>View All →</button>
                </header>
                <div>
                  <span dir='rtl'>{selected.arabic}</span>
                  <section>
                    <h4>{selected.label}</h4>
                    <p>{selected.meaning}</p>
                    <small>Target: {selected.target}</small>
                  </section>
                  <strong>
                    {count}
                    <small> / {selected.target}</small>
                  </strong>
                </div>
                <footer>
                  <i>
                    <span style={{ width: `${progress}%` }} />
                  </i>
                  <button
                    onClick={() => {
                      setTab("all");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Continue →
                  </button>
                </footer>
              </article>
            </>
          )}
          <header>
            <div>
              <small>
                {tab === "mine" ? "MY TASBIH LIST" : "CHOOSE A TASBIH"}
              </small>
              <h3>{tab === "mine" ? "My Collection" : "Dhikr Collection"}</h3>
            </div>
            <button onClick={openAdd}>＋ Add Tasbih</button>
          </header>
          {tab === "mine" && (
            <nav className='tasbih-mine-filters'>
              {(["all", "favorites", "custom"] as const).map((filter) => (
                <button
                  key={filter}
                  className={mineFilter === filter ? "active" : ""}
                  onClick={() => setMineFilter(filter)}
                >
                  {filter === "favorites"
                    ? "★ "
                    : filter === "custom"
                      ? "✎ "
                      : ""}
                  {filter[0].toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </nav>
          )}
          <div className='tasbih-grid'>
            {visible.map((item) => {
              const value = counts[item.id] || 0,
                percent = Math.min(100, (value / item.target) * 100);
              return (
                <article
                  className={selected.id === item.id ? "selected" : ""}
                  key={item.id}
                >
                  <div className='tasbih-card-actions'>
                    <button
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.label}`}
                    >
                      ✎ <span>Edit</span>
                    </button>
                    <button
                      className='tasbih-favorite'
                      onClick={() =>
                        setFavorites((rows) =>
                          rows.includes(item.id)
                            ? rows.filter((id) => id !== item.id)
                            : [...rows, item.id],
                        )
                      }
                      aria-label='Favourite'
                    >
                      {favorites.includes(item.id) ? "★" : "☆"}
                    </button>
                  </div>
                  <p dir='rtl'>{item.arabic}</p>
                  <h4>{item.label}</h4>
                  <span>{item.meaning}</span>
                  <div>
                    <i style={{ width: `${percent}%` }} />
                  </div>
                  <footer>
                    <small>
                      {value} / {item.target}
                    </small>
                    <button
                      onClick={() => {
                        setSelectedId(item.id);
                        setTab("all");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      {selected.id === item.id ? "Selected" : "Start counting"}{" "}
                      →
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>
          {!visible.length && (
            <div className='tasbih-empty'>
              <b>♡</b>
              <h3>No Tasbih found</h3>
              <p>Change the filter, favourite a Tasbih, or create your own.</p>
            </div>
          )}
        </section>
      )}
      {settings && (
        <div className='tasbih-modal' role='dialog'>
          <section>
            <header>
              <div>
                <small>TASBIH PREFERENCES</small>
                <h3>Counter Settings</h3>
              </div>
              <button onClick={() => setSettings(false)}>×</button>
            </header>
            <label>
              <span>
                <b>Vibration</b>
                <small>Gentle feedback on every count</small>
              </span>
              <input
                type='checkbox'
                checked={vibrate}
                onChange={(event) => setVibrate(event.target.checked)}
              />
            </label>
            <label>
              <span>
                <b>Completion sound</b>
                <small>Notify when the target is reached</small>
              </span>
              <input
                type='checkbox'
                checked={sound}
                onChange={(event) => setSound(event.target.checked)}
              />
            </label>
            <button className='tasbih-done' onClick={() => setSettings(false)}>
              Save settings
            </button>
          </section>
        </div>
      )}
      {adding && (
        <div className='tasbih-modal' role='dialog'>
          <form onSubmit={createTasbih}>
            <header>
              <div>
                <small>{editingId ? "UPDATE DHIKR" : "PERSONAL DHIKR"}</small>
                <h3>{editingId ? "Edit Tasbih" : "Create Tasbih"}</h3>
              </div>
              <button
                type='button'
                onClick={() => {
                  setAdding(false);
                  setEditingId(null);
                }}
              >
                ×
              </button>
            </header>
            <label>
              <span>Name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder='e.g. Astaghfirullah'
                autoFocus
              />
            </label>
            <label>
              <span>Arabic</span>
              <input
                value={arabic}
                onChange={(event) => setArabic(event.target.value)}
                placeholder='اَسْتَغْفِرُ اللّٰهَ'
                dir='rtl'
              />
            </label>
            <label>
              <span>Meaning</span>
              <input
                value={meaning}
                onChange={(event) => setMeaning(event.target.value)}
                placeholder='I seek forgiveness from Allah'
              />
            </label>
            <label>
              <span>Target</span>
              <input
                type='number'
                min='1'
                value={newTarget}
                onChange={(event) => setNewTarget(Number(event.target.value))}
              />
            </label>
            <div className='tasbih-form-actions'>
              {editingId?.startsWith("custom-") && (
                <button
                  type='button'
                  className='tasbih-delete'
                  onClick={() => removeCustom(editingId)}
                >
                  Delete
                </button>
              )}
              <button className='tasbih-done' type='submit'>
                {editingId ? "Save changes" : "Create Tasbih"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
function TasbihHistoryPanel({
  rows,
  items,
  total,
  onClear,
  onDelete,
  onOpen,
}: {
  rows: WebTasbihHistory[];
  items: WebTasbih[];
  total: number;
  onClear: () => void;
  onDelete: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const [days, setDays] = useState<1 | 7 | 30>(1),
    today = new Date().toISOString().slice(0, 10),
    now = Date.now();
  const filtered = rows
    .filter((row) =>
      days === 1
        ? row.date === today
        : new Date(row.date + "T00:00:00").getTime() >= now - days * 86400000,
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const todayTotal = rows
      .filter((row) => row.date === today)
      .reduce((sum, row) => sum + row.count, 0),
    weekTotal = rows
      .filter(
        (row) =>
          new Date(row.date + "T00:00:00").getTime() >= now - 7 * 86400000,
      )
      .reduce((sum, row) => sum + row.count, 0),
    last = [...rows].sort((a, b) => b.date.localeCompare(a.date))[0],
    lastItem = last && items.find((item) => item.id === last.id.slice(0, -10));
  return (
    <section className='tasbih-history tasbih-history-app'>
      <header>
        <div>
          <small>YOUR JOURNEY</small>
          <h3>Tasbih History</h3>
        </div>
        {rows.length > 0 && (
          <button
            onClick={async () =>
              (await deenConfirm({
                title: "Clear all Tasbih history?",
                message: "Every saved counting session in your history will be permanently removed.",
                confirmText: "Clear history",
                tone: "danger",
              })) && onClear()
            }
          >
            Clear history
          </button>
        )}
      </header>
      <div className='tasbih-history-stats'>
        <article>
          <i>☀</i>
          <b>{todayTotal}</b>
          <span>Today</span>
        </article>
        <article>
          <i>▣</i>
          <b>{weekTotal}</b>
          <span>This Week</span>
        </article>
        <article>
          <i>♛</i>
          <b>{total}</b>
          <span>Total Completed</span>
        </article>
      </div>
      {last && (
        <article className='tasbih-last-activity'>
          <small>LAST ACTIVITY</small>
          <div>
            <span dir='rtl'>{lastItem?.arabic || "ذِكْر"}</span>
            <section>
              <h4>{last.label}</h4>
              <p>{lastItem?.meaning || "Dhikr remembrance"}</p>
              <b>{last.count} counted</b>
              <small>
                {new Date(last.date + "T00:00:00").toLocaleDateString(
                  undefined,
                  { month: "short", day: "numeric", year: "numeric" },
                )}
              </small>
            </section>
            <button onClick={() => onOpen(last.id.slice(0, -10))}>
              Continue →
            </button>
          </div>
        </article>
      )}
      <section className='tasbih-history-list'>
        <nav>
          {([1, 7, 30] as const).map((value) => (
            <button
              className={days === value ? "active" : ""}
              key={value}
              onClick={() => setDays(value)}
            >
              {value === 1 ? "Today" : `${value} Days`}
            </button>
          ))}
        </nav>
        <header>
          <b>
            {days === 1
              ? new Date().toLocaleDateString(undefined, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })
              : `Last ${days} days`}
          </b>
          <span>
            Total: {filtered.reduce((sum, row) => sum + row.count, 0)}
          </span>
        </header>
        {filtered.length ? (
          filtered.map((row) => {
            const item = items.find(
                (entry) => entry.id === row.id.slice(0, -10),
              ),
              done = row.count >= row.target;
            return (
              <article key={row.id}>
                <button
                  className='tasbih-history-arabic'
                  onClick={() => onOpen(row.id.slice(0, -10))}
                  dir='rtl'
                >
                  {item?.arabic || row.label.slice(0, 2)}
                </button>
                <div>
                  <b>{row.label}</b>
                  <small>{item?.meaning || "Dhikr remembrance"}</small>
                </div>
                <section>
                  <b>
                    {row.count} <small>counted</small>
                  </b>
                  <small>
                    {new Date(row.date + "T00:00:00").toLocaleDateString(
                      undefined,
                      { month: "short", day: "numeric" },
                    )}
                  </small>
                </section>
                <span className={done ? "done" : "progress"}>
                  {done ? "Completed" : "In Progress"}
                </span>
                <button
                  className='tasbih-history-delete'
                  onClick={async () =>
                    (await deenConfirm({
                      title: "Remove this history item?",
                      message: "This counting activity will be removed from your Tasbih history.",
                      confirmText: "Remove item",
                      tone: "danger",
                    })) &&
                    onDelete(row.id)
                  }
                >
                  ⋮
                </button>
              </article>
            );
          })
        ) : (
          <div className='tasbih-empty'>
            <b>◌</b>
            <h3>No counting activity</h3>
            <p>Your Tasbih activity for this period will appear here.</p>
          </div>
        )}
      </section>
    </section>
  );
}
type ZakatField =
  | "cash"
  | "gold"
  | "silver"
  | "business"
  | "investments"
  | "receivables"
  | "debts";
const zakatFields: Array<{
  key: ZakatField;
  icon: typeof Banknote;
  label: string;
  hint: string;
}> = [
  {
    key: "cash",
    icon: Banknote,
    label: "Cash & Bank",
    hint: "Cash, savings and bank balance",
  },
  {
    key: "gold",
    icon: Coins,
    label: "Gold Value",
    hint: "Current value of zakatable gold",
  },
  {
    key: "silver",
    icon: Medal,
    label: "Silver Value",
    hint: "Current value of zakatable silver",
  },
  {
    key: "business",
    icon: Package,
    label: "Business Assets",
    hint: "Stock, cash and receivables",
  },
  {
    key: "investments",
    icon: ChartNoAxesCombined,
    label: "Investments",
    hint: "Zakatable shares and investments",
  },
  {
    key: "receivables",
    icon: HandCoins,
    label: "Money Owed to You",
    hint: "Recoverable personal loans",
  },
  {
    key: "debts",
    icon: ReceiptText,
    label: "Immediate Debts",
    hint: "Short-term liabilities to deduct",
  },
];
const zakatNumber = (value: string) => Number(value.replace(/,/g, "")) || 0;
function Zakat({ countryCode }: { countryCode: string }) {
  const currency = (countryCurrencies as Record<string, string>)[countryCode] || "BDT";
  const formatter = useMemo(() => new Intl.NumberFormat(`en-${countryCode}`, {
    style: "currency", currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: 2,
  }), [countryCode, currency]);
  const currencySymbol = formatter.formatToParts(0).find(({ type }) => type === "currency")?.value || currency;
  const zakatMoney = (value: number) => formatter.format(value);
  const empty: Record<ZakatField, string> = {
    cash: "",
    gold: "",
    silver: "",
    business: "",
    investments: "",
    receivables: "",
    debts: "",
  };
  const [values, setValues] = useState<Record<ZakatField, string>>(empty),
    [nisab, setNisab] = useState<"gold" | "silver">("silver");
  const [goldPrice, setGoldPrice] = useState(""),
    [silverPrice, setSilverPrice] = useState(""),
    [showAdd, setShowAdd] = useState(false);
  const [assetName, setAssetName] = useState(""),
    [assetValue, setAssetValue] = useState(""),
    [custom, setCustom] = useState<
      Array<{ id: number; name: string; value: string }>
    >([]);
  const result = useMemo(() => {
    const extra = custom.reduce(
        (sum, item) => sum + zakatNumber(item.value),
        0,
      ),
      assets = zakatFields
        .filter((item) => item.key !== "debts")
        .reduce((sum, item) => sum + zakatNumber(values[item.key]), extra),
      net = Math.max(0, assets - zakatNumber(values.debts)),
      threshold =
        (nisab === "gold" ? 87.48 : 612.36) *
        zakatNumber(nisab === "gold" ? goldPrice : silverPrice),
      due = net > 0 && (threshold === 0 || net >= threshold) ? net * 0.025 : 0;
    return { assets, net, threshold, due };
  }, [custom, goldPrice, nisab, silverPrice, values]);
  const reset = () => {
    setValues({ ...empty });
    setGoldPrice("");
    setSilverPrice("");
    setCustom([]);
  };
  const add = () => {
    if (!assetName.trim()) return;
    setCustom((items) => [
      ...items,
      { id: Date.now(), name: assetName.trim(), value: assetValue },
    ]);
    setAssetName("");
    setAssetValue("");
    setShowAdd(false);
  };
  return (
    <div className='zakat-app'>
      <div className='zakat-title'>
        <div>
          <h2>Calculate your annual Zakat</h2>
        </div>
        <button onClick={reset} aria-label='Reset calculator'>
          <RotateCcw size={17} aria-hidden='true' /> <span>Reset</span>
        </button>
      </div>
      <section className='zakat-hero' aria-label='Estimated Zakat due' aria-live='polite'>
        <small>ESTIMATED ZAKAT DUE</small>
        <strong>{zakatMoney(result.due)}</strong>
        <p>
          {result.threshold === 0 && result.net > 0
            ? "Live 2.5% estimate · Enter metal price to verify Nisab"
            : result.due > 0
              ? "2.5% of your net zakatable wealth"
              : result.threshold === 0
                ? "Enter your assets to calculate Zakat"
                : "Your wealth is currently below the selected Nisab"}
        </p>
      </section>
      <div className='zakat-layout'>
        <main>
          <section className='zakat-nisab' aria-labelledby='zakat-nisab-heading'>
            <h3 id='zakat-nisab-heading'>Choose Nisab Standard</h3>
            <div className='zakat-toggle'>
              <button
                className={nisab === "silver" ? "active" : ""}
                aria-pressed={nisab === "silver"}
                onClick={() => setNisab("silver")}
              >
                <b>Silver</b>
                <span>612.36 grams</span>
              </button>
              <button
                className={nisab === "gold" ? "active" : ""}
                aria-pressed={nisab === "gold"}
                onClick={() => setNisab("gold")}
              >
                <b>Gold</b>
                <span>87.48 grams</span>
              </button>
            </div>
            <div className='zakat-price'>
              <label htmlFor='zakat-metal-price'>Current {nisab} price per gram</label>
              <div>
                <b>{currencySymbol}</b>
                <input
                  id='zakat-metal-price'
                  type='number'
                  min='0'
                  value={nisab === "gold" ? goldPrice : silverPrice}
                  onChange={(e) =>
                    (nisab === "gold" ? setGoldPrice : setSilverPrice)(
                      e.target.value,
                    )
                  }
                  placeholder="Enter today's price"
                />
              </div>
              <small>Nisab value: {zakatMoney(result.threshold)}</small>
            </div>
          </section>
          <h3>Zakatable Wealth</h3>
          <div className='zakat-fields'>
            {zakatFields.map((item) => (
              <label
                key={item.key}
                data-asset={item.key}
                className={item.key === "debts" ? "debt" : ""}
              >
                <i aria-hidden='true'><item.icon size={22} /></i>
                <span>
                  <b>{item.label}</b>
                  <small>{item.hint}</small>
                </span>
                <div>
                  <em>{currencySymbol}</em>
                  <input
                    type='number'
                    min='0'
                    value={values[item.key]}
                    onChange={(e) =>
                      setValues((current) => ({
                        ...current,
                        [item.key]: e.target.value,
                      }))
                    }
                    placeholder='0'
                  />
                </div>
              </label>
            ))}
            {custom.map((item) => (
              <article key={item.id}>
                <i aria-hidden='true'><Plus size={22} /></i>
                <span>
                  <b>{item.name}</b>
                  <small>Other zakatable asset</small>
                </span>
                <div>
                  <b>{zakatMoney(zakatNumber(item.value))}</b>
                  <button
                    onClick={() =>
                      setCustom((rows) =>
                        rows.filter((row) => row.id !== item.id),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
          {showAdd ? (
            <div className='zakat-add-form'>
              <label>
                Asset name
                <input
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder='e.g. Property income, crypto'
                />
              </label>
              <label>
                Current value
                <div>
                  <b>{currencySymbol}</b>
                  <input
                    type='number'
                    min='0'
                    value={assetValue}
                    onChange={(e) => setAssetValue(e.target.value)}
                    placeholder='0'
                  />
                </div>
              </label>
              <footer>
                <button onClick={() => setShowAdd(false)}>Cancel</button>
                <button disabled={!assetName.trim()} onClick={add}>
                  Add Asset
                </button>
              </footer>
            </div>
          ) : (
            <button className='zakat-add' onClick={() => setShowAdd(true)}>
              <i aria-hidden='true'><Plus size={20} /></i>
              <span>
                <b>Add Other Asset</b>
                <small>Add any other zakatable wealth</small>
              </span>
            </button>
          )}
        </main>
        <aside>
          <h3>Your Zakat Summary</h3>
          <div>
            <span>Total assets</span>
            <b>{zakatMoney(result.assets)}</b>
          </div>
          <div>
            <span>Immediate debts</span>
            <b>− {zakatMoney(zakatNumber(values.debts))}</b>
          </div>
          <div>
            <span>After immediate debts</span>
            <b>{zakatMoney(result.net)}</b>
          </div>
          <hr />
          <div className='due'>
            <span>
              Zakat payable <small>2.5%</small>
            </span>
            <b>{zakatMoney(result.due)}</b>
          </div>
          <p>
            <i aria-hidden='true'><Info size={16} /></i> This is an estimate. Zakat rules can vary by asset and
            scholarly opinion. Confirm complex cases with a qualified scholar.
          </p>
        </aside>
      </div>
    </div>
  );
}
type AIMessage = { role: "assistant" | "user"; text: string; source?: string };
function AI({ language }: { language: string }) {
  const welcome: AIMessage = {
    role: "assistant",
    text: "Assalamu Alaikum. I’m your Islamic learning companion. Ask an Islamic question and I’ll show the source whenever one is available.",
    source: "Source-based answers",
  };
  const [msg, setMsg] = useState(""),
    [rows, setRows] = useState<AIMessage[]>([welcome]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [historyOpen, setHistoryOpen] = useState(false),
    [saved, setSaved] = useState<AIMessage[][]>([]),
    [aiCredits, setAiCredits] = useState<number | null>(null),
    [creditPopup, setCreditPopup] = useState(false);
  useEffect(() => {
    try {
      setSaved(
        JSON.parse(localStorage.getItem("deen-ai-web-history-v1") || "[]"),
      );
    } catch {}
  }, []);
  useEffect(() => {
    json("/api/rewards/admob/progress")
      .then((result) => {
        const credits = Number(result.data?.aiSearchCreditsRemaining) || 0;
        setAiCredits(credits);
        if (credits <= 0) setCreditPopup(true);
      })
      .catch(() => {
        setAiCredits(0);
        setCreditPopup(true);
      });
  }, []);
  const submit = async (value: string) => {
    const question = value.trim();
    if (!question || busy) return;
    if ((aiCredits ?? 0) <= 0) {
      setCreditPopup(true);
      return;
    }
    const next: AIMessage[] = [...rows, { role: "user", text: question }];
    setRows(next);
    setMsg("");
    setBusy(true);
    setError("");
    try {
      const x = await json("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          messages: next
            .slice(-12)
            .map((m) => ({ role: m.role, content: m.text })),
          language,
        }),
      });
      const credits = Number(x.data?.usage?.remaining) || 0;
      setAiCredits(credits);
      const answer: AIMessage = {
        role: "assistant",
        text: x.data?.text || "No answer returned.",
        source:
          x.data?.source ||
          x.data?.sources?.join?.(" · ") ||
          "Quran & authentic Hadith references",
      };
      const completed = [...next, answer];
      setRows(completed);
      const history = [completed, ...saved].slice(0, 25);
      setSaved(history);
      localStorage.setItem("deen-ai-web-history-v1", JSON.stringify(history));
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI unavailable");
    } finally {
      setBusy(false);
    }
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    void submit(msg);
  };
  const reset = () => {
    setRows([welcome]);
    setMsg("");
    setError("");
    setHistoryOpen(false);
  };
  const listen = () => {
    const w = window as typeof window & {
        SpeechRecognition?: new () => any;
        webkitSpeechRecognition?: new () => any;
      },
      Engine = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Engine) {
      setError("Voice input is not supported in this browser.");
      return;
    }
    const recognition = new Engine();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const text = event.results?.[0]?.[0]?.transcript;
      if (text) setMsg(String(text));
    };
    recognition.onerror = () =>
      setError("Voice input could not start. Check microphone permission.");
    recognition.start();
  };
  return (
    <div className='islamic-ai-page'>
      <section className='ai-app-hero'>
        <button
          type='button'
          className='ai-round'
          onClick={() => history.back()}
          aria-label='Back'
        >
          ‹
        </button>
        <div>
          <h2>
            Islamic AI <i>✦</i>
          </h2>
          <p>Ask Quran &amp; Sunnah based questions</p>
          <span className='ai-credit-pill'>
            {aiCredits === null
              ? "Checking credits…"
              : `${aiCredits} AI Credit${aiCredits === 1 ? "" : "s"} left`}
          </span>
          <span className='ai-mosque' />
        </div>
        <button
          type='button'
          className='ai-round'
          onClick={() => setHistoryOpen(!historyOpen)}
          aria-label='Chat history'
        >
          ↶
        </button>
      </section>
      {historyOpen && (
        <aside className='ai-history'>
          <header>
            <h3>Chat history</h3>
            <button onClick={reset}>＋ New chat</button>
          </header>
          {saved.length ? (
            saved.map((chat, i) => (
              <button
                key={i}
                onClick={() => {
                  setRows(chat);
                  setHistoryOpen(false);
                }}
              >
                <b>
                  {chat.find((x) => x.role === "user")?.text ||
                    "Islamic AI chat"}
                </b>
                <small>{chat.length} messages</small>
              </button>
            ))
          ) : (
            <p>No saved chats yet.</p>
          )}
        </aside>
      )}
      <main className='ai-conversation'>
        {rows.map((row, i) =>
          row.role === "user" ? (
            <div className='ai-user-row' key={i}>
              <article>
                {row.text}
                <small>
                  {new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  　✓✓
                </small>
              </article>
            </div>
          ) : (
            <article className='ai-answer-card' key={i}>
              <header>
                <span>✦</span>
                <b>Islamic AI</b>
              </header>
              <div className='ai-answer-text'>
                {row.text
                  .split("\n")
                  .filter(Boolean)
                  .map((line, n) => (
                    <p key={n}>{line}</p>
                  ))}
              </div>
              {row.source && (
                <footer>
                  <div>
                    <strong>Sources:</strong>
                    <em>▤ Quran</em>
                    <em>◈ Hadith</em>
                  </div>
                  <nav>
                    <button
                      title='Copy'
                      onClick={() => navigator.clipboard?.writeText(row.text)}
                    >
                      ▣
                    </button>
                    <button
                      title='Bookmark'
                      onClick={() =>
                        bookmark(row.text.slice(0, 55), "Islamic AI")
                      }
                    >
                      ♡
                    </button>
                    <button
                      title='Share'
                      onClick={() => navigator.share?.({ text: row.text })}
                    >
                      ⌯
                    </button>
                  </nav>
                  <small>{row.source}</small>
                </footer>
              )}
            </article>
          ),
        )}
        {busy && (
          <div className='ai-thinking'>
            <i />
            <i />
            <i /> Researching trusted sources…
          </div>
        )}
        {error && <p className='error'>{error}</p>}
      </main>
      <form className='ai-composer' onSubmit={send}>
        <button
          type='button'
          className='ai-attach'
          onClick={reset}
          aria-label='New chat'
        >
          ＋
        </button>
        <input
          disabled={busy || (aiCredits ?? 0) <= 0}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder={
            (aiCredits ?? 0) > 0
              ? "Ask your Islamic question…"
              : "No AI Credit available"
          }
          maxLength={800}
        />
        <button
          type='button'
          className='ai-mic'
          aria-label='Voice input'
          onClick={listen}
        >
          ●
        </button>
        <button
          className='ai-send'
          disabled={busy || !msg.trim() || (aiCredits ?? 0) <= 0}
          aria-label='Send'
        >
          ➤
        </button>
      </form>
      {(aiCredits ?? 0) <= 0 && (
        <button
          type='button'
          className='ai-no-credit-action'
          onClick={() => setCreditPopup(true)}
        >
          Why can’t I chat?
        </button>
      )}
      <p className='ai-notice'>
        Islamic AI can make mistakes. Verify important religious guidance with a
        qualified scholar.
      </p>
      {creditPopup && (
        <div
          className='ai-credit-modal'
          role='dialog'
          aria-modal='true'
          aria-labelledby='ai-credit-title'
        >
          <button
            className='ai-credit-backdrop'
            onClick={() => setCreditPopup(false)}
            aria-label='Close'
          />
          <section>
            <i>✦</i>
            <h2 id='ai-credit-title'>No AI Credit</h2>
            <p>
              You need AI Credit to chat with Deen AI. Watch rewarded ads or
              upgrade your Premium plan to continue.
            </p>
            <button onClick={() => setCreditPopup(false)}>Got it</button>
          </section>
        </div>
      )}
    </div>
  );
}
function Saved({ type }: { type: string }) {
  const key =
      type === "Bookmarks"
        ? "deenislam_web_bookmarks"
        : "deenislam_web_downloads",
    [items, setItems] = useState<string[]>([]);
  useEffect(() => {
    setItems(JSON.parse(localStorage.getItem(key) || "[]"));
  }, [key]);
  return (
    <div className='saved'>
      <div className='feature-hero'>
        <span>YOUR LIBRARY</span>
        <h2>{type}</h2>
        <p>
          {type === "Downloads"
            ? "Content saved for offline reading on this browser."
            : "Your saved Quran, Hadith and learning content."}
        </p>
      </div>
      {items.length ? (
        <div className='content-grid'>
          {items.map((x, i) => (
            <article className='content-card' key={x + i}>
              <span>SAVED ITEM</span>
              <h2>{x}</h2>
              <footer>
                <button
                  onClick={() => {
                    const next = items.filter((_, n) => n !== i);
                    setItems(next);
                    localStorage.setItem(key, JSON.stringify(next));
                  }}
                >
                  Remove
                </button>
              </footer>
            </article>
          ))}
        </div>
      ) : (
        <div className='empty-state'>
          <b>{type === "Downloads" ? "⇩" : "♡"}</b>
          <h2>No {type.toLowerCase()} yet</h2>
          <p>Items you save will appear here.</p>
        </div>
      )}
    </div>
  );
}
function Account({ language }: { language: string }) {
  type ProfilePanel =
    | "profile" | "billing" | "password" | "support" | "removeAds"
    | "subscription" | "rewards" | "language" | "reciter"
    | "notifications" | "privacy" | "signOut" | "deleteAccount";
  const panelFromPath = (): ProfilePanel | null => {
    if (typeof window === "undefined") return null;
    const slug = window.location.pathname.split("/").filter(Boolean)[1] || "";
    return ({
      information: "profile", billing: "billing", password: "password",
      support: "support", "remove-ads": "removeAds", premium: "subscription",
      "earn-premium": "rewards", language: "language", reciter: "reciter",
      notifications: "notifications", privacy: "privacy", "sign-out": "signOut",
      "delete-account": "deleteAccount",
    } as Record<string, ProfilePanel>)[slug] || null;
  };
  type Profile = {
    name: string;
    email: string;
    authProvider?: string;
    createdAt?: string;
    lastLoginAt?: string;
    lastOpenedAt?: string;
    appOpenCount?: number;
    devices?: Array<{
      deviceId: string;
      platform: string;
      appVersion: string;
      lastSeenAt: string;
      city?: string;
      country?: string;
    }>;
  };
  type Reward = {
    completed?: number;
    required?: number;
    accessType?: string;
    premiumExpiresAt?: string | null;
    dailyUsageLimit?: number;
    dailyUsageUsed?: number;
    dailyUsageRemaining?: number;
    aiSearchCreditsRemaining?: number;
    aiSearchCreditsLimit?: number;
    contentCreditsRemaining?: number | null;
    contentCreditsLimit?: number | null;
    totalRewardedAds?: number;
  };
  const [user, setUser] = useState<Profile | null>(null),
    [reward, setReward] = useState<Reward | null>(null),
    [mode, setMode] = useState<"login" | "register">("login"),
    [panel, setPanel] = useState<ProfilePanel | null>(() => panelFromPath()),
    [billing, setBilling] = useState<any[]>([]),
    [billingTotals, setBillingTotals] = useState({ paid: 0, currency: "USD", purchases: 0 }),
    [premiumPlans, setPremiumPlans] = useState<any[]>([]),
    [selectedPlan, setSelectedPlan] = useState("standard"),
    [selectedMonths, setSelectedMonths] = useState(12),
    [rewardHistory, setRewardHistory] = useState<any[]>([]),
    [error, setError] = useState(""),
    [googleError, setGoogleError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [checking, setChecking] = useState(true),
    [notifications, setNotifications] = useState(true),
    [deleteOpen, setDeleteOpen] = useState(false);
  const recordWebReward = async (payload: { amount: number; type: string; eventId: string }) => {
    const result = await json("/api/rewards/gam/client-earned", {
      method: "POST",
      headers: {
        "x-device-id": deviceId(),
        "x-time-zone": Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      body: JSON.stringify({
        clientEventId: payload.eventId,
        rewardAmount: payload.amount,
        rewardType: payload.type,
        adUnitPath: process.env.NEXT_PUBLIC_GAM_REWARDED_AD_UNIT_PATH || "",
      }),
    });
    setReward(result.data || null);
    const history = await json("/api/rewards/admob/history");
    setRewardHistory(Array.isArray(history.data) ? history.data : []);
  };
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const bookmarks = (() => {
      try {
        return (
          JSON.parse(
            localStorage.getItem("deenislam_web_bookmarks") || "[]",
          ) as unknown[]
        ).length;
      } catch {
        return 0;
      }
    })(),
    downloads = (() => {
      try {
        return (
          JSON.parse(
            localStorage.getItem("deenislam_web_downloads") || "[]",
          ) as unknown[]
        ).length;
      } catch {
        return 0;
      }
    })();
  const load = () => {
    const token = localStorage.getItem("deen_islam_auth_token_v2");
    if (!token) {
      setChecking(false);
      return;
    }
    setChecking(true);
    Promise.all([
      json("/api/account/profile"),
      json("/api/rewards/admob/progress").catch(() => ({ data: null })),
    ])
      .then(([profile, rewards]) => {
        const next = profile.data as Profile;
        setUser(next);
        setReward((rewards.data || rewards || null) as Reward | null);
        localStorage.setItem(
          "deenislam_web_user",
          JSON.stringify({ name: next.name, email: next.email }),
        );
      })
      .catch(() => {
        localStorage.removeItem("deen_islam_auth_token_v2");
        localStorage.removeItem("deenislam_web_user");
        setUser(null);
      })
      .finally(() => setChecking(false));
  };
  useEffect(() => {
    setNotifications(
      localStorage.getItem("deenislam_web_notifications") !== "off",
    );
    load();
  }, []);
  useEffect(() => {
    const syncProfileRoute = () => setPanel(panelFromPath());
    window.addEventListener("popstate", syncProfileRoute);
    return () => window.removeEventListener("popstate", syncProfileRoute);
  }, []);
  useEffect(() => {
    if (!user || !panel) return;
    if (panel === "billing") {
      void json("/api/account/billing-history").then((x) => {
        setBilling(x.data?.items || []);
        setBillingTotals(x.data?.totals || { paid: 0, currency: "USD", purchases: 0 });
      }).catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load billing history"));
    }
    if (panel === "removeAds" || panel === "subscription") {
      void json("/api/premium-plans").then((x) => {
        const items = Array.isArray(x.data) ? x.data : [];
        setPremiumPlans(items);
        if (items.length) setSelectedPlan((current) => items.some((item: any) => item.id === current) ? current : items.find((item: any) => item.recommended)?.id || items[0].id);
      }).catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load Premium plans"));
    }
    if (panel === "rewards") {
      void Promise.all([json("/api/rewards/admob/progress"), json("/api/rewards/admob/history")]).then(([progress, history]) => {
        setReward(progress.data || null);
        setRewardHistory(Array.isArray(history.data) ? history.data : []);
      }).catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load reward progress"));
    }
  }, [panel, user]);
  useEffect(() => {
    if (checking || user || !googleButtonRef.current) return;
    let active = true;
    const mountGoogleButton = async () => {
      try {
        setGoogleError("");
        let clientId =
          process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
          "390750352456-6rqvh7q5qltmadebhtdccrfvpdi5oloi.apps.googleusercontent.com";
        if (!clientId) {
          try {
            const config = await json("/api/auth/google-config");
            clientId = String(config.data?.clientId || "");
          } catch {
            // Older API deployments may not expose the public config route yet.
          }
        }
        if (!clientId || !active) return;
        if (!window.google?.accounts?.id) {
          await new Promise<void>((resolve, reject) => {
            const existing = document.querySelector<HTMLScriptElement>(
              'script[data-deenislam-google="true"]',
            );
            if (existing) {
              existing.addEventListener("load", () => resolve(), { once: true });
              existing.addEventListener("error", () => reject(Error("Unable to load Google Sign-In.")), { once: true });
              return;
            }
            const script = document.createElement("script");
            script.src = "https://accounts.google.com/gsi/client";
            script.async = true;
            script.defer = true;
            script.dataset.deenislamGoogle = "true";
            script.onload = () => resolve();
            script.onerror = () => reject(Error("Unable to load Google Sign-In."));
            document.head.appendChild(script);
          });
        }
        if (!active || !window.google?.accounts?.id || !googleButtonRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: async ({ credential }) => {
            if (!credential || busy) return;
            setBusy(true);
            setGoogleError("");
            try {
              const result = await json("/api/auth/google", {
                method: "POST",
                body: JSON.stringify({ idToken: credential, deviceId: deviceId() }),
              });
              localStorage.setItem("deen_islam_auth_token_v2", result.token);
              setChecking(true);
              load();
            } catch (reason) {
              setGoogleError(reason instanceof Error ? reason.message : "Google sign-in failed");
            } finally {
              setBusy(false);
            }
          },
        });
        googleButtonRef.current.replaceChildren();
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          width: Math.min(364, googleButtonRef.current.clientWidth || 364),
        });
      } catch (reason) {
        if (active) setGoogleError(reason instanceof Error ? reason.message : "Google Sign-In is unavailable.");
      }
    };
    void mountGoogleButton();
    return () => { active = false; };
  }, [checking, user, mode]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget),
      body = {
        name: String(f.get("name") || ""),
        email: String(f.get("email") || "")
          .trim()
          .toLowerCase(),
        password: String(f.get("password") || ""),
        deviceId: deviceId(),
      };
    try {
      const x = await json(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      localStorage.setItem("deen_islam_auth_token_v2", x.token);
      setChecking(true);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  };
  const signOut = async () => {
    if (!(await deenConfirm({
      title: "Sign out of DeenIslam?",
      message: "Your saved device data will remain available. You can securely sign back in at any time.",
      confirmText: "Yes, sign out",
      cancelText: "Stay signed in",
    }))) return;
    localStorage.removeItem("deen_islam_auth_token_v2");
    localStorage.removeItem("deenislam_web_user");
    setUser(null);
    setReward(null);
    setPanel(null);
    history.replaceState({}, "", "/profile");
  };
  const deleteAccount = async () => {
    setBusy(true);
    try {
      await json("/api/account", { method: "DELETE" });
      localStorage.removeItem("deen_islam_auth_token_v2");
      localStorage.removeItem("deenislam_web_user");
      setUser(null);
      setPanel(null);
      history.replaceState({}, "", "/profile");
      setDeleteOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Account deletion failed");
    } finally {
      setBusy(false);
    }
  };
  const openBilling = () => {
    openProfilePage("billing");
    setError("");
  };
  const openPremium = (nextPanel: "removeAds" | "subscription") => {
    openProfilePage(nextPanel === "removeAds" ? "remove-ads" : "premium");
    setError("");
  };
  const openRewards = () => {
    openProfilePage("earn-premium");
    setError("");
  };
  const changePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      await json("/api/account/password", {
        method: "PATCH",
        body: JSON.stringify({
          currentPassword: String(f.get("currentPassword") || ""),
          newPassword: String(f.get("newPassword") || ""),
        }),
      });
      setNotice("Password changed successfully.");
      closeProfilePage();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to change password");
    } finally {
      setBusy(false);
    }
  };
  const nav = (path: string) => {
    history.pushState({}, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
  function openProfilePage(slug: string) {
    nav(`/profile/${slug}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function closeProfilePage() {
    nav("/profile");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (checking)
    return (
      <div className='auth-loading'>
        <span />
        <p>Checking your secure session…</p>
      </div>
    );
  if (!user)
    return (
      <div className='account-auth'>
        <div className='auth-intro'>
          <span>☾</span>
          <small>WELCOME TO DEEN ISLAM</small>
          <h2>
            {mode === "login"
              ? "Continue your Deen journey"
              : "Start your Deen journey"}
          </h2>
          <p>
            Use the same account and backend as the App to sync profile, Premium
            access, billing and saved activity.
          </p>
          <ul>
            <li>✓ Secure account access</li>
            <li>✓ App and Web profile sync</li>
            <li>✓ Saved content everywhere</li>
          </ul>
        </div>
        <form className='auth-form' onSubmit={submit}>
          <small>DEEN ISLAM ACCOUNT</small>
          <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          {mode === "register" && (
            <label>
              Full name
              <input name='name' autoComplete='name' minLength={2} required />
            </label>
          )}
          <label>
            Email address
            <input name='email' type='email' autoComplete='email' required />
          </label>
          <label>
            Password
            <PasswordInput
              name='password'
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              minLength={6}
              required
            />
          </label>
          {error && <p className='error'>{error}</p>}
          <button disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign In Securely"
                : "Create Account"}
          </button>
          <div className='auth-divider'><span>OR CONTINUE WITH</span></div>
          <div className='google-signin-button' ref={googleButtonRef} aria-label='Continue with Google'>
            <span className='google-button-placeholder'>
              <svg viewBox='0 0 24 24' aria-hidden='true'>
                <path fill='#4285F4' d='M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.91h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.4Z'/>
                <path fill='#34A853' d='M12 22c2.7 0 4.97-.9 6.62-2.37l-3.24-2.54c-.9.6-2.05.96-3.38.96-2.6 0-4.81-1.76-5.6-4.13H3.05v2.62A10 10 0 0 0 12 22Z'/>
                <path fill='#FBBC05' d='M6.4 13.92A6.02 6.02 0 0 1 6.08 12c0-.67.12-1.32.32-1.92V7.46H3.05A10 10 0 0 0 2 12c0 1.61.39 3.14 1.05 4.54l3.35-2.62Z'/>
                <path fill='#EA4335' d='M12 5.95c1.47 0 2.79.5 3.83 1.5l2.87-2.88A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.95 5.46l3.35 2.62c.79-2.37 3-4.13 5.6-4.13Z'/>
              </svg>
              <b>Continue with Google</b>
            </span>
          </div>
          {googleError && <p className='google-signin-error'>{googleError}</p>}
          <button
            type='button'
            className='link'
            onClick={() => {
              setError("");
              setMode(mode === "login" ? "register" : "login");
            }}
          >
            {mode === "login"
              ? "Create a new account"
              : "I already have an account"}
          </button>
        </form>
      </div>
    );
  const allowance = reward?.dailyUsageLimit || 0,
    used = reward?.dailyUsageUsed || 0,
    remaining = reward?.dailyUsageRemaining ?? Math.max(0, allowance - used),
    paid = reward?.accessType === "paid",
    percent = allowance
      ? Math.min(100, Math.round((used / allowance) * 100))
      : 0;
  const level = (value: number) =>
      value >= 20 ? 4 : value >= 10 ? 3 : value >= 5 ? 2 : 1,
    aiCredit = reward?.aiSearchCreditsRemaining || 0,
    aiLimit = reward?.aiSearchCreditsLimit || 0,
    otherCredit = reward?.contentCreditsRemaining || 0,
    otherLimit = reward?.contentCreditsLimit || 0,
    plans = premiumPlans.length ? premiumPlans : [
      { id: "essential", name: "Essential", price: 9.99, dailyAiLimit: 4, yearlyDiscount: 10, description: "For light, everyday learning" },
      { id: "standard", name: "Standard", price: 24.99, dailyAiLimit: 12, yearlyDiscount: 10, description: "Best balance of value and AI access", recommended: true },
      { id: "pro", name: "Pro", price: 39.99, dailyAiLimit: 25, yearlyDiscount: 10, description: "For serious daily study" },
    ],
    currentPlan = plans.find((item: any) => item.id === selectedPlan) || plans[0],
    premiumSubtotal = Number((Number(currentPlan?.price || 0) * selectedMonths).toFixed(2)),
    premiumDiscount = selectedMonths === 12 ? Number((premiumSubtotal * (Number(currentPlan?.yearlyDiscount || 0) / 100)).toFixed(2)) : 0,
    premiumTotal = premiumSubtotal - premiumDiscount;
  return (
    <div className={panel === "deleteAccount" ? "profile-web profile-route-open profile-delete-route" : panel ? "profile-web profile-route-open" : "profile-web"}>
      {panel && (
        <button className='profile-page-back' onClick={closeProfilePage}>
          <span>←</span> Back to Profile
        </button>
      )}
      <section className='profile-web-hero'>
        <div className='profile-web-avatar'>
          {user.name.slice(0, 2).toUpperCase()}
        </div>
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        <b>✓ Signed in securely</b>
        <article className={paid ? "premium-status paid" : "premium-status"}>
          <header>
            <div>
              <small>
                {paid ? "DEEN PREMIUM" : "TODAY'S PREMIUM ALLOWANCE"}
              </small>
              <strong>{paid ? "Premium Member" : user.name}</strong>
            </div>
            <em>
              {paid
                ? "PREMIUM"
                : `${reward?.completed || 0}/${reward?.required || 20} ADS`}
            </em>
          </header>
          <div className='premium-metrics'>
            <span>
              <small>Today's Allowance</small>
              <b>{allowance}</b>
            </span>
            <span>
              <small>Used Today</small>
              <b>{used}</b>
            </span>
            <span>
              <small>Remaining</small>
              <b>{remaining}</b>
            </span>
          </div>
          <div className='premium-track'>
            <i style={{ width: `${percent}%` }} />
          </div>
          {paid && reward?.premiumExpiresAt && (
            <footer>
              Membership valid until{" "}
              {new Date(reward.premiumExpiresAt).toLocaleDateString()}
            </footer>
          )}
        </article>
      </section>
      <section className='profile-credit-grid'>
        <article>
          <i>✦</i>
          <div>
            <header>
              <b>AI Credit</b>
              <em>LEVEL {level(aiCredit)}</em>
            </header>
            <strong>{aiCredit} available</strong>
            <span>
              <u
                style={{
                  width: `${aiLimit ? Math.min(100, (aiCredit / aiLimit) * 100) : 0}%`,
                }}
              />
            </span>
          </div>
        </article>
        <article className='other'>
          <i>◆</i>
          <div>
            <header>
              <b>Other Credit</b>
              <em>LEVEL {level(otherCredit)}</em>
            </header>
            <strong>{otherCredit} available</strong>
            <span>
              <u
                style={{
                  width: `${otherLimit ? Math.min(100, (otherCredit / otherLimit) * 100) : 0}%`,
                }}
              />
            </span>
          </div>
        </article>
      </section>
      <section className='profile-stats'>
        <button onClick={() => nav("/quran")}>
          <b>1</b>
          <span>Surah Read</span>
        </button>
        <button onClick={() => nav("/bookmarks")}>
          <b>{bookmarks}</b>
          <span>Bookmarks</span>
        </button>
        <button onClick={() => nav("/downloads")}>
          <b>{downloads}</b>
          <span>Downloads</span>
        </button>
      </section>
      {notice && <p className='profile-success'>{notice}</p>}
      {error && <p className='error'>{error}</p>}
      {panel === "profile" && (
        <section className='profile-detail'>
          <header>
            <h2>Profile Information</h2>
            <button onClick={closeProfilePage}>×</button>
          </header>
          <dl>
            <div>
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Sign-in provider</dt>
              <dd>{user.authProvider || "email"}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>
                {user.createdAt
                  ? new Date(user.createdAt).toLocaleDateString()
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Last login</dt>
              <dd>
                {user.lastLoginAt
                  ? new Date(user.lastLoginAt).toLocaleString()
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>App opens</dt>
              <dd>{user.appOpenCount || 0}</dd>
            </div>
          </dl>
          {user.devices?.map((d) => (
            <article key={d.deviceId}>
              <b>
                {d.platform} · Version {d.appVersion || "—"}
              </b>
              <small>
                {d.city || d.country
                  ? [d.city, d.country].filter(Boolean).join(", ")
                  : "Registered device"}
              </small>
            </article>
          ))}
        </section>
      )}
      {panel === "billing" && (
        <section className='profile-detail premium-web-panel billing-web-panel'>
          <header>
            <h2>Billing History</h2>
            <button onClick={closeProfilePage}>×</button>
          </header>
          <div className='billing-summary'>
            <small>YOUR PURCHASES</small>
            <strong>{new Intl.NumberFormat(undefined, { style: "currency", currency: billingTotals.currency || "USD" }).format(billingTotals.paid || 0)}</strong>
            <span>{billingTotals.purchases} successful purchase{billingTotals.purchases === 1 ? "" : "s"}</span>
          </div>
          {billing.length ? (
            billing.map((x, i) => (
              <article className='billing-transaction' key={x.transactionId || i}>
                <i>$</i><div><b>{x.productName || x.plan || "DeenIslam purchase"}</b>
                <small>{x.purchasedAt ? new Date(x.purchasedAt).toLocaleString() : "Verified purchase"}</small></div>
                <strong>{new Intl.NumberFormat(undefined, { style: "currency", currency: x.currency || "USD" }).format(Number(x.amount || 0))}</strong>
                <em>{String(x.status || "paid").toUpperCase()}</em>
              </article>
            ))
          ) : (
            <div className='premium-empty'><b>◇</b><h3>No purchases yet</h3><p>Verified subscriptions and purchases will appear here automatically.</p></div>
          )}
        </section>
      )}
      {(panel === "subscription" || panel === "removeAds") && (
        <section className='profile-detail premium-web-panel'>
          <header><h2>{panel === "removeAds" ? "Remove Ads" : "Deen Premium"}</h2><button onClick={closeProfilePage}>×</button></header>
          <div className='premium-panel-hero'>
            <i>{panel === "removeAds" ? "◎" : "♛"}</i>
            <small>{panel === "removeAds" ? "AD-FREE EXPERIENCE" : "DEEN PREMIUM"}</small>
            <h3>{panel === "removeAds" ? "Learn without interruptions" : "Learn without limits"}</h3>
            <p>{panel === "removeAds" ? "Remove regular banner and interstitial ads across your DeenIslam experience." : "Choose a plan matching your daily learning and AI usage."}</p>
          </div>
          {panel === "removeAds" ? (
            <div className='remove-ads-offer'>
              <span><small>MONTHLY PLAN</small><strong>$9.99</strong><em>/ month</em></span>
              <ul><li>✓ No banner advertisements</li><li>✓ No interstitial interruptions</li><li>✓ Same access on App and Web</li><li>✓ Cancel anytime</li></ul>
            </div>
          ) : (
            <>
              <div className='premium-plan-grid'>
                {plans.map((item: any) => <button key={item.id} className={selectedPlan === item.id ? "active" : ""} onClick={() => setSelectedPlan(item.id)}>{item.recommended && <em>RECOMMENDED</em>}<span><b>{item.name}</b><small>{item.description}</small><u>{item.dailyAiLimit} AI answers/day</u></span><strong>${Number(item.price).toFixed(2)}<small>/month</small></strong></button>)}
              </div>
              <div className='premium-duration'>
                <header><div><small>BUILD YOUR PLAN</small><b>Choose duration</b></div><em>{selectedMonths === 12 ? `SAVE ${currentPlan.yearlyDiscount || 0}%` : "FLEXIBLE"}</em></header>
                <div className='duration-stepper'><button disabled={selectedMonths === 1} onClick={() => setSelectedMonths((n) => Math.max(1, n - 1))}>−</button><strong>{selectedMonths}<small>{selectedMonths === 1 ? "month" : "months"}</small></strong><button disabled={selectedMonths === 12} onClick={() => setSelectedMonths((n) => Math.min(12, n + 1))}>+</button></div>
                <nav>{[1,3,6,12].map((n) => <button className={selectedMonths === n ? "active" : ""} key={n} onClick={() => setSelectedMonths(n)}>{n} {n === 1 ? "month" : "months"}</button>)}</nav>
                <div className='premium-total'><span><small>TOTAL TODAY</small><b>{selectedMonths} month access</b></span><strong>${premiumTotal.toFixed(2)}</strong></div>
              </div>
            </>
          )}
          <button className='premium-checkout' onClick={() => void deenConfirm({ title: panel === "removeAds" ? "Remove Ads subscription" : `Get ${currentPlan.name} Premium`, message: "Store billing will become available here after Google Play and App Store product IDs are configured. Your App and Web use the same account.", confirmText: "Got it" })}>{paid ? "Premium is active" : panel === "removeAds" ? "Continue with $9.99/month" : `Get ${currentPlan.name} · $${premiumTotal.toFixed(2)}`}</button>
        </section>
      )}
      {panel === "rewards" && (
        <section className='profile-detail premium-web-panel rewards-web-panel'>
          <header><h2>Earn Premium</h2><button onClick={closeProfilePage}>×</button></header>
          <div className='premium-panel-hero reward'><i>♛</i><small>WATCH & EARN</small><h3>Unlock Premium credits</h3><p>Reward progress is shared with your DeenIslam mobile App.</p></div>
          <div className='reward-progress-card'><header><b>Current batch</b><strong>{reward?.completed || 0} / {reward?.required || 20}</strong></header><span><i style={{ width: `${Math.min(100, ((reward?.completed || 0) / (reward?.required || 20)) * 100)}%` }} /></span><p>{Math.max(0, (reward?.required || 20) - (reward?.completed || 0))} ads until your next reward</p></div>
          <div className='reward-credit-grid'><article><small>AI CREDITS</small><b>{reward?.aiSearchCreditsRemaining || 0}</b></article><article><small>VERIFIED ADS TODAY</small><b>{reward?.totalRewardedAds || 0}</b></article></div>
          <RewardedWebAd disabled={!user} onReward={recordWebReward} />
          <div className='reward-history'><h3>Reward history</h3>{rewardHistory.length ? rewardHistory.map((item, index) => <article key={item.transactionId || index}><i>✓</i><div><b>Rewarded Ad #{rewardHistory.length - index}</b><small>{new Date(item.createdAt).toLocaleString()}</small></div></article>) : <p>No completed rewarded ads yet.</p>}</div>
        </section>
      )}
      {panel === "password" && (
        <form
          className='profile-detail password-form'
          onSubmit={changePassword}
        >
          <header>
            <h2>Password & Security</h2>
            <button type='button' onClick={closeProfilePage}>
              ×
            </button>
          </header>
          <label>
            Current password
            <PasswordInput name='currentPassword' autoComplete='current-password' required />
          </label>
          <label>
            New password
            <PasswordInput name='newPassword' autoComplete='new-password' minLength={6} required />
          </label>
          <button disabled={busy}>Change Password</button>
        </form>
      )}
      {panel === "support" && (
        <section className='profile-detail'>
          <header>
            <h2>Help & Support</h2>
            <button onClick={closeProfilePage}>×</button>
          </header>
          <p>
            For assistance, contact the Deen Islam support team from your
            registered email: <b>{user.email}</b>.
          </p>
        </section>
      )}
      {panel === "language" && (
        <section className='profile-detail profile-choice-page'>
          <header><h2>Language</h2><button onClick={closeProfilePage}>×</button></header>
          <p>Your current language is <b>{language.toUpperCase()}</b>.</p>
          <button className='profile-primary-action' onClick={() => setNotice("Use the language button in the top bar to choose from all available languages.")}>Open language selector</button>
        </section>
      )}
      {panel === "reciter" && (
        <section className='profile-detail profile-choice-page'>
          <header><h2>Quran Reciter</h2><button onClick={closeProfilePage}>×</button></header>
          <p>Choose the voice used across Quran audio.</p>
          {["Mishary Rashid Alafasy", "Abdul Basit Abdus Samad", "Mahmoud Khalil Al-Husary"].map((name, index) => <button className='profile-option-row' key={name} onClick={() => { localStorage.setItem("deenislam_web_reciter", name); setNotice(`${name} selected.`); }}><span>{name}</span><b>{index === 0 ? "Recommended" : "Select"}</b></button>)}
        </section>
      )}
      {panel === "notifications" && (
        <section className='profile-detail profile-choice-page'>
          <header><h2>Notifications</h2><button onClick={closeProfilePage}>×</button></header>
          <button className='profile-option-row' onClick={() => { const next = !notifications; setNotifications(next); localStorage.setItem("deenislam_web_notifications", next ? "on" : "off"); }}><span><b>Prayer and daily reminders</b><small>Receive important reminders on this device.</small></span><em className={notifications ? "profile-toggle on" : "profile-toggle"}><u /></em></button>
        </section>
      )}
      {panel === "privacy" && (
        <section className='profile-detail profile-choice-page'>
          <header><h2>Privacy & Security</h2><button onClick={closeProfilePage}>×</button></header>
          <p>Your account data is shared securely between the DeenIslam Web and App.</p>
          <button className='profile-option-row' onClick={() => nav("/privacy-policy")}><span>Read Privacy Policy</span><b>›</b></button>
          <button className='profile-option-row' onClick={() => openProfilePage("password")}><span>Password & Security</span><b>›</b></button>
        </section>
      )}
      {panel === "signOut" && (
        <section className='profile-detail profile-choice-page profile-signout-page'>
          <div className='signout-accent' aria-hidden='true' />
          <button className='signout-close' aria-label='Back to profile' onClick={closeProfilePage}>×</button>
          <div className='signout-symbol' aria-hidden='true'>
            <svg viewBox='0 0 24 24' width='34' height='34' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round'><path d='M9 5H5v14h4M14 8l4 4-4 4M9 12h12' /></svg>
          </div>
          <span className='signout-eyebrow'>UNTIL NEXT TIME</span>
          <h2>Ready to sign out?</h2>
          <p>You’re signing out of Deen Islam on this browser.<br />Come back anytime to continue your journey.</p>
          <div className='signout-data-note'>
            <svg viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d='m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z' /><path d='m8 12 3 3 5-6' /></svg>
            <span><b>Your saved data stays safe</b><small>Your saved server data will be available when you sign in again.</small></span>
          </div>
          <div className='signout-actions'>
            <button className='profile-primary-action' onClick={() => void signOut()}>Sign out securely <span aria-hidden='true'>→</span></button>
            <button className='signout-stay' onClick={closeProfilePage}>Stay signed in</button>
          </div>
        </section>
      )}
      {panel === "deleteAccount" && (
        <section className='profile-detail profile-danger-page' aria-labelledby='profile-delete-heading'>
          <div className='profile-delete-heading'>
            <span className='profile-delete-symbol'><Trash2 size={27} aria-hidden='true' /></span>
            <div>
              <h2 id='profile-delete-heading'>Delete account</h2>
              <p>Review what will be removed before you confirm.</p>
            </div>
          </div>
          <div className='profile-delete-warning'>
            <TriangleAlert size={21} aria-hidden='true' />
            <div>
              <strong>Account deletion is permanent</strong>
              <p>Your profile, saved activity and linked server data will be removed.</p>
            </div>
          </div>
          <div className='profile-delete-actions'>
            <button type='button' className='profile-delete-keep' onClick={closeProfilePage}>Keep my account</button>
            <button type='button' className='profile-primary-action danger' onClick={() => setDeleteOpen(true)}>
              Review account deletion <ArrowRight size={17} aria-hidden='true' />
            </button>
          </div>
        </section>
      )}
      <ProfileGroup
        title='MY ACCOUNT'
        rows={[
          {
            icon: "Profile",
            title: "Profile Information",
            sub: "Name, email and sign-in details",
            go: () => openProfilePage("information"),
          },
        ]}
      />
      <ProfileGroup
        title='PREMIUM'
        rows={[
          {
            icon: "Remove Ads",
            title: "Remove Ads",
            sub: "$9.99/month for an ad-free experience",
            go: () => void openPremium("removeAds"),
          },
          {
            icon: "Premium",
            title: "Deen Premium Subscription",
            sub: "Monthly or yearly Premium membership",
            go: () => void openPremium("subscription"),
          },
          {
            icon: "Billing History",
            title: "Billing History",
            sub: "Purchases, payments and subscription receipts",
            go: openBilling,
          },
          {
            icon: "Watch Ads & Unlock Premium",
            title: "Watch Ads & Unlock Premium",
            sub: "30 verified ads = 5 AI credits",
            go: () => void openRewards(),
          },
        ]}
      />
      <ProfileGroup
        title='PREFERENCES'
        rows={[
          {
            icon: "Language",
            title: "Language",
            sub: language.toUpperCase(),
            go: () => openProfilePage("language"),
          },
          {
            icon: "Audio",
            title: "Quran Reciter",
            sub: "Mishary Rashid Alafasy",
            go: () => openProfilePage("reciter"),
          },
          {
            icon: "Notifications",
            title: "Notifications",
            sub: "Prayer and daily reminders",
            go: () => openProfilePage("notifications"),
          },
        ]}
      />
      <ProfileGroup
        title='SUPPORT & PRIVACY'
        rows={[
          {
            icon: "Privacy & Security",
            title: "Privacy & Security",
            sub: "Your data and account settings",
            go: () => openProfilePage("privacy"),
          },
          {
            icon: "Help & Support",
            title: "Help & Support",
            sub: "FAQs and contact support",
            go: () => openProfilePage("support"),
          },
        ]}
      />
      <ProfileGroup
        title='ACCOUNT CONTROL'
        rows={[
          {
            icon: "Password & Security",
            title: "Password & Security",
            sub: "Change or recover your password",
            go: () => openProfilePage("password"),
          },
          {
            icon: "Sign Out",
            title: "Sign Out",
            sub: "Sign out of your DeenIslam account",
            go: () => openProfilePage("sign-out"),
          },
        ]}
      />
      <button
        className='delete-account'
        disabled={busy}
        onClick={() => openProfilePage("delete-account")}
      >
        <span>Delete Account</span>
        <small>Permanently delete your account and linked server data</small>
      </button>
      {deleteOpen && (
        <div
          className='account-delete-backdrop'
          role='presentation'
          onMouseDown={(event) => {
            if (event.currentTarget === event.target && !busy)
              setDeleteOpen(false);
          }}
        >
          <section
            className='account-delete-modal'
            role='alertdialog'
            aria-modal='true'
            aria-labelledby='delete-account-title'
            aria-describedby='delete-account-description'
          >
            <button
              type='button'
              className='account-delete-close'
              aria-label='Close dialog'
              disabled={busy}
              onClick={() => setDeleteOpen(false)}
            >
              ×
            </button>
            <div className='account-delete-brand' aria-hidden='true'>
              <span>☾</span>
              <b>DEEN ISLAM</b>
            </div>
            <span className='account-delete-icon' aria-hidden='true'>
              <svg viewBox='0 0 24 24'>
                <path d='M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5' />
              </svg>
            </span>
            <small>ACCOUNT DELETION</small>
            <h2 id='delete-account-title'>Delete your account?</h2>
            <p id='delete-account-description'>
              This will permanently remove your DeenIslam account and everything
              connected to it. This action cannot be undone.
            </p>
            <div className='account-delete-warning'>
              <b>What will be removed</b>
              <span><i>✓</i> Profile and account information</span>
              <span><i>✓</i> Saved activity and personal progress</span>
              <span><i>✓</i> Access on both Web and App</span>
            </div>
            <div className='account-delete-actions'>
              <button
                type='button'
                className='account-delete-cancel'
                disabled={busy}
                onClick={() => setDeleteOpen(false)}
              >
                Keep my account
              </button>
              <button
                type='button'
                className='account-delete-confirm'
                disabled={busy}
                onClick={() => void deleteAccount()}
              >
                {busy ? "Deleting…" : "Delete permanently"}
              </button>
            </div>
          </section>
        </div>
      )}
      <footer className='profile-version'>
        Deen Islam · Muslim Guide & Path
        <br />
        Version 1.0.0
      </footer>
    </div>
  );
}
function ProfileGroup({
  title,
  rows,
}: {
  title: string;
  rows: Array<{
    icon: string;
    title: string;
    sub: string;
    go: () => void;
    toggle?: boolean;
  }>;
}) {
  return (
    <section className='profile-group'>
      <h3>{title}</h3>
      <div>
        {rows.map((row) => (
          <button key={row.title} onClick={row.go}>
            <i>
              <DeenIcon name={row.icon} size={20} strokeWidth={2} />
            </i>
            <b>
              {row.title}
              <small>{row.sub}</small>
            </b>
            {row.toggle !== undefined ? (
              <em
                className={row.toggle ? "profile-toggle on" : "profile-toggle"}
              >
                <u />
              </em>
            ) : (
              <em>›</em>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
const prophetList = [
  ["Adam (AS)", "آدَم", "The first human and the first Prophet."],
  [
    "Idris (AS)",
    "إِدْرِيس",
    "A truthful Prophet praised for his high station.",
  ],
  ["Nuh (AS)", "نُوح", "He called his people to Allah with great patience."],
  ["Hud (AS)", "هُود", "The Prophet sent to the people of Ad."],
  ["Salih (AS)", "صَالِح", "The Prophet sent to Thamud."],
  [
    "Ibrahim (AS)",
    "إِبْرَاهِيم",
    "The close friend of Allah and an example of pure faith.",
  ],
  ["Lut (AS)", "لُوط", "He called his people to purity and obedience."],
  ["Ismail (AS)", "إِسْمَاعِيل", "Known for patience and keeping his promise."],
  ["Ishaq (AS)", "إِسْحَاق", "Son of Ibrahim and a blessed Prophet."],
  ["Yaqub (AS)", "يَعْقُوب", "Also known as Israel; father of Yusuf."],
  [
    "Yusuf (AS)",
    "يُوسُف",
    "Known for patience, chastity, forgiveness and wisdom.",
  ],
  ["Shuayb (AS)", "شُعَيْب", "He called Madyan to justice and honest trade."],
  ["Ayyub (AS)", "أَيُّوب", "An enduring example of patience through trials."],
  [
    "Dhul-Kifl (AS)",
    "ذُو الْكِفْل",
    "Mentioned among the patient and righteous.",
  ],
  ["Musa (AS)", "مُوسَى", "Sent to Pharaoh and given the Tawrah."],
  ["Harun (AS)", "هَارُون", "Brother and supporting Prophet of Musa."],
  ["Dawud (AS)", "دَاوُود", "A Prophet and king who was given the Zabur."],
  [
    "Sulayman (AS)",
    "سُلَيْمَان",
    "A Prophet and wise king with a unique kingdom.",
  ],
  ["Ilyas (AS)", "إِلْيَاس", "He called his people away from idol worship."],
  ["Al-Yasa (AS)", "الْيَسَع", "A righteous Prophet mentioned in the Quran."],
  [
    "Yunus (AS)",
    "يُونُس",
    "The companion of the fish who called upon Allah in distress.",
  ],
  [
    "Zakariya (AS)",
    "زَكَرِيَّا",
    "A devoted Prophet who prayed for righteous offspring.",
  ],
  ["Yahya (AS)", "يَحْيَى", "A noble, pure and compassionate Prophet."],
  [
    "Isa (AS)",
    "عِيسَى",
    "The Messiah, son of Maryam, and a Messenger of Allah.",
  ],
  [
    "Muhammad ﷺ",
    "مُحَمَّد",
    "The final Prophet and Messenger, sent as mercy to all worlds.",
  ],
] as const;
const adamStory = [
  {
    title: "Creation",
    story:
      "Allah created Adam from clay, honored him, and taught him the names. The angels were shown the special knowledge Allah had granted to the first human.",
    reference: "Quran 2:30–33; 38:71–72",
  },
  {
    title: "The Test",
    story:
      "Adam and his wife were placed in Paradise. They were permitted to enjoy its blessings, but Allah warned them not to approach a particular tree.",
    reference: "Quran 2:35; 7:19",
  },
  {
    title: "Repentance and Earth",
    story:
      "After their mistake, Adam and his wife sincerely repented. Allah accepted their repentance and sent humanity to earth with divine guidance.",
    reference: "Quran 2:36–38; 7:23",
  },
];
type WebProphet = ContentDates & {
  name: string;
  slug?: string;
  arabic?: string;
  summary?: string;
  parts?: Array<{
    title: string;
    description?: string;
    story: string;
    reference?: string;
    pages?: Array<{ number?: number; text?: string; markdown?: string }>;
  }>;
};
function ProphetArticle({ story }: { story: string }) {
  if (/<(?:p|h[1-6]|ul|ol|li|blockquote|strong|em|a|img|span)\b/i.test(story)) {
    const safeStory = String(story || "")
      .replace(/<(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '$1="#"');
    return (
      <div
        className='prophet-article-copy deen-rich-content'
        dangerouslySetInnerHTML={{ __html: safeStory }}
      />
    );
  }
  return (
    <div className='prophet-article-copy'>
      {String(story || "")
        .split(/\r?\n/)
        .map((raw, index) => {
          const line = raw.trim();
          if (!line) return <div className='space' key={index} />;
          if (line.startsWith("# "))
            return <h1 key={index}>{line.slice(2).replace(/\*\*/g, "")}</h1>;
          if (line.startsWith("## "))
            return <h2 key={index}>{line.slice(3).replace(/\*\*/g, "")}</h2>;
          if (line.startsWith("### "))
            return <h3 key={index}>{line.slice(4).replace(/\*\*/g, "")}</h3>;
          if (line.startsWith("> "))
            return (
              <blockquote key={index}>
                {line.slice(2).replace(/\*\*/g, "")}
              </blockquote>
            );
          if (/^[-*] /.test(line))
            return (
              <p className='bullet' key={index}>
                • <span>{line.slice(2).replace(/\*\*/g, "")}</span>
              </p>
            );
          if (/^\*\*(Qur|Source|Reference)/i.test(line))
            return (
              <b className='reference' key={index}>
                {line.replace(/\*\*/g, "")}
              </b>
            );
          return <p key={index}>{line.replace(/\*\*/g, "")}</p>;
        })}
    </div>
  );
}
function Prophets({
  language,
  onBack,
}: {
  language: string;
  onBack: () => void;
}) {
  const [q, setQ] = useState(""),
    [selected, setSelected] = useState<(typeof prophetList)[number] | null>(
      null,
    ),
    [part, setPart] = useState<number | null>(null),
    [prophetPage, setProphetPage] = useState(0),
    [remote, setRemote] = useState<WebProphet[]>([]);
  useEffect(() => {
    let active = true;
    json(
      `/api/prophets?language=${encodeURIComponent(language)}&fresh=${Date.now()}`,
    )
      .then((body) => {
        if (active && Array.isArray(body.data)) setRemote(body.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [language]);
  const rows = useMemo(() => {
    const value = q.trim().toLowerCase();
    return prophetList.filter(
      (item) =>
        !value ||
        `${item[0]} ${item[1]} ${item[2]}`.toLowerCase().includes(value),
    );
  }, [q]);
  if (selected) {
    const fromApi = remote.find(
        (item) => item.name === selected[0] || item.slug === selected[0],
      ),
      parts = fromApi?.parts?.length
        ? fromApi.parts
        : selected[0] === "Adam (AS)"
          ? adamStory
          : [
              {
                title: `The story of ${selected[0]}`,
                story: selected[2],
                reference:
                  "Verified Quranic references and detailed lessons will be added here.",
              },
            ],
      arabic = fromApi?.arabic || selected[1],
      summary = fromApi?.summary || selected[2];
    if (part !== null) {
      const article = parts[part],
        nestedPages = "pages" in article ? article.pages : undefined,
        articlePages = nestedPages?.length
          ? nestedPages
              .map((page) => page.markdown || page.text || "")
              .filter(Boolean)
          : [article.story],
        currentStory = articlePages[prophetPage] || article.story;
      return (
        <div className='prophet-reader'>
          <button className='prophet-back' onClick={() => setPart(null)}>
            ← All parts
          </button>
          <header>
            <small>PART {String(part + 1).padStart(2, "0")}</small>
            <h2>{article.title}{fromApi && <ContentStatusBadge item={fromApi} contentKey={"prophet:" + selected[0]} reading />}</h2>
            <p>{selected[0]}</p>
          </header>
          <article>
            <ProphetArticle story={currentStory} />
            {article.reference && (
              <aside>
                <small>QURAN / VERIFIED SOURCE</small>
                <b>{article.reference}</b>
              </aside>
            )}
          </article>
          {articlePages.length > 1 && (
            <nav>
              <button
                disabled={prophetPage === 0}
                onClick={() => setProphetPage((value) => Math.max(0, value - 1))}
              >
                ← Previous page
              </button>
              <span>
                Page {prophetPage + 1} / {articlePages.length}
              </span>
              <button
                disabled={prophetPage === articlePages.length - 1}
                onClick={() =>
                  setProphetPage((value) =>
                    Math.min(articlePages.length - 1, value + 1),
                  )
                }
              >
                Next page →
              </button>
            </nav>
          )}
          <nav>
            <button
              disabled={part === 0}
              onClick={() => setPart((value) => Math.max(0, (value || 0) - 1))}
            >
              ← Previous
            </button>
            <span>
              {part + 1} / {parts.length}
            </span>
            <button
              disabled={part === parts.length - 1}
              onClick={() =>
                setPart((value) => Math.min(parts.length - 1, (value || 0) + 1))
              }
            >
              Next →
            </button>
          </nav>
        </div>
      );
    }
    return (
      <div className='prophet-reader'>
        <button className='prophet-back' onClick={() => setSelected(null)}>
          ← All Prophets
        </button>
        <header className='prophet-profile'>
          <b dir='rtl'>{arabic}</b>
          <h2>{selected[0]}{fromApi && <ContentStatusBadge item={fromApi} contentKey={"prophet:" + selected[0]} reading />}</h2>
          <p>{summary}</p>
          <small>{parts.length} PARTS</small>
        </header>
        <div className='prophet-parts'>
          {parts.map((item, index) => (
            <button
              key={`${item.title}-${index}`}
              onClick={() => {
                setPart(index);
                setProphetPage(0);
              }}
            >
              <span>PART {index + 1}</span>
              <h3>{item.title}</h3>
              <p>
                {"description" in item && item.description ? item.description : item.story
                  .replace(/^#+\s*/gm, "")
                  .replace(/\*\*/g, "")
                  .slice(0, 360)}
                {!("description" in item && item.description) && item.story.length > 360 ? "…" : ""}
              </p>
              {item.reference && (
                <aside>
                  <small>QURAN / VERIFIED SOURCE</small>
                  <b>{item.reference}</b>
                </aside>
              )}
              <footer>
                Read full story <b>›</b>
              </footer>
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className='prophets-app'>
      <button
        type='button'
        className='sahaba-back'
        onClick={onBack}
        aria-label='Back to home'
      >
        <b>‹</b> Back
      </button>
      <div className='prophets-heading'>
        <i>✦</i>
        <div>
          <h2>Prophets</h2>
          <p>25 Prophets named in the Quran</p>
        </div>
        <span>25</span>
      </div>
      <label className='prophets-search'>
        <b>⌕</b>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder='Search Prophets...'
        />
        <button
          aria-label='Clear search'
          className={q ? "show" : ""}
          onClick={() => setQ("")}
        >
          ×
        </button>
      </label>
      <div className='prophets-list'>
        {rows.map((item) => {
          const number = prophetList.indexOf(item) + 1;
          return (
            <button
              key={item[0]}
              onClick={() => {
                setSelected(item);
                setPart(null);
                setProphetPage(0);
              }}
            >
              <div className='prophet-row'>
                <i>{String(number).padStart(2, "0")}</i>
                <div>
                  <h3>{item[0]}<ContentStatusBadge item={remote.find((prophet) => prophet.name === item[0] || prophet.slug === item[0]) ?? {}} contentKey={"prophet:" + item[0]} /></h3>
                  <b dir='rtl'>{item[1]}</b>
                  <p>{item[2]}</p>
                </div>
                <span>›</span>
              </div>
            </button>
          );
        })}
      </div>
      {!rows.length && (
        <div className='prophets-empty'>
          <b>⌕</b>
          <h3>No matching Prophet found</h3>
          <p>Try searching with another name.</p>
        </div>
      )}
    </div>
  );
}
function Knowledge({ title, query }: { title: string; query: string }) {
  const base = knowledge[title] || [],
    items = base.filter((x) => x.toLowerCase().includes(query.toLowerCase()));
  if (title === "Islamic Books") {
    const covers = [
      "/images/library/sahih-bukhari.png",
      "/images/library/sahih-muslim.png",
      "/images/library/nawawi.png",
      "/images/library/muwatta.png",
      "/images/hadith/forty-hadith-nawawi-cover.png",
      "/images/hadith/forty-hadith-qudsi-cover.png",
    ];
    return (
      <div className='books-library'>
        <section className='books-library-hero'>
          <div>
            <span>YOUR ISLAMIC LIBRARY</span>
            <h2>Read. Learn. Grow.</h2>
            <p>
              Authentic Islamic books, carefully organized for a peaceful
              reading experience.
            </p>
            <nav>
              <b>{base.length} Books</b>
              <b>Verified Content</b>
              <b>Save Progress</b>
            </nav>
          </div>
          <div className='books-hero-stack'>
            <i />
            <i />
            <i>﷽</i>
          </div>
        </section>
        <header className='books-library-head'>
          <div>
            <small>EXPLORE THE COLLECTION</small>
            <h2>Islamic Books</h2>
            <p>Continue your journey of knowledge</p>
          </div>
          <nav>
            <button className='active'>All Books</button>
            <button>Hadith</button>
            <button>Seerah</button>
            <button>Adab</button>
          </nav>
        </header>
        <div className='books-app-grid'>
          {items.map((x, i) => (
            <article className='book-app-card' key={x}>
              <div className='book-cover'>
                <img src={covers[i % covers.length]} alt='' />
                <button
                  aria-label={`Bookmark ${x}`}
                  onClick={() => bookmark(x, title)}
                >
                  ♡
                </button>
                <span>{i < 2 ? "POPULAR" : "FEATURED"}</span>
              </div>
              <section>
                <small>ISLAMIC BOOK</small>
                <h2>{x}</h2>
                <p>
                  {i === 0
                    ? "Imam An-Nawawi"
                    : i === 1
                      ? "Safiur Rahman Mubarakpuri"
                      : i === 2
                        ? "Imam An-Nawawi"
                        : "Deen Islam Library"}
                </p>
                <div>
                  <span>Reading progress</span>
                  <b>{i === 0 ? "18%" : "0%"}</b>
                </div>
                <i>
                  <em style={{ width: i === 0 ? "18%" : "0%" }} />
                </i>
                <footer>
                  <button onClick={() => bookmark(x, title)}>♡ Save</button>
                  <button>
                    Open Book <b>›</b>
                  </button>
                </footer>
              </section>
            </article>
          ))}
        </div>
        {!items.length && (
          <div className='empty-state'>
            <b>⌕</b>
            <h2>No book found</h2>
            <p>Try another book title.</p>
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      <div className='feature-hero'>
        <span>VERIFIED LEARNING LIBRARY</span>
        <h2>{title}</h2>
        <p>Explore structured content and save useful lessons for later.</p>
      </div>
      <div className='content-grid'>
        {items.map((x, i) => (
          <article className='content-card' key={x}>
            <span>LESSON {String(i + 1).padStart(2, "0")}</span>
            <h2>{x}</h2>
            <p>
              Open this lesson to read verified content, references and
              practical guidance.
            </p>
            <footer>
              <button onClick={() => bookmark(x, title)}>♡ Bookmark</button>
              <button>Open →</button>
            </footer>
          </article>
        ))}
      </div>
      {!items.length && (
        <div className='empty-state knowledge-empty-state'>
          <b aria-hidden='true'>☾</b>
          <h2>No published {title} lessons yet</h2>
          <p>
            Verified lessons will appear here when content is published.
          </p>
        </div>
      )}
    </>
  );
}
function Status({ loading, error }: { loading: boolean; error: string }) {
  return (
    <>
      {loading && <p className='loading'>Loading verified content…</p>}
      {error && (
        <p className='error'>
          {error} Make sure your backend is running and NEXT_PUBLIC_API_URL is
          correct.
        </p>
      )}
    </>
  );
}
function bookmark(title: string, section: string) {
  const key = "deenislam_web_bookmarks",
    list = JSON.parse(localStorage.getItem(key) || "[]") as string[],
    value = `${section} · ${title}`;
  if (!list.includes(value))
    localStorage.setItem(key, JSON.stringify([value, ...list]));
}
function download(title: string, _content: string) {
  const key = "deenislam_web_downloads",
    list = JSON.parse(localStorage.getItem(key) || "[]") as string[];
  if (!list.includes(title))
    localStorage.setItem(key, JSON.stringify([title, ...list]));
}
