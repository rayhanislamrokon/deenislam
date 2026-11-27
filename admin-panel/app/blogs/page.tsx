"use client";
import PublicationTargets, { type PublicationTarget } from "../components/PublicationTargets";

import { SectionDraftControls, useSectionDraft } from "../components/SectionDraftControls";
import { adminAlert } from "../components/adminDialog";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import StandaloneAdminNav from "../components/StandaloneAdminNav";
import AdminLanguagePicker, { ADMIN_LANGUAGES } from "../components/AdminLanguagePicker";
import { uploadImageToS3 } from "../lib/imageUpload";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${sessionStorage.getItem("deenislam_admin_token") || ""}`,
});

export interface BlogContentStructure {
  intro: string;
  sections: { heading: string; body: string }[];
  keyTakeaway: string;
  checklist: string[];
  closingDua: string;
}

export interface BlogTranslationData {
  title: string;
  excerpt: string;
  author: string;
  readTime: string;
  categoryName: string;
  verseTranslation: string;
  content: BlogContentStructure;
}

export interface AdminBlogPost {
  id: string;
  _id?: string;
  slug: string;
  image: string;
  category: "worship" | "faith" | "quran" | "sunnah" | "lifestyle" | string;
  categoryNameEn: string;
  categoryNameBn: string;
  titleEn: string;
  titleBn: string;
  excerptEn: string;
  excerptBn: string;
  authorEn: string;
  authorBn: string;
  date: string;
  readTimeEn: string;
  readTimeBn: string;
  featured: boolean;
  published: boolean;
  order: number;
  views?: number;
  arabicVerse?: string;
  verseTranslationEn?: string;
  verseTranslationBn?: string;
  verseSource?: string;
  contentEn: BlogContentStructure;
  contentBn: BlogContentStructure;
  translations?: Record<string, BlogTranslationData>;
  availableLanguages?: string[];
}

const CATEGORIES = [
  { id: "worship", en: "Daily Worship", bn: "দৈনন্দিন ইবাদত", icon: "🕌" },
  { id: "faith", en: "Faith & Heart", bn: "ঈমান ও আত্মশুদ্ধি", icon: "✨" },
  { id: "quran", en: "Quran Insights", bn: "কুরআনের শিক্ষা", icon: "📖" },
  { id: "sunnah", en: "Sunnah & Character", bn: "সুন্নাহ ও আদব", icon: "🌿" },
  { id: "lifestyle", en: "Islamic Lifestyle", bn: "ইসলামিক লাইফস্টাইল", icon: "🌙" },
];

const PRESET_IMAGES = [
  { url: "/images/blogs/fajr-adhkar.png", label: "Fajr & Dawn Mosque" },
  { url: "/images/blogs/khushu-salah.png", label: "Prayer & Khushu" },
  { url: "/images/blogs/power-istighfar.png", label: "Crescent Moon & Night" },
  { url: "/images/blogs/surah-kahf.png", label: "Quran & Rosary" },
  { url: "/images/blogs/guarding-tongue.png", label: "Islamic Geometry & Arch" },
  { url: "/images/blogs/etiquette-dua.png", label: "Hands Raised in Dua" },
  { url: "/images/blogs/tawakkul.png", label: "Desert Sunset & Mosque" },
  { url: "/images/blogs/consistent-deeds.png", label: "Water Stream & Greenery" },
];

const emptyPost: AdminBlogPost = {
  id: "",
  slug: "",
  image: "/images/blogs/fajr-adhkar.png",
  category: "worship",
  categoryNameEn: "Daily Worship",
  categoryNameBn: "দৈনন্দিন ইবাদত",
  titleEn: "",
  titleBn: "",
  excerptEn: "",
  excerptBn: "",
  authorEn: "Deen Islam Editorial",
  authorBn: "দ্বীন ইসলাম সম্পাদনা পরিষদ",
  date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
  readTimeEn: "5 min read",
  readTimeBn: "৫ মিনিট পাঠ",
  featured: false,
  published: true,
  order: 1,
  views: 0,
  arabicVerse: "",
  verseTranslationEn: "",
  verseTranslationBn: "",
  verseSource: "",
  contentEn: {
    intro: "",
    sections: [{ heading: "", body: "" }],
    keyTakeaway: "",
    checklist: [""],
    closingDua: "",
  },
  contentBn: {
    intro: "",
    sections: [{ heading: "", body: "" }],
    keyTakeaway: "",
    checklist: [""],
    closingDua: "",
  },
  translations: {},
};

export default function BlogsAdminPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [embedded, setEmbedded] = useState(false);
  const [items, setItems] = useState<AdminBlogPost[]>([]);
  const [summary, setSummary] = useState({ total: 0, published: 0, drafts: 0, featured: 0 });
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeFormTab, setActiveFormTab] = useState<"basic" | "media" | "verse" | "sections">("basic");
  const [deleteTarget, setDeleteTarget] = useState<AdminBlogPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  // 195 Languages Support
  const [language, setLanguage] = useState("en");
  const [languages, setLanguages] = useState<Array<{ code: string; label: string }>>(ADMIN_LANGUAGES);

  // Form State
  const [form, setForm] = useState<AdminBlogPost>(emptyPost);
 const sectionDraft = useSectionDraft(form, setForm, "blogs");


  // Form fields for current selected translation (when language !== 'en')
  const [transTitle, setTransTitle] = useState("");
  const [transExcerpt, setTransExcerpt] = useState("");
  const [transAuthor, setTransAuthor] = useState("");
  const [transReadTime, setTransReadTime] = useState("");
  const [transCategoryName, setTransCategoryName] = useState("");
  const [transVerseTranslation, setTransVerseTranslation] = useState("");
  const [transIntro, setTransIntro] = useState("");
  const [transSections, setTransSections] = useState<{ heading: string; body: string }[]>([{ heading: "", body: "" }]);
  const [transKeyTakeaway, setTransKeyTakeaway] = useState("");
  const [transChecklist, setTransChecklist] = useState<string[]>([""]);
  const [transClosingDua, setTransClosingDua] = useState("");

  // Image Upload State
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageFileChange = async (file?: File) => {
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) {
      setErrorMsg("Please choose a valid image file (PNG, JPG, WebP, etc.).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg("Image file must be under 10 MB.");
      return;
    }

    setUploadingImage(true);
    setMessage("Uploading cover image...");
    setErrorMsg("");

    try {
      const token = sessionStorage.getItem("deenislam_admin_token") || "";
      let uploadedUrl = "";

      try {
        const payload = await uploadImageToS3(API, token, file);
        if (payload?.publicUrl) {
          uploadedUrl = payload.publicUrl;
        }
      } catch (s3Err) {
        // Fallback: Read as high quality Data URL so local/offline development works immediately
        uploadedUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error("Unable to read local file"));
          reader.readAsDataURL(file);
        });
      }

      if (uploadedUrl) {
        (sectionDraft.markChanged(), setForm((prev) => ({ ...prev, image: uploadedUrl })));
        setMessage("Cover image uploaded and applied successfully!");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to upload image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const activeLanguageName = useMemo(() => {
    return languages.find((x) => x.code === language)?.label || language.toUpperCase();
  }, [languages, language]);

  // Selected base item for comparison/reference
  const selectedBaseItem = useMemo(() => {
    if (!form.id) return null;
    return items.find((x) => x.id === form.id) || null;
  }, [items, form.id]);

  useEffect(() => {
    setEmbedded(
      new URLSearchParams(window.location.search).get("embedded") === "1" ||
        window.self !== window.top
    );
    fetch(API + "/api/translate/languages")
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j.data) && j.data.length) setLanguages(j.data);
      })
      .catch(() => undefined);
    void load();
  }, []);

  async function load() {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`${API}/api/admin/blogs`, {
        headers: authHeaders(),
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Unable to load blogs.");
      setItems(data.data || []);
      setSummary(data.summary || { total: 0, published: 0, drafts: 0, featured: 0 });
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }

  // Populate translation fields for the active language
  const loadTranslationData = (item: AdminBlogPost, langCode: string) => {
    if (langCode === "en") {
      setForm(JSON.parse(JSON.stringify(item)));
      return;
    }

    setForm(JSON.parse(JSON.stringify(item)));

    const trans = item.translations?.[langCode] || (langCode === "bn" ? {
      title: item.titleBn || "",
      excerpt: item.excerptBn || "",
      author: item.authorBn || "দ্বীন ইসলাম সম্পাদনা পরিষদ",
      readTime: item.readTimeBn || "৫ মিনিট পাঠ",
      categoryName: item.categoryNameBn || "",
      verseTranslation: item.verseTranslationBn || "",
      content: item.contentBn || { intro: "", sections: [], keyTakeaway: "", checklist: [], closingDua: "" },
    } : null);

    if (trans) {
      setTransTitle(trans.title || "");
      setTransExcerpt(trans.excerpt || "");
      setTransAuthor(trans.author || "");
      setTransReadTime(trans.readTime || "");
      setTransCategoryName(trans.categoryName || "");
      setTransVerseTranslation(trans.verseTranslation || "");
      setTransIntro(trans.content?.intro || "");
      setTransSections(
        Array.isArray(trans.content?.sections) && trans.content.sections.length
          ? trans.content.sections
          : [{ heading: "", body: "" }]
      );
      setTransKeyTakeaway(trans.content?.keyTakeaway || "");
      setTransChecklist(
        Array.isArray(trans.content?.checklist) && trans.content.checklist.length
          ? trans.content.checklist
          : [""]
      );
      setTransClosingDua(trans.content?.closingDua || "");
    } else {
      // Empty fields ready for new translation
      setTransTitle("");
      setTransExcerpt("");
      setTransAuthor("");
      setTransReadTime(item.readTimeEn || "5 min read");
      setTransCategoryName("");
      setTransVerseTranslation("");
      setTransIntro("");
      setTransSections(
        (item.contentEn?.sections || [{ heading: "", body: "" }]).map(() => ({ heading: "", body: "" }))
      );
      setTransKeyTakeaway("");
      setTransChecklist(
        (item.contentEn?.checklist || [""]).map(() => "")
      );
      setTransClosingDua("");
    }
  };

  // When language is selected in AdminLanguagePicker
  const selectLanguage = (code: string) => {
    setLanguage(code);
    const langLabel = languages.find((x) => x.code === code)?.label || code.toUpperCase();

    if (form.id) {
      const current = items.find((x) => x.id === form.id);
      if (current) {
        loadTranslationData(current, code);
      }
      setMessage(
        code === "en"
          ? "Editing English base article."
          : `Editing ${langLabel} version for "${form.titleEn}".`
      );
    } else {
      setMessage(
        code === "en"
          ? "Showing English base articles. Create or select an article."
          : `Selected ${langLabel}. Now choose an existing article below to translate.`
      );
    }
  };

  // Choose article to translate from dropdown
  const chooseTranslationArticle = (id: string) => {
    if (!id) {
      setForm(emptyPost);
      return;
    }
    const item = items.find((x) => x.id === id);
    if (!item) return;

    loadTranslationData(item, language);
    const langLabel = languages.find((x) => x.code === language)?.label || language.toUpperCase();
    const hasTrans = item.translations?.[language] || (language === "bn" && item.titleBn);
    setMessage(
      hasTrans
        ? `Loaded saved ${langLabel} translation for "${item.titleEn || item.titleBn}".`
        : `Ready to translate "${item.titleEn}" into ${langLabel}.`
    );
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const filtered = useMemo(() => {
    return items.filter((p) => {
      const matchCat = catFilter === "all" || p.category === catFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.titleEn.toLowerCase().includes(q) ||
        p.titleBn.toLowerCase().includes(q) ||
        p.authorEn.toLowerCase().includes(q) ||
        (p.translations?.[language]?.title && p.translations[language].title.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [items, catFilter, search, language]);

  // Reset form to pristine state for new English article
  function handleNewArticle() {
    setLanguage("en");
    setForm({
      ...emptyPost,
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    });
    setActiveFormTab("basic");
    setMessage("Ready to create a new English base article.");
    setTimeout(() => setMessage(""), 3000);
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // Populate form with existing post for editing
  function handleEditArticle(post: AdminBlogPost) {
    loadTranslationData(post, language);
    setActiveFormTab("basic");
    setMessage(
      language === "en"
        ? `Editing: "${post.titleEn || post.titleBn}"`
        : `Editing ${activeLanguageName} version for "${post.titleEn}".`
    );
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // Quick 1-click toggle for published / featured
  async function handleToggle(id: string, field: "featured" | "published") {
    try {
      const res = await fetch(`${API}/api/admin/blogs/${id}/toggle`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ field }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setMessage(`Updated ${field} status.`);
      setTimeout(() => setMessage(""), 3000);
      void load();
    } catch (err: any) {
      adminAlert(err.message || "Failed to toggle status.");
    }
  }

  // Confirm and execute delete
  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/admin/blogs/${deleteTarget.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setMessage(`Article "${deleteTarget.titleEn || deleteTarget.titleBn}" deleted.`);
      setTimeout(() => setMessage(""), 3000);
      if (form.id === deleteTarget.id) {
        setForm(emptyPost);
      }
      setDeleteTarget(null);
      void load();
    } catch (err: any) {
      adminAlert(err.message || "Failed to delete article.");
    } finally {
      setDeleting(false);
    }
  }

  // Save / Update Article or Translation
  async function handleSave(e: FormEvent) {
    e.preventDefault();

    if (language !== "en" && !form.id) {
      adminAlert(`Please select an existing article to add or edit its ${activeLanguageName} translation.`);
      return;
    }

    if (language === "en" && !form.titleEn.trim() && !form.titleBn.trim()) {
      adminAlert("Please enter a Title in English.");
      return;
    }

    if (language !== "en" && !transTitle.trim()) {
      adminAlert(`Please enter a translated Title in ${activeLanguageName}.`);
      return;
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const isNew = !form.id;
      const url = isNew ? `${API}/api/admin/blogs` : `${API}/api/admin/blogs/${form.id}`;
      const method = isNew ? "POST" : "PUT";

      let payload: any;

      if (language === "en") {
        const catObj = CATEGORIES.find((c) => c.id === form.category);
        payload = {
          ...form,
          language: "en",
          categoryNameEn: catObj?.en || form.categoryNameEn || "General",
          categoryNameBn: catObj?.bn || form.categoryNameBn || "সাধারণ",
        };
      } else {
        // Translation payload for any of the 195 languages
        payload = {
          id: form.id,
          language,
          image: form.image,
          arabicVerse: form.arabicVerse,
          verseSource: form.verseSource,
          title: transTitle,
          excerpt: transExcerpt,
          author: transAuthor || "Deen Islam Editorial",
          readTime: transReadTime || "5 min read",
          categoryName: transCategoryName || form.categoryNameEn,
          verseTranslation: transVerseTranslation,
          content: {
            intro: transIntro,
            sections: transSections.map((s) => ({ heading: s.heading.trim(), body: s.body.trim() })),
            keyTakeaway: transKeyTakeaway,
            checklist: transChecklist.filter(Boolean),
            closingDua: transClosingDua,
          },
        };
      }

      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify({ ...payload, _pendingRequestId: (form as any)._pendingRequestId, _pendingRevision: (form as any)._pendingRevision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to save blog post.");
      if (data.data?.status === 'pending') {
        setForm(prev => ({ ...prev, ...data.data.draft }));
        setMessage(data.message);
        await load();
        return;
      }

      setMessage(
        language === "en"
          ? isNew
            ? "✓ New blog post published successfully!"
            : "✓ English base article updated successfully!"
          : `✓ ${activeLanguageName} translation saved successfully!`
      );
      setTimeout(() => setMessage(""), 4000);

      if (data.data) {
        setForm(data.data);
      }
      await load();
    } catch (err: any) {
      setErrorMsg(err.message || "Error saving blog post.");
    } finally {
      setSaving(false);
    }
  }

  // Dynamic sections handlers
  const addSection = () => {
    if (language === "en") {
      (sectionDraft.markChanged(), setForm((prev) => ({
        ...prev,
        contentEn: {
          ...prev.contentEn,
          sections: [...(prev.contentEn.sections || []), { heading: "", body: "" }],
        },
      })));
    } else {
      setTransSections((prev) => [...prev, { heading: "", body: "" }]);
    }
  };

  const removeSection = (index: number) => {
    if (language === "en") {
      (sectionDraft.markChanged(), setForm((prev) => ({
        ...prev,
        contentEn: {
          ...prev.contentEn,
          sections: prev.contentEn.sections.filter((_, i) => i !== index),
        },
      })));
    } else {
      setTransSections((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const addChecklistItem = () => {
    if (language === "en") {
      (sectionDraft.markChanged(), setForm((prev) => ({
        ...prev,
        contentEn: {
          ...prev.contentEn,
          checklist: [...(prev.contentEn.checklist || []), ""],
        },
      })));
    } else {
      setTransChecklist((prev) => [...prev, ""]);
    }
  };

  const removeChecklistItem = (index: number) => {
    if (language === "en") {
      (sectionDraft.markChanged(), setForm((prev) => ({
        ...prev,
        contentEn: {
          ...prev.contentEn,
          checklist: prev.contentEn.checklist.filter((_, i) => i !== index),
        },
      })));
    } else {
      setTransChecklist((prev) => prev.filter((_, i) => i !== index));
    }
  };

  // Helper to count how many articles are translated in a specific language
  const languageTranslatedCount = (code: string) => {
    if (code === "en") return items.length;
    return items.filter((x) => x.translations?.[code] || (code === "bn" && x.titleBn)).length;
  };

  const currentTranslatedCount = languageTranslatedCount(language);

  return (
    <div className={`blogAdminWrap ${embedded ? "embedded" : ""}`}>
      {!embedded && <StandaloneAdminNav active="Blogs & Articles" />}

      <main className="page">
        {/* Header - Unified with Tafsir, Lifestyle, Prophets & Amol */}
        <header>
          <div>
            {!embedded && <Link href="/">‹ Back to Dashboard</Link>}
            <small>EDITORIAL &amp; INSIGHTS • 195 LANGUAGES</small>
            <h1>Islamic Blogs &amp; Articles</h1>
            <p>Publish, edit, and translate authentic Islamic reflections and guides in 195 languages.</p>
          </div>
          <b>
            {currentTranslatedCount}
            <span>{language.toUpperCase()} ARTICLES</span>
          </b>
        </header>

        {/* Stats Strip */}
        <section className="statsStrip">
          <div className="statCard">
            <span>TOTAL ARTICLES</span>
            <b>{summary.total}</b>
            <small>English base records</small>
          </div>
          <div className="statCard activeLang">
            <span>{activeLanguageName.toUpperCase()} TRANSLATIONS</span>
            <b>{currentTranslatedCount} / {summary.total}</b>
            <small>{currentTranslatedCount === summary.total ? "100% Complete" : `${summary.total - currentTranslatedCount} missing`}</small>
          </div>
          <div className="statCard live">
            <span>PUBLISHED LIVE</span>
            <b>{summary.published}</b>
            <small>Visible on Web/App</small>
          </div>
          <div className="statCard featured">
            <span>FEATURED SPOTLIGHT</span>
            <b>{summary.featured}</b>
            <small>Hero banner</small>
          </div>
        </section>

        {/* Banners */}
        {message && <div className="message success">✓ {message}</div>}
        {errorMsg && <div className="message error">⚠ {errorMsg}</div>}

        {/* Dual Layout: Left Editor, Right Article Library */}
        <section className="layout">
          {/* LEFT: Complete Article & Translation Editor Form */}
          <form ref={formRef} onSubmit={handleSave} className="panel editorPanel">
            <div className="panelHead">
              <div>
                <small>
                  {language === "en"
                    ? form.id
                      ? `EDIT ENGLISH BASE: #${form.id.slice(-6)}`
                      : "CREATE NEW BASE ARTICLE"
                    : `TRANSLATE TO ${activeLanguageName.toUpperCase()}`}
                </small>
                <h2>
                  {language === "en"
                    ? form.id
                      ? form.titleEn || form.titleBn || "Edit Article"
                      : "New Islamic Article"
                    : form.id
                      ? transTitle || `Translate "${form.titleEn}"`
                      : `Select an article to translate into ${activeLanguageName}`}
                </h2>
              </div>
              <div className="headActions">
                {language === "en" ? (
                  form.id && (
                    <button type="button" className="btnNew" onClick={handleNewArticle}>
                      + New Article
                    </button>
                  )
                ) : (
                  <button type="button" className="btnNew" onClick={() => selectLanguage("en")}>
                    ← Back to English Base
                  </button>
                )}
                <button type="submit" className="btnSave" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : language === "en"
                      ? form.id
                        ? "Update Article"
                        : "Publish Article"
                      : `Save ${activeLanguageName} Translation`}
                </button>
              </div>
            </div>

            {/* 195 LANGUAGES PICKER BOX */}
            <div className="languageBox">
              <label>
                <span>CONTENT LANGUAGE</span>
                <AdminLanguagePicker
                  section="Blogs & Articles"
                  value={language}
                  onChange={selectLanguage}
                  statusFor={(code) =>
                    code === "en"
                      ? "Original English base content • Available"
                      : languageTranslatedCount(code)
                        ? `${languageTranslatedCount(code)} of ${items.length} articles translated`
                        : "Not translated yet"
                  }
                  completeFor={(code) =>
                    code === "en" || languageTranslatedCount(code) > 0
                  }
                />
              </label>

              {language !== "en" && (
                <label>
                  <span>CHOOSE ARTICLE TO TRANSLATE</span>
                  <select
                    value={form.id}
                    onChange={(e) => chooseTranslationArticle(e.target.value)}
                  >
                    <option value="">Select an existing article...</option>
                    {items.map((x) => {
                      const hasTrans = Boolean(x.translations?.[language] || (language === "bn" && x.titleBn));
                      return (
                        <option key={x.id} value={x.id}>
                          {x.titleEn || x.titleBn} {hasTrans ? "✓ (Saved)" : "(Not translated)"}
                        </option>
                      );
                    })}
                  </select>
                </label>
              )}

              <div className="langStatusBadge">
                <b>
                  {language === "en"
                    ? "BASE"
                    : form.id && (form.translations?.[language] || (language === "bn" && form.titleBn))
                      ? "COMPLETE"
                      : "MISSING"}
                </b>
                <span>
                  {language === "en"
                    ? "English base content"
                    : `${currentTranslatedCount} / ${items.length} translated`}
                </span>
              </div>
            </div>

            {/* Hint when in translation mode but no article selected */}
            {language !== "en" && !form.id && (
              <div className="translationNotice">
                <strong>Translate in 195 Languages:</strong> Choose an existing article from the dropdown above or click &ldquo;Translate&rdquo; on any card in the right panel to enter and save the {activeLanguageName} version.
              </div>
            )}

            {/* Form Section Tabs */}
            <nav className="formTabs" aria-label="Editor Subsections">
              <button
                type="button"
                className={activeFormTab === "basic" ? "tab active" : "tab"}
                onClick={() => setActiveFormTab("basic")}
              >
                1. {language === "en" ? "Basic Info & Meta" : `${activeLanguageName} Meta`}
              </button>
              <button
                type="button"
                className={activeFormTab === "media" ? "tab active" : "tab"}
                onClick={() => setActiveFormTab("media")}
              >
                2. Cover &amp; Media
              </button>
              <button
                type="button"
                className={activeFormTab === "verse" ? "tab active" : "tab"}
                onClick={() => setActiveFormTab("verse")}
              >
                3. Ayah / Hadith Callout
              </button>
              <button
                type="button"
                className={activeFormTab === "sections" ? "tab active" : "tab"}
                onClick={() => setActiveFormTab("sections")}
              >
                4. Content &amp; Checklist
              </button>
            </nav>

            {/* TAB 1: BASIC INFO & META */}
            {activeFormTab === "basic" && (
              <div className="tabContent">
                {language === "en" ? (
                  <>
                    <div className="fieldRow grid2">
                      <label>
                        <span>Category</span>
                        <select
                          value={form.category}
                          onChange={(e) => {
                            const val = e.target.value;
                            const meta = CATEGORIES.find((c) => c.id === val);
                            (sectionDraft.markChanged(), setForm((prev) => ({
                              ...prev,
                              category: val,
                              categoryNameEn: meta?.en || "General",
                              categoryNameBn: meta?.bn || "সাধারণ",
                            })));
                          }}
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.icon} {c.en} ({c.bn})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>URL Slug (optional)</span>
                        <input
                          type="text"
                          placeholder="e.g. fajr-and-morning-adhkar"
                          value={form.slug}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, slug: e.target.value }))}
                        />
                      </label>
                    </div>

                    <div className="fieldRow grid2">
                      <label>
                        <span>English Title *</span>
                        <input
                          type="text"
                          placeholder="e.g. The Golden Morning: Transforming Your Life"
                          value={form.titleEn}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, titleEn: e.target.value }))}
                        />
                      </label>
                      <label>
                        <span>Bengali Title (বাংলা)</span>
                        <input
                          type="text"
                          placeholder="e.g. সকালের বরকত: ফজরের নামাজ ও মাসনুন আমল"
                          value={form.titleBn}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, titleBn: e.target.value }))}
                        />
                      </label>
                    </div>

                    <div className="fieldRow grid2">
                      <label>
                        <span>English Excerpt (Summary)</span>
                        <textarea
                          rows={3}
                          placeholder="Short engaging hook displayed in blog feeds..."
                          value={form.excerptEn}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, excerptEn: e.target.value }))}
                        />
                      </label>
                      <label>
                        <span>Bengali Excerpt (বাংলা সারাংশ)</span>
                        <textarea
                          rows={3}
                          placeholder="ফিডে প্রদর্শিত আকর্ষণীয় সংক্ষিপ্ত ভূমিকা..."
                          value={form.excerptBn}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, excerptBn: e.target.value }))}
                        />
                      </label>
                    </div>

                    <div className="fieldRow grid4">
                      <label>
                        <span>Author</span>
                        <input
                          type="text"
                          value={form.authorEn}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, authorEn: e.target.value }))}
                        />
                      </label>
                      <label>
                        <span>Read Time</span>
                        <input
                          type="text"
                          placeholder="5 min read"
                          value={form.readTimeEn}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, readTimeEn: e.target.value }))}
                        />
                      </label>
                      <label>
                        <span>Date Published</span>
                        <input
                          type="text"
                          value={form.date}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, date: e.target.value }))}
                        />
                      </label>
                      <label>
                        <span>Order</span>
                        <input
                          type="number"
                          value={form.order}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, order: Number(e.target.value) || 1 }))}
                        />
                      </label>
                    </div>

                    {/* Status Toggles in Form */}
                    <div className="toggleStrip">
                      <PublicationTargets value={(form as typeof form & { publicationTargets?: PublicationTarget[] }).publicationTargets} published={form.published !== false} onChange={publicationTargets => { sectionDraft.markChanged(); setForm(current => ({ ...current, publicationTargets, published: publicationTargets.length > 0 })); }} />

                      <label className="checkboxLabel">
                        <input
                          type="checkbox"
                          checked={form.featured}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, featured: e.target.checked }))}
                        />
                        <span>
                          <b>★ Featured Spotlight</b>
                          <small>Pinned on top hero slider and homepage recommendations.</small>
                        </span>
                      </label>
                    </div>
                  </>
                ) : (
                  /* TRANSLATION MODE FOR ANY OF THE 194 OTHER LANGUAGES */
                  <>
                    <div className="translationSourceBanner">
                      <div>
                        <small>BASE ARTICLE (ENGLISH)</small>
                        <h4>{selectedBaseItem?.titleEn || "No base article selected"}</h4>
                      </div>
                      <span className="langBadgePill">{activeLanguageName} Version</span>
                    </div>

                    <label className="wide">
                      <span>Article Title in {activeLanguageName} *</span>
                      <input
                        type="text"
                        placeholder={`Enter translated title in ${activeLanguageName}...`}
                        value={transTitle}
                        onChange={(e) => setTransTitle(e.target.value)}
                        required
                      />
                      {selectedBaseItem?.titleEn && (
                        <small className="baseRef">Base (English): {selectedBaseItem.titleEn}</small>
                      )}
                    </label>

                    <label className="wide">
                      <span>Article Excerpt (Summary) in {activeLanguageName}</span>
                      <textarea
                        rows={3}
                        placeholder={`Enter short excerpt in ${activeLanguageName}...`}
                        value={transExcerpt}
                        onChange={(e) => setTransExcerpt(e.target.value)}
                      />
                      {selectedBaseItem?.excerptEn && (
                        <small className="baseRef">Base (English): {selectedBaseItem.excerptEn}</small>
                      )}
                    </label>

                    <div className="fieldRow grid3">
                      <label>
                        <span>Author Name in {activeLanguageName}</span>
                        <input
                          type="text"
                          placeholder="e.g. Deen Islam Editorial"
                          value={transAuthor}
                          onChange={(e) => setTransAuthor(e.target.value)}
                        />
                        {selectedBaseItem?.authorEn && (
                          <small className="baseRef">Base: {selectedBaseItem.authorEn}</small>
                        )}
                      </label>

                      <label>
                        <span>Read Time in {activeLanguageName}</span>
                        <input
                          type="text"
                          placeholder="e.g. 5 min read"
                          value={transReadTime}
                          onChange={(e) => setTransReadTime(e.target.value)}
                        />
                        {selectedBaseItem?.readTimeEn && (
                          <small className="baseRef">Base: {selectedBaseItem.readTimeEn}</small>
                        )}
                      </label>

                      <label>
                        <span>Category Name in {activeLanguageName}</span>
                        <input
                          type="text"
                          placeholder="e.g. Daily Worship"
                          value={transCategoryName}
                          onChange={(e) => setTransCategoryName(e.target.value)}
                        />
                        {selectedBaseItem?.categoryNameEn && (
                          <small className="baseRef">Base: {selectedBaseItem.categoryNameEn}</small>
                        )}
                      </label>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 2: COVER & MEDIA */}
            {activeFormTab === "media" && (
              <div className="tabContent">
                {/* 1. DIRECT FILE UPLOAD */}
                <div className="uploadCard">
                  <div className="uploadCardHeader">
                    <div className="uploadIconBadge">📤</div>
                    <div>
                      <strong>Upload Cover Image from Computer</strong>
                      <p>Select a JPG, PNG, WebP or GIF file from your device (Max 10MB)</p>
                    </div>
                  </div>

                  <div
                    className={`dropzone ${uploadingImage ? "uploading" : ""}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const file = e.dataTransfer.files?.[0];
                      if (file) void handleImageFileChange(file);
                    }}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleImageFileChange(file);
                        e.target.value = "";
                      }}
                    />
                    <div className="dropzoneContent">
                      <span className="dropCloudIcon">☁️</span>
                      <b>{uploadingImage ? "Uploading image to cloud storage..." : "Click to Browse File or Drag & Drop Here"}</b>
                      <small>Recommended landscape ratio: 1200 × 500 px for authentic banner display</small>
                    </div>
                  </div>
                </div>

                {/* 2. 1-CLICK PRESET BLOG COVERS */}
                <div className="presetSection">
                  <div className="sectionHeadMini">
                    <span>OR CHOOSE FROM 1-CLICK AUTHENTIC PRESETS</span>
                    <p>Select from authentic high-resolution Deen Islam imagery:</p>
                  </div>
                  <div className="presetGrid">
                    {PRESET_IMAGES.map((img) => (
                      <button
                        type="button"
                        key={img.url}
                        className={`presetCard ${form.image === img.url ? "selected" : ""}`}
                        onClick={() => (sectionDraft.markChanged(), setForm({ ...form, image: img.url }))}
                      >
                        <img
                          src={img.url}
                          alt={img.label}
                          loading="lazy"
                          onError={(e) => {
                            const target = e.currentTarget;
                            target.onerror = null;
                            if (!target.src.includes(":6080")) {
                              target.src = `http://localhost:6080${img.url}`;
                            } else {
                              target.src = "/hadith-covers/forty-hadith-nawawi-cover.png";
                            }
                          }}
                        />
                        <span>{img.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. CUSTOM IMAGE URL & PREVIEW */}
                <div className="customImageBlock">
                  <label>
                    <span>Or Custom Image URL</span>
                    <input
                      type="text"
                      placeholder="https://... or /images/blogs/your-image.png"
                      value={form.image}
                      onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, image: e.target.value }))}
                    />
                  </label>
                  {form.image && (
                    <div className="imageLivePreview">
                      <div className="previewHeaderBar">
                        <small>CURRENT COVER PREVIEW:</small>
                        <button
                          type="button"
                          className="removeCoverButton"
                          onClick={() => (sectionDraft.markChanged(), setForm({ ...form, image: "" }))}
                        >
                          ✕ Remove Cover
                        </button>
                      </div>
                      <img
                        src={form.image}
                        alt="Cover preview"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/hadith-covers/forty-hadith-nawawi-cover.png";
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: QURAN / HADITH VERSE CALLOUT */}
            {activeFormTab === "verse" && (
              <div className="tabContent">
                <div className="infoBox">
                  <small>SPIRITUAL FOUNDATION</small>
                  <p>Every Deen Islam article highlights an authentic Quranic Ayah or Prophetic Hadith in an ornate callout card.</p>
                </div>

                <label className="wide">
                  <span>Arabic Verse / Hadith (العربية)</span>
                  <textarea
                    rows={2}
                    dir="rtl"
                    className="arabicInput"
                    placeholder="رَكْعَتَا الْفَجْرِ خَيْرٌ مِنَ الدُّنْيَا وَمَا فِيهَا"
                    value={form.arabicVerse || ""}
                    onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, arabicVerse: e.target.value }))}
                  />
                </label>

                {language === "en" ? (
                  <>
                    <div className="fieldRow grid2">
                      <label>
                        <span>English Verse Translation</span>
                        <textarea
                          rows={3}
                          placeholder="The two rak'ahs before the Fajr prayer are better than this world..."
                          value={form.verseTranslationEn || ""}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, verseTranslationEn: e.target.value }))}
                        />
                      </label>
                      <label>
                        <span>Bengali Verse Translation (বাংলা অনুবাদ)</span>
                        <textarea
                          rows={3}
                          placeholder="ফজরের দুই রাকাত সুন্নত সমগ্র পৃথিবী এবং পৃথিবীর মধ্যে যা কিছু আছে তার চেয়েও উত্তম..."
                          value={form.verseTranslationBn || ""}
                          onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, verseTranslationBn: e.target.value }))}
                        />
                      </label>
                    </div>

                    <label>
                      <span>Verse / Hadith Source Reference</span>
                      <input
                        type="text"
                        placeholder="e.g. Sahih Muslim (725) or Surah Al-Baqarah 2:186"
                        value={form.verseSource || ""}
                        onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, verseSource: e.target.value }))}
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label className="wide">
                      <span>Verse / Hadith Translation in {activeLanguageName}</span>
                      <textarea
                        rows={3}
                        placeholder={`Enter the verse or Hadith translation in ${activeLanguageName}...`}
                        value={transVerseTranslation}
                        onChange={(e) => setTransVerseTranslation(e.target.value)}
                      />
                      {selectedBaseItem?.verseTranslationEn && (
                        <small className="baseRef">English Translation: {selectedBaseItem.verseTranslationEn}</small>
                      )}
                    </label>

                    <label>
                      <span>Verse / Hadith Source Reference</span>
                      <input
                        type="text"
                        placeholder="e.g. Sahih Muslim (725) or Surah Al-Baqarah 2:186"
                        value={form.verseSource || ""}
                        onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, verseSource: e.target.value }))}
                      />
                    </label>
                  </>
                )}
              </div>
            )}

            {/* TAB 4: SECTIONS & CHECKLIST */}
            {activeFormTab === "sections" && (
              <div className="tabContent">
                {language === "en" ? (
                  /* ENGLISH SECTIONS */
                  <>
                    <div className="subPanel">
                      <div className="sectionHeadMini">
                        <span>ARTICLE INTRODUCTION</span>
                        <p>Opening thoughts setting the spiritual context.</p>
                      </div>
                      <div className="fieldRow grid2">
                        <label>
                          <span>Intro (English)</span>
                          <textarea
                            rows={4}
                            placeholder="Opening thoughts..."
                            value={form.contentEn?.intro || ""}
                            onChange={(e) =>
                              (sectionDraft.markChanged(), setForm({
                                ...form,
                                contentEn: { ...form.contentEn, intro: e.target.value },
                              }))
                            }
                          />
                        </label>
                        <label>
                          <span>Intro (Bengali - বাংলা)</span>
                          <textarea
                            rows={4}
                            placeholder="প্রারম্ভিক আলোচনা..."
                            value={form.contentBn?.intro || ""}
                            onChange={(e) =>
                              (sectionDraft.markChanged(), setForm({
                                ...form,
                                contentBn: { ...form.contentBn, intro: e.target.value },
                              }))
                            }
                          />
                        </label>
                      </div>
                    </div>

                    <div className="subPanel">
                      <div className="sectionHeadBetween">
                        <div>
                          <span>STRUCTURED BODY SECTIONS</span>
                          <p>Numbered points with headings and detailed discussions.</p>
                        </div>
                        <button type="button" className="btnAddSmall" onClick={addSection}>
                          + Add Section
                        </button>
                      </div>

                      {(form.contentEn?.sections || []).map((sec, idx) => (
                        <div key={idx} className="sectionCard">
                          <div className="sectionCardHead">
                            <b>SECTION {idx + 1}</b>
                            <button type="button" className="btnDeleteIcon" onClick={() => removeSection(idx)} title="Delete section">
                              ✕
                            </button>
                          </div>

                          <label>
                            <span>Heading</span>
                            <input
                              type="text"
                              placeholder="e.g. 1. The Covenant of Fajr"
                              value={sec.heading}
                              onChange={(e) => {
                                const updated = [...form.contentEn.sections];
                                updated[idx].heading = e.target.value;
                                (sectionDraft.markChanged(), setForm({
                                  ...form,
                                  contentEn: { ...form.contentEn, sections: updated },
                                }));
                              }}
                            />
                          </label>

                          <label style={{ marginTop: 8 }}>
                            <span>Body Paragraph</span>
                            <textarea
                              rows={4}
                              placeholder="Detailed explanation..."
                              value={sec.body}
                              onChange={(e) => {
                                const updated = [...form.contentEn.sections];
                                updated[idx].body = e.target.value;
                                (sectionDraft.markChanged(), setForm({
                                  ...form,
                                  contentEn: { ...form.contentEn, sections: updated },
                                }));
                              }}
                            />
                          </label>
                        </div>
                      ))}
                    </div>

                    <div className="subPanel">
                      <div className="sectionHeadMini">
                        <span>KEY TAKEAWAY &amp; PRACTICAL CHECKLIST</span>
                      </div>

                      <label>
                        <span>Key Takeaway</span>
                        <textarea
                          rows={2}
                          value={form.contentEn?.keyTakeaway || ""}
                          onChange={(e) =>
                            (sectionDraft.markChanged(), setForm({
                              ...form,
                              contentEn: { ...form.contentEn, keyTakeaway: e.target.value },
                            }))
                          }
                        />
                      </label>

                      <div className="checklistBuilder">
                        <div className="sectionHeadBetween">
                          <span>Action Steps ({form.contentEn?.checklist?.length || 0})</span>
                          <button type="button" className="btnAddSmall" onClick={addChecklistItem}>
                            + Add Step
                          </button>
                        </div>

                        {(form.contentEn?.checklist || []).map((item, idx) => (
                          <div key={idx} className="checklistItemRow">
                            <span className="checkBadge">{idx + 1}</span>
                            <input
                              type="text"
                              placeholder="Action step in English..."
                              value={item}
                              onChange={(e) => {
                                const updated = [...form.contentEn.checklist];
                                updated[idx] = e.target.value;
                                (sectionDraft.markChanged(), setForm({
                                  ...form,
                                  contentEn: { ...form.contentEn, checklist: updated },
                                }));
                              }}
                            />
                            <button type="button" className="btnDeleteIcon" onClick={() => removeChecklistItem(idx)}>
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>

                      <label style={{ marginTop: 14 }}>
                        <span>Closing Dua</span>
                        <textarea
                          rows={3}
                          value={form.contentEn?.closingDua || ""}
                          onChange={(e) =>
                            (sectionDraft.markChanged(), setForm({
                              ...form,
                              contentEn: { ...form.contentEn, closingDua: e.target.value },
                            }))
                          }
                        />
                      </label>
                    </div>
                  </>
                ) : (
                  /* TRANSLATION SECTIONS FOR ACTIVE LANGUAGE */
                  <>
                    <div className="subPanel">
                      <div className="sectionHeadMini">
                        <span>INTRODUCTION IN {activeLanguageName.toUpperCase()}</span>
                      </div>
                      <label>
                        <span>Intro Paragraph</span>
                        <textarea
                          rows={4}
                          placeholder={`Enter introduction in ${activeLanguageName}...`}
                          value={transIntro}
                          onChange={(e) => setTransIntro(e.target.value)}
                        />
                        {selectedBaseItem?.contentEn?.intro && (
                          <small className="baseRef">Base (English Intro): {selectedBaseItem.contentEn.intro}</small>
                        )}
                      </label>
                    </div>

                    <div className="subPanel">
                      <div className="sectionHeadBetween">
                        <div>
                          <span>BODY SECTIONS IN {activeLanguageName.toUpperCase()}</span>
                          <p>Translate each heading and paragraph.</p>
                        </div>
                        <button type="button" className="btnAddSmall" onClick={addSection}>
                          + Add Section
                        </button>
                      </div>

                      {transSections.map((sec, idx) => {
                        const baseSec = selectedBaseItem?.contentEn?.sections?.[idx];
                        return (
                          <div key={idx} className="sectionCard">
                            <div className="sectionCardHead">
                              <b>SECTION {idx + 1}</b>
                              <button type="button" className="btnDeleteIcon" onClick={() => removeSection(idx)} title="Delete section">
                                ✕
                              </button>
                            </div>

                            <label>
                              <span>Heading in {activeLanguageName}</span>
                              <input
                                type="text"
                                placeholder={`Heading in ${activeLanguageName}...`}
                                value={sec.heading}
                                onChange={(e) => {
                                  const updated = [...transSections];
                                  updated[idx].heading = e.target.value;
                                  setTransSections(updated);
                                }}
                              />
                              {baseSec?.heading && (
                                <small className="baseRef">Base: {baseSec.heading}</small>
                              )}
                            </label>

                            <label style={{ marginTop: 8 }}>
                              <span>Body Content in {activeLanguageName}</span>
                              <textarea
                                rows={4}
                                placeholder={`Body explanation in ${activeLanguageName}...`}
                                value={sec.body}
                                onChange={(e) => {
                                  const updated = [...transSections];
                                  updated[idx].body = e.target.value;
                                  setTransSections(updated);
                                }}
                              />
                              {baseSec?.body && (
                                <small className="baseRef">Base: {baseSec.body}</small>
                              )}
                            </label>
                          </div>
                        );
                      })}
                    </div>

                    <div className="subPanel">
                      <div className="sectionHeadMini">
                        <span>KEY TAKEAWAY &amp; CHECKLIST IN {activeLanguageName.toUpperCase()}</span>
                      </div>

                      <label>
                        <span>Key Takeaway</span>
                        <textarea
                          rows={2}
                          placeholder={`Key takeaway in ${activeLanguageName}...`}
                          value={transKeyTakeaway}
                          onChange={(e) => setTransKeyTakeaway(e.target.value)}
                        />
                        {selectedBaseItem?.contentEn?.keyTakeaway && (
                          <small className="baseRef">Base: {selectedBaseItem.contentEn.keyTakeaway}</small>
                        )}
                      </label>

                      <div className="checklistBuilder">
                        <div className="sectionHeadBetween">
                          <span>Action Steps ({transChecklist.length})</span>
                          <button type="button" className="btnAddSmall" onClick={addChecklistItem}>
                            + Add Step
                          </button>
                        </div>

                        {transChecklist.map((item, idx) => {
                          const baseItem = selectedBaseItem?.contentEn?.checklist?.[idx];
                          return (
                            <div key={idx} className="checklistItemRow">
                              <span className="checkBadge">{idx + 1}</span>
                              <div style={{ flex: 1 }}>
                                <input
                                  type="text"
                                  placeholder={`Action step in ${activeLanguageName}...`}
                                  value={item}
                                  onChange={(e) => {
                                    const updated = [...transChecklist];
                                    updated[idx] = e.target.value;
                                    setTransChecklist(updated);
                                  }}
                                />
                                {baseItem && <small className="baseRef" style={{ display: "block", marginTop: 2 }}>Base: {baseItem}</small>}
                              </div>
                              <button type="button" className="btnDeleteIcon" onClick={() => removeChecklistItem(idx)}>
                                ✕
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      <label style={{ marginTop: 14 }}>
                        <span>Closing Dua in {activeLanguageName}</span>
                        <textarea
                          rows={3}
                          placeholder={`Closing Dua in ${activeLanguageName}...`}
                          value={transClosingDua}
                          onChange={(e) => setTransClosingDua(e.target.value)}
                        />
                        {selectedBaseItem?.contentEn?.closingDua && (
                          <small className="baseRef">Base: {selectedBaseItem.contentEn.closingDua}</small>
                        )}
                      </label>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Bottom Submit Bar */}
            <div className="formFooter">
              <span className="formNotice">
                {language === "en"
                  ? form.id
                    ? "English base changes will immediately update live across Web & App."
                    : "New article will be added to the database."
                  : `Saving will store the ${activeLanguageName} version in database.`}
              </span>
              <SectionDraftControls draft={sectionDraft}/><button type="submit" className="btnSaveLarge" disabled={saving}>
                {saving
                  ? "Saving..."
                  : language === "en"
                    ? form.id
                      ? "Update Article"
                      : "Publish Article"
                    : `Save ${activeLanguageName} Translation`}
              </button>
            </div>
          </form>

          {/* RIGHT: Articles Management Library */}
          <section className="panel listPanel">
            <div className="listPanelHead">
              <div>
                <small>DATABASE INVENTORY</small>
                <h2>
                  {language === "en" ? "All Blog Articles" : `${activeLanguageName} Translation Status`}
                </h2>
              </div>
              <button type="button" className="btnNewSmall" onClick={handleNewArticle}>
                + New Article
              </button>
            </div>

            {/* Filters */}
            <div className="filterToolbar">
              <input
                type="text"
                placeholder="Search articles..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="searchInput"
              />
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="catSelect"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="countStatus">
              Showing <b>{filtered.length}</b> of <b>{items.length}</b> articles • <b>{currentTranslatedCount}</b> translated in {activeLanguageName}
            </div>

            {/* Table / List of Articles */}
            {loading ? (
              <div className="emptyState">Loading articles from database...</div>
            ) : filtered.length === 0 ? (
              <div className="emptyState">
                <b>No articles found.</b>
                <span>Try a different search term or click &ldquo;+ New Article&rdquo; to create one.</span>
              </div>
            ) : (
              <div className="articlesTableWrap">
                <table className="articlesTable">
                  <thead>
                    <tr>
                      <th style={{ width: 56 }}>Cover</th>
                      <th>Article Details</th>
                      <th style={{ textAlign: "center", width: 85 }}>{language.toUpperCase()} Status</th>
                      <th style={{ textAlign: "right", width: 110 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item) => {
                      const isCurrent = form.id === item.id;
                      const hasLangTranslation = Boolean(
                        language === "en"
                          ? true
                          : item.translations?.[language] || (language === "bn" && item.titleBn)
                      );
                      const displayTitle =
                        language === "en"
                          ? item.titleEn || item.titleBn
                          : item.translations?.[language]?.title || (language === "bn" ? item.titleBn : null) || item.titleEn;

                      return (
                        <tr key={item.id} className={isCurrent ? "activeRow" : ""}>
                          <td>
                            <img
                              src={item.image}
                              alt=""
                              className="tableThumb"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "/hadith-covers/forty-hadith-nawawi-cover.png";
                              }}
                            />
                          </td>
                          <td>
                            <div className="tableTitleBlock">
                              <strong className="titleEn">{displayTitle}</strong>
                              {language !== "en" && item.titleEn && displayTitle !== item.titleEn && (
                                <span className="titleEnSub">Base EN: {item.titleEn}</span>
                              )}
                              <div className="tableMeta">
                                <span className="categoryBadge">{item.categoryNameEn || item.category}</span>
                                <small>• {item.readTimeEn} • {item.date}</small>
                              </div>
                            </div>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            {language === "en" ? (
                              <button
                                type="button"
                                className={`pillToggle ${item.published ? "live" : "draft"}`}
                                onClick={() => handleToggle(item.id, "published")}
                                title="Click to toggle Published / Draft"
                              >
                                {item.published ? "Live" : "Draft"}
                              </button>
                            ) : (
                              <span className={`pillToggle ${hasLangTranslation ? "live" : "draft"}`}>
                                {hasLangTranslation ? `✓ ${language.toUpperCase()}` : "Missing"}
                              </span>
                            )}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <div className="actionRow">
                              <button
                                type="button"
                                className="btnEdit"
                                onClick={() => handleEditArticle(item)}
                              >
                                {language === "en"
                                  ? "Edit"
                                  : hasLangTranslation
                                    ? "Edit"
                                    : "Translate"}
                              </button>
                              {language === "en" && (
                                <button
                                  type="button"
                                  className="btnDelete"
                                  onClick={() => setDeleteTarget(item)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </section>

        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div className="modalOverlay" onClick={() => setDeleteTarget(null)}>
            <div className="modalBox" onClick={(e) => e.stopPropagation()}>
              <div className="modalIcon">⚠</div>
              <h3>Delete Blog Article?</h3>
              <p>
                Are you sure you want to permanently delete:
                <br />
                <strong>&ldquo;{deleteTarget.titleEn || deleteTarget.titleBn}&rdquo;</strong>?
                <br />
                This action cannot be undone and will remove all translations.
              </p>
              <div className="modalActions">
                <button
                  type="button"
                  className="btnCancel"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btnConfirmDelete"
                  onClick={executeDelete}
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Permanently Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <style>{`
        * {
          box-sizing: border-box;
        }

        .blogAdminWrap {
          min-height: 100vh;
          background: #f3f8f4;
          color: #173d2e;
          font-family: Arial, sans-serif;
        }

        .blogAdminWrap.embedded {
          background: #f7faf8;
        }

        .page {
          min-height: 100vh;
          padding: 24px;
        }

        .blogAdminWrap.embedded .page {
          padding: 16px;
        }

        /* Standard DeenIslam Green Header */
        header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 24px 30px;
          border-radius: 20px;
          background:
            radial-gradient(circle at 88% 15%, #e4bd4b35, transparent 26%),
            linear-gradient(135deg, #064b32, #088154);
          color: #fff;
          box-shadow: 0 16px 38px rgba(22, 69, 45, 0.16);
          margin-bottom: 18px;
        }

        header a {
          display: inline-block;
          margin-bottom: 6px;
          color: #d8eddf;
          text-decoration: none;
          font-size: 13px;
          font-weight: 600;
        }

        header a:hover {
          color: #fff;
          text-decoration: underline;
        }

        header small {
          display: block;
          color: #d9bd65;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.2px;
        }

        header h1 {
          margin: 4px 0 6px;
          font-size: 27px;
          font-weight: 800;
          letter-spacing: -0.3px;
        }

        header p {
          margin: 0;
          color: #dfeee5;
          font-size: 13px;
          line-height: 1.4;
        }

        header > b {
          min-width: 96px;
          padding: 12px 18px;
          border: 1px solid rgba(255, 255, 255, 0.28);
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.12);
          font-size: 26px;
          text-align: center;
          color: #fff;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        header > b span {
          display: block;
          margin-top: 2px;
          font-size: 9px;
          letter-spacing: 1px;
          font-weight: 800;
          color: #d9bd65;
        }

        /* Stats Strip */
        .statsStrip {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 18px;
        }

        .statCard {
          padding: 14px 16px;
          border-radius: 14px;
          background: #fff;
          border: 1px solid #dce8df;
          box-shadow: 0 4px 12px rgba(23, 61, 46, 0.04);
        }

        .statCard span {
          display: block;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.9px;
          color: #657e71;
        }

        .statCard b {
          display: block;
          margin: 4px 0 2px;
          font-size: 22px;
          font-weight: 800;
          color: #075b3b;
        }

        .statCard small {
          font-size: 10px;
          color: #83978b;
        }

        .statCard.activeLang b {
          color: #0b7f50;
        }

        .statCard.live b {
          color: #087a4d;
        }

        .statCard.featured b {
          color: #c68a0c;
        }

        /* Banners */
        .message {
          padding: 12px 16px;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 16px;
        }

        .message.success {
          background: #e2f5e8;
          color: #07633c;
          border: 1px solid #b7e3c5;
        }

        .message.error {
          background: #fde8e8;
          color: #a82828;
          border: 1px solid #f8b4b4;
        }

        /* 195 Languages Box */
        .languageBox {
          display: grid;
          grid-template-columns: 1.2fr 1.2fr auto;
          gap: 12px;
          align-items: flex-end;
          margin-bottom: 16px;
          padding: 14px 16px;
          border: 1px solid #cce1d2;
          border-radius: 16px;
          background: linear-gradient(135deg, #f0f8f3, #ffffff);
        }

        .languageBox label span {
          display: block;
          margin-bottom: 4px;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 0.8px;
          color: #087a4d;
        }

        .langStatusBadge {
          padding: 10px 14px;
          border-radius: 12px;
          background: #e4f3e8;
          text-align: center;
          align-self: flex-end;
          min-width: 100px;
        }

        .langStatusBadge b {
          display: block;
          font-size: 13px;
          font-weight: 900;
          color: #075b3b;
        }

        .langStatusBadge span {
          display: block;
          font-size: 9px;
          color: #63776c;
          margin-top: 2px;
        }

        .translationNotice {
          padding: 12px 14px;
          margin-bottom: 14px;
          border-radius: 12px;
          background: #fdf8eb;
          border: 1px solid #ebd8a6;
          color: #795b12;
          font-size: 12px;
          line-height: 1.45;
        }

        .translationSourceBanner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 14px;
          border-radius: 12px;
          background: #eef6f1;
          border: 1px solid #cfded4;
        }

        .translationSourceBanner small {
          display: block;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 0.8px;
          color: #087a4d;
        }

        .translationSourceBanner h4 {
          margin: 3px 0 0;
          font-size: 14px;
          color: #173d2e;
        }

        .langBadgePill {
          padding: 4px 10px;
          border-radius: 20px;
          background: #087a4d;
          color: #fff;
          font-size: 11px;
          font-weight: 800;
        }

        .baseRef {
          display: block;
          margin-top: 4px;
          font-size: 11px;
          color: #6d8477;
          background: #f7faf8;
          padding: 4px 8px;
          border-radius: 6px;
          border-left: 2px solid #a3c4b0;
        }

        /* Layout Grid */
        .layout {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(360px, 0.85fr);
          gap: 18px;
          align-items: start;
        }

        .panel {
          padding: 22px;
          border: 1px solid #dce8df;
          border-radius: 20px;
          background: #fff;
          box-shadow: 0 6px 20px rgba(23, 61, 46, 0.05);
        }

        .panelHead {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          padding-bottom: 16px;
          border-bottom: 1px solid #e5eee8;
          margin-bottom: 16px;
        }

        .panelHead small {
          display: block;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.1px;
          color: #b79335;
        }

        .panelHead h2 {
          margin: 4px 0 0;
          font-size: 19px;
          font-weight: 800;
          color: #07472e;
        }

        .headActions {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .btnNew {
          height: 36px;
          padding: 0 14px;
          border-radius: 8px;
          background: #edf6f0;
          color: #087a4d;
          font-size: 12px;
          font-weight: 700;
          border: 1px solid #c8e3d2;
          cursor: pointer;
        }

        .btnNew:hover {
          background: #d8ede0;
        }

        .btnSave {
          height: 36px;
          padding: 0 18px;
          border-radius: 8px;
          background: #087a4d;
          color: #fff;
          font-size: 13px;
          font-weight: 700;
          border: 0;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(8, 122, 77, 0.22);
        }

        .btnSave:hover {
          background: #06663f;
        }

        .btnSave:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* Form Sub-Tabs */
        .formTabs {
          display: flex;
          gap: 6px;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid #eef3f0;
          overflow-x: auto;
        }

        .tab {
          padding: 8px 13px;
          border-radius: 10px;
          background: #f4f8f5;
          color: #557263;
          border: 1px solid #dbe6df;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.15s ease;
        }

        .tab:hover {
          background: #e9f3ec;
          color: #075b3b;
        }

        .tab.active {
          background: #087a4d;
          color: #fff;
          border-color: #087a4d;
          box-shadow: 0 4px 10px rgba(8, 122, 77, 0.18);
        }

        /* Form Controls */
        .tabContent {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .fieldRow {
          display: grid;
          gap: 12px;
        }

        .grid2 {
          grid-template-columns: 1fr 1fr;
        }

        .grid3 {
          grid-template-columns: 1fr 1fr 1fr;
        }

        .grid4 {
          grid-template-columns: repeat(4, 1fr);
        }

        label {
          display: block;
        }

        label.wide {
          width: 100%;
        }

        label span {
          display: block;
          margin-bottom: 6px;
          font-size: 11px;
          font-weight: 700;
          color: #244b39;
        }

        input[type="text"],
        input[type="number"],
        select,
        textarea {
          width: 100%;
          padding: 10px 12px;
          border: 1px solid #cfddd3;
          border-radius: 10px;
          background: #fbfdfb;
          color: #173d2e;
          font-size: 13px;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
        }

        input[type="text"]:focus,
        input[type="number"]:focus,
        select:focus,
        textarea:focus {
          border-color: #087a4d;
          box-shadow: 0 0 0 3px rgba(8, 122, 77, 0.1);
          background: #fff;
        }

        textarea {
          resize: vertical;
          font-family: inherit;
          line-height: 1.5;
        }

        .arabicInput {
          font-family: "Traditional Arabic", "Amiri", "Lateef", "Scheherazade", serif;
          font-size: 18px;
          line-height: 1.9;
          text-align: right;
        }

        .toggleStrip {
          display: flex;
          gap: 20px;
          padding: 14px 16px;
          background: #f7faf8;
          border: 1px solid #dce8df;
          border-radius: 12px;
        }

        .checkboxLabel {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          cursor: pointer;
        }

        .checkboxLabel input {
          width: 17px;
          height: 17px;
          margin-top: 2px;
          accent-color: #087a4d;
        }

        .checkboxLabel span b {
          display: block;
          font-size: 12px;
          color: #074b30;
        }

        .checkboxLabel span small {
          display: block;
          color: #72877a;
          font-size: 10px;
        }

        /* Direct Image Upload Card & Dropzone */
        .uploadCard {
          padding: 16px;
          border: 1px solid #cce2d5;
          border-radius: 14px;
          background: #f4faf6;
          margin-bottom: 14px;
        }

        .uploadCardHeader {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
        }

        .uploadIconBadge {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: #d6ede0;
          color: #087a4d;
          display: grid;
          place-items: center;
          font-size: 18px;
          flex-shrink: 0;
        }

        .uploadCardHeader strong {
          display: block;
          font-size: 13px;
          color: #064b32;
        }

        .uploadCardHeader p {
          margin: 2px 0 0;
          font-size: 11px;
          color: #647a6d;
        }

        .dropzone {
          padding: 20px 16px;
          border: 2px dashed #087a4d;
          border-radius: 12px;
          background: #ffffff;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .dropzone:hover {
          background: #eaf6ef;
          border-color: #055e3a;
          transform: translateY(-1px);
        }

        .dropzone.uploading {
          opacity: 0.7;
          pointer-events: none;
          background: #f0f7f3;
        }

        .dropzoneContent {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .dropCloudIcon {
          font-size: 26px;
          margin-bottom: 2px;
        }

        .dropzoneContent b {
          font-size: 12.5px;
          color: #087a4d;
        }

        .dropzoneContent small {
          font-size: 11px;
          color: #72877a;
        }

        .previewHeaderBar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .previewHeaderBar small {
          margin-bottom: 0 !important;
        }

        .removeCoverButton {
          background: #fee2e2;
          border: 1px solid #fca5a5;
          color: #b91c1c;
          border-radius: 6px;
          padding: 3px 8px;
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s ease;
        }

        .removeCoverButton:hover {
          background: #fecaca;
        }

        /* Preset Images Grid */
        .presetSection {
          padding: 14px;
          border: 1px solid #dce8df;
          border-radius: 14px;
          background: #fafcfb;
        }

        .sectionHeadMini span,
        .sectionHeadBetween span {
          display: block;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.9px;
          color: #b79335;
        }

        .sectionHeadMini p,
        .sectionHeadBetween p {
          margin: 2px 0 8px;
          font-size: 11px;
          color: #6a7f73;
        }

        .sectionHeadBetween {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
        }

        .presetGrid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
        }

        .presetCard {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 6px;
          border-radius: 10px;
          background: #fff;
          border: 2px solid #e1ebe4;
          cursor: pointer;
          transition: all 0.15s ease;
          text-align: center;
        }

        .presetCard img {
          width: 100%;
          height: 64px;
          object-fit: cover;
          border-radius: 7px;
        }

        .presetCard span {
          display: block;
          margin-top: 5px;
          font-size: 10px;
          font-weight: 700;
          color: #274d3c;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          width: 100%;
        }

        .presetCard:hover {
          border-color: #087a4d;
          transform: translateY(-2px);
        }

        .presetCard.selected {
          border-color: #087a4d;
          background: #eaf6ef;
          box-shadow: 0 4px 12px rgba(8, 122, 77, 0.2);
        }

        .customImageBlock {
          margin-top: 10px;
        }

        .imageLivePreview {
          margin-top: 10px;
          padding: 10px;
          border-radius: 12px;
          background: #f7faf8;
          border: 1px dashed #cfded4;
        }

        .imageLivePreview small {
          display: block;
          font-size: 9px;
          font-weight: 800;
          color: #087a4d;
          margin-bottom: 6px;
        }

        .imageLivePreview img {
          width: 100%;
          max-height: 180px;
          object-fit: cover;
          border-radius: 8px;
        }

        /* Info box */
        .infoBox {
          padding: 12px 14px;
          border-radius: 12px;
          background: #fbf9f1;
          border: 1px solid #eadfc3;
        }

        .infoBox small {
          display: block;
          font-size: 9px;
          font-weight: 900;
          color: #9d7824;
          letter-spacing: 0.9px;
        }

        .infoBox p {
          margin: 3px 0 0;
          font-size: 11px;
          color: #645631;
          line-height: 1.45;
        }

        /* Subpanels in Tab 4 */
        .subPanel {
          padding: 16px;
          border: 1px solid #dce8df;
          border-radius: 14px;
          background: #fbfdfc;
        }

        .sectionCard {
          margin-top: 10px;
          padding: 14px;
          border: 1px solid #d2e4d8;
          border-radius: 12px;
          background: #fff;
        }

        .sectionCardHead {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
          padding-bottom: 6px;
          border-bottom: 1px solid #edf4f0;
        }

        .sectionCardHead b {
          font-size: 11px;
          color: #087a4d;
          letter-spacing: 0.8px;
        }

        .btnAddSmall {
          height: 28px;
          padding: 0 10px;
          border-radius: 6px;
          background: #e6f4ec;
          color: #087a4d;
          font-size: 11px;
          font-weight: 700;
          border: 1px solid #bedfcd;
          cursor: pointer;
        }

        .btnAddSmall:hover {
          background: #d4ebd9;
        }

        .btnDeleteIcon {
          width: 26px;
          height: 26px;
          padding: 0;
          border-radius: 6px;
          background: #fce8e8;
          color: #a82828;
          font-size: 11px;
          font-weight: 800;
          border: 1px solid #f6c0c0;
          cursor: pointer;
        }

        .btnDeleteIcon:hover {
          background: #f8d2d2;
        }

        .checklistBuilder {
          margin-top: 14px;
          padding-top: 12px;
          border-top: 1px solid #e7efe9;
        }

        .checklistItemRow {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 8px;
        }

        .checkBadge {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #087a4d;
          color: #fff;
          font-size: 10px;
          font-weight: 800;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .formFooter {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid #e5eee8;
        }

        .formNotice {
          font-size: 11px;
          color: #6a7f73;
        }

        .btnSaveLarge {
          height: 42px;
          padding: 0 24px;
          border-radius: 10px;
          background: #087a4d;
          color: #fff;
          font-size: 14px;
          font-weight: 800;
          border: 0;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(8, 122, 77, 0.25);
        }

        .btnSaveLarge:hover {
          background: #06663f;
        }

        .btnSaveLarge:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* RIGHT PANEL: ARTICLES INVENTORY */
        .listPanelHead {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 14px;
          border-bottom: 1px solid #e5eee8;
          margin-bottom: 14px;
        }

        .listPanelHead small {
          display: block;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.1px;
          color: #b79335;
        }

        .listPanelHead h2 {
          margin: 3px 0 0;
          font-size: 18px;
          font-weight: 800;
          color: #07472e;
        }

        .btnNewSmall {
          height: 32px;
          padding: 0 12px;
          border-radius: 8px;
          background: #087a4d;
          color: #fff;
          font-size: 11px;
          font-weight: 700;
          border: 0;
          cursor: pointer;
        }

        .filterToolbar {
          display: grid;
          grid-template-columns: 1fr 140px;
          gap: 8px;
          margin-bottom: 10px;
        }

        .countStatus {
          font-size: 11px;
          color: #72877a;
          margin-bottom: 10px;
        }

        .emptyState {
          padding: 36px 20px;
          text-align: center;
          border: 1px dashed #cfe0d5;
          border-radius: 14px;
          background: #fafcfb;
        }

        .emptyState b {
          display: block;
          font-size: 14px;
          color: #244b39;
        }

        .emptyState span {
          display: block;
          margin-top: 4px;
          font-size: 12px;
          color: #7a8f82;
        }

        .articlesTableWrap {
          max-height: 720px;
          overflow-y: auto;
          overflow-x: auto;
          border: 1px solid #e2ece5;
          border-radius: 12px;
        }

        .articlesTable {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
        }

        .articlesTable thead th {
          position: sticky;
          top: 0;
          background: #eff6f2;
          padding: 10px 12px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.6px;
          color: #315846;
          border-bottom: 1px solid #d8e5dc;
          text-align: left;
          z-index: 2;
        }

        .articlesTable tbody tr {
          border-bottom: 1px solid #edf3ef;
          transition: background-color 0.15s ease;
        }

        .articlesTable tbody tr:hover {
          background: #f7fbf8;
        }

        .articlesTable tbody tr.activeRow {
          background: #eaf5ee;
          border-left: 3px solid #087a4d;
        }

        .articlesTable td {
          padding: 10px 12px;
          vertical-align: middle;
        }

        .tableThumb {
          width: 44px;
          height: 34px;
          object-fit: cover;
          border-radius: 6px;
          border: 1px solid #d5e3da;
          display: block;
        }

        .tableTitleBlock {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 160px;
        }

        .tableTitleBlock .titleEn {
          font-size: 12px;
          color: #123c2a;
          line-height: 1.35;
        }

        .tableTitleBlock .titleEnSub {
          font-size: 10px;
          color: #7b9487;
          line-height: 1.25;
        }

        .tableMeta {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 2px;
        }

        .categoryBadge {
          padding: 2px 6px;
          border-radius: 6px;
          background: #edf6f0;
          color: #087a4d;
          font-size: 9px;
          font-weight: 700;
        }

        .tableMeta small {
          font-size: 10px;
          color: #84988c;
        }

        .pillToggle {
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
          border: 0;
          transition: all 0.15s ease;
          display: inline-block;
        }

        .pillToggle.live {
          background: #e2f5e8;
          color: #087a4d;
        }

        .pillToggle.draft {
          background: #fef3e2;
          color: #9c620e;
        }

        .actionRow {
          display: flex;
          gap: 5px;
          justify-content: flex-end;
        }

        .btnEdit {
          padding: 5px 10px;
          border-radius: 6px;
          background: #edf6f0;
          color: #087a4d;
          border: 1px solid #c7e3d1;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .btnEdit:hover {
          background: #d8ece0;
        }

        .btnDelete {
          padding: 5px 8px;
          border-radius: 6px;
          background: #fff2f2;
          color: #b32a2a;
          border: 1px solid #f6caca;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .btnDelete:hover {
          background: #fadcdc;
        }

        /* Delete Modal */
        .modalOverlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(8, 38, 25, 0.52);
          backdrop-filter: blur(3px);
        }

        .modalBox {
          width: min(440px, 100%);
          padding: 26px;
          border-radius: 20px;
          background: #fff;
          text-align: center;
          box-shadow: 0 25px 70px rgba(0, 0, 0, 0.28);
        }

        .modalIcon {
          width: 48px;
          height: 48px;
          margin: 0 auto 12px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: #fff0ed;
          color: #b54d3b;
          font-size: 22px;
          font-weight: 900;
        }

        .modalBox h3 {
          margin: 0;
          color: #173d2e;
          font-size: 19px;
        }

        .modalBox p {
          margin: 10px 0 20px;
          color: #65776e;
          font-size: 12px;
          line-height: 1.55;
        }

        .modalActions {
          display: flex;
          justify-content: center;
          gap: 10px;
        }

        .btnCancel {
          height: 38px;
          padding: 0 16px;
          border-radius: 8px;
          background: #f1f5f2;
          color: #4a6356;
          border: 1px solid #d5dfd8;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .btnConfirmDelete {
          height: 38px;
          padding: 0 18px;
          border-radius: 8px;
          background: #b53838;
          color: #fff;
          border: 0;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .btnConfirmDelete:hover {
          background: #9c2a2a;
        }

        /* Responsive Breakpoints */
        @media (max-width: 1080px) {
          .layout {
            grid-template-columns: 1fr;
          }
          .statsStrip {
            grid-template-columns: repeat(2, 1fr);
          }
          .languageBox {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 680px) {
          header {
            flex-direction: column;
            align-items: flex-start;
            gap: 14px;
            padding: 20px;
          }
          header > b {
            align-self: flex-start;
          }
          .grid2,
          .grid3,
          .grid4 {
            grid-template-columns: 1fr;
          }
          .presetGrid {
            grid-template-columns: repeat(2, 1fr);
          }
          .filterToolbar {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
