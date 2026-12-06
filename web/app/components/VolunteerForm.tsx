"use client";

import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarClock,
  ChartNoAxesCombined,
  CheckCircle2,
  ChevronDown,
  Code2,
  CreditCard,
  FileCheck2,
  IdCard,
  GraduationCap,
  Languages,
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Send,
  ShieldCheck,
  Sprout,
  Star,
  Upload,
  User,
  Users,
} from "lucide-react";
import styles from "./VolunteerForm.module.css";

const areas = [
  {
    value: "Content & Data Input",
    cardLabel: "Content & Data Input",
    formLabel: "Content & Data Input",
    Icon: BookOpen,
  },
  {
    value: "Research & Verification",
    cardLabel: "Research & Verification",
    formLabel: "Research & Verification",
    Icon: ShieldCheck,
  },
  {
    value: "Translation",
    cardLabel: "Translation",
    cardSub: "(Bangla / English / Other)",
    formLabel: "Translation",
    Icon: Languages,
  },
  {
    value: "Design & Media",
    cardLabel: "Design & Media Support",
    formLabel: "Design & Media",
    Icon: Pencil,
  },
  {
    value: "Technical Support",
    cardLabel: "Technical Support",
    formLabel: "Technical Support",
    Icon: Code2,
  },
  {
    value: "Community Support",
    cardLabel: "Community Support",
    formLabel: "Community Support",
    Icon: Users,
  },
  {
    value: "Content Review",
    cardLabel: "Content Review",
    formLabel: "Content Review",
    Icon: FileCheck2,
  },
  {
    value: "Other Contributions",
    cardLabel: "Other Contributions",
    formLabel: "Other",
    Icon: MoreHorizontal,
  },
];

// Keep exact column-first order matching the screenshot's 2-column checklist
const checkboxOrder = [
  areas[0], // Content & Data Input
  areas[4], // Technical Support
  areas[1], // Research & Verification
  areas[5], // Community Support
  areas[2], // Translation
  areas[6], // Content Review
  areas[3], // Design & Media
  areas[7], // Other
];

const benefits = [
  {
    title: "Serve the Ummah",
    text: "Contribute to a beneficial Islamic platform.",
    Icon: Sprout,
  },
  {
    title: "Be Part of a Meaningful Mission",
    text: "Help spread authentic Islamic knowledge.",
    Icon: Users,
  },
  {
    title: "Build Valuable Experience",
    text: "Gain skills and make a real impact.",
    Icon: ChartNoAxesCombined,
  },
];

const countryOptions = [
  "Bangladesh — Dhaka",
  "Bangladesh — Chattogram",
  "Bangladesh — Sylhet",
  "Bangladesh — Rajshahi",
  "Bangladesh — Khulna",
  "Bangladesh — Other City",
  "Saudi Arabia",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Canada",
  "Australia",
  "Malaysia",
  "Indonesia",
  "Pakistan",
  "India",
  "Turkey",
  "Qatar",
  "Kuwait",
  "Oman",
  "Bahrain",
  "Egypt",
  "Jordan",
  "Morocco",
  "Germany",
  "France",
  "Singapore",
  "South Africa",
  "Nigeria",
  "Other (Specify Location)",
];

const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");

function HeroHeartHandshakeIcon() {
  return (
    <svg viewBox="0 0 48 44" fill="none" className={styles.emblemSvg} aria-hidden="true">
      <path
        d="M24 39.5C24 39.5 6.5 28.6 6.5 15.6C6.5 9.8 11 5.5 16.4 5.5C19.8 5.5 22.4 7.3 24 9.7C25.6 7.3 28.2 5.5 31.6 5.5C37 5.5 41.5 9.8 41.5 15.6C41.5 28.6 24 39.5 24 39.5Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 20.5L20 16L24.5 20L28.5 16.5L32.5 20.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 23.5L22.2 26.8C23.2 27.7 24.8 27.7 25.8 26.8L29.5 23.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MosqueSadaqahIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={styles.reasonSvg} aria-hidden="true">
      <path
        d="M20 5V8M20 8C16.2 10.6 14 13.8 14 17.5V20H26V17.5C26 13.8 23.8 10.6 20 8Z"
        fill="currentColor"
        opacity="0.92"
      />
      <path
        d="M9 14V31M31 14V31M11 20H29V31H11V20Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 31V25.5C17.5 24.1 18.6 23 20 23C21.4 23 22.5 24.1 22.5 25.5V31"
        fill="#f5fbf6"
      />
      <path d="M6 31H34" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="9" cy="12" r="1.5" fill="currentColor" />
      <circle cx="31" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

function UploadCloudGreenIcon() {
  return (
    <svg viewBox="0 0 44 36" fill="none" className={styles.cloudSvg} aria-hidden="true">
      <path
        d="M13 28.5H31.5C35.9 28.5 39.5 24.9 39.5 20.5C39.5 16.5 36.5 13.2 32.7 12.6C31.3 7.6 26.8 4 21.5 4C15.1 4 10 9.1 10 15.5C10 15.8 10 16.1 10.1 16.4C6.9 17.3 4.5 20.2 4.5 23.7C4.5 26.4 6.6 28.5 9.4 28.5H13Z"
        stroke="#0b7e39"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22 29V15.5M22 15.5L17 20.5M22 15.5L27 20.5"
        stroke="#0b7e39"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocumentIllustration() {
  return (
    <svg viewBox="0 0 76 72" fill="none" className={styles.docArtSvg} aria-hidden="true">
      <rect x="22" y="6" width="38" height="48" rx="5" fill="#dfe5e8" />
      <rect x="14" y="12" width="38" height="50" rx="5" fill="#eef2f4" stroke="#d5dde1" strokeWidth="1.5" />
      <path d="M40 12L52 24H43C41.3 24 40 22.7 40 21V12Z" fill="#cfd8dc" />
      <rect x="21" y="29" width="22" height="3.2" rx="1.6" fill="#c3cdd2" />
      <rect x="21" y="37" width="22" height="3.2" rx="1.6" fill="#c3cdd2" />
      <rect x="21" y="45" width="14" height="3.2" rx="1.6" fill="#c3cdd2" />
      <circle cx="53" cy="53" r="13" fill="#0d823b" stroke="#ffffff" strokeWidth="3" />
      <path
        d="M53 58.5V47.5M53 47.5L48.5 52M53 47.5L57.5 52"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function VolunteerForm({ onBack }: { onBack?: () => void } = {}) {
  const Container = onBack ? "section" : "main";
  const confirmation = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const pending = useRef(false);

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [session, setSession] = useState<"loading" | "signed-in" | "signed-out" | "error">("loading");
  const [history, setHistory] = useState<{ id: string; status: string; createdAt: string; approvedAt?: string; decidedAt?: string }[]>([]);
  const [error, setError] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [documentNames, setDocumentNames] = useState<Record<string, string>>({});
  const [documentType, setDocumentType] = useState("Passport");
  const [isDraggingDoc, setIsDraggingDoc] = useState(false);

  const [selectedCountry, setSelectedCountry] = useState("");
  const [customLocation, setCustomLocation] = useState("");

  async function loadHistory(signal?: AbortSignal) {
    const token = localStorage.getItem("deen_islam_auth_token_v2");
    if (!token) {
      setHistory([]);
      setSession("signed-out");
      return;
    }
    try {
      const response = await fetch(apiUrl + "/api/volunteer-applications/mine", {
        headers: { Authorization: "Bearer " + token }, cache: "no-store", signal,
      });
      if (signal?.aborted || localStorage.getItem("deen_islam_auth_token_v2") !== token) return;
      if (response.status === 401) {
        setHistory([]);
        setSession("signed-out");
        return;
      }
      if (!response.ok) throw new Error("History unavailable");
      const result = await response.json();
      if (signal?.aborted || localStorage.getItem("deen_islam_auth_token_v2") !== token) return;
      setHistory(result.data);
      setSession("signed-in");
    } catch {
      if (!signal?.aborted) setSession("error");
    }
  }

  useEffect(() => {
    let request: AbortController;
    const refresh = () => {
      request?.abort();
      request = new AbortController();
      void loadHistory(request.signal);
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      request.abort();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    if (sent) confirmation.current?.focus();
  }, [sent]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function handlePhotoChange(file: File | undefined) {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    if (file) {
      setPhotoName(file.name);
      setPhotoPreview(URL.createObjectURL(file));
    } else {
      setPhotoName("");
      setPhotoPreview("");
    }
  }

  function handleDocDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDraggingDoc(false);
    const file = event.dataTransfer.files?.[0];
    const input = event.currentTarget.querySelector<HTMLInputElement>("input");
    if (!file || !input) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    setDocumentNames((names) => ({ ...names, [input.name]: file.name }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const token = localStorage.getItem("deen_islam_auth_token_v2");
    if (!token) {
      setSession("signed-out");
      return;
    }

    const form = new FormData(event.currentTarget);
    const interests = form.getAll("interest").filter((value) =>
      areas.some((item) => item.value === value),
    );
    const resolvedLocation =
      selectedCountry === "Other (Specify Location)"
        ? customLocation.trim()
        : selectedCountry.trim();

    if (!resolvedLocation || !interests.length) {
      setError("Select your country or location and at least one volunteer area.");
      return;
    }

    const photo = form.get("photo");
    const document = form.get("document");
    if (!(document instanceof File) || !document.size || document.size > 5 * 1024 * 1024) {
      setError("Choose an identity document up to 5 MB.");
      return;
    }
    const back = form.get("documentBack");
    if (documentType !== "Passport" && (!(back instanceof File) || !back.size || back.size > 5 * 1024 * 1024)) {
      setError("Choose a back-side document up to 5 MB.");
      return;
    }
    if (!(photo instanceof File) || !photo.size || photo.size > 2 * 1024 * 1024) {
      setError("Choose a profile image up to 2 MB.");
      return;
    }
    if (!String(form.get("message") || "").trim()) {
      setError("Enter a message about how you would like to contribute.");
      return;
    }

    form.delete("interest");
    form.delete("customLocation");
    form.set("interests", interests.join("\n"));
    form.set("location", resolvedLocation);
    form.set("documentType", documentType);

    pending.current = true;
    setSending(true);
    setError("");

    try {
      const response = await fetch(apiUrl + "/api/volunteer-applications", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: form,
      });
      if (response.status === 401) {
        setSession("signed-out");
        return;
      }
      const result = await response.json();
      if (!response.ok) {
        setError(result.message || "Could not submit your application. Please try again.");
        return;
      }
      setSent(true);
      void loadHistory();
    } catch {
      setError("Could not confirm your submission. Please try again.");
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <Container className={styles.page} aria-labelledby={titleId}>
      {/* TOP HERO BANNER */}
      <header className={styles.header}>
        {/* Top-Left Islamic Ornamental Corner Arch */}
        <svg viewBox="0 0 220 175" fill="none" className={styles.cornerArch} aria-hidden="true">
          <defs>
            <pattern id="islamicGeoPattern" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M12 0L24 12L12 24L0 12Z M12 4L20 12L12 20L4 12Z"
                stroke="#1c9a60"
                strokeWidth="0.9"
                fill="none"
                opacity="0.32"
              />
            </pattern>
          </defs>
          <path d="M0 0H210C156 16 118 52 96 98C76 138 38 158 0 164V0Z" fill="#024d36" fillOpacity="0.86" />
          <path d="M0 0H210C156 16 118 52 96 98C76 138 38 158 0 164V0Z" fill="url(#islamicGeoPattern)" />
          <path
            d="M210 0C156 16 118 52 96 98C76 138 38 158 0 164"
            stroke="#f1ca5d"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M192 0C143 16 109 49 89 92C71 129 36 147 0 153"
            stroke="#f1ca5d"
            strokeWidth="1.2"
            strokeOpacity="0.65"
          />
        </svg>

        {onBack ? (
          <button type="button" className={styles.back} onClick={onBack} disabled={sending}>
            <ArrowLeft aria-hidden="true" /> Team
          </button>
        ) : (
          <Link className={styles.back} href="/deen-islam-team">
            <ArrowLeft aria-hidden="true" /> Team
          </Link>
        )}

        <div className={styles.heroCopy}>
          <div className={styles.heroEmblem}>
            <HeroHeartHandshakeIcon />
          </div>
          <h1 id={titleId}>
            Become a <span>Volunteer</span>
          </h1>
          <p>
            Join the Deen Islam team and contribute your time, skills, and knowledge to spread
            authentic Islamic guidance worldwide.
          </p>
        </div>

        {/* Bottom-left curved white arch & botanical leaves accent */}
        <div className={styles.heroBottomCurve} aria-hidden="true">
          <svg viewBox="0 0 600 44" preserveAspectRatio="none" className={styles.heroCurveSvg}>
            <path
              d="M0 30C125 32 230 4 360 4C468 4 532 22 600 32V44H0V30Z"
              fill="#ffffff"
            />
            <path
              d="M0 30C125 32 230 4 360 4C468 4 532 22 600 32"
              stroke="#ecc453"
              strokeWidth="4.5"
              fill="none"
            />
          </svg>
        </div>

        <svg viewBox="0 0 90 60" fill="none" className={styles.heroLeafLeft} aria-hidden="true">
          <path d="M-4 32C14 26 30 30 42 40C24 44 10 42 -4 32Z" fill="#5fb42f" />
          <path d="M0 24C20 12 44 14 58 26C36 32 16 32 0 24Z" fill="#7acc3d" />
          <path d="M-2 36C12 42 26 48 34 56C16 54 4 46 -2 36Z" fill="#3f8f24" />
        </svg>
      </header>

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div className={styles.layout}>
        {/* LEFT COLUMN */}
        <aside className={styles.overview}>
          <h2 className={styles.centeredHeading}>Why Volunteer with Us?</h2>
          <div className={styles.benefitsGrid}>
            {benefits.map(({ title, text, Icon }) => (
              <div className={styles.benefit} key={title}>
                <span className={styles.benefitIconWrap}>
                  <Icon aria-hidden="true" />
                </span>
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            ))}
          </div>

          <h2 className={styles.sectionHeading}>Volunteer Areas</h2>
          <div className={styles.areasGrid}>
            {areas.map(({ cardLabel, cardSub, Icon }) => (
              <div className={styles.area} key={cardLabel}>
                <Icon aria-hidden="true" />
                <strong>{cardLabel}</strong>
                {cardSub && <small>{cardSub}</small>}
              </div>
            ))}
          </div>

          <section className={styles.reasons} aria-labelledby={`${titleId}-reasons`}>
            <h3 id={`${titleId}-reasons`}>
              <Star aria-hidden="true" />
              Why Join With Us?
            </h3>
            <ul>
              <li>
                <MosqueSadaqahIcon />
                <strong>Reward in Hereafter</strong>
                <span>(Sadaqah Jariyah)</span>
              </li>
              <li>
                <GraduationCap aria-hidden="true" />
                <strong>Learn &amp; Grow</strong>
                <span>Improve your Islamic knowledge and skills.</span>
              </li>
              <li>
                <Award aria-hidden="true" />
                <strong>Gain Recognition</strong>
                <span>Get a volunteer certificate from Deen Islam.</span>
              </li>
              <li>
                <CalendarClock aria-hidden="true" />
                <strong>Flexible Contribution</strong>
                <span>Work at your own time, from anywhere.</span>
              </li>
              <li>
                <Users aria-hidden="true" />
                <strong>Be Part of a Global Team</strong>
                <span>Collaborate with like-minded Muslims worldwide.</span>
              </li>
            </ul>
          </section>

          <section className={styles.nextSteps}>
            <span className={styles.trustBadgeIcon}>
              <ShieldCheck aria-hidden="true" />
            </span>
            <div>
              <h3>Verification &amp; Trust</h3>
              <p>
                To keep our platform safe and trusted, we verify every volunteer through a simple
                identity and document verification process.
              </p>
            </div>
          </section>
        </aside>

        {/* RIGHT COLUMN: FLOATING REGISTRATION CARD */}
        <section className={styles.registration} aria-label="Volunteer application">
          <div className={styles.formTitle}>
            <Users aria-hidden="true" />
            <div>
              <h2>Volunteer Registration</h2>
              <p>Enter your contact details and verify your identity.</p>
            </div>
          </div>

          {session === "signed-in" && history.length > 0 && (
            <a className={styles.historyLink} href={`#${titleId}-history`}>My Application History</a>
          )}
          {session === "loading" ? (
            <p className={styles.confirmation} role="status">Checking your sign-in…</p>
          ) : session === "signed-out" ? (
            <div className={styles.confirmation}>
              <p>Sign in to apply and view your application history.</p>
              <Link className={styles.primary} href="/profile">Sign in</Link>
            </div>
          ) : session === "error" ? (
            <div className={styles.confirmation}>
              <p>Could not load your volunteer history.</p>
              <button className={styles.primary} type="button" onClick={() => void loadHistory()}>Try again</button>
            </div>
          ) : sent ? (
            <div className={styles.confirmation} tabIndex={-1} ref={confirmation}>
              <CheckCircle2 className={styles.confirmIcon} aria-hidden="true" />
              <strong>Application submitted</strong>
              <p>
                Thank you for registering as a volunteer! Our review team will verify your identity
                document and contact you at the email address you provided.
              </p>
              {onBack ? (
                <button type="button" className={styles.primary} onClick={onBack}>Back to the Team</button>
              ) : (
                <Link className={styles.primary} href="/deen-islam-team">Back to the Team</Link>
              )}
            </div>
          ) : (
            <form className={styles.form} onSubmit={submit}>
              {/* Row 1: Full Name + Email Address */}
              <div className={styles.fields}>
                <label>
                  <span>
                    Full Name <b>*</b>
                  </span>
                  <span className={styles.inputIcon}>
                    <User aria-hidden="true" />
                    <input
                      name="name"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </span>
                </label>

                <label>
                  <span>
                    Email Address <b>*</b>
                  </span>
                  <span className={styles.inputIcon}>
                    <Mail aria-hidden="true" />
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your email address"
                      maxLength={180}
                      required
                    />
                  </span>
                </label>
              </div>

              <div className={styles.fields}>
                <label>
                  <span>Phone Number <b>*</b></span>
                  <span className={styles.inputIcon}>
                    <Phone aria-hidden="true" />
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="e.g. +880 1XXXXXXXXX"
                      maxLength={32}
                      required
                    />
                  </span>
                </label>

                <label>
                  <span>
                    Country / Location <b>*</b>
                  </span>
                  <span className={`${styles.inputIcon} ${styles.selectWrap}`}>
                    <MapPin aria-hidden="true" />
                    <select
                      name="location"
                      value={selectedCountry}
                      onChange={(e) => setSelectedCountry(e.target.value)}
                      required
                      className={!selectedCountry ? styles.placeholderSelect : ""}
                    >
                      <option value="" disabled>
                        Select your country or city
                      </option>
                      {countryOptions.map((country) => (
                        <option key={country} value={country}>
                          {country}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className={styles.selectChevron} aria-hidden="true" />
                  </span>
                </label>
              </div>

              {selectedCountry === "Other (Specify Location)" && (
                <label>
                  <span>
                    Specify City &amp; Country <b>*</b>
                  </span>
                  <span className={styles.inputIcon}>
                    <MapPin aria-hidden="true" />
                    <input
                      name="customLocation"
                      placeholder="Enter your city and country"
                      maxLength={120}
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      required
                    />
                  </span>
                </label>
              )}

              <label>
                <span>Address <b>*</b></span>
                <span className={styles.inputIcon}>
                  <MapPin aria-hidden="true" />
                  <input
                    name="address"
                    autoComplete="street-address"
                    placeholder="Enter your street address"
                    maxLength={250}
                    required
                  />
                </span>
              </label>

              {/* Row 4: Select Volunteer Area(s) */}
              <fieldset className={styles.interests}>
                <legend>
                  Select Volunteer Area(s) <b>*</b>
                </legend>
                <div className={styles.checkboxGrid}>
                  {checkboxOrder.map((area) => (
                    <label className={styles.check} key={area.value}>
                      <input name="interest" type="checkbox" value={area.value} />
                      <span>{area.formLabel}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* Row 5: Verify Your Identity */}
              <fieldset className={`${styles.interests} ${styles.identity}`}>
                <legend>
                  Verify Your Identity <b>*</b>
                </legend>
                <p>
                  Upload one of the following government-issued documents (Passport, Driving
                  Licence, or National ID Card).
                </p>

                <div className={styles.documentTypes}>
                  {[
                    { value: "Passport", Icon: BookOpen },
                    { value: "Driving Licence", Icon: CreditCard },
                    { value: "National ID (NID)", Icon: IdCard },
                  ].map(({ value, Icon }) => {
                    const active = documentType === value;
                    return (
                      <label
                        key={value}
                        className={`${styles.docTypePill} ${active ? styles.docTypeActive : ""}`}
                      >
                        <input
                          name="documentType"
                          type="radio"
                          value={value}
                          checked={active}
                          onChange={() => {
                            setDocumentType(value);
                            setDocumentNames({});
                          }}
                          required
                        />
                        <span className={styles.radioDot} aria-hidden="true" />
                        <Icon className={styles.docPillIcon} aria-hidden="true" />
                        <span>{value}</span>
                      </label>
                    );
                  })}
                </div>

                <div className={styles.documentUploads} key={documentType}>
                {(documentType === "Passport"
                  ? [{ name: "document", label: "Passport Photo Page" }]
                  : [{ name: "document", label: "Front Side" }, { name: "documentBack", label: "Back Side" }]
                ).map(({ name, label }) => (
                <label
                  key={name}
                  className={`${styles.documentPicker} ${isDraggingDoc ? styles.documentDragging : ""} ${documentNames[name] ? styles.documentSelected : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingDoc(true);
                  }}
                  onDragLeave={() => setIsDraggingDoc(false)}
                  onDrop={handleDocDrop}
                >
                  <div className={styles.docPickerCenter}>
                    <UploadCloudGreenIcon />
                    <strong>{documentNames[name] || "Upload " + label}</strong>
                    <small id={`${titleId}-${name}`}>
                      Choose a file or drag &amp; drop here
                      <br />
                      (JPG, PNG, WebP or PDF · Max 5 MB)
                    </small>
                  </div>
                  <div className={styles.documentArt}>
                    <DocumentIllustration />
                  </div>
                  <input
                    type="file"
                    name={name}
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    aria-label={`Upload ${label}`}
                    aria-describedby={`${titleId}-${name}`}
                    required
                    onChange={(event) => {
                      const fileName = event.currentTarget.files?.[0]?.name || "";
                      setDocumentNames((names) => ({ ...names, [name]: fileName }));
                    }}
                  />
                </label>
                ))}
                </div>
              </fieldset>

              <div className={styles.photoField}>
                <span className={styles.fieldLabelText}><span>Profile Image <b>*</b></span></span>
                <label className={styles.photoPicker}>
                  <span className={styles.photoAvatarBox}>
                    {photoPreview ? (
                      <img src={photoPreview} alt="Selected profile" className={styles.photoPreviewImg} />
                    ) : (
                      <span className={styles.avatarCircle}>
                        <User aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <span className={styles.photoCopy}>
                    <span className={styles.uploadImgBtn}>
                      <Upload aria-hidden="true" />
                      <span>{photoName || "Upload Image"}</span>
                    </span>
                    <small id={`${titleId}-photo`}>JPG, PNG or WEBP (Max 2 MB)</small>
                  </span>
                  <input
                    name="photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    required
                    aria-describedby={`${titleId}-photo`}
                    onChange={(event) => handlePhotoChange(event.currentTarget.files?.[0])}
                  />
                </label>
              </div>

              <label>
                <span>Message <b>*</b></span>
                <span className={styles.textareaWrap}>
                  <MessageCircle className={styles.textareaIcon} aria-hidden="true" />
                  <textarea
                    name="message"
                    rows={3}
                    maxLength={4500}
                    required
                    placeholder="Tell us about your interest, experience, or how you want to contribute."
                  />
                </span>
              </label>

              <input name="website" type="text" hidden tabIndex={-1} autoComplete="off" />

              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}

              <button className={styles.primary} type="submit" disabled={sending}>
                <Send aria-hidden="true" />
                {sending ? "Submitting Application…" : "Submit Application"}
              </button>
            </form>
          )}
          {session === "signed-in" && (
            <section id={`${titleId}-history`} className={styles.applicationHistory} aria-label="My application history">
              <div><h3>My Application History</h3><button type="button" onClick={() => void loadHistory()}>Refresh</button></div>
              <p>Rejection and deletion decisions are kept for 60 days.</p>
              {history.length ? (
                <ul>
                  {history.map((item) => (
                    <li key={item.id}>
                      <strong>{item.status}</strong>
                      <span>Submitted {new Date(item.createdAt).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" })}</span>
                      {(item.decidedAt || item.approvedAt) && <span>Decision {new Date(item.decidedAt || item.approvedAt!).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} (Dhaka)</span>}
                    </li>
                  ))}
                </ul>
              ) : <p>No applications yet.</p>}
            </section>
          )}
          </section>
      </div>

      {/* BOTTOM ISLAMIC SKYLINE & EMERALD WAVE */}
      <div className={styles.waveWrap} aria-hidden="true">
        <svg
          viewBox="0 0 1200 96"
          preserveAspectRatio="none"
          className={styles.waveSvg}
        >
          {/* Left Islamic mosque & palm trees silhouette */}
          <g fill="#08733b">
            {/* Minaret 1 */}
            <rect x="34" y="34" width="6" height="44" />
            <path d="M33 34L37 22L41 34H33Z" />
            <circle cx="37" cy="20" r="1.5" />
            {/* Main Mosque Dome */}
            <path d="M46 72V50H82V72H46Z" />
            <path d="M51 50C51 35 64 26 64 26C64 26 77 35 77 50H51Z" />
            <rect x="63.3" y="19" width="1.4" height="7" />
            <circle cx="64" cy="18" r="1.8" />
            {/* Small side domes */}
            <path d="M44 50C44 43 49 39 49 39C49 39 54 43 54 50H44Z" />
            <path d="M74 50C74 43 79 39 79 39C79 39 84 43 84 50H74Z" />
            {/* Minaret 2 */}
            <rect x="86" y="40" width="5" height="36" />
            <path d="M85 40L88.5 30L92 40H85Z" />
            {/* Secondary smaller minaret & dome */}
            <path d="M100 76V57H124V76H100Z" />
            <path d="M104 57C104 48 112 43 112 43C112 43 120 48 120 57H104Z" />
            <rect x="130" y="44" width="4.5" height="34" />
            <path d="M129 44L132.25 35L135.5 44H129Z" />
            {/* Palm trees */}
            <path d="M168 78L171 54H174L172 78H168Z" />
            <path d="M172 55C165 48 157 50 155 54C161 52 167 54 172 55Z" />
            <path d="M172 55C168 45 162 43 158 45C164 46 169 50 172 55Z" />
            <path d="M172 55C176 45 184 44 188 47C182 47 176 50 172 55Z" />
            <path d="M172 55C180 51 187 54 189 58C183 55 177 55 172 55Z" />
            <path d="M196 80L198 61H200.5L199 80H196Z" />
            <path d="M199 62C193 56 187 57 185 60C190 59 195 60 199 62Z" />
            <path d="M199 62C205 56 211 57 213 60C208 59 203 60 199 62Z" />
            <path d="M199 62C198 53 194 51 190 53C195 54 198 57 199 62Z" />
          </g>

          {/* Mint highlight wave behind */}
          <path
            d="M0 78C190 58 340 82 540 82C760 82 950 56 1200 66V96H0V78Z"
            fill="#bcead0"
            opacity="0.72"
          />
          {/* Deep emerald primary wave */}
          <path
            d="M0 70C155 54 310 78 525 84C765 90 960 66 1200 58V96H0V70Z"
            fill="#027e3f"
          />
          {/* Bright emerald front accent wave */}
          <path
            d="M0 84C210 74 420 88 680 86C910 84 1060 72 1200 68V96H0V84Z"
            fill="#008c45"
            opacity="0.88"
          />
        </svg>
      </div>
    </Container>
  );
}
