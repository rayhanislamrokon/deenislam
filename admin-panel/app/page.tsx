"use client";
import SupportingFoundationsManager from "./components/SupportingFoundationsManager";
import { HomepagePopupManager } from "./components/HomepagePopupManager";
import { IslamicQuestionsManager } from "./components/IslamicQuestionsManager";
import PrayerTimingSettings from "./daily-prayer/PrayerTimingSettings";
import "./admin-workspace-nav.css";
import NavIcon from "./components/AdminNavIcon";
import BookCoverImages, { bookCoverImages, type BookCoverImage, type BookCoverImagesHandle, type CoverUploadResult } from "./components/BookCoverImages";
import { adminConfirm, adminPrompt, adminAlert } from "./components/adminDialog";
import AdminLanguagePicker, {
  ADMIN_LANGUAGES,
} from "./components/AdminLanguagePicker";
import { FormEvent, useEffect, useRef, useState } from "react";
import AdminProfile, { type AdminProfileDetails } from "./components/AdminProfile";
import PasswordInput from "./components/PasswordInput";
import AdminVerification from "./components/AdminVerification";
import "./components/grant-premium.css";
import { createPortal } from "react-dom";
import PublicationTargets, { type PublicationTarget } from "./components/PublicationTargets";
import BookPageBuilder from "./books/BookPageBuilder";
import { useBookDrafts } from "./books/useBookDrafts";
const bookDescriptionSummary = (value: string) => {
  const text = String(value || "")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>|<br\s*\/?\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ");
  return text
    .replace(
      /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,
      (entity, code: string) => {
        const named: Record<string, string> = {
          amp: "&",
          lt: "<",
          gt: ">",
          quot: '"',
          apos: "'",
          nbsp: " ",
        };
        if (code[0] !== "#") return named[code.toLowerCase()] || entity;
        const number =
          code[1].toLowerCase() === "x"
            ? parseInt(code.slice(2), 16)
            : Number(code.slice(1));
        return number > 0 && number <= 0x10ffff
          ? String.fromCodePoint(number)
          : entity;
      },
    )
    .replace(/\s+/g, " ")
    .trim();
};
import MasalaAdmin from "./masala/page";
import VolunteerApplications from "./volunteer-applications/page";
import TeamProfileManager from "./components/TeamProfileManager";
import RichTextEditor, {
  commitRichTextUploads,
} from "./islamic-lifestyle/RichTextEditor";
import BookPdfUploader from "./books/BookPdfUploader";
import { deleteManagedImage, resolveManagedMediaUrl, uploadManagedImage } from "./lib/imageUpload";
import VisitorAnalyticsSummary from "./components/VisitorAnalyticsSummary";
import PersonalHistory from "./components/PersonalHistory";
import ContentEngagementSummary from "./components/ContentEngagementSummary";
import PermissionAwareOverview from "./components/PermissionAwareOverview";
import OverviewSyncStatus from './components/OverviewSyncStatus';
import { hasPermission, tokenPermissions } from "./lib/adminPermissions";
type CountryCount = { countryCode: string; count: number };
type Account = DeviceActivity & { id: string; name?: string; email?: string; banned?: boolean; authProvider?: string; createdAt?: string; premiumActive?: boolean; premiumUntil?: string; countryCode?: string };
type DeviceActivity = { deviceId?: string; appOpenCount?: number; city?: string; region?: string; firstOpenedAt?: string; lastOpenedAt?: string; lastLocationAt?: string; latitude?: number; longitude?: number; recentOpenTimes?: string[] };
type Device = DeviceActivity & { id: string; deviceId: string; countryCode?: string; platform?: string; openCount?: number; appVersion?: string; firstSeenAt?: string; lastSeenAt?: string; user?: Account };
type AdDaily = { date: string; countryCode?: string; deviceId: string; user?: Account; impressions: number; clicks: number };
type AdEvent = { id: string; countryCode?: string; deviceId: string; user?: Account; type: string; placement?: string; adFormat?: string; adUnitId?: string; createdAt?: string };
type SeriesRow = Record<string, number | string | undefined> & { date: string };
type BookPart = React.ComponentProps<typeof BookPageBuilder>["pages"][number];
type BookRecord = { slug: string; title: string; author: string; category: string; language: string; languageCode: string; description: string; copyright: string; license: string; sourceUrl: string; coverImageUrl: string; coverImageKey: string; coverImages?: BookCoverImage[]; removedCoverImages?: BookCoverImage[]; content: string; pages: BookPart[]; publicDomain: boolean; published: boolean; publicationTargets?: PublicationTarget[]; extraction: { sourceFile?: string; pendingMedia?: boolean; pageCount?: number; averageConfidence?: number; method?: string; chapterCount?: number; needsReview?: unknown[]; storage?: unknown; pageDisplay?: unknown; extractedAt?: string }; _pendingRequestId?: string; _pendingRevision?: number; _pendingUpdatedAt?: string; _pendingStatus?: string };
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "";
const baseSettings = {
  appName: "DeenIslam",
  announcement: "",
  maintenanceMode: false,
  maintenanceMessage: "We are improving DeenIslam. Please check back shortly.",
  minimumVersion: "1.0.0",
  supportEmail: "",
  features: {
    quran: true,
    tafsir: true,
    hadith: true,
    books: true,
    prayer: true,
    nearbyMosques: true,
    ai: true,
  },
};
const labels = {
  quran: "Quran",
  tafsir: "Tafsir",
  hadith: "Hadith",
  books: "Books",
  prayer: "Prayer",
  nearbyMosques: "Nearby Mosques",
  ai: "AI Scholar",
};
const dateValue = (daysAgo = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
};
const emptyAnalytics = {
  daily: [] as SeriesRow[],
  range: undefined as { from: string; to: string; days: number } | undefined,
  totals: { installs: 0, opens: 0, adImpressions: 0, adClicks: 0 },
};
const COUNTRY_MAP: Record<string, string> = {
  US: "United States",
  BD: "Bangladesh",
  PL: "Poland",
  IN: "India",
  MY: "Malaysia",
  GB: "United Kingdom",
  NL: "Netherlands",
  IE: "Ireland",
  DE: "Germany",
  CN: "China",
  KR: "South Korea",
  PT: "Portugal",
  EG: "Egypt",
  TW: "Taiwan",
  SA: "Saudi Arabia",
  AE: "United Arab Emirates",
  QA: "Qatar",
  KW: "Kuwait",
  OM: "Oman",
  CA: "Canada",
  AU: "Australia",
  PK: "Pakistan",
  FR: "France",
  IT: "Italy",
  ES: "Spain",
  TR: "Turkey",
  ID: "Indonesia",
  SG: "Singapore",
  JP: "Japan",
  RU: "Russia",
  BR: "Brazil",
  MX: "Mexico",
  ZA: "South Africa",
};

const getCountryInfo = (code: string) => {
  if (!code) return { code: "??", name: "Unknown" };
  const upper = code.toUpperCase();
  if (COUNTRY_MAP[upper]) return { code: upper, name: COUNTRY_MAP[upper] };
  try {
    const name = new Intl.DisplayNames(["en"], { type: "region" }).of(
      upper,
    );
    if (name) return { code: upper, name };
  } catch {}
  return { code: upper, name: upper };
};

const countryLabel = (code?: string) => {
  if (!code) return "Unknown";
  const { code: c, name } = getCountryInfo(code);
  return `${name} (${c})`;
};
const countryBreakdown = (items: { countryCode?: string }[]) =>
  Object.entries(
    items.reduce((counts: Record<string, number>, item) => {
      if (item.countryCode)
        counts[item.countryCode] = (counts[item.countryCode] || 0) + 1;
      return counts;
    }, {}),
  )
    .map(([countryCode, count]) => ({ countryCode, count: Number(count) }))
    .sort((a, b) => b.count - a.count);

function AnalyticsBars({
  data,
  first,
  second,
  firstColor = "#059669",
  secondColor = "#6366f1",
}: {
  data: SeriesRow[];
  first: string;
  second?: string;
  firstColor?: string;
  secondColor?: string;
}) {
  const max = Math.max(
    1,
    ...data.flatMap((item) => [
      Number(item[first] || 0),
      second ? Number(item[second] || 0) : 0,
    ]),
  );
  return (
    <div className='analyticsScroll'>
      <div
        className='analyticsBars'
        style={{ minWidth: Math.max(560, data.length * 22) }}
        role='img'
        aria-label={`${first}${second ? ` and ${second}` : ""} for the last ${data.length} days`}
      >
        {data.map((item) => {
          const val1 = Number(item[first] || 0);
          const val2 = second ? Number(item[second] || 0) : 0;
          const h1 = Math.max(3, (val1 / max) * 100);
          const h2 = Math.max(3, (val2 / max) * 100);

          return (
            <div
              className='barDay group'
              key={item.date}
            >
              {/* Tooltip on hover */}
              <div className='barTooltip opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none'>
                <span className='font-bold'>{item.date}</span>
                <span>{first}: {val1}</span>
                {second && <span>{second}: {val2}</span>}
              </div>

              <div className='barPair'>
                <i
                  className='barPillPrimary'
                  style={{
                    height: `${h1}%`,
                    backgroundColor: firstColor,
                  }}
                />
                {second && (
                  <i
                    className='barPillSecondary'
                    style={{
                      height: `${h2}%`,
                      backgroundColor: secondColor,
                    }}
                  />
                )}
              </div>
              <small className='group-hover:text-gray-900 group-hover:font-bold transition-colors'>
                {item.date.slice(5)}
              </small>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export default function Home() {
  const [api, setApi] = useState(
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000",
    ),
    [email, setEmail] = useState(""),
    [adminRole, setAdminRole] = useState("admin"),
    [password, setPassword] = useState(""),
    [loginChallenge, setLoginChallenge] = useState(""),
    [loginCode, setLoginCode] = useState(""),
    [loginEmail, setLoginEmail] = useState(""),
    [loginMethod, setLoginMethod] = useState<"auto" | "email" | "authenticator">("auto"),
    [challengeMethod, setChallengeMethod] = useState("email"),
    [token, setToken] = useState(""),
    [data, setData] = useState(baseSettings),
    [stats, setStats] = useState({
      users: 0,
      joinedToday: 0,
      joinedThisWeek: 0,
      books: 0,
      published: 0,
    }),
    [analytics, setAnalytics] = useState(emptyAnalytics),
    [analyticsFrom, setAnalyticsFrom] = useState(dateValue(13)),
    [analyticsTo, setAnalyticsTo] = useState(dateValue()),
    [analyticsLoading, setAnalyticsLoading] = useState(false),
    [message, setMessage] = useState(""),
    [connected, setConnected] = useState(false),
    [loading, setLoading] = useState(false),
    [members, setMembers] = useState<Account[]>([]),
    [countryStats, setCountryStats] = useState<CountryCount[]>([]),
    [countryFilter, setCountryFilter] = useState(""),
    [library, setLibrary] = useState<BookRecord[]>([]),
    [bookForm, setBookForm] = useState<BookRecord>({
      slug: "",
      title: "",
      author: "",
      category: "Books",
      language: "English",
      languageCode: "en",
      description: "",
      copyright: "",
      license: "Public domain",
      sourceUrl: "",
      coverImageUrl: "",
      coverImageKey: "",
      content: "",
      pages: [],
      extraction: {},
      publicDomain: true,
      published: true,
    }),
    [bookMessage, setBookMessage] = useState(""),
    [bookAction, setBookAction] = useState(""),
    [previewPage, setPreviewPage] = useState(0),
    [bookPreviewOpen, setBookPreviewOpen] = useState(false),
    [bookLibrarySearch, setBookLibrarySearch] = useState(""),
    [bookLibraryLanguage, setBookLibraryLanguage] = useState(""),
    [bookLibraryStatus, setBookLibraryStatus] = useState(""),
    [bookLanguages, setBookLanguages] = useState(ADMIN_LANGUAGES),
    [batchLoading, setBatchLoading] = useState(false),
    [bookUploadProgress, setBookUploadProgress] = useState(0),
    [bookUploadStage, setBookUploadStage] = useState("Waiting for a PDF"),
    [pdfLoading, setPdfLoading] = useState(false),
    [coverLoading, setCoverLoading] = useState(false),
    [devices, setDevices] = useState<Device[]>([]),
    [adHistory, setAdHistory] = useState({
      items: [] as AdEvent[],
      summary: { impressions: 0, clicks: 0 },
      pagination: { page: 1, pages: 1, total: 0 },
    }),
    [adDaily, setAdDaily] = useState<AdDaily[]>([]),
    [adSearch, setAdSearch] = useState(""),
    [adType, setAdType] = useState(""),
    [adFrom, setAdFrom] = useState(dateValue(29)),
    [adTo, setAdTo] = useState(dateValue()),
    [adLoading, setAdLoading] = useState(false),
    [view, setView] = useState<
      | "overview"
      | "users"
      | "team"
      | "access-control"
      | "content-requests"
      | "deletion-requests"
      | "user-deletion-requests"
      | "activity-log"
      | "my-activity"
      | "my-request-history"
      | "profile"
      | "devices"
      | "ads"
      | "ad-rewards"
      | "ad-revenue"
      | "billing-history"
      | "books"
      | "book-library"
      | "lifestyle"
      | "prophets"
      | "islamic-history"
      | "sahaba"
      | "quran"
      | "tafsir"
      | "tafsir-books"
      | "hadith"
      | "hadith-books"
      | "home-events"
      | "homepage-popup"
      | "islamic-questions"
      | "daily-featured-content"
      | "supporting-foundations"
      | "duas"
      | "daily-prayer"
      | "prayer-time-adjustments"
      | "about-content"
      | "privacy-content"
      | "terms-content"
      | "help-content"
      | "notifications"
      | "newsletter"
      | "volunteer-applications"
      | "team-profiles"
      | "blogs"
      | "masala"
      | "amol"
      | "security"
      | "premium"
      | "premium-packages"
    >("overview"),
    [userSearch, setUserSearch] = useState(""),
    [premiumFilter, setPremiumFilter] = useState("all"),
    [userAction, setUserAction] = useState(""),
    [deviceSearch, setDeviceSearch] = useState(""),
    [deviceCountryFilter, setDeviceCountryFilter] = useState(""),
    [copiedDeviceId, setCopiedDeviceId] = useState(""),
    [recovery, setRecovery] = useState<"login" | "request" | "otp" | "reset">(
      "login",
    ),
    [code, setCode] = useState(""),
    [otpSeconds, setOtpSeconds] = useState(0),
    [newPassword, setNewPassword] = useState(""),
    [restoring, setRestoring] = useState(true),
    [currentPassword, setCurrentPassword] = useState(""),
    [changePassword, setChangePassword] = useState(""),
    [confirmPassword, setConfirmPassword] = useState(""),
    [changeMessage, setChangeMessage] = useState(""),
    [mobileNavOpen, setMobileNavOpen] = useState(false);
  const bookDrafts = useBookDrafts(bookForm, token, api, view === "books" || view === "book-library", commitRichTextUploads);
  const bookCoverPicker = useRef<BookCoverImagesHandle>(null);
  const bookSaveInFlight = useRef(false);
  const [conflictedBookSlug, setConflictedBookSlug] = useState("");
  const [adminProfile, setAdminProfile] = useState<AdminProfileDetails | null>(null);
  function openBookForm(next: typeof bookForm) {
    setConflictedBookSlug("");
    bookDrafts.markClean(next);
    setBookForm(next);
  }
  function acceptBookSave(submitted: typeof bookForm, saved: typeof bookForm) {
    const current = bookDrafts.latest.current;
    if (current === submitted) {
      bookDrafts.remove(submitted);
      openBookForm({ ...submitted, ...saved });
    } else if (current.slug === submitted.slug && current.category === submitted.category) {
      const { slug, _pendingRequestId, _pendingRevision, _pendingUpdatedAt, _pendingStatus } = saved;
      setBookForm({ ...current, slug: slug || current.slug, _pendingRequestId, _pendingRevision, _pendingUpdatedAt, _pendingStatus });
    }
  }
  const [requestCounts, setRequestCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    setRequestCounts({});
    if (!token) return;
    const permissions = tokenPermissions(token);
    const sections = [
      ...(adminRole === "super_admin" ? ["content-requests", "team-profiles"] : []),
      ...(hasPermission(permissions, "deletions.review") ? ["deletion-requests", "user-deletion-requests"] : []),
      ...(hasPermission(permissions, "volunteers.manage") ? ["volunteer-applications"] : []),
    ];
    if (!sections.length) return;

    let controller: AbortController | undefined;
    async function refreshCounts() {
      if (document.hidden) return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const headers = { Authorization: "Bearer " + token };
      const results = await Promise.allSettled(sections.map(async (section) => {
        const response = await fetch(api.replace(/\/$/, "") + "/api/admin/" + section + "/count", {
          headers, cache: "no-store", signal: request.signal,
        });
        if (!response.ok) throw new Error(String(response.status));
        const { count } = await response.json();
        if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid count");
        return [section, count] as const;
      }));
      if (!request.signal.aborted) setRequestCounts(Object.fromEntries(results.flatMap(
        (result) => result.status === "fulfilled" ? [result.value] : [],
      )));
    }
    function onReview(event: MessageEvent) {
      if (event.origin === window.location.origin && event.data === "deen-content-requests-updated") {
        void refreshCounts();
      }
    }
    void refreshCounts();
    const timer = window.setInterval(refreshCounts, 30_000);
    document.addEventListener("visibilitychange", refreshCounts);
    window.addEventListener("focus", refreshCounts);
    window.addEventListener("message", onReview);
    return () => {
      controller?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshCounts);
      window.removeEventListener("focus", refreshCounts);
      window.removeEventListener("message", onReview);
    };
  }, [api, token, adminRole]);

  function requestBadge(section: string) {
    const count = requestCounts[section];
    return count === undefined ? null : (
      <span className="admin-request-count" aria-label={count + " requests awaiting review"}>
        {count.toLocaleString()}
      </span>
    );
  }
  const headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + token,
  };
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPreviewPage(0);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [bookForm.pages?.length]);
  useEffect(() => {
    if (!otpSeconds) return;
    const timer = setInterval(
      () => setOtpSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [otpSeconds]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    document.addEventListener("keydown", close);
    document.body.classList.add("adminNavOpen");
    return () => {
      document.removeEventListener("keydown", close);
      document.body.classList.remove("adminNavOpen");
    };
  }, [mobileNavOpen]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!["books", "book-library"].includes(view)) return;
      const category = view === "book-library" ? "PDF Books" : "Books";
      if (bookForm.category === category) return;
      setBookForm((current) => ({ ...current, category }));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [view, bookForm.category]);
  const [deviceOverviewTarget, setDeviceOverviewTarget] =
    useState<HTMLElement | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDeviceOverviewTarget(
        view === "devices"
          ? document.querySelector<HTMLElement>("#devices .userOverview")
          : null,
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [view]);
  const canOverview = hasPermission(tokenPermissions(token), "dashboard.view");
  useEffect(() => {
    const refresh = () => setToken(sessionStorage.getItem("deenislam_admin_token") || "");
    window.addEventListener("deenislam-admin-session", refresh);
    return () => window.removeEventListener("deenislam-admin-session", refresh);
  }, []);
  function signOut() {
    sessionStorage.removeItem("deenislam_admin_token");
    sessionStorage.removeItem("deenislam_admin_email");
    setConnected(false);
    setToken("");
    setAdminProfile(null);
    setPassword("");
    setMessage("");
  }

  async function openSession(sessionToken: string) {
    const sessionResponse = await fetch(api.replace(/\/$/, "") + "/api/admin/session", {
      headers: { Authorization: "Bearer " + sessionToken }, cache: "no-store",
    });
    const sessionBody = await sessionResponse.json();
    if (!sessionResponse.ok) throw Error(sessionBody.message);
    sessionToken = sessionBody.data.token;
    setAdminProfile(sessionBody.data.profile || null);
    sessionStorage.setItem("deenislam_admin_token", sessionToken);
    try {
      const payload = JSON.parse(
        atob(sessionToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
      );
      setAdminRole(payload.adminRole || "admin");
    } catch {
      setAdminRole("admin");
    }
    const root = api.replace(/\/$/, "");
    const permissions = tokenPermissions(sessionToken);
    const can = (...required: string[]) => required.some(permission => hasPermission(permissions, permission));
    const sessionHeaders = { Authorization: "Bearer " + sessionToken };
    const preload = (path: string, ...required: string[]) =>
      can(...required) ? fetch(root + "/api/admin/" + path, { headers: sessionHeaders }) : Promise.resolve(null);
    const dashboard = await preload("dashboard", "dashboard.view");
    if (dashboard && !dashboard.ok && dashboard.status !== 403) throw Error((await dashboard.json()).message);
    setToken(sessionToken);
    if (dashboard?.ok) {
    const j = await dashboard.json();
    setStats(j.data.stats);
    setData({
      ...baseSettings,
      ...j.data.settings,
      features: { ...baseSettings.features, ...j.data.settings.features },
    });
    }
    const [
      usersResponse,
      devicesResponse,
      booksResponse,
      analyticsResponse,
      adResponse,
      countriesResponse,
    ] = await Promise.all([
      preload("users?limit=200", "users.view"),
      preload("devices", "devices.view"),
      preload("library-books", "books.manage", "pdf_books.manage", "sahaba.manage", "amol.manage"),
      preload("analytics?days=14", "dashboard.view"),
      preload("ad-history?limit=100", "ads.view"),
      preload("user-countries", "devices.view"),
    ]);
    if (usersResponse?.ok) setMembers((await usersResponse.json()).data || []);
    if (countriesResponse?.ok)
      setCountryStats((await countriesResponse.json()).data || []);
    if (devicesResponse?.ok)
      setDevices((await devicesResponse.json()).data || []);
    if (adResponse?.ok) setAdHistory((await adResponse.json()).data);
    if (booksResponse?.ok) setLibrary((await booksResponse.json()).data || []);
    if (analyticsResponse?.ok) {
      const analyticsBody = await analyticsResponse.json(),
        next = analyticsBody.data || emptyAnalytics;
      setAnalytics(next);
      if (next.range) {
        setAnalyticsFrom(next.range.from);
        setAnalyticsTo(next.range.to);
      }
    }
    const languageResponse = await fetch(root + "/api/translate/languages");
    if (languageResponse.ok)
      setBookLanguages((await languageResponse.json()).data || []);
    setConnected(true);
  }
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedToken = sessionStorage.getItem("deenislam_admin_token"),
        savedEmail = sessionStorage.getItem("deenislam_admin_email");
      if (!savedToken) {
        setRestoring(false);
        return;
      }
      if (savedEmail) setEmail(savedEmail);
      openSession(savedToken)
        .catch(() => {
          sessionStorage.removeItem("deenislam_admin_token");
          sessionStorage.removeItem("deenislam_admin_email");
        })
        .finally(() => setRestoring(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  async function login(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const loginResponse = await fetch(
          api.replace(/\/$/, "") + (loginChallenge ? "/api/admin/verify-login-code" : "/api/admin/login"),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(loginChallenge ? { challengeId: loginChallenge, code: loginCode } : { email, password, method: loginMethod }),
          },
        ),
        loginBody = await loginResponse.json();
      if (!loginResponse.ok) throw Error(loginBody.message);
      if (loginBody.data.challengeId) {
        setLoginChallenge(loginBody.data.challengeId);
        setLoginEmail(loginBody.data.email);
        setChallengeMethod(loginBody.data.method || "email");
        setPassword("");
        setMessage(loginBody.message);
        return;
      }
      const sessionToken = loginBody.data.token;
      sessionStorage.setItem("deenislam_admin_token", sessionToken);
      sessionStorage.setItem("deenislam_admin_email", email);
      await openSession(sessionToken);
      setPassword("");
      setLoginChallenge("");
      setLoginCode("");
    } catch (e) {
      setMessage(errorMessage(e) || "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }
  async function requestReset(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const r = await fetch(
          api.replace(/\/$/, "") + "/api/admin/forgot-password",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      if (j.developmentCode) {
        setCode(j.developmentCode);
        setMessage("Development reset code: " + j.developmentCode);
      } else setMessage(j.message);
      setOtpSeconds(60);
      setRecovery("otp");
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  async function verifyResetCode(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      if (otpSeconds <= 0)
        throw Error("The reset code has expired. Request a new code.");
      const r = await fetch(
          api.replace(/\/$/, "") + "/api/admin/verify-reset-code",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, code }),
          },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      setRecovery("reset");
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  async function resetPassword(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const r = await fetch(
          api.replace(/\/$/, "") + "/api/admin/reset-password",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, code, password: newPassword }),
          },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      setMessage("Password changed. You can now sign in.");
      setPassword("");
      setCode("");
      setNewPassword("");
      setRecovery("login");
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  async function loadAnalyticsRange(
    from = analyticsFrom,
    to = analyticsTo,
    all = false,
  ) {
    setAnalyticsLoading(true);
    try {
      const sessionToken =
          token || sessionStorage.getItem("deenislam_admin_token") || "",
        query = all
          ? "all=true"
          : "from=" +
            encodeURIComponent(from) +
            "&to=" +
            encodeURIComponent(to),
        r = await fetch(
          api.replace(/\/$/, "") + "/api/admin/analytics?" + query,
          { headers: { Authorization: "Bearer " + sessionToken } },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      setAnalytics(j.data);
      if (j.data.range) {
        setAnalyticsFrom(j.data.range.from);
        setAnalyticsTo(j.data.range.to);
      }
    } catch (e) {
      setMessage(errorMessage(e) || "Unable to filter analytics");
    } finally {
      setAnalyticsLoading(false);
    }
  }
  function analyticsPreset(days: number) {
    const to = dateValue(),
      from = dateValue(days - 1);
    setAnalyticsFrom(from);
    setAnalyticsTo(to);
    void loadAnalyticsRange(from, to);
  }
  async function loadAdHistory(page = 1) {
    setAdLoading(true);
    setMessage("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "100" });
      if (adFrom) params.set("from", adFrom);
      if (adTo) params.set("to", adTo);
      if (adType) params.set("type", adType);
      if (adSearch.trim()) params.set("search", adSearch.trim());
      const dailyParams = new URLSearchParams();
      if (adFrom) dailyParams.set("from", adFrom);
      if (adTo) dailyParams.set("to", adTo);
      const sessionToken =
          token || sessionStorage.getItem("deenislam_admin_token") || "",
        root = api.replace(/\/$/, ""),
        requestHeaders = { Authorization: "Bearer " + sessionToken },
        [r, dailyResponse] = await Promise.all([
          fetch(root + "/api/admin/ad-history?" + params.toString(), {
            headers: requestHeaders,
          }),
          fetch(root + "/api/admin/ad-user-daily?" + dailyParams.toString(), {
            headers: requestHeaders,
          }),
        ]),
        j = await r.json(),
        dailyBody = await dailyResponse.json();
      if (!r.ok) throw Error(j.message);
      if (!dailyResponse.ok) throw Error(dailyBody.message);
      setAdHistory(j.data);
      setAdDaily(dailyBody.data || []);
    } catch (e) {
      setMessage(errorMessage(e) || "Unable to load ad history");
    } finally {
      setAdLoading(false);
    }
  }
  async function changeAdminPassword(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setChangeMessage("");
    try {
      if (changePassword !== confirmPassword)
        throw Error("New passwords do not match.");
      const r = await fetch(
          api.replace(/\/$/, "") + "/api/admin/change-password",
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              currentPassword,
              newPassword: changePassword,
            }),
          },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      setCurrentPassword("");
      setChangePassword("");
      setConfirmPassword("");
      setChangeMessage(j.message);
    } catch (e) {
      setChangeMessage(errorMessage(e) || "Unable to change password");
    } finally {
      setLoading(false);
    }
  }
  async function banUser(user: Account) {
    const next = !user.banned;
    if (
      !await adminConfirm(
        next
          ? "Ban " + user.email + "? They will not be able to sign in."
          : "Unban " + user.email + "?",
      )
    )
      return;
    setUserAction(user.id);
    setMessage("");
    try {
      const r = await fetch(
          api.replace(/\/$/, "") + "/api/admin/users/" + user.id + "/ban",
          { method: "PATCH", headers, body: JSON.stringify({ banned: next }) },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      if (j.data?.status === 'pending') { setMessage(j.message); return; }
      setMembers((items) =>
        items.map((item) =>
          item.id === user.id
            ? {
                ...item,
                banned: next,
                bannedAt: next ? new Date().toISOString() : null,
              }
            : item,
        ),
      );
      setMessage(j.message);
    } catch (e) {
      setMessage(errorMessage(e) || "Unable to update user");
    } finally {
      setUserAction("");
    }
  }
  async function deleteUser(user: Account) {
    if (
      !await adminConfirm(
        "Permanently delete " + user.email + "? This cannot be undone.",
      )
    )
      return;
    setUserAction(user.id);
    setMessage("");
    try {
      const r = await fetch(
          api.replace(/\/$/, "") + "/api/admin/users/" + user.id,
          { method: "DELETE", headers },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      if (j.data?.status === "pending") {
        setMessage(j.message);
        return;
      }
      setMembers((items) => items.filter((item) => item.id !== user.id));
      setStats((current) => ({
        ...current,
        users: Math.max(0, current.users - 1),
      }));
      setMessage(j.message);
    } catch (e) {
      setMessage(errorMessage(e) || "Unable to delete user");
    } finally {
      setUserAction("");
    }
  }
  async function updateComplimentaryPremium(user: Account) {
    const revoke = !!user.premiumActive;
    let days = 30,
      lifetime = false;
    if (revoke) {
      if (
        !await adminConfirm("Revoke complimentary Premium from " + user.email + "?")
      )
        return;
    } else {
      const value = await adminPrompt(
        "Complimentary Premium duration in days. Enter 0 for lifetime access.",
        "30",
      );
      if (value === null) return;
      days = Math.floor(Number(value));
      if (!Number.isFinite(days) || days < 0 || days > 3650) {
        adminAlert("Enter 0 for lifetime or a duration from 1 to 3650 days.");
        return;
      }
      lifetime = days === 0;
      if (
        !await adminConfirm(
          "Grant " +
            (lifetime ? "lifetime" : days + " days") +
            " of free Premium to " +
            user.email +
            "?",
        )
      )
        return;
    }
    setUserAction(user.id);
    setMessage("");
    try {
      const r = await fetch(
          api.replace(/\/$/, "") + "/api/admin/users/" + user.id + "/premium",
          {
            method: "PATCH",
            headers,
            body: JSON.stringify(
              revoke
                ? { revoke: true }
                : {
                    days,
                    lifetime,
                    note: "Complimentary access from Admin Console",
                  },
            ),
          },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      if (j.data?.status === 'pending') { setMessage(j.message); return; }
      setMembers((items) =>
        items.map((item) =>
          item.id === user.id ? { ...item, ...j.data } : item,
        ),
      );
      setMessage(j.message);
    } catch (e) {
      setMessage(errorMessage(e) || "Unable to update complimentary Premium");
    } finally {
      setUserAction("");
    }
  }
  function changeBookCovers(image: BookCoverImage, restore: boolean) {
    setBookForm((current) => {
      const active = bookCoverImages(current);
      const removed = current.removedCoverImages || [];
      const coverImages = restore ? [...active, image] : active.filter(({ url }) => url !== image.url);
      return {
        ...current,
        coverImages,
        removedCoverImages: restore ? removed.filter(({ url }) => url !== image.url) : [...removed, image],
        coverImageUrl: coverImages[0]?.url || "",
        coverImageKey: coverImages[0]?.key || "",
      };
    });
  }
  function appendBookCovers(book: BookRecord, images: BookCoverImage[]) {
    if (!images.length) return book;
    const coverImages = [...bookCoverImages(book), ...images];
    return { ...book, coverImages, coverImageUrl: coverImages[0].url, coverImageKey: coverImages[0].key };
  }
  async function uploadCover(file: File, appendToForm = true): Promise<CoverUploadResult> {
    if (!bookForm.title.trim()) {
      return { error: "Enter a book title to save your selected covers." };
    }
    setCoverLoading(true);
    setBookUploadProgress(12);
    setBookUploadStage("Preparing cover preview");
    setBookMessage("Preparing cover preview...");
    try {
      const details = await uploadManagedImage(api, token, file, undefined, bookMediaFolder());
      const image = { url: details.publicUrl, key: details.key, cleanupToken: details.cleanupToken };
      if (appendToForm) setBookForm((current) => appendBookCovers(current, [image]));
      setBookUploadProgress(100);
      setBookUploadStage("Cover ready");
      setBookMessage("Cover ready. Save the book to store it in Backblaze B2.");
      return { image };
    } catch (e) {
      const message = errorMessage(e) || "Unable to upload cover image.";
      setBookMessage(message);
      return { error: message };
    } finally {
      setCoverLoading(false);
    }
  }
  function bookMediaFolder() {
    const images = [...bookCoverImages(bookForm), ...(bookForm.removedCoverImages || [])];
    for (const image of images) {
      const folder = image.key.match(/\/b2\/book-manager\/([^/]+)\/covers\//)?.[1];
      if (folder) return folder;
    }
    return bookForm.title.trim();
  }
  async function deletePdfPageImages(pages: BookPart[]) {
    const images: { key?: string; url?: string }[] = [];
    const visit = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      if (!Array.isArray(value)) {
        const { imageKey, imageUrl } = value as { imageKey?: string; imageUrl?: string };
        if (imageKey || imageUrl) images.push({ key: imageKey, url: imageUrl });
      }
      Object.values(value).forEach(visit);
    };
    visit(pages || []);
    await Promise.all(
      images.map((image) => deleteManagedImage(api, token, image)),
    );
  }
  async function removePdf() {
    if (
      !await adminConfirm(
        "Remove this PDF? Its extracted page data and uploaded page images will be permanently removed.",
      )
    )
      return;
    setPdfLoading(true);
    setBookMessage("Removing PDF data and uploaded page images...");
    try {
      if (bookForm.slug && !bookForm.extraction?.pendingMedia) {
        const response = await fetch(
          `${api.replace(/\/$/, "")}/api/admin/library-books/${encodeURIComponent(bookForm.slug)}/pdf`,
          { method: "DELETE", headers },
        );
        const body = await response.json();
        if (!response.ok) throw Error(body.message);
        setLibrary((items) =>
          items.map((item) => (item.slug === bookForm.slug ? body.data : item)),
        );
        setBookForm((current) => ({
          ...current,
          content: "",
          pages: [],
          extraction: body.data.extraction || {},
          published: false,
        }));
        setBookMessage(body.message);
      } else {
        await deletePdfPageImages(bookForm.pages || []);
        setBookForm((current) => ({
          ...current,
          content: "",
          pages: [],
          extraction: {},
          published: false,
        }));
        setBookMessage("Unsaved PDF pages were removed.");
      }
      setBookUploadProgress(0);
      setBookUploadStage("Waiting for a PDF");
    } catch (error) {
      setBookMessage(errorMessage(error) || "Unable to remove this PDF.");
    } finally {
      setPdfLoading(false);
    }
  }
  async function extractPdf(file: File | null) {
    if (!file) return;
    setPdfLoading(true);
    setBookUploadProgress(10);
    setBookUploadStage("Uploading PDF to secure converter");
    setBookMessage("Reading PDF pages and preserving app structure...");
    try {
      if (bookForm.extraction?.pendingMedia)
        await deletePdfPageImages(bookForm.pages || []);
      const form = new FormData();
      form.append("pdf", file);
      form.append("language", bookForm.language);
      form.append("languageCode", bookForm.languageCode);
      form.append("bookTitle", bookMediaFolder() || file.name.replace(/\.pdf$/i, ""));
      const root = api.endsWith("/") ? api.slice(0, -1) : api,
        r = await fetch(root + "/api/admin/books/extract-pdf", {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
          body: form,
        }),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      const report = j.data,
        extractedParts = report.chapters?.length
          ? report.chapters
          : [
              {
                number: 1,
                title: "Full Book",
                reference: "Imported complete PDF",
                pages: (report.pages || []).map(
                  (page: BookPart, pageIndex: number) => ({
                    ...page,
                    number: pageIndex + 1,
                    originalPage: page.number || pageIndex + 1,
                  }),
                ),
              },
            ];
      setBookUploadProgress(100);
      setBookUploadStage("Text conversion complete · Ready to preview");
      setBookForm((current) => ({
        ...current,
        title: current.title || file.name.replace(/\.pdf$/i, ""),
        language: current.language,
        languageCode: current.languageCode,
        content: report.text,
        pages: extractedParts,
        extraction: {
          method: report.method,
          pageCount: report.pageCount,
          chapterCount: extractedParts.length,
          averageConfidence: report.averageConfidence,
          needsReview: report.needsReview || [],
          sourceFile: report.fileName,
          storage: report.storage,
          pageDisplay: report.pageDisplay,
          pendingMedia: true,
          extractedAt: new Date().toISOString(),
        },
      }));
      const review = report.needsReview?.length
        ? " Review pages: " + report.needsReview.join(", ") + "."
        : "";
      setBookMessage(
        extractedParts.length +
          " chapter(s) and " +
          report.pageCount +
          " pages created · " +
          report.averageConfidence +
          "% confidence · " +
          (report.method === "embedded-text" ? "original PDF text" : "OCR") +
          ". Page images are ready to save." +
          review,
      );
    } catch (e) {
      setBookMessage(errorMessage(e) || "Unable to scan PDF.");
    } finally {
      setPdfLoading(false);
    }
  }
  async function addBook(e: FormEvent) {
    e.preventDefault();
    if (bookSaveInFlight.current || coverLoading) return;
    if (conflictedBookSlug && conflictedBookSlug === bookForm.slug) {
      setBookMessage("Check the latest saved version before submitting your edits again.");
      return;
    }
    if (!bookForm.title.trim()) {
      setBookMessage("Enter the book title before saving.");
      return;
    }
    bookSaveInFlight.current = true;
    setLoading(true);
    setBookMessage("");
    let uploaded: BookCoverImage[] = [];
    try {
      const pending = await bookCoverPicker.current?.uploadPending();
      uploaded = pending?.images || [];
      if (pending?.error) throw Error(pending.error);
      const submitted = appendBookCovers(bookForm, uploaded);
      const root = api.endsWith("/") ? api.slice(0, -1) : api,
        r = await fetch(
          root +
            "/api/admin/library-books" +
            (bookForm.slug ? "/" + encodeURIComponent(bookForm.slug) : ""),
          {
            method: bookForm.slug ? "PUT" : "POST",
            headers,
            body: JSON.stringify({
              ...submitted,
              extraction: {
                ...bookForm.extraction,
                copyright: bookForm.copyright || "",
                pendingMedia: false,
              },
            }),
          },
        ),
        j = await r.json();
      if (r.status === 409 && bookDrafts.latest.current.slug === bookForm.slug) {
        setConflictedBookSlug(bookForm.slug);
      }
      if (!r.ok) throw Error(j.message);
      commitRichTextUploads();
      if (j.data?.status === 'pending') {
        const draft = j.data.draft;
        if (draft) {
          acceptBookSave(bookForm, { ...submitted, ...draft });
          setLibrary((items) => {
            const found = items.some(item => item.slug === draft.slug || item._pendingRequestId === j.data.requestId);
            return found ? items.map(item => item.slug === draft.slug || item._pendingRequestId === j.data.requestId ? { ...item, ...draft } : item) : [draft, ...items];
          });
        }
        setBookMessage(j.message);
        return;
      }
      setLibrary((items) =>
        bookForm.slug
          ? items.map((item) => (item.slug === bookForm.slug ? j.data : item))
          : [j.data, ...items],
      );
      if (!bookForm.slug)
        setStats((current) => ({
          ...current,
          books: current.books + 1,
          published: current.published + (j.data.published ? 1 : 0),
        }));
      acceptBookSave(bookForm, { ...submitted, ...j.data, removedCoverImages: [] });
      setBookMessage(j.message);
    } catch (e) {
      if (uploaded.length) setBookForm((current) => appendBookCovers(current, uploaded));
      setBookMessage(errorMessage(e) || "Unable to add book");
    } finally {
      bookSaveInFlight.current = false;
      setLoading(false);
    }
  }
  async function refreshBookSaveVersion() {
    const slug = conflictedBookSlug;
    if (!slug || bookSaveInFlight.current) return;
    bookSaveInFlight.current = true;
    setLoading(true);
    try {
      const response = await fetch(api.replace(/\/$/, "") + "/api/admin/library-books/" + encodeURIComponent(slug), { headers, cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.data) throw Error(result.message || "Unable to load the latest book version.");
      if (result.data._pendingStatus === "processing") throw Error("This change is being approved. Try again once the review finishes.");
      if (bookDrafts.latest.current.slug !== slug) return;
      if (!await adminConfirm("Keep your current edits and submit them against the latest saved version? Your next save will submit the entire book, including all its parts and pages.")) return;
      const { _pendingRequestId, _pendingRevision, _pendingUpdatedAt, _pendingStatus } = result.data;
      setBookForm(current => current.slug === slug ? {
        ...current, _pendingRequestId, _pendingRevision, _pendingUpdatedAt, _pendingStatus,
      } : current);
      setConflictedBookSlug("");
      setBookMessage("Latest save version loaded. Your edits are still in the form. Press Save Book to submit them.");
    } catch (error) {
      setBookMessage(errorMessage(error) || "Unable to load the latest book version.");
    } finally {
      bookSaveInFlight.current = false;
      setLoading(false);
    }
  }
  async function batchImportPdfs(fileList: FileList | null) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    if (
      !await adminConfirm(
        "Convert and save " +
          files.length +
          " PDF book(s) as " +
          bookForm.language +
          " text?",
      )
    )
      return;
    setBatchLoading(true);
    setBookUploadProgress(3);
    setBookUploadStage("Preparing " + files.length + " PDFs");
    setBookMessage("Converting 0 of " + files.length + " PDFs...");
    const added: BookRecord[] = [];
    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        setBookUploadProgress(Math.round((index / files.length) * 100));
        setBookUploadStage(
          "Converting " +
            (index + 1) +
            " of " +
            files.length +
            " · " +
            file.name,
        );
        setBookMessage(
          "Converting " +
            (index + 1) +
            " of " +
            files.length +
            ": " +
            file.name,
        );
        const form = new FormData();
        form.append("pdf", file);
        form.append("language", bookForm.language);
        form.append("languageCode", bookForm.languageCode);
        form.append("bookTitle", file.name.replace(/\.pdf$/i, ""));
        const root = api.replace(/\/$/, ""),
          extracted = await fetch(root + "/api/admin/books/extract-pdf", {
            method: "POST",
            headers: { Authorization: "Bearer " + token },
            body: form,
          }),
          reportBody = await extracted.json();
        if (!extracted.ok) throw Error(file.name + ": " + reportBody.message);
        const report = reportBody.data,
          extractedParts = report.chapters?.length
            ? report.chapters
            : [
                {
                  number: 1,
                  title: "Full Book",
                  reference: "Imported complete PDF",
                  pages: (report.pages || []).map(
                    (page: BookPart, pageIndex: number) => ({
                      ...page,
                      number: pageIndex + 1,
                      originalPage: page.number || pageIndex + 1,
                    }),
                  ),
                },
              ],
          body = {
            ...bookForm,
            title: file.name.replace(/\.pdf$/i, ""),
            language: bookForm.language,
            languageCode: bookForm.languageCode,
            coverImageUrl: "",
            coverImageKey: "",
            coverImages: [],
            removedCoverImages: [],
            content: report.text,
            pages: extractedParts,
            extraction: {
              method: report.method,
              pageCount: report.pageCount,
              chapterCount: extractedParts.length,
              averageConfidence: report.averageConfidence,
              needsReview: report.needsReview || [],
              sourceFile: report.fileName,
              extractedAt: new Date().toISOString(),
            },
          };
        const saved = await fetch(root + "/api/admin/library-books", {
            method: "POST",
            headers,
            body: JSON.stringify(body),
          }),
          savedBody = await saved.json();
        if (!saved.ok) throw Error(file.name + ": " + savedBody.message);
        added.push(savedBody.data);
      }
      setLibrary((items) => [...added, ...items]);
      setStats((current) => ({
        ...current,
        books: current.books + added.length,
        published: current.published + (bookForm.published ? added.length : 0),
      }));
      setBookUploadProgress(100);
      setBookUploadStage("Batch upload complete");
      setBookMessage(
        added.length +
          " " +
          bookForm.language +
          " book(s) converted to text and saved in MongoDB successfully.",
      );
    } catch (e) {
      if (added.length) setLibrary((items) => [...added, ...items]);
      setBookMessage(
        (errorMessage(e) || "Batch import failed") +
          (added.length
            ? " · " + added.length + " book(s) were saved before the error."
            : ""),
      );
    } finally {
      setBatchLoading(false);
    }
  }
  async function editBook(book: Pick<BookRecord, "slug">) {
    setBookAction(book.slug);
    setBookMessage("Loading complete book...");
    try {
      const r = await fetch(
          api.replace(/\/$/, "") +
            "/api/admin/library-books/" +
            encodeURIComponent(book.slug),
          { headers },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      openBookForm({
        ...j.data,
        slug: book.slug,
        copyright: j.data.copyright || j.data.extraction?.copyright || "",
        pages: j.data.pages || [],
        extraction: j.data.extraction || {},
      });
      setView(
        j.data.category === "PDF Books" || j.data.extraction?.sourceFile
          ? "book-library"
          : "books",
      );
      setPreviewPage(0);
      setBookMessage(j.data._pendingRequestId ? "Editing your latest pending draft. Save again to update the same approval request." : "Editing " + j.data.title);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setBookMessage(errorMessage(e) || "Unable to load book");
    } finally {
      setBookAction("");
    }
  }
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!token) return;
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "masala") setView("masala");
      if (params.get("view") === "profile") setView("profile");
      const slug = params.get("editBook");
      if (!slug) return;
      setView("books");
      void editBook({ slug });
      window.history.replaceState({}, "", window.location.pathname);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [token]);
  async function clearBookForm() {
    if (
      (bookForm.title || bookForm.content || bookForm.coverImageUrl) &&
      !await adminConfirm(
        "Clear the current upload form? Unsaved text and the selected cover will be removed.",
      )
    )
      return;
    if (bookForm.extraction?.pendingMedia) {
      setBookMessage("Removing unsaved PDF pages...");
      try {
        await deletePdfPageImages(bookForm.pages || []);
      } catch (error) {
        setBookMessage(errorMessage(error) || "Unable to remove unsaved PDF pages.");
        return;
      }
    }
    bookDrafts.remove(bookForm);
    openBookForm({
      slug: "",
      title: "",
      author: "",
      category: "Books",
      language: "English",
      languageCode: "en",
      description: "",
      copyright: "",
      license: "Public domain",
      sourceUrl: "",
      coverImageUrl: "",
      coverImageKey: "",
      content: "",
      pages: [],
      extraction: {},
      publicDomain: true,
      published: true,
    });
    setBookUploadProgress(0);
    setBookUploadStage("Waiting for a PDF");
    setBookMessage("");
  }
  async function clearBook(book: BookRecord) {
    if (
      !await adminConfirm(
        "Permanently clear " +
          book.title +
          " from the app and database? Its cover and every PDF page image will also be permanently deleted. This cannot be undone.",
      )
    )
      return;
    setBookAction(book.slug);
    setBookMessage("");
    try {
      const r = await fetch(
          api.replace(/\/$/, "") +
            "/api/admin/library-books/" +
            encodeURIComponent(book.slug),
          { method: "DELETE", headers },
        ),
        j = await r.json();
      if (!r.ok) throw Error(j.message);
      if (j.data?.status === "pending") {
        setBookMessage(j.message);
        return;
      }
      setLibrary((items) => items.filter((item) => item.slug !== book.slug));
      setStats((current) => ({
        ...current,
        books: Math.max(0, current.books - 1),
        published: Math.max(
          0,
          current.published - (book.published === false ? 0 : 1),
        ),
      }));
      setBookMessage(j.message);
    } catch (e) {
      setBookMessage(errorMessage(e) || "Unable to clear this book.");
    } finally {
      setBookAction("");
    }
  }
  const premiumMembers = members.filter(user =>
    (premiumFilter === "all" || Boolean(user.premiumActive) === (premiumFilter === "premium")) &&
    `${user.name || ""} ${user.email || ""}`.toLowerCase().includes(userSearch.trim().toLowerCase()),
  );
  const bookLibraryItems = library.filter(
      (book) =>
        !["Sahaba", "Male Sahaba", "Female Sahabiyat", "Amol"].includes(
          book.category,
        ) &&
        (view === "book-library"
          ? book.category === "PDF Books" || !!book.extraction?.sourceFile
          : book.category !== "PDF Books" && !book.extraction?.sourceFile),
    ),
    visibleLibrary = bookLibraryItems.filter(
      (book) =>
        (!bookLibraryLanguage || book.languageCode === bookLibraryLanguage) &&
        (!bookLibraryStatus ||
          (bookLibraryStatus === "published"
            ? book.published !== false
            : book.published === false)) &&
        (!bookLibrarySearch ||
          `${book.title} ${book.author || ""} ${book.category || ""} ${book.language || ""}`
            .toLowerCase()
            .includes(bookLibrarySearch.toLowerCase())),
    );
  const bookTextLength = bookForm.content.trim().length,
    bookMessageIsError =
      /unable|failed|error|required|not found|could not|at least|select (?:a|one)|cannot/i.test(
        bookMessage,
      ),
    bookTextReady = bookTextLength >= 20,
    bookReadiness =
      bookUploadProgress ||
      (bookTextReady
        ? 100
        : bookTextLength
          ? Math.min(90, 35 + Math.round((bookTextLength / 20) * 55))
          : bookForm.title
            ? 35
            : bookForm.coverImageUrl
              ? 20
              : 0),
    previewParts = bookForm.pages?.length
      ? bookForm.pages
      : [
          {
            title: bookForm.title || "Part 1",
            number: 1,
            text:
              bookForm.content ||
              "After PDF conversion, the extracted book text will appear here exactly as readers will see it inside the app.",
          },
        ],
    previewPages = previewParts.flatMap((part, partIndex: number) =>
      Array.isArray(part?.pages) && (part.pages?.length || 0)
        ? part.pages?.map((page, pageIndex: number) => ({
            ...page,
            partTitle: part.title || `Part ${partIndex + 1}`,
            partIndex,
            pageIndex,
            pagesInPart: part.pages?.length || 0,
          }))
        : [
            {
              ...part,
              partTitle: part.title || `Part ${partIndex + 1}`,
              partIndex,
              pageIndex: 0,
              pagesInPart: 1,
            },
          ],
    ),
    previewPageIndex = Math.min(
      previewPage,
      Math.max(0, previewPages.length - 1),
    ),
    previewPageData = previewPages[previewPageIndex] || {},
    previewPageText = String(
      typeof previewPageData === "string"
        ? previewPageData
        : previewPageData.text || previewPageData.markdown || "",
    )
      .replace(/^## Page \d+\s*/i, "")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/\*\*/g, "")
      .trim();
  async function save(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    const r = await fetch(api.replace(/\/$/, "") + "/api/admin/app-config", {
        method: "PUT",
        headers,
        body: JSON.stringify(data),
      }),
      j = await r.json();
    setMessage(r.ok ? (j.data?.status === 'pending' ? j.message : "All changes saved") : j.message);
    setLoading(false);
  }
  if (restoring)
    return (
      <main className='loginPage'>
        <section className='loginCard'>
          <div className='loginBrand'>
            <i>DI</i>
            <div>
              <b>DeenIslam</b>
              <small>Restoring secure session...</small>
            </div>
          </div>
        </section>
      </main>
    );
  if (!connected)
    return (
      <main className='loginPage'>
        <section className='loginCard'>
          <div className='loginBrand'>
            <i>DI</i>
            <div>
              <b>DeenIslam</b>
              <small>Admin Console</small>
            </div>
          </div>
          <div className='loginCopy'>
            <span>SECURE ACCESS</span>
            <h1>
              {recovery === "login"
                ? (loginChallenge ? "Verify your email" : "Welcome back")
                : recovery === "request"
                  ? "Forgot password"
                  : recovery === "otp"
                    ? "Enter verification code"
                    : "Create new password"}
            </h1>
            <p>
              {recovery === "login"
                ? (loginChallenge ? challengeMethod === "authenticator" ? "Enter the current 6-digit code from Google Authenticator." : `Enter the 6-digit code sent to ${loginEmail}. The code expires in 5 minutes.` : "Sign in to manage your DeenIslam application.")
                : recovery === "request"
                  ? "Enter your admin email to receive a reset code."
                  : recovery === "otp"
                    ? "Enter the 6-digit code sent to your email."
                    : "Choose a new password with at least 8 characters."}
            </p>
          </div>
          {recovery === "login" ? (
            <form onSubmit={login}>
              {loginChallenge ? <label>6-digit login code<input autoFocus inputMode='numeric' autoComplete='one-time-code' pattern='[0-9]{6}' maxLength={6} value={loginCode} onChange={e => setLoginCode(e.target.value.replace(/\D/g, '').slice(0,6))} required /></label> : <>
              <label>
                Email address
                <input
                  type='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label>
                Password
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              <label>
                Verification method
                <select value={loginMethod} onChange={event => setLoginMethod(event.target.value as typeof loginMethod)}>
                  <option value="auto">Use my enabled method</option>
                  <option value="email">Email code</option>
                  <option value="authenticator">Google Authenticator</option>
                </select>
              </label>
              </>}
              {message && <p role='status' className='error'>{message}</p>}
              <button disabled={loading}>
                {loading ? "Please wait..." : loginChallenge ? "Confirm & open dashboard" : "Continue"}
              </button>
              <button
                type='button'
                className='textButton'
                onClick={() => {
                  setMessage("");
                  if (loginChallenge) { setLoginChallenge(""); setLoginCode(""); }
                  else setRecovery("request");
                }}
              >
                {loginChallenge ? "Back to sign in / request a new code" : "Forgot password?"}
              </button>
            </form>
          ) : recovery === "request" ? (
            <form onSubmit={requestReset}>
              <label>
                Admin email
                <input
                  type='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              {message && <p className='error'>{message}</p>}
              <button disabled={loading}>
                {loading ? "Sending..." : "Send reset code"}
              </button>
              <button
                type='button'
                className='textButton'
                onClick={() => {
                  setMessage("");
                  setRecovery("login");
                }}
              >
                Back to sign in
              </button>
            </form>
          ) : recovery === "otp" ? (
            <form onSubmit={verifyResetCode}>
              <label>
                6-digit verification code
                <input
                  inputMode='numeric'
                  autoComplete='one-time-code'
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  maxLength={6}
                  required
                  style={{
                    fontSize: 24,
                    fontWeight: 800,
                    letterSpacing: 18,
                    textAlign: "center",
                    paddingLeft: 28,
                  }}
                />
              </label>
              <p
                style={{
                  textAlign: "center",
                  fontWeight: 800,
                  color: otpSeconds > 10 ? "#087a4d" : "#b42318",
                }}
              >
                Expires in 00:{String(otpSeconds).padStart(2, "0")}
              </p>
              {message && <p className='error'>{message}</p>}
              <button
                disabled={loading || code.length !== 6 || otpSeconds <= 0}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
              <button
                type='button'
                className='textButton'
                disabled={loading || otpSeconds > 0}
                onClick={() =>
                  void requestReset({ preventDefault: () => {} } as FormEvent)
                }
              >
                {otpSeconds > 0
                  ? "Resend available after expiry"
                  : "Resend OTP"}
              </button>
              <button
                type='button'
                className='textButton'
                onClick={() => {
                  setMessage("");
                  setRecovery("request");
                }}
              >
                Change email
              </button>
            </form>
          ) : (
            <form onSubmit={resetPassword}>
              <label>
                New password
                <PasswordInput
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </label>
              {message && <p className='error'>{message}</p>}
              <button disabled={loading}>
                {loading ? "Changing..." : "Change password"}
              </button>
              <button
                type='button'
                className='textButton'
                onClick={() => {
                  setMessage("");
                  setRecovery("login");
                }}
              >
                Back to sign in
              </button>
            </form>
          )}
          <small className='privacy'>Reset codes expire after 1 minute.</small>
        </section>
      </main>
    );
  return (
    <div className='shell'>
      <button
        type='button'
        className='mobileNavToggle'
        aria-label='Open admin navigation'
        aria-expanded={mobileNavOpen}
        onClick={() => setMobileNavOpen(true)}
      >
        <span aria-hidden='true'>☰</span>
        <b>Menu</b>
      </button>
      <button
        type='button'
        className={
          mobileNavOpen ? "mobileNavBackdrop open" : "mobileNavBackdrop"
        }
        aria-label='Close admin navigation'
        onClick={() => setMobileNavOpen(false)}
      />
      <aside className={mobileNavOpen ? "mobileNavOpen" : ""}>
        <div className='brand'>
          <i>DI</i>
          <div>
            <b>DeenIslam</b>
            <small>Admin Console</small>
          </div>
          <button
            type='button'
            className='mobileNavClose'
            aria-label='Close admin navigation'
            onClick={() => setMobileNavOpen(false)}
          >
            ×
          </button>
        </div>
        <p className='menuLabel'>WORKSPACE</p>
        <nav className="adminWorkspaceNav" aria-label="Admin workspace" onClick={event => { if ((event.target as HTMLElement).closest("button")) setMobileNavOpen(false); }}>
          <div className="adminWorkspaceNavGroup" role="group" aria-labelledby="admin-nav-heading-0">
            <p className="adminWorkspaceNavHeading" id="admin-nav-heading-0">Dashboard</p>
            <button
              className={view === "overview" ? "active" : ""} aria-current={view === "overview" ? "page" : undefined}
              onClick={() => setView("overview")}
            >
              <NavIcon name="overview" />
              <span>Overview</span>
            </button>
          </div>
          <div className="adminWorkspaceNavGroup" role="group" aria-labelledby="admin-nav-heading-1">
            <p className="adminWorkspaceNavHeading" id="admin-nav-heading-1">Islamic Content</p>
            <button
              className={view === "quran" ? "active" : ""} aria-current={view === "quran" ? "page" : undefined}
              onClick={() => setView("quran")}
            >
              <NavIcon name="quran" />
              <span>Quran Content</span>
            </button>
            <button
              className={view === "tafsir" ? "active" : ""} aria-current={view === "tafsir" ? "page" : undefined}
              onClick={() => setView("tafsir")}
            >
              <NavIcon name="tafsir" />
              <span>Tafsir Content</span>
            </button>
            <button
              className={view === "tafsir-books" ? "active" : ""} aria-current={view === "tafsir-books" ? "page" : undefined}
              onClick={() => setView("tafsir-books")}
            >
              <NavIcon name="tafsirBooks" />
              <span>Tafsir Books</span>
            </button>
            <button
              className={view === "hadith" ? "active" : ""} aria-current={view === "hadith" ? "page" : undefined}
              onClick={() => setView("hadith")}
            >
              <NavIcon name="hadith" />
              <span>Hadith Content</span>
            </button>
            <button
              className={view === "hadith-books" ? "active" : ""} aria-current={view === "hadith-books" ? "page" : undefined}
              onClick={() => setView("hadith-books")}
            >
              <NavIcon name="hadithBooks" />
              <span>Hadith Books</span>
            </button>
            <button
              className={view === "books" ? "active" : ""} aria-current={view === "books" ? "page" : undefined}
              onClick={() => setView("books")}
            >
              <NavIcon name="books" />
              <span>Books Manager</span>
            </button>
            <button
              className={view === "book-library" ? "active" : ""} aria-current={view === "book-library" ? "page" : undefined}
              onClick={() => setView("book-library")}
            >
              <NavIcon name="pdfBooks" />
              <span>PDF Books Manager</span>
            </button>
            <button
              className={view === "duas" ? "active" : ""} aria-current={view === "duas" ? "page" : undefined}
              onClick={() => setView("duas")}
            >
              <NavIcon name="duas" />
              <span>Duas Content</span>
            </button>
            <button
              className={view === "amol" ? "active" : ""} aria-current={view === "amol" ? "page" : undefined}
              onClick={() => {
                setView("amol");
                setBookForm((current) => ({ ...current, category: "Amol" }));
              }}
            >
              <NavIcon name="amol" />
              <span>Amol Content</span>
            </button>
            <button
              className={view === "daily-prayer" ? "active" : ""} aria-current={view === "daily-prayer" ? "page" : undefined}
              onClick={() => setView("daily-prayer")}
            >
              <NavIcon name="prayer" />
              <span>Daily Prayer Control</span>
            </button>
            {adminRole === "super_admin" && (
              <button
                className={view === "prayer-time-adjustments" ? "active" : ""}
                aria-current={view === "prayer-time-adjustments" ? "page" : undefined}
                onClick={() => setView("prayer-time-adjustments")}
              >
                <NavIcon name="prayer" />
                <span>Prayer Time Adjustments</span>
              </button>
            )}
            <button
              data-permission='masala.manage'
              className={view === "masala" ? "active" : ""} aria-current={view === "masala" ? "page" : undefined}
              onClick={() => setView("masala")}
            >
              <NavIcon name="masala" />
              <span>Masala</span>
            </button>
            {adminRole !== "moderator" && (
              <button data-permission="islamic_questions.manage"
                className={view === "islamic-questions" ? "active" : ""}
                aria-current={view === "islamic-questions" ? "page" : undefined}
                onClick={() => setView("islamic-questions")}>
                <NavIcon name="masala" />
                <span>Islamic Questions</span>
              </button>
            )}
            <button
              className={view === "lifestyle" ? "active" : ""} aria-current={view === "lifestyle" ? "page" : undefined}
              onClick={() => setView("lifestyle")}
            >
              <NavIcon name="lifestyle" />
              <span>Lifestyle Categories</span>
            </button>
            <button
              className={view === "prophets" ? "active" : ""} aria-current={view === "prophets" ? "page" : undefined}
              onClick={() => setView("prophets")}
            >
              <NavIcon name="prophets" />
              <span>Prophets Content</span>
            </button>
            <button
              className={view === "sahaba" ? "active" : ""} aria-current={view === "sahaba" ? "page" : undefined}
              onClick={() => setView("sahaba")}
            >
              <NavIcon name="sahaba" />
              <span>Sahaba Content</span>
            </button>
            <button
              className={view === "islamic-history" ? "active" : ""} aria-current={view === "islamic-history" ? "page" : undefined}
              onClick={() => setView("islamic-history")}
            >
              <NavIcon name="history" />
              <span>Islamic History</span>
            </button>
          </div>
          <div className="adminWorkspaceNavGroup" role="group" aria-labelledby="admin-nav-heading-2">
            <p className="adminWorkspaceNavHeading" id="admin-nav-heading-2">Website &amp; Community</p>
            <button
              data-home-events-nav='true'
              data-permission='notifications.manage'
              className={view === "home-events" ? "active" : ""} aria-current={view === "home-events" ? "page" : undefined}
              onClick={() => setView("home-events")}
            >
              <NavIcon name="homeEvents" />
              <span>Home Event Slider</span>
            </button>
            {adminRole === "super_admin" && (
              <button
                className={view === "homepage-popup" ? "active" : ""}
                aria-current={view === "homepage-popup" ? "page" : undefined}
                onClick={() => setView("homepage-popup")}
              >
                <NavIcon name="featured" />
                <span>Homepage Popup</span>
              </button>
            )}
            <button
              data-daily-featured-nav='true'
              data-permission='notifications.manage'
              className={view === "daily-featured-content" ? "active" : ""} aria-current={view === "daily-featured-content" ? "page" : undefined}
              onClick={() => setView("daily-featured-content")}
            >
              <NavIcon name="featured" />
              <span>Daily Ayah &amp; Hadith</span>
            </button>
            {adminRole === "super_admin" && (
              <button
                className={view === "supporting-foundations" ? "active" : ""}
                aria-current={view === "supporting-foundations" ? "page" : undefined}
                onClick={() => setView("supporting-foundations")}
              >
                <NavIcon name="featured" />
                <span>Supporting Foundations</span>
              </button>
            )}
            <button
              data-permission='blogs.manage'
              className={view === "blogs" ? "active" : ""} aria-current={view === "blogs" ? "page" : undefined}
              onClick={() => setView("blogs")}
            >
              <NavIcon name="blogs" />
              <span>Blogs &amp; Articles</span>
            </button>
            <button
              className={view === "about-content" ? "active" : ""} aria-current={view === "about-content" ? "page" : undefined}
              onClick={() => setView("about-content")}
            >
              <NavIcon name="about" />
              <span>About Page</span>
            </button>
            <button
              data-help-content-nav
              data-permission='privacy.manage'
              className={view === "help-content" ? "active" : ""} aria-current={view === "help-content" ? "page" : undefined}
              onClick={() => setView("help-content")}
            >
              <NavIcon name="help" />
              <span>Help Center</span>
            </button>
            <button
              className={view === "privacy-content" ? "active" : ""} aria-current={view === "privacy-content" ? "page" : undefined}
              onClick={() => setView("privacy-content")}
            >
              <NavIcon name="privacy" />
              <span>Privacy Policy</span>
            </button>
            <button
              data-terms-content-nav
              data-permission='privacy.manage'
              className={view === "terms-content" ? "active" : ""} aria-current={view === "terms-content" ? "page" : undefined}
              onClick={() => setView("terms-content")}
            >
              <NavIcon name="terms" />
              <span>Terms &amp; Conditions</span>
            </button>
            <button
              className={view === "notifications" ? "active" : ""} aria-current={view === "notifications" ? "page" : undefined}
              onClick={() => setView("notifications")}
            >
              <NavIcon name="notifications" />
              <span>Push Notifications</span>
            </button>
            <button
              data-permission='newsletter.manage'
              className={view === "newsletter" ? "active" : ""} aria-current={view === "newsletter" ? "page" : undefined}
              onClick={() => setView("newsletter")}
            >
              <NavIcon name="newsletter" />
              <span>Newsletter</span>
            </button>
            <button
              data-permission='volunteers.manage'
              className={view === "volunteer-applications" ? "active" : ""} aria-current={view === "volunteer-applications" ? "page" : undefined}
              onClick={() => setView("volunteer-applications")}
            >
              <NavIcon name="volunteers" />
              <span>Volunteer Applications</span>
              {requestBadge("volunteer-applications")}
            </button>
            {adminRole === "super_admin" && (
              <button className={view === "team-profiles" ? "active" : ""} aria-current={view === "team-profiles" ? "page" : undefined} onClick={() => setView("team-profiles")}>
                <NavIcon name="publicTeam" />
                <span>Deen Islam Team</span>
                {requestBadge("team-profiles")}
              </button>
            )}
          </div>
          <div className="adminWorkspaceNavGroup" role="group" aria-labelledby="admin-nav-heading-3">
            <p className="adminWorkspaceNavHeading" id="admin-nav-heading-3">Users &amp; Revenue</p>
            <button
              className={view === "users" ? "active" : ""} aria-current={view === "users" ? "page" : undefined}
              onClick={() => setView("users")}
            >
              <NavIcon name="users" />
              <span>Users</span>
            </button>
            <button
              className={view === "devices" ? "active" : ""} aria-current={view === "devices" ? "page" : undefined}
              onClick={() => setView("devices")}
            >
              <NavIcon name="device" />
              <span>Device IDs</span>
            </button>
            <button
              className={view === "premium" ? "active" : ""} aria-current={view === "premium" ? "page" : undefined}
              onClick={() => setView("premium")}
            >
              <NavIcon name="grant" />
              <span>Grant Premium</span>
            </button>
            <button
              className={view === "premium-packages" ? "active" : ""} aria-current={view === "premium-packages" ? "page" : undefined}
              onClick={() => setView("premium-packages")}
            >
              <NavIcon name="packages" />
              <span>Premium Packages</span>
            </button>
            <button
              className={view === "billing-history" ? "active" : ""} aria-current={view === "billing-history" ? "page" : undefined}
              onClick={() => setView("billing-history")}
            >
              <NavIcon name="billing" />
              <span>Billing History</span>
            </button>
            <button
              className={view === "ads" ? "active" : ""} aria-current={view === "ads" ? "page" : undefined}
              onClick={() => {
                setView("ads");
                void loadAdHistory();
              }}
            >
              <NavIcon name="adHistory" />
              <span>Ad History</span>
            </button>
            <button
              className={view === "ad-rewards" ? "active" : ""} aria-current={view === "ad-rewards" ? "page" : undefined}
              onClick={() => setView("ad-rewards")}
            >
              <NavIcon name="adRewards" />
              <span>Ad Rewards Analytics</span>
            </button>
            <button
              className={view === "ad-revenue" ? "active" : ""} aria-current={view === "ad-revenue" ? "page" : undefined}
              onClick={() => setView("ad-revenue")}
            >
              <NavIcon name="adRevenue" />
              <span>Ad Revenue</span>
            </button>
          </div>
          <div className="adminWorkspaceNavGroup" role="group" aria-labelledby="admin-nav-heading-4">
            <p className="adminWorkspaceNavHeading" id="admin-nav-heading-4">Team &amp; Moderation</p>
            <button
              className={view === "team" ? "active" : ""} aria-current={view === "team" ? "page" : undefined}
              onClick={() => setView("team")}
            >
              <NavIcon name="team" />
              <span>Add Team Member</span>
            </button>
            <button
              className={view === "access-control" ? "active" : ""} aria-current={view === "access-control" ? "page" : undefined}
              onClick={() => setView("access-control")}
            >
              <NavIcon name="access" />
              <span>Access Control</span>
            </button>
            {adminRole === "super_admin" && (
              <button
                className={view === "content-requests" ? "active" : ""} aria-current={view === "content-requests" ? "page" : undefined}
                onClick={() => setView("content-requests")}
              >
                <NavIcon name="contentRequests" />
                <span>Add & Edit Requests</span>
                {requestBadge("content-requests")}
              </button>
            )}
            <button
              data-permission="deletions.review"
              className={view === "deletion-requests" ? "active" : ""} aria-current={view === "deletion-requests" ? "page" : undefined}
              onClick={() => setView("deletion-requests")}
            >
              <NavIcon name="contentDeletion" />
              <span>Content Deletion Requests</span>
              {requestBadge("deletion-requests")}
            </button>
            <button
              data-permission="deletions.review"
              className={view === "user-deletion-requests" ? "active" : ""} aria-current={view === "user-deletion-requests" ? "page" : undefined}
              onClick={() => setView("user-deletion-requests")}
            >
              <NavIcon name="userDeletion" />
              <span>User Deletion Requests</span>
              {requestBadge("user-deletion-requests")}
            </button>
            <button
              className={view === "activity-log" ? "active" : ""} aria-current={view === "activity-log" ? "page" : undefined}
              onClick={() => setView("activity-log")}
            >
              <NavIcon name="audit" />
              <span>{adminRole === "super_admin" ? "All Activity Logs" : "Admin Activity Log"}</span>
            </button>
          </div>
          <div className="adminWorkspaceNavGroup" role="group" aria-labelledby="admin-nav-heading-5">
            <p className="adminWorkspaceNavHeading" id="admin-nav-heading-5">My Account</p>
            <button type="button" className={view === "profile" ? "active" : ""} aria-current={view === "profile" ? "page" : undefined} onClick={() => setView("profile")}>
              <NavIcon name="profile" />
              <span>My Profile</span>
            </button>
            <button
              className={view === "security" ? "active" : ""} aria-current={view === "security" ? "page" : undefined}
              onClick={() => {
                setView("security");
                setChangeMessage("");
              }}
            >
              <NavIcon name="password" />
              <span>Password &amp; Security</span>
            </button>
            <button type="button" className={view === "my-activity" ? "active" : ""} aria-current={view === "my-activity" ? "page" : undefined} onClick={() => setView("my-activity")}>
              <NavIcon name="myActivity" />
              <span>My Activity Log</span>
            </button>
            <button type="button" className={view === "my-request-history" ? "active" : ""} aria-current={view === "my-request-history" ? "page" : undefined} onClick={() => setView("my-request-history")}>
              <NavIcon name="myEdits" />
              <span>My Add &amp; Edit History</span>
            </button>
          </div>
        </nav>
        <button
          className='logout'
          onClick={signOut}
        >
          ↪ Sign out
        </button>
      </aside>
      <main className='dashboard'>
        {view === "overview" ? (
          <header className='overviewExecutiveHero'>
            <div className='overviewHeroContent'>
              <div className='overviewHeroBadge'>
                <span className='overviewStar'>★</span>
                <span>DEEN ISLAM EXECUTIVE CONSOLE</span>
                <span className='overviewLivePill'>Live System</span>
              </div>
              <h1 className='overviewHeroTitle'>
                Executive Overview &amp; Analytics
              </h1>
              <p className='overviewHeroSubtitle'>
                Real-time audience monitoring, app installations, reader
                engagement, and platform control.
              </p>
            </div>
            <div className='overviewHeroAdminPill'>
              <div className='overviewAdminAvatar'>
                <span>{(email || "AD").slice(0, 2).toUpperCase()}</span>
                <i className='overviewStatusDot' />
              </div>
              <div className='overviewAdminInfo'>
                <b>{email || "admin@deenislam.app"}</b>
                <div className='overviewRoleRow'>
                  <span className='overviewRoleBadge'>
                    {adminRole === "super_admin"
                      ? "Super Admin"
                      : adminRole === "moderator"
                        ? "Moderator"
                        : "Administrator"}
                  </span>
                  <small className='overviewSynced'>
                    <OverviewSyncStatus />
                  </small>
                </div>
              </div>
            </div>
          </header>
        ) : view !== "profile" ? (
          <header
            style={
              view === "masala"
                ? {
                    background: "linear-gradient(135deg, #064b32, #088154)",
                    color: "#fff",
                    padding: "27px 32px",
                    borderRadius: 22,
                    marginBottom: 20,
                  }
                : undefined
            }
          >
            <div>
              <p
                className='eyebrow'
                style={view === "masala" ? { color: "#e9cc7a" } : undefined}
              >
                OVERVIEW
              </p>
              <h1>{view === "premium" ? "Premium Access" : "Dashboard"}</h1>
              <p style={view === "masala" ? { color: "#dfeee5" } : undefined}>
                Manage your app, content and availability.
              </p>
            </div>
            <div
              className='adminState'
              style={view === "masala" ? { color: "#173d2e" } : undefined}
            >
              <i>●</i>
              <span>
                <b>{email}</b>
                <small>
                  {adminRole === "super_admin"
                    ? "Super Admin"
                    : adminRole === "moderator"
                      ? "Moderator"
                      : "Administrator"}
                </small>
              </span>
            </div>
          </header>
        ) : null}
        {view === "access-control" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Access Control'
              src='/access-control'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {(view === "my-activity" || view === "my-request-history") && (
          <PersonalHistory key={view} kind={view === "my-activity" ? "activity" : "requests"} token={token} api={api} />
        )}
        {view === "activity-log" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title={adminRole === "super_admin" ? "All Activity Logs" : "Admin Activity Log"}
              src='/activity-log'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "ad-rewards" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Ad Rewards Analytics'
              src='/ad-rewards'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "ad-revenue" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Ad Revenue'
              src='/ad-revenue'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "billing-history" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Billing History'
              src='/billing-history'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "content-requests" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
            }}
          >
            <iframe
              title='Add and Edit Requests'
              src='/content-requests'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "deletion-requests" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Deletion Requests'
              src='/deletion-requests'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "user-deletion-requests" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='User Deletion Requests'
              src='/user-deletion-requests'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "team" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Team and Permissions'
              src='/team'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "lifestyle" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Islamic Lifestyle Content Manager'
              src='/islamic-lifestyle'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "prophets" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Prophets Content Manager'
              src='/prophets'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "islamic-history" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Islamic History Manager'
              src='/islamic-history'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "sahaba" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Sahaba Content Manager'
              src='/sahaba'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "quran" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Quran Content Manager'
              src='/quran'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "tafsir" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Tafsir Content Manager'
              src='/tafsir'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "tafsir-books" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Tafsir Books Manager'
              src='/tafsir-books'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "hadith" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Hadith Content Manager'
              src='/hadith'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "hadith-books" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Hadith Books Manager'
              src='/hadith-books'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "homepage-popup" && adminRole === "super_admin" && <HomepagePopupManager />}
        {view === "islamic-questions" && adminRole !== "moderator" && <IslamicQuestionsManager />}
        {view === "home-events" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Home Event Slider Manager'
              src='/home-events'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "daily-featured-content" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Daily Ayah and Hadith Manager'
              src='/daily-featured-content'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "supporting-foundations" && adminRole === "super_admin" && <SupportingFoundationsManager />}
        {view === "overview" && <PermissionAwareOverview onNavigate={setView} />}
        {view === "duas" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Duas Content Manager'
              src='/duas'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "daily-prayer" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Daily Prayer Content Manager'
              src='/daily-prayer'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "prayer-time-adjustments" && adminRole === "super_admin" && (
          <PrayerTimingSettings api={api} />
        )}
        {view === "about-content" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='About Page Content Manager'
              src='/about-content'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "privacy-content" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Privacy Policy Content Manager'
              src='/privacy-content'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "terms-content" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Terms & Conditions Content Manager'
              src='/terms-content'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "help-content" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Help Center Content Manager'
              src='/help-content'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "notifications" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Push Notifications Manager'
              src='/notifications'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "newsletter" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Newsletter Subscribers'
              src='/newsletter?embedded=1'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "masala" && <MasalaAdmin inline />}
        {view === "volunteer-applications" && <VolunteerApplications />}
        {view === "team-profiles" && adminRole === "super_admin" && <TeamProfileManager api={api} token={token} />}
        {view === "blogs" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Blogs & Articles Manager'
              src='/blogs?embedded=1'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "amol" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Amol Content Manager'
              src='/amol'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "premium-packages" && (
          <section
            style={{
              height: "calc(100vh - 125px)",
              overflow: "hidden",
              borderRadius: 18,
              background: "#fff",
              boxShadow: "0 8px 28px rgba(20,60,43,.08)",
            }}
          >
            <iframe
              title='Premium Package Manager'
              src='/premium-packages'
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </section>
        )}
        {view === "premium" && (
          <section className='usersPanel grantPremiumPanel'>
            <div className='usersHead'>
              <div>
                <h2>Grant Premium</h2>
                <p>Manage complimentary Premium access for registered users.</p>
              </div>
              <label className='userSearchField'>
                <span>Find a user</span>
                <input
                  aria-label='Search users for Premium'
                  placeholder='Search name or email'
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </label>
            </div>
            <div className='userOverview'>
              <div>
                <small>REGISTERED USERS</small>
                <b>{members.length}</b>
                <span>Available accounts</span>
              </div>
              <div>
                <small>PREMIUM USERS</small>
                <b>{members.filter((u) => u.premiumActive).length}</b>
                <span>Active complimentary access</span>
              </div>
              <div>
                <small>FREE USERS</small>
                <b>{members.filter((u) => !u.premiumActive).length}</b>
                <span>Can receive Premium</span>
              </div>
            </div>
            {message && (
              <p
                className={
                  message.toLowerCase().includes("unable") ? "error" : "success"
                }
              >
                {message}
              </p>
            )}
            <div className="premiumListHeader">
              <h3>Users <small>{premiumMembers.length}</small></h3>
              <label>Access status
                <select value={premiumFilter} onChange={event => setPremiumFilter(event.target.value)}>
                  <option value="all">All users</option>
                  <option value="premium">Premium</option>
                  <option value="free">Free</option>
                </select>
              </label>
            </div>
            <div className='premiumMemberGrid'>
              {premiumMembers.map((u) => (
                  <article key={u.id} className={`premiumMemberCard ${u.premiumActive ? 'isPremium' : ''}`}>
                    <div className='premiumMemberIdentity'>
                      <span className='avatar'>
                        {(u.name || u.email || "?").charAt(0).toUpperCase()}
                      </span>
                      <div className='premiumMemberText'>
                        <b style={{ display: "block", fontSize: 15 }}>
                          {u.name || "No name"}
                        </b>
                        <small
                          style={{
                            display: "block",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {u.email}
                        </small>
                      </div>
                      <span
                        className={
                          u.premiumActive ? "statusActive" : "statusGuest"
                        }
                      >
                        {u.premiumActive ? "Premium" : "Free"}
                      </span>
                    </div>
                    <div className="premiumMemberExpiry">{u.premiumActive && (
                      <p>
                        Valid until:{" "}
                        <b>
                          {u.premiumUntil
                            ? new Date(u.premiumUntil).getFullYear() >= 2099
                              ? "Lifetime"
                              : new Date(u.premiumUntil).toLocaleDateString()
                            : "Active"}
                        </b>
                      </p>
                    )}</div>
                    <button
                      type='button'
                      className={u.premiumActive ? "unbanButton" : ""}
                      disabled={userAction === u.id}
                      onClick={() => void updateComplimentaryPremium(u)}

                    >
                      {userAction === u.id
                        ? "Working..."
                        : u.premiumActive
                          ? "Revoke Premium"
                          : "Grant Premium"}
                    </button>
                  </article>
                ))}
            </div>
            {!premiumMembers.length && (
              <p className='empty'>{members.length ? "No users match your filters." : "No registered users yet."}</p>
            )}
          </section>
        )}
        {view === "overview" && canOverview && (
          <div className='overviewSecondaryAnalytics mt-8 pt-6 border-t border-gray-200/80'>
            {/* 1. 4 KPI STATS CARDS (Microsoft Clarity Grid) */}
            <div className='flex items-center justify-between mb-3.5'>
              <div>
                <span className='text-[10px] font-black tracking-wider text-emerald-800 uppercase'>Platform Reach &amp; Activity</span>
                <h3 className='text-lg font-extrabold text-gray-900'>App Installations &amp; User Engagement</h3>
              </div>
              <span className='text-xs font-semibold text-gray-500 hidden sm:inline-block'>Real-time aggregated telemetry</span>
            </div>

            <section className='clarityKpiGrid mb-5' id='overview'>
              {/* Card 1: Total Users */}
              <div className='clarityKpiCard group'>
                <div className='clarityKpiHead'>
                  <div className='clarityKpiLabel'>
                    <span className='p-1 rounded-lg bg-indigo-50 text-indigo-600 mr-1.5 text-xs'>👥</span>
                    <span>Total users</span>
                  </div>
                  <span className='text-xs font-bold text-gray-400 group-hover:text-indigo-600 transition'>↗</span>
                </div>
                <div className='clarityKpiValue text-indigo-950'>{stats.users.toLocaleString()}</div>
                <div className='clarityKpiSub'>All registered users</div>
              </div>

              {/* Card 2: Joined Today */}
              <div className='clarityKpiCard group'>
                <div className='clarityKpiHead'>
                  <div className='clarityKpiLabel'>
                    <span className='p-1 rounded-lg bg-emerald-50 text-emerald-600 mr-1.5 text-xs'>✨</span>
                    <span>Joined today</span>
                  </div>
                  <span className='text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800'>+Today</span>
                </div>
                <div className='clarityKpiValue text-emerald-950'>{stats.joinedToday.toLocaleString()}</div>
                <div className='clarityKpiSub'>New registrations today</div>
              </div>

              {/* Card 3: Total Installs */}
              <div className='clarityKpiCard group'>
                <div className='clarityKpiHead'>
                  <div className='clarityKpiLabel'>
                    <span className='p-1 rounded-lg bg-sky-50 text-sky-600 mr-1.5 text-xs'>📲</span>
                    <span>Total installs</span>
                  </div>
                  <span className='text-xs font-bold text-gray-400 group-hover:text-sky-600 transition'>↗</span>
                </div>
                <div className='clarityKpiValue text-sky-950'>{analytics.totals.installs.toLocaleString()}</div>
                <div className='clarityKpiSub'>Unique app installations</div>
              </div>

              {/* Card 4: App Opens */}
              <div className='clarityKpiCard group'>
                <div className='clarityKpiHead'>
                  <div className='clarityKpiLabel'>
                    <span className='p-1 rounded-lg bg-purple-50 text-purple-600 mr-1.5 text-xs'>⚡</span>
                    <span>App opens</span>
                  </div>
                  <span className='livePulseDot' />
                </div>
                <div className='clarityKpiValue text-purple-950'>{analytics.totals.opens.toLocaleString()}</div>
                <div className='clarityKpiSub'>Recorded app activity</div>
              </div>
            </section>

            {/* 2. DATE RANGE FILTER TOOLBAR */}
            <form
              className='clarityToolbar mb-5'
              onSubmit={(e) => {
                e.preventDefault();
                void loadAnalyticsRange();
              }}
            >
              <div className='flex items-center gap-2'>
                <span className='text-xs font-bold text-gray-800 flex items-center gap-1.5'>
                  <span>📅</span>
                  <span>Analytics date range:</span>
                </span>
                <span className='text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200'>
                  {analytics.range
                    ? `${analytics.range.days} days selected`
                    : "Choose any period"}
                </span>
              </div>

              <div className='clarityFilterControls'>
                <div className='flex items-center gap-2 flex-wrap'>
                  <label className='flex items-center gap-1 text-[11px] font-semibold text-gray-600'>
                    <span>From</span>
                    <input
                      type='date'
                      className='h-8 px-2.5 rounded-lg border border-gray-300 text-xs bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20'
                      value={analyticsFrom}
                      max={analyticsTo}
                      onChange={(e) => setAnalyticsFrom(e.target.value)}
                      required
                    />
                  </label>
                  <label className='flex items-center gap-1 text-[11px] font-semibold text-gray-600'>
                    <span>To</span>
                    <input
                      type='date'
                      className='h-8 px-2.5 rounded-lg border border-gray-300 text-xs bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20'
                      value={analyticsTo}
                      min={analyticsFrom}
                      max={dateValue()}
                      onChange={(e) => setAnalyticsTo(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <div className='clarityDatePills'>
                  <button type='button' onClick={() => analyticsPreset(7)}>
                    7D
                  </button>
                  <button type='button' onClick={() => analyticsPreset(30)}>
                    30D
                  </button>
                  <button type='button' onClick={() => analyticsPreset(90)}>
                    90D
                  </button>
                  <button
                    type='button'
                    onClick={() => void loadAnalyticsRange("", "", true)}
                  >
                    All Time
                  </button>
                </div>

                <button
                  type='submit'
                  className='inline-flex items-center gap-1.5 px-4 h-8 rounded-lg bg-[#06513f] text-white text-xs font-bold hover:bg-emerald-800 shadow-sm transition'
                  disabled={analyticsLoading}
                >
                  {analyticsLoading ? (
                    <>
                      <span className='animate-spin text-xs'>⏳</span>
                      <span>Loading...</span>
                    </>
                  ) : (
                    <span>Apply Filter</span>
                  )}
                </button>
              </div>
            </form>

            {/* 3. 4 ANALYTICS CHART CARDS (Microsoft Clarity Style) */}
            <section className='grid grid-cols-1 lg:grid-cols-2 gap-5'>
              {/* Card 1: Acquisition */}
              <article className='clarityCard'>
                <div className='clarityCardHeaderSimple'>
                  <div className='clarityCardTitleGroup'>
                    <span className='clarityCardGrip'>:::</span>
                    <div>
                      <span className='block text-[10px] font-black tracking-wider text-emerald-800 uppercase'>ACQUISITION</span>
                      <b className='text-sm text-gray-900'>New installs &amp; joined users</b>
                    </div>
                  </div>
                  <div className='clarityCardHeaderActions'>
                    <div className='flex items-center gap-3 text-xs font-semibold text-gray-600'>
                      <span className='flex items-center gap-1.5'>
                        <span className='w-2.5 h-2.5 rounded-full bg-[#059669]' />
                        <span>Installs</span>
                      </span>
                      <span className='flex items-center gap-1.5'>
                        <span className='w-2.5 h-2.5 rounded-full bg-[#6366f1]' />
                        <span>Joined</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div className='clarityCardBody'>
                  <AnalyticsBars
                    data={analytics.daily}
                    first='installs'
                    second='joins'
                    firstColor='#059669'
                    secondColor='#6366f1'
                  />
                </div>
              </article>

              {/* Card 2: Engagement */}
              <article className='clarityCard'>
                <div className='clarityCardHeaderSimple'>
                  <div className='clarityCardTitleGroup'>
                    <span className='clarityCardGrip'>:::</span>
                    <div>
                      <span className='block text-[10px] font-black tracking-wider text-sky-800 uppercase'>ENGAGEMENT</span>
                      <b className='text-sm text-gray-900'>App opens &amp; signed-in activity</b>
                    </div>
                  </div>
                  <div className='clarityCardHeaderActions'>
                    <div className='flex items-center gap-3 text-xs font-semibold text-gray-600'>
                      <span className='flex items-center gap-1.5'>
                        <span className='w-2.5 h-2.5 rounded-full bg-[#0284c7]' />
                        <span>Opens</span>
                      </span>
                      <span className='flex items-center gap-1.5'>
                        <span className='w-2.5 h-2.5 rounded-full bg-[#8b5cf6]' />
                        <span>Active users</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div className='clarityCardBody'>
                  <AnalyticsBars
                    data={analytics.daily}
                    first='opens'
                    second='activeUsers'
                    firstColor='#0284c7'
                    secondColor='#8b5cf6'
                  />
                </div>
              </article>

              {/* Card 3: Monetization */}
              <article className='clarityCard'>
                <div className='clarityCardHeaderSimple'>
                  <div className='clarityCardTitleGroup'>
                    <span className='clarityCardGrip'>:::</span>
                    <div>
                      <span className='block text-[10px] font-black tracking-wider text-amber-800 uppercase'>MONETIZATION</span>
                      <b className='text-sm text-gray-900'>Ad plays &amp; clicks</b>
                    </div>
                  </div>
                  <div className='clarityCardHeaderActions'>
                    <div className='flex items-center gap-3 text-xs font-semibold text-gray-600'>
                      <span className='flex items-center gap-1.5'>
                        <span className='w-2.5 h-2.5 rounded-full bg-[#d97706]' />
                        <span>Impressions</span>
                      </span>
                      <span className='flex items-center gap-1.5'>
                        <span className='w-2.5 h-2.5 rounded-full bg-[#f43f5e]' />
                        <span>Clicks</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div className='clarityCardBody'>
                  <AnalyticsBars
                    data={analytics.daily}
                    first='adImpressions'
                    second='adClicks'
                    firstColor='#d97706'
                    secondColor='#f43f5e'
                  />
                </div>
              </article>

              {/* Card 4: Real-time Totals */}
              <article className='clarityCard'>
                <div className='clarityCardHeaderSimple'>
                  <div className='clarityCardTitleGroup'>
                    <span className='clarityCardGrip'>:::</span>
                    <div>
                      <span className='block text-[10px] font-black tracking-wider text-indigo-800 uppercase'>REAL-TIME TOTALS</span>
                      <b className='text-sm text-gray-900'>Activity overview</b>
                    </div>
                  </div>
                  <div className='clarityCardHeaderActions'>
                    <span className='text-[11px] font-semibold text-gray-400'>Lifetime Telemetry</span>
                  </div>
                </div>

                <div className='clarityCardBody'>
                  <div className='grid grid-cols-2 gap-3 mb-4'>
                    <div className='p-3.5 rounded-xl bg-sky-50/70 border border-sky-100 hover:bg-sky-50 transition'>
                      <div className='flex items-center justify-between mb-1'>
                        <small className='text-[11px] font-bold text-sky-800'>Total installs</small>
                        <span className='text-xs'>📲</span>
                      </div>
                      <strong className='text-2xl font-black text-sky-950'>{analytics.totals.installs.toLocaleString()}</strong>
                    </div>

                    <div className='p-3.5 rounded-xl bg-purple-50/70 border border-purple-100 hover:bg-purple-50 transition'>
                      <div className='flex items-center justify-between mb-1'>
                        <small className='text-[11px] font-bold text-purple-800'>App opens</small>
                        <span className='text-xs'>⚡</span>
                      </div>
                      <strong className='text-2xl font-black text-purple-950'>{analytics.totals.opens.toLocaleString()}</strong>
                    </div>

                    <div className='p-3.5 rounded-xl bg-amber-50/70 border border-amber-100 hover:bg-amber-50 transition'>
                      <div className='flex items-center justify-between mb-1'>
                        <small className='text-[11px] font-bold text-amber-800'>Ads played</small>
                        <span className='text-xs'>🎬</span>
                      </div>
                      <strong className='text-2xl font-black text-amber-950'>{analytics.totals.adImpressions.toLocaleString()}</strong>
                    </div>

                    <div className='p-3.5 rounded-xl bg-rose-50/70 border border-rose-100 hover:bg-rose-50 transition'>
                      <div className='flex items-center justify-between mb-1'>
                        <small className='text-[11px] font-bold text-rose-800'>Ad clicks</small>
                        <span className='text-xs'>🎯</span>
                      </div>
                      <strong className='text-2xl font-black text-rose-950'>{analytics.totals.adClicks.toLocaleString()}</strong>
                    </div>
                  </div>

                  {/* Ad Click-through rate */}
                  <div className='p-3.5 rounded-xl bg-gray-50 border border-gray-200/80'>
                    <div className='flex items-center justify-between mb-1.5'>
                      <span className='text-xs font-bold text-gray-700'>Ad click-through rate (CTR)</span>
                      <b className='text-sm font-black text-emerald-800'>
                        {analytics.totals.adImpressions
                          ? (
                              (analytics.totals.adClicks /
                                analytics.totals.adImpressions) *
                              100
                            ).toFixed(1)
                          : "0.0"}
                        %
                      </b>
                    </div>
                    <div className='h-2 bg-gray-200 rounded-full overflow-hidden'>
                      <div
                        className='h-full bg-emerald-600 rounded-full transition-all duration-500'
                        style={{
                          width: `${Math.min(
                            100,
                            analytics.totals.adImpressions
                              ? (analytics.totals.adClicks /
                                  analytics.totals.adImpressions) *
                                  100
                              : 0,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </article>
            </section>
          </div>
        )}
        {view === "ads" && (
          <section className='usersPanel adHistoryPanel'>
            <div className='usersHead'>
              <div>
                <h2>Ad History</h2>
                <p>
                  Every recorded ad impression and click, with user and device
                  attribution
                </p>
              </div>
            </div>
            <form
              className='adHistoryFilters'
              onSubmit={(e) => {
                e.preventDefault();
                void loadAdHistory();
              }}
            >
              <label>
                From
                <input
                  type='date'
                  value={adFrom}
                  max={adTo}
                  onChange={(e) => setAdFrom(e.target.value)}
                />
              </label>
              <label>
                To
                <input
                  type='date'
                  value={adTo}
                  min={adFrom}
                  max={dateValue()}
                  onChange={(e) => setAdTo(e.target.value)}
                />
              </label>
              <label>
                Event
                <select
                  value={adType}
                  onChange={(e) => setAdType(e.target.value)}
                >
                  <option value=''>All ads</option>
                  <option value='ad_impression'>Impressions</option>
                  <option value='ad_click'>Clicks</option>
                </select>
              </label>
              <label className='adSearch'>
                Search
                <input
                  placeholder='User, email, device or placement'
                  value={adSearch}
                  onChange={(e) => setAdSearch(e.target.value)}
                />
              </label>
              <button disabled={adLoading}>
                {adLoading ? "Loading..." : "Apply"}
              </button>
            </form>
            <div className='adSummary'>
              <div>
                <strong>{adHistory.summary.impressions}</strong>
                <span>Ads shown</span>
              </div>
              <div>
                <strong>{adHistory.summary.clicks}</strong>
                <span>Ads clicked</span>
              </div>
              <div>
                <strong>{adHistory.pagination.total}</strong>
                <span>Filtered events</span>
              </div>
              <div>
                <strong>
                  {adHistory.summary.impressions
                    ? (
                        (adHistory.summary.clicks /
                          adHistory.summary.impressions) *
                        100
                      ).toFixed(1)
                    : "0.0"}
                  %
                </strong>
                <span>Click rate</span>
              </div>
            </div>
            <div className='dailyAdActivity'>
              <div className='dailyAdHeader'>
                <span className='dailyAdIcon'>↗</span>
                <div>
                  <small>USER ENGAGEMENT</small>
                  <h3>Daily ad activity</h3>
                  <p>Views and clicks for every user and anonymous device</p>
                </div>
                <span className='dailyAdPeriod'>Daily breakdown</span>
              </div>
              <div className='tableWrap dailyAdTable'>
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>User</th>
                      <th>Device ID</th>
                      <th>Country</th>
                      <th>Ads shown</th>
                      <th>Clicks</th>
                      <th>Click rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adDaily
                      .filter((row) =>
                        `${row.user?.name || ""} ${row.user?.email || ""} ${row.deviceId}`
                          .toLowerCase()
                          .includes(adSearch.toLowerCase()),
                      )
                      .map((row) => (
                        <tr key={`${row.date}-${row.user?.id || row.deviceId}`}>
                          <td>
                            <b>{row.date}</b>
                          </td>
                          <td>
                            {row.user ? (
                              <div className='deviceUser'>
                                <b>{row.user.name || "No name"}</b>
                                <small>{row.user.email}</small>
                              </div>
                            ) : (
                              <span className='muted'>Anonymous user</span>
                            )}
                          </td>
                          <td>
                            <code className='deviceId fullDeviceId'>
                              {row.deviceId}
                            </code>
                          </td>
                          <td>{countryLabel(row.countryCode)}</td>
                          <td>
                            <b className='openCount'>{row.impressions}</b>
                          </td>
                          <td>
                            <b>{row.clicks}</b>
                          </td>
                          <td>
                            {row.impressions
                              ? ((row.clicks / row.impressions) * 100).toFixed(
                                  1,
                                )
                              : "0.0"}
                            %
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {adDaily.length === 0 && (
                  <p className='empty'>No daily ad activity found.</p>
                )}
              </div>
            </div>
            <div className='eventHistoryHead'>
              <div>
                <small>EVENT STREAM</small>
                <h3>Detailed ad history</h3>
              </div>
              <span>Latest recorded activity</span>
            </div>
            <div className='tableWrap'>
              <table>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>User</th>
                    <th>Device ID</th>
                    <th>Country</th>
                    <th>Placement</th>
                    <th>Ad format</th>
                    <th>Date & time</th>
                  </tr>
                </thead>
                <tbody>
                  {adHistory.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span
                          className={
                            item.type === "ad_click" ? "adClicked" : "adShown"
                          }
                        >
                          {item.type === "ad_click" ? "Clicked" : "Shown"}
                        </span>
                      </td>
                      <td>
                        {item.user ? (
                          <div className='deviceUser'>
                            <b>{item.user.name || "No name"}</b>
                            <small>{item.user.email}</small>
                          </div>
                        ) : (
                          <span className='muted'>Anonymous user</span>
                        )}
                      </td>
                      <td>
                        <code className='deviceId fullDeviceId'>
                          {item.deviceId}
                        </code>
                      </td>
                      <td>{countryLabel(item.countryCode)}</td>
                      <td>
                        <b>{item.placement}</b>
                        {item.adUnitId && (
                          <small className='rowDetail'>{item.adUnitId}</small>
                        )}
                      </td>
                      <td>{item.adFormat || "—"}</td>
                      <td>
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleString()
                          : "Unknown"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {adHistory.items.length === 0 && (
                <p className='empty'>No ad events found for this filter.</p>
              )}
            </div>
            {adHistory.pagination.pages > 1 && (
              <div className='pagination'>
                <button
                  disabled={adHistory.pagination.page <= 1 || adLoading}
                  onClick={() =>
                    void loadAdHistory(adHistory.pagination.page - 1)
                  }
                >
                  Previous
                </button>
                <span>
                  Page {adHistory.pagination.page} of{" "}
                  {adHistory.pagination.pages}
                </span>
                <button
                  disabled={
                    adHistory.pagination.page >= adHistory.pagination.pages ||
                    adLoading
                  }
                  onClick={() =>
                    void loadAdHistory(adHistory.pagination.page + 1)
                  }
                >
                  Next
                </button>
              </div>
            )}
          </section>
        )}
        {view === "users" && (
          <section className='usersPanel' id='users'>
            <div className='usersHead'>
              <div>
                <h2>Users</h2>
                <p>
                  Registered users with app open count and exact activity times
                </p>
              </div>
              <div className='userFilterControls'>
                <label>
                  <span>Country</span>
                  <select
                    aria-label='Filter users by country'
                    value={countryFilter}
                    onChange={(e) => setCountryFilter(e.target.value)}
                    disabled={!countryStats.length}
                  >
                    <option value=''>All detected countries</option>
                    {countryStats.map((row) => (
                      <option key={row.countryCode} value={row.countryCode}>
                        {countryLabel(row.countryCode)} — {row.count}
                      </option>
                    ))}
                  </select>
                </label>
                <label className='userSearchField'>
                  <span>Find a user</span>
                  <input
                    aria-label='Search users'
                    placeholder='Name, email or country'
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </label>
                {(countryFilter || userSearch) && (
                  <button
                    type='button'
                    className='clearUserFilters'
                    onClick={() => {
                      setCountryFilter("");
                      setUserSearch("");
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
            <div className='userOverview'>
              <div>
                <small>REGISTERED USERS</small>
                <b>{members.length}</b>
                <span>Loaded accounts</span>
              </div>
              <div>
                <small>DETECTED COUNTRIES</small>
                <b>{countryStats.length}</b>
                <span>Country locations found</span>
              </div>
              <div>
                <small>CURRENT VIEW</small>
                <b>
                  {countryFilter
                    ? countryStats.find(
                        (row) => row.countryCode === countryFilter,
                      )?.count || 0
                    : members.length}
                </b>
                <span>
                  {countryFilter ? countryLabel(countryFilter) : "All users"}
                </span>
              </div>
            </div>
            {countryStats.length ? (
              <div className='countrySummary'>
                {countryStats.map((row) => (
                  <button
                    type='button'
                    key={row.countryCode}
                    className={
                      countryFilter === row.countryCode ? "active" : ""
                    }
                    onClick={() =>
                      setCountryFilter(
                        countryFilter === row.countryCode
                          ? ""
                          : row.countryCode,
                      )
                    }
                  >
                    <span>{countryLabel(row.countryCode)}</span>
                    <b>{row.count}</b>
                    <small>{row.count === 1 ? "user" : "users"}</small>
                  </button>
                ))}
              </div>
            ) : (
              <div className='countryEmpty'>
                <span>◎</span>
                <div>
                  <b>No country data yet</b>
                  <p>
                    Country will appear automatically after users open the
                    updated app.
                  </p>
                </div>
              </div>
            )}
            <div className='tableWrap'>
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Sign-in method</th>
                    <th>Status</th>
                    <th>Premium</th>
                    <th>Device ID</th>
                    <th>Country</th>
                    <th>Joined</th>
                    <th>App opens</th>
                    <th>First open</th>
                    <th>Last open / history</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members
                    .filter(
                      (u) =>
                        (!countryFilter || u.countryCode === countryFilter) &&
                        `${u.name} ${u.email} ${countryLabel(u.countryCode)} ${u.city || ""} ${u.region || ""}`
                          .toLowerCase()
                          .includes(userSearch.toLowerCase()),
                    )
                    .map((u) => (
                      <tr key={u.id}>
                        <td>
                          <span className='avatar'>
                            {(u.name || u.email || "?").charAt(0).toUpperCase()}
                          </span>
                          <b>{u.name || "No name"}</b>
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className='method'>{u.authProvider}</span>
                        </td>
                        <td>
                          <span
                            className={
                              u.banned ? "statusBanned" : "statusActive"
                            }
                          >
                            {u.banned ? "Banned" : "Active"}
                          </span>
                        </td>
                        <td>
                          <div className='deviceUser'>
                            {u.premiumActive ? (
                              <>
                                <span className='statusActive'>Premium</span>
                                <small>
                                  {u.premiumUntil
                                    ? new Date(u.premiumUntil).getFullYear() >=
                                      2099
                                      ? "Lifetime"
                                      : "Until " +
                                        new Date(
                                          u.premiumUntil,
                                        ).toLocaleDateString()
                                    : "Active"}
                                </small>
                              </>
                            ) : (
                              <span className='statusGuest'>Free account</span>
                            )}
                            <button
                              type='button'
                              className={u.premiumActive ? "unbanButton" : ""}
                              disabled={userAction === u.id}
                              onClick={() => void updateComplimentaryPremium(u)}
                            >
                              {userAction === u.id
                                ? "Working..."
                                : u.premiumActive
                                  ? "Revoke Premium"
                                  : "Grant Premium"}
                            </button>
                          </div>
                        </td>
                        <td>
                          <code className='deviceId'>
                            {u.deviceId || "Not captured yet"}
                          </code>
                        </td>
                        <td>
                          <span
                            className={
                              u.countryCode
                                ? "countryBadge"
                                : "countryBadge unknown"
                            }
                          >
                            {countryLabel(u.countryCode)}
                          </span>
                          {(u.city || u.region) && (
                            <small className='rowDetail'>
                              {[u.city, u.region].filter(Boolean).join(", ")}
                            </small>
                          )}
                          {u.latitude != null && u.longitude != null && (
                            <small className='rowDetail'>
                              {Number(u.latitude).toFixed(4)},{" "}
                              {Number(u.longitude).toFixed(4)}
                            </small>
                          )}
                          {u.lastLocationAt && (
                            <small className='rowDetail'>
                              Updated{" "}
                              {new Date(u.lastLocationAt).toLocaleString()}
                            </small>
                          )}
                        </td>
                        <td>
                          {u.createdAt
                            ? new Date(u.createdAt).toLocaleDateString()
                            : "Unknown"}
                        </td>
                        <td>
                          <b className='openCount'>{u.appOpenCount || 0}</b>
                        </td>
                        <td>
                          {u.firstOpenedAt
                            ? new Date(u.firstOpenedAt).toLocaleString()
                            : "No opens yet"}
                        </td>
                        <td>
                          {u.lastOpenedAt
                            ? new Date(u.lastOpenedAt).toLocaleString()
                            : "No opens yet"}
                          {u.recentOpenTimes && u.recentOpenTimes.length > 0 && (
                            <details className='openHistory'>
                              <summary>
                                Recent {u.recentOpenTimes.length} opens
                              </summary>
                              {u.recentOpenTimes.map(
                                (time: string, index: number) => (
                                  <small key={time + index}>
                                    {new Date(time).toLocaleString()}
                                  </small>
                                ),
                              )}
                            </details>
                          )}
                        </td>
                        <td>
                          <div className='userActions'>
                            <button
                              type='button'
                              className={u.premiumActive ? "unbanButton" : ""}
                              disabled={userAction === u.id}
                              onClick={() => void updateComplimentaryPremium(u)}
                            >
                              {userAction === u.id
                                ? "Working..."
                                : u.premiumActive
                                  ? "Revoke Premium"
                                  : "Grant Premium"}
                            </button>
                            <button
                              type='button'
                              className={u.banned ? "unbanButton" : "banButton"}
                              disabled={userAction === u.id}
                              onClick={() => void banUser(u)}
                            >
                              {userAction === u.id
                                ? "Working..."
                                : u.banned
                                  ? "Unban"
                                  : "Ban"}
                            </button>
                            <button
                              type='button'
                              className='deleteButton'
                              disabled={userAction === u.id}
                              onClick={() => void deleteUser(u)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {members.length === 0 && (
                <p className='empty'>No registered users yet.</p>
              )}
            </div>
          </section>
        )}
        {view === "devices" && (
          <section className='usersPanel' id='devices'>
            {/* 1. Hero Header Banner */}
            <div className='devicesHeroBanner'>
              <div className='devicesHeroInfo'>
                <div className='devicesHeroIcon'>
                  <svg
                    width='24'
                    height='24'
                    viewBox='0 0 24 24'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='2'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                  >
                    <rect width='14' height='20' x='5' y='2' rx='2' ry='2' />
                    <path d='M12 18h.01' />
                  </svg>
                </div>
                <div>
                  <h2>Device IDs & Installation Registry</h2>
                  <p>
                    Comprehensive analytics of all active app & web
                    installations worldwide
                  </p>
                </div>
              </div>

              <div className='devicesFilterToolbar'>
                <div className='devicesFilterItem'>
                  <label htmlFor='countryFilterSelect'>Filter by Country</label>
                  <select
                    id='countryFilterSelect'
                    aria-label='Filter devices by country'
                    value={deviceCountryFilter}
                    onChange={(e) => setDeviceCountryFilter(e.target.value)}
                    disabled={!countryBreakdown(devices).length}
                  >
                    <option value=''>
                      All detected countries ({countryBreakdown(devices).length}
                      )
                    </option>
                    {countryBreakdown(devices).map((row) => {
                      const info = getCountryInfo(row.countryCode);
                      return (
                        <option key={row.countryCode} value={row.countryCode}>
                          {info.name} ({info.code}) — {row.count}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className='devicesFilterItem search'>
                  <label htmlFor='deviceSearchInput'>Search Registry</label>
                  <div className='devicesSearchWrap'>
                    <svg
                      className='searchIcon'
                      width='15'
                      height='15'
                      viewBox='0 0 24 24'
                      fill='none'
                      stroke='currentColor'
                      strokeWidth='2'
                    >
                      <circle cx='11' cy='11' r='8' />
                      <path d='m21 21-4.3-4.3' />
                    </svg>
                    <input
                      id='deviceSearchInput'
                      aria-label='Search devices'
                      placeholder='Device ID, user, city, country...'
                      value={deviceSearch}
                      onChange={(e) => setDeviceSearch(e.target.value)}
                    />
                    {deviceSearch && (
                      <button
                        type='button'
                        onClick={() => setDeviceSearch("")}
                        className='clearSearchBtn'
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {(deviceCountryFilter || deviceSearch) && (
                  <button
                    type='button'
                    className='devicesResetBtn'
                    onClick={() => {
                      setDeviceCountryFilter("");
                      setDeviceSearch("");
                    }}
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            {/* 2. Unified 8 KPI Metrics Cards Grid */}
            <div className='devicesKpiGrid'>
              {/* 1. Total Installations */}
              <div className='devicesKpiCard emerald'>
                <div className='kpiTop'>
                  <small>TOTAL INSTALLATIONS</small>
                  <span className='kpiIcon'>📱</span>
                </div>
                <b className='kpiValue'>{devices.length}</b>
                <span className='kpiDesc'>Registered app & web devices</span>
              </div>

              {/* 2. Detected Countries */}
              <div className='devicesKpiCard indigo'>
                <div className='kpiTop'>
                  <small>DETECTED COUNTRIES</small>
                  <span className='kpiIcon'>🌐</span>
                </div>
                <b className='kpiValue'>{countryBreakdown(devices).length}</b>
                <span className='kpiDesc'>Global installation locations</span>
              </div>

              {/* 3. Current Filter View */}
              <div className='devicesKpiCard teal'>
                <div className='kpiTop'>
                  <small>CURRENT VIEW</small>
                  <span className='kpiIcon'>🎯</span>
                </div>
                <b className='kpiValue'>
                  {deviceCountryFilter
                    ? countryBreakdown(devices).find(
                        (row) => row.countryCode === deviceCountryFilter,
                      )?.count || 0
                    : devices.length}
                </b>
                <span className='kpiDesc'>
                  {deviceCountryFilter
                    ? getCountryInfo(deviceCountryFilter).name
                    : "All devices across world"}
                </span>
              </div>

              {/* 4. Web Visits */}
              <div className='devicesKpiCard blue'>
                <div className='kpiTop'>
                  <small>WEB VISITS</small>
                  <span className='kpiIcon'>↗</span>
                </div>
                <b className='kpiValue'>
                  {devices
                    .filter(
                      (d) =>
                        (!deviceCountryFilter ||
                          d.countryCode === deviceCountryFilter) &&
                        String(d.platform || "").toLowerCase() === "web",
                    )
                    .reduce((total, d) => total + Number(d.openCount || 0), 0)}
                </b>
                <span className='kpiDesc'>Recorded website sessions</span>
              </div>

              {/* 5. Web Visitors */}
              <div className='devicesKpiCard cyan'>
                <div className='kpiTop'>
                  <small>WEB VISITORS</small>
                  <span className='kpiIcon'>👥</span>
                </div>
                <b className='kpiValue'>
                  {
                    devices.filter(
                      (d) =>
                        (!deviceCountryFilter ||
                          d.countryCode === deviceCountryFilter) &&
                        String(d.platform || "").toLowerCase() === "web",
                    ).length
                  }
                </b>
                <span className='kpiDesc'>Unique website devices</span>
              </div>

              {/* 6. App Installs */}
              <div className='devicesKpiCard green'>
                <div className='kpiTop'>
                  <small>APP INSTALLS</small>
                  <span className='kpiIcon'>⬇</span>
                </div>
                <b className='kpiValue'>
                  {
                    devices.filter(
                      (d) =>
                        (!deviceCountryFilter ||
                          d.countryCode === deviceCountryFilter) &&
                        String(d.platform || "").toLowerCase() !== "web",
                    ).length
                  }
                </b>
                <span className='kpiDesc'>Registered app installations</span>
              </div>

              {/* 7. App Visitors */}
              <div className='devicesKpiCard amber'>
                <div className='kpiTop'>
                  <small>APP VISITORS</small>
                  <span className='kpiIcon'>⭐</span>
                </div>
                <b className='kpiValue'>
                  {
                    devices.filter(
                      (d) =>
                        (!deviceCountryFilter ||
                          d.countryCode === deviceCountryFilter) &&
                        String(d.platform || "").toLowerCase() !== "web" &&
                        Number(d.openCount || 0) > 0,
                    ).length
                  }
                </b>
                <span className='kpiDesc'>Unique active app devices</span>
              </div>

              {/* 8. App Visits */}
              <div className='devicesKpiCard purple'>
                <div className='kpiTop'>
                  <small>APP VISITS</small>
                  <span className='kpiIcon'>🔄</span>
                </div>
                <b className='kpiValue'>
                  {devices
                    .filter(
                      (d) =>
                        (!deviceCountryFilter ||
                          d.countryCode === deviceCountryFilter) &&
                        String(d.platform || "").toLowerCase() !== "web",
                    )
                    .reduce((total, d) => total + Number(d.openCount || 0), 0)}
                </b>
                <span className='kpiDesc'>Recorded app opens</span>
              </div>
            </div>

            {/* 3. Geographical Distribution */}
            <div className='deviceSectionHead'>
              <div>
                <small>INSTALLATION LOCATIONS</small>
                <h3>Devices by Country</h3>
                <p>
                  Select any country card to filter the device registry below.
                </p>
              </div>
              <div className='sectionHeadBadges'>
                <span className='countBadge'>
                  {countryBreakdown(devices).length} countries
                </span>
                {deviceCountryFilter && (
                  <button
                    type='button'
                    onClick={() => setDeviceCountryFilter("")}
                    className='clearFilterBtn'
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>

            {countryBreakdown(devices).length ? (
              <div className='countrySummaryGrid'>
                {countryBreakdown(devices).map((row) => {
                  const info = getCountryInfo(row.countryCode);
                  const total = devices.length;
                  const percent = total > 0 ? (row.count / total) * 100 : 0;
                  const isActive = deviceCountryFilter === row.countryCode;

                  return (
                    <button
                      type='button'
                      key={row.countryCode}
                      className={`countryCard ${isActive ? "active" : ""}`}
                      onClick={() =>
                        setDeviceCountryFilter(
                          deviceCountryFilter === row.countryCode
                            ? ""
                            : row.countryCode,
                        )
                      }
                    >
                      <div className='countryCardTop'>
                        <div className='countryCardBadgeGroup'>
                          <span className='countryIsoPill'>{info.code}</span>
                          <span className='countryNameTitle'>{info.name}</span>
                        </div>
                        <b className='countryCardCount'>{row.count}</b>
                      </div>
                      <div className='countryProgressTrack'>
                        <div
                          className='countryProgressFill'
                          style={{ width: `${Math.max(percent, 2)}%` }}
                        />
                      </div>
                      <div className='countryCardBottom'>
                        <span>{percent.toFixed(1)}% of total</span>
                        <small>
                          {row.count === 1
                            ? "1 device"
                            : `${row.count} devices`}
                        </small>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className='countryEmpty'>
                <span>◎</span>
                <div>
                  <b>No device country data yet</b>
                  <p>
                    Country will appear after installations open the updated
                    app.
                  </p>
                </div>
              </div>
            )}

            {/* 4. Device Registry Table */}
            <div className='deviceSectionHead deviceRegistryHead'>
              <div>
                <small>DEVICE REGISTRY</small>
                <h3>Installation Details & Activity</h3>
                <p>
                  Login status, platform, geolocation, and app activity for
                  every device.
                </p>
              </div>
              <div className='sectionHeadBadges'>
                <span className='countBadge'>
                  {
                    devices.filter(
                      (d) =>
                        (!deviceCountryFilter ||
                          d.countryCode === deviceCountryFilter) &&
                        `${d.deviceId} ${d.user?.name || ""} ${d.user?.email || ""} ${countryLabel(d.countryCode)} ${d.city || ""} ${d.region || ""}`
                          .toLowerCase()
                          .includes(deviceSearch.toLowerCase()),
                    ).length
                  }{" "}
                  results
                </span>
              </div>
            </div>

            <div className='tableWrap'>
              <table>
                <thead>
                  <tr>
                    <th>Device ID</th>
                    <th>Login Status</th>
                    <th>User</th>
                    <th>Country & City</th>
                    <th>Platform</th>
                    <th>App Version</th>
                    <th>App Opens</th>
                    <th>First Seen</th>
                    <th>Last Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {devices
                    .filter(
                      (d) =>
                        (!deviceCountryFilter ||
                          d.countryCode === deviceCountryFilter) &&
                        `${d.deviceId} ${d.user?.name || ""} ${d.user?.email || ""} ${countryLabel(d.countryCode)} ${d.city || ""} ${d.region || ""}`
                          .toLowerCase()
                          .includes(deviceSearch.toLowerCase()),
                    )
                    .map((d) => {
                      const cInfo = getCountryInfo(d.countryCode || "");
                      const isWeb =
                        String(d.platform || "").toLowerCase() === "web";
                      const isAndroid = String(d.platform || "")
                        .toLowerCase()
                        .includes("android");
                      const isCopied = copiedDeviceId === d.deviceId;

                      return (
                        <tr key={d.id}>
                          <td>
                            <div className='deviceIdCell'>
                              <code className='deviceId fullDeviceId'>
                                {d.deviceId}
                              </code>
                              <button
                                type='button'
                                className='copyDeviceBtn'
                                title='Copy Device ID'
                                onClick={() => {
                                  if (navigator.clipboard?.writeText) {
                                    navigator.clipboard.writeText(d.deviceId);
                                    setCopiedDeviceId(d.deviceId);
                                    setTimeout(
                                      () => setCopiedDeviceId(""),
                                      1800,
                                    );
                                  }
                                }}
                              >
                                {isCopied ? "✓" : "📋"}
                              </button>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`loginStatusPill ${d.user ? "loggedIn" : "guest"}`}
                            >
                              <span className='statusDot' />
                              {d.user ? "Logged in" : "Guest"}
                            </span>
                          </td>
                          <td>
                            {d.user ? (
                              <div className='deviceUser'>
                                <b>{d.user.name || "User"}</b>
                                <small>{d.user.email}</small>
                              </div>
                            ) : (
                              <span className='mutedGuest'>
                                Anonymous Installation
                              </span>
                            )}
                          </td>
                          <td>
                            <div className='deviceLocationGroup'>
                              <div className='deviceCountryBadge'>
                                <span className='deviceIsoPill'>
                                  {cInfo.code}
                                </span>
                                <span className='deviceCountryName'>
                                  {cInfo.name}
                                </span>
                              </div>
                              {(d.city || d.region) && (
                                <small className='deviceCityDetail'>
                                  {[d.city, d.region]
                                    .filter(Boolean)
                                    .join(", ")}
                                </small>
                              )}
                              {d.latitude != null && d.longitude != null && (
                                <small className='deviceCoordsDetail'>
                                  {Number(d.latitude).toFixed(3)}°,{" "}
                                  {Number(d.longitude).toFixed(3)}°
                                </small>
                              )}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`platformTag ${
                                isWeb ? "web" : isAndroid ? "android" : "ios"
                              }`}
                            >
                              {isWeb
                                ? "🌐 Web"
                                : isAndroid
                                  ? "🤖 Android"
                                  : "🍎 iOS"}
                            </span>
                          </td>
                          <td>
                            <span className='versionTag'>
                              {d.appVersion || "Web App"}
                            </span>
                          </td>
                          <td>
                            <b className='openCountBadge'>{d.openCount || 0}</b>
                          </td>
                          <td>
                            <span className='timeText'>
                              {d.firstSeenAt
                                ? new Date(d.firstSeenAt).toLocaleDateString(
                                    undefined,
                                    {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    },
                                  )
                                : "—"}
                            </span>
                          </td>
                          <td>
                            <span className='timeText'>
                              {d.lastSeenAt
                                ? new Date(d.lastSeenAt).toLocaleDateString(
                                    undefined,
                                    {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    },
                                  )
                                : "—"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
              {devices.length === 0 && (
                <p className='empty'>No app installations captured yet.</p>
              )}
            </div>
          </section>
        )}
        {view === "profile" && (
          <AdminProfile
            profile={adminProfile || { name: "", email, role: adminRole }}
            api={api}
            token={token}
            onSaved={setAdminProfile}
            onOverview={() => setView("overview")}
          />
        )}
        {view === "security" && (<div className="securityPanels">
          <section className='securityPanel'>
            <div className='securityCopy'>
              <span>ACCOUNT SECURITY</span>
              <h2>Change Password</h2>
              <p>
                Confirm your current password, then choose a new password with
                at least 8 characters.
              </p>
            </div>
            <form onSubmit={changeAdminPassword}>
              <label>
                Current password
                <PasswordInput
                  autoComplete='current-password'
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </label>
              <label>
                New password
                <PasswordInput
                  autoComplete='new-password'
                  minLength={8}
                  value={changePassword}
                  onChange={(e) => setChangePassword(e.target.value)}
                  required
                />
              </label>
              <label>
                Confirm new password
                <PasswordInput
                  autoComplete='new-password'
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </label>
              <button
                type='button'
                className='textButton'
                onClick={() => {
                  sessionStorage.removeItem("deenislam_admin_token");
                  sessionStorage.removeItem("deenislam_admin_email");
                  setConnected(false);
                  setToken("");
                  setPassword("");
                  setCurrentPassword("");
                  setChangePassword("");
                  setConfirmPassword("");
                  setChangeMessage("");
                  setMessage("");
                  setRecovery("request");
                }}
              >
                Forgot Password?
              </button>
              {changeMessage && (
                <p
                  className={
                    changeMessage.includes("successfully") ? "success" : "error"
                  }
                >
                  {changeMessage}
                </p>
              )}
              <button disabled={loading}>
                {loading ? "Changing password..." : "Change Password"}
              </button>
            </form>
          </section>
          <AdminVerification api={api} token={token} onSignOut={signOut} />
        </div>)}
        {(view === "books" || view === "book-library") && (
          <section className='booksWorkspace'>
            <form className='bookFormPanel' onSubmit={addBook}>
              {bookDrafts.error && <div className="notice" role="status">{bookDrafts.error}</div>}
              {bookForm._pendingRequestId && <p className='notice' role='status'>Your latest draft is saved privately and awaiting approval. You can keep editing and save again to update this same request. Last saved: {bookForm._pendingUpdatedAt ? new Date(bookForm._pendingUpdatedAt).toLocaleString() : "just now"}.</p>}
              <div className='bookFormHead'>
                <div>
                  <span>
                    {bookForm.slug
                      ? "EDIT LIBRARY CONTENT"
                      : "NEW LIBRARY CONTENT"}
                  </span>
                  <h2>
                    {bookForm.slug
                      ? view === "book-library"
                        ? "Edit PDF Book"
                        : "Edit Book"
                      : view === "book-library"
                        ? "Add a PDF Book"
                        : "Add a Book"}
                  </h2>
                  <p>
                    {view === "book-library"
                      ? "Upload a PDF, extract its readable pages and publish it in the app and web."
                      : "Create structured Islamic books manually with separate parts and pages."}
                  </p>
                </div>
                <div className='bookFormActions'>
                  <button
                    type='button'
                    onClick={() => setBookPreviewOpen(true)}
                  >
                    Preview
                  </button>
                  <button
                    type='button'
                    className='clearFormButton'
                    disabled={loading || pdfLoading || coverLoading}
                    onClick={clearBookForm}
                  >
                    Clear form
                  </button>
                  <button disabled={loading}>
                    {loading ? "Saving..." : "Save Book"}
                  </button>
                </div>
              </div>
              {bookMessage && (
                <p className={bookMessageIsError ? "error" : "success"}>
                  {bookMessage}
                </p>
              )}
              {conflictedBookSlug && conflictedBookSlug === bookForm.slug && (
                <button type="button" disabled={loading} onClick={() => void refreshBookSaveVersion()}>
                  Refresh save version and keep edits
                </button>
              )}
              <div className='bookFields'>
                <label>
                  Book title
                  <input
                    value={bookForm.title}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, title: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  Author
                  <input
                    value={bookForm.author}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, author: e.target.value })
                    }
                  />
                </label>
                <label>
                  Category
                  <select value={bookForm.category} disabled>
                    <option>
                      {view === "book-library" ? "PDF Books" : "Books"}
                    </option>
                  </select>
                </label>
                <label>
                  Language
                  <AdminLanguagePicker
                    section='Books'
                    value={bookForm.languageCode}
                    onChange={(code) => {
                      const selected = ADMIN_LANGUAGES.find(
                        (item) => item.code === code,
                      );
                      setBookForm({
                        ...bookForm,
                        languageCode: code,
                        language: selected?.label || code.toUpperCase(),
                      });
                    }}
                    statusFor={(code) => {
                      const count = library.filter(
                        (book) =>
                          ![
                            "Sahaba",
                            "Male Sahaba",
                            "Female Sahabiyat",
                            "Amol",
                          ].includes(book.category) &&
                          (book.languageCode || "en") === code,
                      ).length;
                      return count
                        ? `${count} ${count === 1 ? "book" : "books"} uploaded`
                        : "Not uploaded yet";
                    }}
                    completeFor={(code) =>
                      code === "en" ||
                      library.some(
                        (book) =>
                          ![
                            "Sahaba",
                            "Male Sahaba",
                            "Female Sahabiyat",
                            "Amol",
                          ].includes(book.category) &&
                          (book.languageCode || "en") === code,
                      )
                    }
                  />
                </label>
                <div className='bookWide bookDescriptionEditor'>
                  <label>Description</label>
                  <RichTextEditor
                    value={bookForm.description || ""}
                    onChange={(description) =>
                      setBookForm((current) => ({ ...current, description }))
                    }
                    api={api.replace(/\/$/, "")}
                    token={token}
                    onMessage={setBookMessage}
                    recordId={`book-description:${bookForm.slug || "new"}:${bookForm.languageCode}`}
                    bookTitle={bookMediaFolder()}
                    compact
                  />
                </div>
                <label>
                  Copyright information
                  <input
                    value={bookForm.copyright || ""}
                    placeholder='Copyright owner, year or notice'
                    onChange={(e) =>
                      setBookForm({ ...bookForm, copyright: e.target.value })
                    }
                  />
                </label>
                <label>
                  Copyright license
                  <input
                    value={bookForm.license}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, license: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  Original source URL
                  <input
                    type='url'
                    value={bookForm.sourceUrl}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, sourceUrl: e.target.value })
                    }
                  />
                </label>
                <div className='bookWide coverUploader'>
                  <span>Cover image</span>
                  <small>Recommended size 544 × 640 px (width × height)</small>
                  <BookCoverImages
                    key={bookForm.slug || bookForm.languageCode}
                    api={api}
                    ref={bookCoverPicker}
                    canUpload={Boolean(bookForm.title.trim())}
                    images={bookCoverImages(bookForm)}
                    removed={bookForm.removedCoverImages || []}
                    uploading={coverLoading}
                    disabled={loading}
                    onSelect={uploadCover}
                    onRemove={(image) => changeBookCovers(image, false)}
                    onRestore={(image) => changeBookCovers(image, true)}
                  />
                </div>
                {view === "book-library" && (
                  <>
                    <BookPdfUploader
                      language={bookForm.language}
                      loading={pdfLoading}
                      onSelect={(file) => void extractPdf(file)}
                    />
                    {bookForm.extraction?.sourceFile && (
                      <div className='pdfLifecycleActions'>
                        <div>
                          <b>
                            {bookForm.extraction?.sourceFile || "Uploaded PDF"}
                          </b>
                          <small>
                            {bookForm.extraction?.pageCount || 0} page(s) ready
                          </small>
                        </div>
                        <button
                          type='button'
                          className='danger'
                          disabled={pdfLoading}
                          onClick={() => void removePdf()}
                        >
                          Remove PDF
                        </button>
                      </div>
                    )}
                  </>
                )}
                {(view === "books" ||
                  bookForm.extraction?.sourceFile ||
                  bookForm.pages?.length > 0) && (
                  <BookPageBuilder
                    kind='structured-book'
                    pages={bookForm.pages || []}
                    content={bookForm.content || ""}
                    api={api.replace(/\/$/, "")}
                    token={token}
                    language={bookForm.language}
                    recordId={`book:${bookForm.slug || "new"}:${bookForm.languageCode}`}
                    bookTitle={bookMediaFolder()}
                    onMessage={setBookMessage}
                    onChange={(pages, content) =>
                      setBookForm({ ...bookForm, pages, content })
                    }
                  />
                )}
              </div>
              <div className='bookChecks'>
                <label>
                  <input
                    type='checkbox'
                    checked={bookForm.publicDomain}
                    onChange={(e) =>
                      setBookForm({
                        ...bookForm,
                        publicDomain: e.target.checked,
                      })
                    }
                  />{" "}
                  Copyright-free / authorized
                </label>
                <PublicationTargets value={bookForm.publicationTargets} published={bookForm.published} onChange={publicationTargets => setBookForm(current => ({ ...current, publicationTargets, published: publicationTargets.length > 0 }))} />
              </div>
              <div className='bookFormActions bookFormBottomActions'>
                <button
                  type="button"
                  disabled={!bookDrafts.currentDraft || loading || pdfLoading || coverLoading}
                  onClick={async () => {
                    if (!await adminConfirm("Restore this draft and replace the current form?")) return;
                    const draft = bookDrafts.getCurrentDraft();
                    if (!draft) return;
                    openBookForm(draft.form);
                    setBookMessage("Local draft restored. Save Book when ready.");
                  }}
                >
                  Restore draft
                </button>
                <button type='button' onClick={() => setBookPreviewOpen(true)}>
                  Preview
                </button>
                <button
                  type='button'
                  className='clearFormButton'
                  disabled={loading || pdfLoading || coverLoading}
                  onClick={clearBookForm}
                >
                  Clear form
                </button>
                <button
                  type='submit'
                  disabled={loading || pdfLoading || coverLoading}
                >
                  {loading ? "Saving..." : "Save Book"}
                </button>
              </div>
            </form>
            <section className='usersPanel bookListPanel'>
              {bookPreviewOpen && (
                <div
                  role='dialog'
                  aria-modal='true'
                  aria-label='Book preview'
                  style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 1000,
                    display: "grid",
                    placeItems: "center",
                    padding: 20,
                    background: "rgba(8,35,25,.72)",
                    backdropFilter: "blur(5px)",
                  }}
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget)
                      setBookPreviewOpen(false);
                  }}
                >
                  <div
                    style={{
                      position: "relative",
                      width: "min(720px,96vw)",
                      maxHeight: "94vh",
                      overflow: "auto",
                      borderRadius: 22,
                      background: "#eef8f1",
                      boxShadow: "0 24px 70px rgba(0,0,0,.3)",
                    }}
                  >
                    <div className='liveBookPreview'>
                      <div className='previewTop'>
                        <div>
                          <span>LIVE APP PREVIEW</span>
                          <h2>Book Reader Preview</h2>
                          <p>Updates instantly while you prepare the book</p>
                        </div>
                        <div className='previewActions'>
                          <b>{bookForm.languageCode.toUpperCase()}</b>
                          <button
                            type='button'
                            onClick={() => setBookPreviewOpen(false)}
                            aria-label='Close book preview'
                          >
                            <span aria-hidden='true'>×</span> Close preview
                          </button>
                        </div>
                      </div>
                      <div className='uploadStatus'>
                        <div>
                          <span>
                            {pdfLoading || batchLoading || coverLoading
                              ? bookUploadStage
                              : bookTextReady
                                ? "Text ready for MongoDB"
                                : bookTextLength
                                  ? `Add ${20 - bookTextLength} more text characters`
                                  : "Add details or convert a PDF"}
                          </span>
                          <strong>{bookReadiness}%</strong>
                        </div>
                        <div className='uploadTrack'>
                          <i style={{ width: bookReadiness + "%" }} />
                        </div>
                        <small>
                          {bookForm.extraction?.pageCount
                            ? bookForm.extraction.pageCount +
                              " pages · " +
                              bookForm.extraction.averageConfidence +
                              "% extraction confidence"
                            : bookTextLength
                              ? bookTextLength.toLocaleString() +
                                " text characters ready"
                              : "Your upload and conversion status will appear here"}
                        </small>
                      </div>
                      <div className='phonePreview'>
                        <div className='phoneSpeaker' />
                        <div className='phoneHeader'>
                          <i>‹</i>
                          <div>
                            <b>{bookForm.title || "Book title"}</b>
                            <small>{bookForm.language} · Reader preview</small>
                          </div>
                          <span aria-label='Reader controls'>Aa　♡</span>
                        </div>
                        <div className='phoneProgress'>
                          <i
                            style={{
                              width: bookForm.content
                                ? Math.round(
                                    ((previewPageIndex + 1) /
                                      previewPages.length) *
                                      100,
                                  ) + "%"
                                : "0%",
                            }}
                          />
                        </div>
                        <div className='phonePage' key={previewPageIndex}>
                          <div className='previewPaper'>
                            <div className='previewCorners'>
                              <i>❧</i>
                              <i>❧</i>
                              <i>❧</i>
                              <i>❧</i>
                            </div>
                            <label
                              className='previewCrown'
                              aria-label='Current PDF page'
                            >
                              <input
                                type='number'
                                min={1}
                                max={previewPages.length}
                                value={previewPageIndex + 1}
                                onChange={(e) => {
                                  const page = Number(e.target.value);
                                  if (Number.isFinite(page))
                                    setPreviewPage(
                                      Math.min(
                                        previewPages.length - 1,
                                        Math.max(0, page - 1),
                                      ),
                                    );
                                }}
                              />
                            </label>
                            <div className='previewOrnament'>
                              <i />
                              <b>◆</b>
                              <i />
                            </div>
                            <div className='previewBookHeading'>
                              <em>{bookForm.category || "BOOK"}</em>
                              <h3>
                                {bookForm.title ||
                                  "Your book title will appear here"}
                              </h3>
                              <h4>
                                {bookForm.author || "Author / Translator"}
                              </h4>
                              {bookForm.description ? (
                                <p>{bookForm.description}</p>
                              ) : null}
                            </div>
                            <div className='previewPageMeta'>
                              <span>
                                {previewPageData.partTitle} · PAGE{" "}
                                {previewPageData.pageIndex + 1}
                              </span>
                              <span>
                                PART {previewPageData.partIndex + 1} ·{" "}
                                {previewPageData.pagesInPart} PAGES
                              </span>
                            </div>
                            <article>{previewPageText}</article>
                          </div>
                        </div>
                        <div className='phoneToolbar'>
                          <button
                            type='button'
                            disabled={previewPageIndex === 0}
                            onClick={() =>
                              setPreviewPage((page) => Math.max(0, page - 1))
                            }
                          >
                            ‹ Previous
                          </button>
                          <span className='previewPageHint'>
                            {previewPageIndex + 1} / {previewPages.length}
                          </span>
                          <button
                            type='button'
                            disabled={
                              previewPageIndex >= previewPages.length - 1
                            }
                            onClick={() =>
                              setPreviewPage((page) =>
                                Math.min(previewPages.length - 1, page + 1),
                              )
                            }
                          >
                            Next ›
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div className='usersHead'>
                <div>
                  <h2>
                    {view === "book-library"
                      ? "PDF Book Library"
                      : "Book Library"}
                  </h2>
                  <p>
                    {visibleLibrary.length} of {bookLibraryItems.length} saved
                    language-specific book versions
                  </p>
                </div>
              </div>
              <div
                className='bookLibraryNav'
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0,1fr) minmax(120px,.55fr)",
                  gap: 9,
                  alignItems: "end",
                  margin: "12px 0 16px",
                  padding: 12,
                  border: "1px solid #d6e5da",
                  borderRadius: 13,
                  background: "#f4faf6",
                }}
              >
                <label style={{ fontSize: 10, fontWeight: 800 }}>
                  Find a book
                  <input
                    aria-label='Search library books'
                    placeholder='Title, author or category...'
                    value={bookLibrarySearch}
                    onChange={(e) => setBookLibrarySearch(e.target.value)}
                    style={{
                      width: "100%",
                      marginTop: 5,
                      padding: 10,
                      border: "1px solid #c7d9cd",
                      borderRadius: 9,
                      background: "#fff",
                    }}
                  />
                </label>
                <label style={{ fontSize: 10, fontWeight: 800 }}>
                  Language
                  <select
                    aria-label='Filter books by language'
                    value={bookLibraryLanguage}
                    onChange={(e) => setBookLibraryLanguage(e.target.value)}
                    style={{
                      width: "100%",
                      marginTop: 5,
                      padding: 10,
                      border: "1px solid #c7d9cd",
                      borderRadius: 9,
                      background: "#fff",
                    }}
                  >
                    <option value=''>All languages</option>
                    {bookLanguages.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label style={{ fontSize: 10, fontWeight: 800 }}>
                  Status
                  <select
                    aria-label='Filter books by status'
                    value={bookLibraryStatus}
                    onChange={(e) => setBookLibraryStatus(e.target.value)}
                    style={{
                      width: "100%",
                      marginTop: 5,
                      padding: 10,
                      border: "1px solid #c7d9cd",
                      borderRadius: 9,
                      background: "#fff",
                    }}
                  >
                    <option value=''>All status</option>
                    <option value='published'>Published</option>
                    <option value='draft'>Draft</option>
                  </select>
                </label>
                <button
                  type='button'
                  disabled={
                    !bookLibrarySearch &&
                    !bookLibraryLanguage &&
                    !bookLibraryStatus
                  }
                  onClick={() => {
                    setBookLibrarySearch("");
                    setBookLibraryLanguage("");
                    setBookLibraryStatus("");
                  }}
                  style={{
                    height: 38,
                    padding: "0 13px",
                    border: 0,
                    borderRadius: 9,
                    background: "#e3eee6",
                    color: "#27513f",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Clear
                </button>
              </div>
              <div className='bookRows'>
                {Array.from(
                  new Set(
                    visibleLibrary.map((book) => book.language || "English"),
                  ),
                )
                  .sort()
                  .map((languageName) => (
                    <section
                      className='bookLanguageGroup'
                      key={languageName as string}
                    >
                      <header>
                        <div>
                          <b>{languageName as string}</b>
                          <small>
                            {
                              visibleLibrary.filter(
                                (book) =>
                                  (book.language || "English") === languageName,
                              ).length
                            }{" "}
                            book(s)
                          </small>
                        </div>
                      </header>
                      {visibleLibrary
                        .filter(
                          (book) =>
                            (book.language || "English") === languageName,
                        )
                        .map((book) => (
                          <article key={book.slug}>
                            <div className='bookLibraryThumb'>
                              {book.coverImageUrl ? (
                                <img src={resolveManagedMediaUrl(book.coverImageUrl, api)} alt='' />
                              ) : (
                                <span>
                                  {String(book.title || "BK").slice(0, 2)}
                                </span>
                              )}
                            </div>
                            <div className='bookLibraryCopy'>
                              <b>{book.title}</b>
                              <strong>{book.category || "Books"}</strong>
                              {book.description ? (
                                <p>
                                  {bookDescriptionSummary(book.description)}
                                </p>
                              ) : null}
                              <p>
                                {book.author || "Unknown author"} ·{" "}
                                {book._pendingRequestId ? "Your latest draft · Awaiting approval" : book.published === false
                                  ? "Draft"
                                  : "Published"}
                              </p>
                            </div>
                            <div className='bookRowActions'>
                              <button
                                type='button'
                                disabled={bookAction === book.slug}
                                onClick={() => void editBook(book)}
                              >
                                {bookAction === book.slug
                                  ? "Loading..."
                                  : book._pendingRequestId ? "Continue draft" : "Edit"}
                              </button>
                              <button
                                type='button'
                                className='clearBookButton'
                                title={book._pendingRequestId ? "This is your private pending draft. Reopen it to continue editing." : undefined}
                                disabled={bookAction === book.slug || !!book._pendingRequestId}
                                onClick={() => void clearBook(book)}
                              >
                                Delete
                              </button>
                            </div>
                          </article>
                        ))}
                    </section>
                  ))}
                {visibleLibrary.length === 0 && (
                  <p className='empty'>
                    {bookLibraryItems.length
                      ? "No books match these filters."
                      : "No books saved yet."}
                  </p>
                )}
              </div>
            </section>
          </section>
        )}
      </main>
    </div>
  );
}
