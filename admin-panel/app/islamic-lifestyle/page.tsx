"use client";
import PublicationTargets, { type PublicationTarget } from "../components/PublicationTargets";
import { SectionDraftControls, useSectionDraft } from "../components/SectionDraftControls";
import AdminLanguagePicker, {
  ADMIN_LANGUAGES,
} from "../components/AdminLanguagePicker";
import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { commitRichTextUploads } from "./RichTextEditor";
import BookPageBuilder from "../books/BookPageBuilder";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/$/, "");
type LifestylePage = {
  number: number;
  originalPage?: number;
  title?: string;
  reference?: string;
  description?: string;
  text?: string;
  markdown?: string;
  pages?: Array<{
    number: number;
    originalPage?: number;
    text?: string;
    markdown?: string;
  }>;
};
const empty = {
  id: "",
  kind: "category",
  section: "General Muslim Life",
  parentCategorySlug: "",
  order: 1,
  title: "",
  icon: "\uD83C\uDF3F",
  subtitle: "",
  surah: "",
  reference: "",
  arabic: "",
  meaning: "",
  lesson: "",
  introduction: "",
  lessons: "",
  actions: "",
  mistakes: "",
  checklist: "",
  practice: "",
  reflection: "",
  summary: "",
  sources: "",
  content: "",
  pages: [] as LifestylePage[],
  published: true,
};
type Form = typeof empty;

export default function LifestyleContentPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<Form>(empty),
    [items, setItems] = useState<any[]>([]),
    [token, setToken] = useState(""),
    [message, setMessage] = useState(""),
    [saving, setSaving] = useState(false),
    [deleteTarget, setDeleteTarget] = useState<any | null>(null),
    [deleting, setDeleting] = useState(false),
    [previewTarget, setPreviewTarget] = useState<any | null>(null),
    [chapterFilter, setChapterFilter] = useState("all"),
    [language, setLanguage] = useState("en"),
    [languages, setLanguages] =
      useState<Array<{ code: string; label: string; short: string }>>(
        ADMIN_LANGUAGES,
      ),
    [languageQuery, setLanguageQuery] = useState("");
 const sectionDraft = useSectionDraft(form, setForm, "islamic-lifestyle");

  useEffect(() => {
    setToken(sessionStorage.getItem("deenislam_admin_token") || "");
    fetch(API + "/api/translate/languages")
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j.data) && j.data.length) setLanguages(j.data);
      })
      .catch(() => undefined);
  }, []);
  const headers = () => ({
    "Content-Type": "application/json",
    Authorization: "Bearer " + token,
  });
  const load = async () => {
    if (!token) return;
    const r = await fetch(API + "/api/admin/islamic-lifestyle", {
        headers: headers(),
      }),
      j = await r.json();
    if (r.ok) setItems(j.data || []);
    else setMessage(j.message || "Unable to load content.");
  };
  useEffect(() => {
    if (token) void load();
  }, [token]);
  const lines = (value: string) =>
    value
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (language !== "en" && !form.id) {
      setMessage("Save the English base content first, then add translations.");
      return;
    }
    if (form.kind === "chapter" && !form.pages.length) {
      setMessage("Add at least one part and page before saving.");
      return;
    }
    setSaving(true);
    setMessage("");
    const body = {
      language,
      kind: form.kind,
      section: form.section,
      parentCategorySlug: form.parentCategorySlug,
      order: Number(form.order),
      title: form.title,
      icon: form.icon,
      subtitle: form.subtitle,
      published: form.published,
      pages: form.kind === "chapter" ? form.pages : [],
      quran: {
        surah: form.surah,
        reference: form.reference,
        arabic: form.arabic,
        meaning: form.meaning,
        lesson: form.lesson,
        url: form.reference
          .replace(/^Quran\s*/i, "https://quran.com/")
          .replace(":", "/"),
      },
      introduction:
        form.kind === "chapter"
          ? [form.content.trim()].filter(Boolean)
          : lines(form.introduction),
      lessons: lines(form.lessons),
      actions: lines(form.actions),
      mistakes: lines(form.mistakes),
      checklist: lines(form.checklist),
      practice: form.practice,
      reflection: form.reflection,
      summary: form.summary,
      sources: lines(form.sources).map((row) => {
        const [label, note, url] = row.split("|").map((x) => x.trim());
        return { label, note, url };
      }),
    };
    try {
      const r = await fetch(
          API + "/api/admin/islamic-lifestyle" + (form.id ? "/" + form.id : ""),
          {
            method: form.id ? "PUT" : "POST",
            headers: headers(),
            body: JSON.stringify(body),
          },
        ),
        j = await r.json();
      if (j.data?.status === "pending") { if (j.data.draft) setForm((current: any) => ({ ...current, ...j.data.draft }));  commitRichTextUploads(); setMessage(j.message || "Change submitted to Super Admin for approval."); return; }

      if (!r.ok) throw Error(j.message);
      commitRichTextUploads();
      if (language === "en") {
        setForm(empty);
        setLanguage("en");
      }
      setMessage(
        language === "en"
          ? "English content saved successfully."
          : `${languages.find((x) => x.code === language)?.label || language} translation saved successfully.`,
      );
      await load();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to save content.",
      );
    } finally {
      setSaving(false);
    }
  };
  const localizedForm = (x: any, code: string): Form => {
    const value = code === "en" ? x : x.translations?.[code] || {};
    return {
      id: x.id,
      kind: x.kind || "chapter",
      section: x.section || "General Muslim Life",
      parentCategorySlug: x.parentCategorySlug || "",
      order: x.order || 1,
      title: value.title || "",
      icon: x.icon || "\uD83C\uDF3F",
      subtitle: value.subtitle || "",
      surah: value.quran?.surah || "",
      reference: value.quran?.reference || "",
      arabic: value.quran?.arabic || "",
      meaning: value.quran?.meaning || "",
      lesson: value.quran?.lesson || "",
      introduction: (value.introduction || []).join("\n"),
      lessons: (value.lessons || []).join("\n"),
      actions: (value.actions || []).join("\n"),
      mistakes: (value.mistakes || []).join("\n"),
      checklist: (value.checklist || []).join("\n"),
      practice: value.practice || "",
      reflection: value.reflection || "",
      summary: value.summary || "",
      content: (value.introduction || []).join("\n\n"),
      pages:
        Array.isArray(value.pages) && value.pages.length
          ? value.pages
          : Array.isArray(x.pages)
            ? x.pages
            : [],
      sources: (value.sources || [])
        .map((s: any) => [s.label, s.note, s.url].join(" | "))
        .join("\n"),
      published: x.published !== false,
    };
  };
  const selectLanguage = (code: string) => {
    setLanguage(code);
    if (form.id) {
      const item = items.find((x) => x.id === form.id);
      if (item) setForm(localizedForm(item, code));
      setMessage(
        code === "en"
          ? "Editing the English base content."
          : itemLanguageMessage(code),
      );
      return;
    }
    setMessage(
      code === "en"
        ? "Create new English base content below."
        : "Language selected. Now choose an existing category or chapter to translate.",
    );
  };
  const chooseTranslationItem = (id: string) => {
    const item = items.find((x) => x.id === id);
    if (!item) return;
    setForm(localizedForm(item, language));
    setMessage(
      item.translations?.[language]
        ? `Editing saved ${languages.find((x) => x.code === language)?.label || language} translation.`
        : `Add ${languages.find((x) => x.code === language)?.label || language} translation for ${item.title}.`,
    );
    requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
  const itemLanguageMessage = (code: string) => {
    const name =
        languages.find((x) => x.code === code)?.label || code.toUpperCase(),
      item = items.find((x) => x.id === form.id);
    return item?.translations?.[code]
      ? `Editing saved ${name} translation.`
      : `Add the ${name} translation. Empty fields will fall back to English in the app.`;
  };
  const edit = (x: any) => {
    setForm(localizedForm(x, language));
    setMessage(
      language === "en"
        ? "Editing English: " + x.title
        : itemLanguageMessage(language),
    );
    requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
  const confirmDelete = async () => {
    const target = deleteTarget;
    if (!target) return;
    setDeleting(true);
    setMessage("");
    try {
      const response = await fetch(
          API + "/api/admin/islamic-lifestyle/" + target.id,
          { method: "DELETE", headers: headers() },
        ),
        body = await response.json();
      if (!response.ok) throw Error(body.message || "Delete failed.");
      if (form.id === target.id) setForm(empty);
      setDeleteTarget(null);
      setMessage(
        target.kind === "category"
          ? "Category deleted successfully."
          : "Chapter deleted successfully.",
      );
      await load();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to delete content.",
      );
    } finally {
      setDeleting(false);
    }
  };
  const field = (key: keyof Form, label: string, wide = false) => (
    <label className={wide ? "wide" : ""}>
      <span>{label}</span>
      <input
        value={String(form[key])}
        onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, [key]: e.target.value }))}
      />
    </label>
  );
  const area = (key: keyof Form, label: string) => (
    <label className="wide">
      <span>{label}</span>
      <textarea
        value={String(form[key])}
        onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, [key]: e.target.value }))}
      />
    </label>
  );
  const activeLanguageName =
    languages.find((x) => x.code === language)?.label || language.toUpperCase();
  const languageItems =
    language === "en"
      ? items
      : items
          .filter((x) => x.translations?.[language])
          .map((x) => {
            const translated = x.translations[language];
            return {
              ...x,
              ...translated,
              quran: translated.quran || x.quran,
              language,
            };
          });
  const categories = languageItems.filter((x) => x.kind === "category");
  const chapters = languageItems.filter((x) => x.kind === "chapter");
  const visibleChapters =
    chapterFilter === "all"
      ? chapters
      : chapters.filter((x) => x.parentCategorySlug === chapterFilter);
  const categoryName = (slug: string) =>
    categories.find((x) => x.slug === slug)?.title ||
    items.find((x) => x.slug === slug)?.title ||
    "Unassigned category";
  return (
    <main className="page">
      <header>
        <div>
          <Link href="/">{"\u2039"} Back to Dashboard</Link>
          <p>CONTENT MANAGEMENT</p>
          <h1>Lifestyle Categories</h1>
          <span>
            Create and organize app categories, then add chapters inside each
            category.
          </span>
        </div>
        <div className="count">
          <b>{categories.length}</b>
          <small>Categories</small>
        </div>
      </header>
      {message && <div className="message">{message}</div>}
      <div className="layout">
        <form ref={formRef} onSubmit={save} className="panel">
          <div className="panelHead">
            <div>
              <small>
                {form.id
                  ? "EDIT LIFESTYLE CONTENT"
                  : form.kind === "category"
                    ? "LIFESTYLE CARD FORM"
                    : "NEW CHAPTER FORM"}
              </small>
              <h2>
                {form.kind === "category"
                  ? "Create Lifestyle Card"
                  : "Create Chapter"}
              </h2>
            </div>
            <button disabled={saving}>{saving ? "Saving..." : "Save"}</button>
          </div>
          <section className="languageWorkspace">
            <div className="languageWorkspaceTop">
              <div>
                <small>CONTENT LANGUAGE</small>
                <h3>
                  {languages.find((x) => x.code === language)?.label ||
                    language.toUpperCase()}
                </h3>
                <p>
                  {language === "en"
                    ? "English is the base content and fallback for every language."
                    : form.id
                      ? items.find((x) => x.id === form.id)?.translations?.[
                          language
                        ]
                        ? "Saved translation - edit and save changes."
                        : "Translation not added yet - enter localized content below."
                      : `Showing saved ${activeLanguageName} results. Choose existing content below to add a translation.`}
                </p>
              </div>
              <div
                className={
                  language === "en" ? "languageStatus base" : "languageStatus"
                }
              >
                {language === "en"
                  ? "BASE"
                  : items.find((x) => x.id === form.id)?.translations?.[
                        language
                      ]
                    ? "COMPLETE"
                    : "MISSING"}
              </div>
            </div>
            <div className="languageControls single">
              <label>
                <span>Select content language</span>
                <AdminLanguagePicker
                  section="Islamic Lifestyle"
                  value={language}
                  onChange={selectLanguage}
                  statusFor={(code) =>
                    code === "en"
                      ? "Original English content Â· Available"
                      : items.some((x) => x.translations?.[code])
                        ? `${items.filter((x) => x.translations?.[code]).length} items translated`
                        : "Not uploaded yet"
                  }
                  completeFor={(code) =>
                    code === "en" ||
                    items.some((x) => Boolean(x.translations?.[code]))
                  }
                />
                <small>Click to choose from all 195 languages.</small>
              </label>
              {language !== "en" && (
                <label>
                  <span>Choose category or chapter to translate</span>
                  <select
                    aria-label="Choose content to translate"
                    value={form.id}
                    onChange={(e) => chooseTranslationItem(e.target.value)}
                  >
                    <option value="">Select existing content...</option>
                    <optgroup label="Lifestyle categories">
                      {items
                        .filter((x) => x.kind === "category")
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.title}
                            {x.translations?.[language]
                              ? " - Translation saved"
                              : ""}
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Chapters">
                      {items
                        .filter((x) => x.kind === "chapter")
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {String(x.order || 1).padStart(2, "0")} - {x.title}
                            {x.translations?.[language]
                              ? " - Translation saved"
                              : ""}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                  <small>
                    Select the English item that this translation belongs to.
                  </small>
                </label>
              )}
            </div>
            {form.id && (
              <div className="translationProgress">
                <b>
                  {1 +
                    Object.keys(
                      items.find((x) => x.id === form.id)?.translations || {},
                    ).length}
                </b>
                <span>languages completed for this item</span>
                <div>
                  {[
                    "en",
                    ...Object.keys(
                      items.find((x) => x.id === form.id)?.translations || {},
                    ),
                  ]
                    .slice(0, 12)
                    .map((code) => (
                      <i key={code}>{code.toUpperCase()}</i>
                    ))}
                </div>
              </div>
            )}
          </section>
          <div className="grid">
            <label>
              <span>Content type</span>
              <select
                value={form.kind}
                onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, kind: e.target.value }))}
              >
                <option value="category">Category card</option>
                <option value="chapter">Chapter inside category</option>
              </select>
            </label>
            <label>
              <span>Section</span>
              <select
                value={form.section}
                onChange={(e) => (sectionDraft.markChanged(), setForm({ ...form, section: e.target.value }))}
              >
                <option>Core Islamic Living</option>
                <option>General Muslim Life</option>
                <option>Islamic Educator Life</option>
              </select>
            </label>
            {form.kind === "chapter" && (
              <label className="wide">
                <span>Parent category</span>
                <select
                  required
                  value={form.parentCategorySlug}
                  onChange={(e) =>
                    (sectionDraft.markChanged(), setForm({ ...form, parentCategorySlug: e.target.value }))
                  }
                >
                  <option value="">Select category</option>
                  {categories.map((x) => (
                    <option key={x.slug} value={x.slug}>
                      {x.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {field(
              "title",
              form.kind === "category"
                ? "Category title"
                : "Part collection title",
            )}
            {field("subtitle", "Short subtitle")}
            {field("icon", "Icon / emoji")}
            {field("order", "Display order")}
            {form.kind === "category" && (
              <>
                {area(
                  "introduction",
                  "Category overview (one paragraph per line)",
                )}
                {area("lessons", "Key guidance (one item per line)")}
              </>
            )}
            {form.kind === "chapter" && (
              <div className="wide contentUpload">
                <span>Parts and Pages</span>
                <small>
                  Create parts inside this category item, then add one or more
                  pages inside every part.
                </small>
                <BookPageBuilder
                  pages={form.pages}
                  content={form.content}
                  api={API}
                  token={token}
                  language={language}
                  recordId={form.id || "new-lifestyle"}
                  kind="structured-book"
                  onMessage={setMessage}
                  onChange={(pages, content) =>
                    (sectionDraft.markChanged(), setForm((current) => ({ ...current, pages, content })))
                  }
                />
              </div>
            )}
            <PublicationTargets value={(form as typeof form & { publicationTargets?: PublicationTarget[] }).publicationTargets} published={form.published !== false} onChange={publicationTargets => { sectionDraft.markChanged(); setForm(current => ({ ...current, publicationTargets, published: publicationTargets.length > 0 })); }} />
          </div>
          <div className="formActions">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setForm(empty);
                setLanguage("en");
              }}
            >
              Clear form
            </button>
          </div>
          {form.kind === "category" && (
            <div className="livePreview">
              <div className="previewLabel">
                <span>LIVE APP CARD PREVIEW</span>
                <small>Updates while you type</small>
              </div>
              <div className="mobileCard">
                <div className="mobileIcon">{form.icon || "\uD83C\uDF3F"}</div>
                <b>{form.title || "Lifestyle category title"}</b>
                <p>
                  {form.subtitle ||
                    "A short description of this lifestyle category"}
                </p>
                <span>Open guide {"\u203A"}</span>
              </div>
            </div>
          )}
        
<div className="adminBottomSaveActions"><SectionDraftControls draft={sectionDraft}/><button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</button></div>
</form>
        <section className="panel list">
          <div className="panelHead">
            <div>
              <small>APP STRUCTURE</small>
              <h2>Categories & chapters</h2>
            </div>
          </div>
          <div className="chapterLibrary">
            <div className="libraryHead">
              <div>
                <small>CHAPTER CONTENT LIBRARY</small>
                <h3>Saved {activeLanguageName} chapter content</h3>
                <p>
                  {language === "en"
                    ? "English base content."
                    : `Only chapters with a saved ${activeLanguageName} translation are shown.`}
                </p>
              </div>
              <b>{chapters.length}</b>
            </div>
            <select
              className="chapterFilter"
              value={chapterFilter}
              onChange={(event) => setChapterFilter(event.target.value)}
            >
              <option value="all">All categories ({chapters.length})</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.title} (
                  {
                    chapters.filter(
                      (chapter) => chapter.parentCategorySlug === category.slug,
                    ).length
                  }
                  )
                </option>
              ))}
            </select>
            <div className="chapterContentList">
              {visibleChapters.length ? (
                visibleChapters.map((chapter) => (
                  <article className="chapterContentCard" key={chapter.id}>
                    <div className="chapterContentNumber">
                      {String(chapter.order || 1).padStart(2, "0")}
                    </div>
                    <div className="chapterContentCopy">
                      <small>{categoryName(chapter.parentCategorySlug)}</small>
                      <b>{chapter.title}</b>
                      <span>
                        {chapter.subtitle || "No subtitle"} •{" "}
                        {chapter.published ? "Published" : "Draft"}
                      </span>
                    </div>
                    <div className="chapterContentActions">
                      <button
                        type="button"
                        className="viewButton"
                        onClick={() => setPreviewTarget(chapter)}
                      >
                        View
                      </button>
                      <button type="button" onClick={() => edit(chapter)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="delete"
                        onClick={() => setDeleteTarget(chapter)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="emptyChapters">
                  <b>No {activeLanguageName} chapter content yet</b>
                  <span>
                    Select “Chapter inside category” in the form and create the
                    first chapter.
                  </span>
                </div>
              )}
            </div>
          </div>
          {[
            "Core Islamic Living",
            "General Muslim Life",
            "Islamic Educator Life",
          ].map((section) => (
            <div key={section}>
              <h3>{section}</h3>
              {categories
                .filter((x) => x.section === section)
                .map((cat) => (
                  <article key={cat.id}>
                    <div className="cat">
                      <i>{cat.icon}</i>
                      <div>
                        <b>{cat.title}</b>
                        <small>
                          {
                            languageItems.filter(
                              (ch) =>
                                ch.kind === "chapter" &&
                                ch.parentCategorySlug === cat.slug,
                            ).length
                          }{" "}
                          chapters {"\u2022"}{" "}
                          {cat.published ? "Published" : "Draft"}
                        </small>
                      </div>
                      <div>
                        <button onClick={() => edit(cat)}>Edit</button>
                        <button
                          className="delete"
                          onClick={() => setDeleteTarget(cat)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    {languageItems
                      .filter(
                        (ch) =>
                          ch.kind === "chapter" &&
                          ch.parentCategorySlug === cat.slug,
                      )
                      .map((ch) => (
                        <div className="chapter" key={ch.id}>
                          <span>{String(ch.order).padStart(2, "0")}</span>
                          <b>{ch.title}</b>
                          <button onClick={() => edit(ch)}>Edit</button>
                          <button
                            className="delete"
                            onClick={() => setDeleteTarget(ch)}
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                  </article>
                ))}
            </div>
          ))}
        </section>
      </div>
      {previewTarget && (
        <div className="previewModal" role="dialog" aria-modal="true">
          <div className="previewDialog">
            <div className="previewTop">
              <div>
                <small>{categoryName(previewTarget.parentCategorySlug)}</small>
                <h2>{previewTarget.title}</h2>
                <p>{previewTarget.subtitle}</p>
              </div>
              <button type="button" onClick={() => setPreviewTarget(null)}>
                x
              </button>
            </div>
            <iframe
              title={previewTarget.title}
              sandbox=""
              srcDoc={`<!doctype html><html><head><meta charset="utf-8"><style>body{padding:22px;font:16px/1.75 Arial;color:#29483a}h1,h2,h3,h4{color:#075b3b}blockquote{padding:12px 16px;border-left:4px solid #c6a64d;background:#fff9e7}img{max-width:100%;height:auto;border-radius:12px}a{color:#087a4d}</style></head><body>${previewTarget.introduction?.join("") || "<p>No chapter content.</p>"}</body></html>`}
            />
            <div className="previewActions">
              <button
                type="button"
                className="secondary"
                onClick={() => setPreviewTarget(null)}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewTarget(null);
                  edit(previewTarget);
                }}
              >
                Edit chapter
              </button>
            </div>
          </div>
        </div>
      )}
      {deleteTarget && (
        <div className="deleteModal" role="dialog" aria-modal="true">
          <div className="deleteDialog">
            <div className="deleteIcon">!</div>
            <h3>Delete {deleteTarget.title}?</h3>
            <p>
              {deleteTarget.kind === "category"
                ? "This category card will be deleted only when it has no chapters."
                : "This chapter will be permanently deleted."}
            </p>
            <div>
              <button
                type="button"
                className="secondary"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="delete"
                disabled={deleting}
                onClick={() => void confirmDelete()}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
      <style jsx>{`
        * {
          box-sizing: border-box;
        }
        .languageWorkspace {
          margin-bottom: 18px;
          padding: 16px;
          border: 1px solid #cfe1d5;
          border-radius: 16px;
          background: linear-gradient(135deg, #f1f9f3, #fff);
        }
        .languageWorkspaceTop {
          display: flex;
          gap: 16px;
          align-items: flex-start;
        }
        .languageWorkspaceTop > div:first-child {
          flex: 1;
        }
        .languageWorkspaceTop small {
          font-size: 9px;
          letter-spacing: 1.2px;
          font-weight: 900;
          color: #a17e24;
        }
        .languageWorkspaceTop h3 {
          margin: 5px 0 3px;
          font-size: 20px;
        }
        .languageWorkspaceTop p {
          margin: 0;
          color: #6d7e75;
          font-size: 11px;
          line-height: 1.5;
        }
        .languageStatus {
          padding: 7px 10px;
          border-radius: 999px;
          background: #fff0e9;
          color: #a14f39;
          font-size: 9px;
          font-weight: 900;
        }
        .languageStatus.base {
          background: #e1f2e7;
          color: #087a4d;
        }
        .languageControls {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 9px;
          margin-top: 13px;
        }
        .languageControls input,
        .languageControls select {
          background: #fff;
        }
        .languageControls.single {
          grid-template-columns: 1fr;
        }
        .languageControls.single label span {
          display: block;
          margin-bottom: 6px;
          font-size: 11px;
          font-weight: 800;
          color: #275342;
        }
        .languageControls.single label small {
          display: block;
          margin-top: 6px;
          color: #718078;
          font-size: 9px;
        }
        .translationProgress {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid #dce9df;
        }
        .translationProgress > b {
          font-size: 18px;
          color: #087a4d;
        }
        .translationProgress > span {
          font-size: 10px;
          color: #64776d;
        }
        .translationProgress > div {
          display: flex;
          gap: 4px;
          margin-left: auto;
          flex-wrap: wrap;
          justify-content: flex-end;
        }
        .translationProgress i {
          padding: 4px 6px;
          border-radius: 6px;
          background: #e4f3e8;
          color: #087a4d;
          font-size: 8px;
          font-style: normal;
          font-weight: 900;
        }
        @media (max-width: 650px) {
          .languageControls {
            grid-template-columns: 1fr;
          }
          .translationProgress {
            align-items: flex-start;
            flex-wrap: wrap;
          }
          .translationProgress > div {
            width: 100%;
            justify-content: flex-start;
          }
        }
        .chapterLibrary {
          margin-bottom: 24px;
          padding: 16px;
          border: 1px solid #dce8df;
          border-radius: 17px;
          background: #f7fbf8;
        }
        .libraryHead {
          display: flex;
          align-items: center;
        }
        .libraryHead > div {
          flex: 1;
        }
        .libraryHead small {
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          color: #a17e24;
        }
        .libraryHead h3 {
          margin: 4px 0;
          border: 0;
          padding: 0;
          font-size: 18px;
        }
        .libraryHead p {
          margin: 4px 0 0;
          color: #718078;
          font-size: 11px;
        }
        .libraryHead > b {
          width: 42px;
          height: 42px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          background: #e2f3e7;
          color: #087a4d;
          font-size: 17px;
        }
        .chapterFilter {
          margin: 13px 0;
          background: #fff;
        }
        .chapterContentList {
          display: grid;
          gap: 9px;
        }
        .chapterContentCard {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px;
          border: 1px solid #dce8df;
          border-radius: 13px;
          background: #fff;
        }
        .chapterContentNumber {
          width: 35px;
          height: 35px;
          border-radius: 11px;
          display: grid;
          place-items: center;
          background: #087a4d;
          color: #fff;
          font-size: 10px;
          font-weight: 900;
        }
        .chapterContentCopy {
          min-width: 0;
          flex: 1;
        }
        .chapterContentCopy small,
        .chapterContentCopy b,
        .chapterContentCopy span {
          display: block;
        }
        .chapterContentCopy small {
          font-size: 8px;
          color: #a17e24;
          font-weight: 900;
          text-transform: uppercase;
        }
        .chapterContentCopy b {
          margin-top: 3px;
          font-size: 12px;
        }
        .chapterContentCopy span {
          margin-top: 3px;
          color: #718078;
          font-size: 9px;
        }
        .chapterContentActions {
          display: flex;
          gap: 5px;
        }
        .chapterContentActions button {
          padding: 7px 8px;
          font-size: 10px;
          margin: 0;
        }
        .viewButton {
          background: #e7f4ea !important;
          color: #087a4d !important;
        }
        .emptyChapters {
          padding: 25px;
          text-align: center;
          border: 1px dashed #bfd2c5;
          border-radius: 13px;
          background: #fff;
        }
        .emptyChapters b,
        .emptyChapters span {
          display: block;
        }
        .emptyChapters span {
          margin-top: 5px;
          color: #718078;
          font-size: 10px;
        }
        .previewModal {
          position: fixed;
          inset: 0;
          z-index: 1001;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(10, 35, 25, 0.58);
          backdrop-filter: blur(3px);
        }
        .previewDialog {
          width: min(760px, 100%);
          height: min(760px, 90vh);
          padding: 18px;
          border-radius: 22px;
          background: #fff;
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 80px rgba(0, 0, 0, 0.28);
        }
        .previewTop {
          display: flex;
          align-items: flex-start;
          padding: 3px 4px 13px;
        }
        .previewTop > div {
          flex: 1;
        }
        .previewTop small {
          font-size: 9px;
          font-weight: 900;
          color: #a17e24;
        }
        .previewTop h2 {
          margin: 4px 0;
        }
        .previewTop p {
          margin: 0;
          color: #718078;
        }
        .previewTop > button {
          width: 34px;
          height: 34px;
          padding: 0;
          border-radius: 50%;
          background: #e7f4ea;
          color: #173d2e;
        }
        .previewDialog iframe {
          width: 100%;
          flex: 1;
          border: 1px solid #dce8df;
          border-radius: 14px;
          background: #fff;
        }
        .previewActions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          padding-top: 13px;
        }
        @media (max-width: 700px) {
          .chapterContentCard {
            align-items: flex-start;
            flex-wrap: wrap;
          }
          .chapterContentActions {
            width: 100%;
            justify-content: flex-end;
          }
        }
        .deleteModal {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(10, 35, 25, 0.52);
          backdrop-filter: blur(3px);
        }
        .deleteDialog {
          width: min(420px, 100%);
          padding: 25px;
          border-radius: 22px;
          background: #fff;
          text-align: center;
          box-shadow: 0 24px 70px rgba(0, 0, 0, 0.24);
        }
        .deleteDialog .deleteIcon {
          width: 48px;
          height: 48px;
          margin: 0 auto 12px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: #fff0ed;
          color: #b54d3b;
          font-size: 24px;
          font-weight: 900;
        }
        .deleteDialog h3 {
          margin: 0;
          color: #173d2e;
          font-size: 20px;
        }
        .deleteDialog p {
          margin: 10px 0 20px;
          color: #65776e;
          line-height: 1.55;
        }
        .deleteDialog > div:last-child {
          display: flex;
          justify-content: center;
          gap: 10px;
        }
        .deleteDialog button {
          min-width: 100px;
        }
        .page {
          min-height: 100vh;
          padding: 28px;
          background: #f3f8f4;
          color: #173d2e;
          font-family: Arial;
        }
        header {
          max-width: 1400px;
          margin: auto;
          padding: 25px 28px;
          border-radius: 22px;
          background: #075b3b;
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        header a {
          color: #d8eddf;
          text-decoration: none;
        }
        header p,
        .panelHead small {
          font-size: 10px;
          letter-spacing: 1.4px;
          font-weight: 800;
          color: #b79335;
        }
        header h1 {
          margin: 6px 0;
          font-size: 30px;
        }
        .count {
          width: 90px;
          height: 70px;
          border-radius: 17px;
          background: #ffffff18;
          display: grid;
          place-items: center;
        }
        .count b {
          font-size: 25px;
        }
        .count small {
          margin-top: -15px;
        }
        .message {
          max-width: 1400px;
          margin: 14px auto;
          padding: 13px;
          border-radius: 12px;
          background: #e2f3e7;
          color: #075b3b;
        }
        .layout {
          max-width: 1400px;
          margin: 18px auto;
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 18px;
        }
        .panel {
          padding: 22px;
          border: 1px solid #dce8df;
          border-radius: 20px;
          background: white;
          box-shadow: 0 6px 20px #173d2e0d;
        }
        .panelHead {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 18px;
        }
        .panelHead h2 {
          margin: 4px 0;
        }
        .grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 13px;
        }
        .wide {
          grid-column: 1/-1;
        }
        label span {
          display: block;
          margin-bottom: 6px;
          font-size: 12px;
          font-weight: 700;
        }
        input,
        select,
        textarea {
          width: 100%;
          padding: 11px;
          border: 1px solid #cfddd3;
          border-radius: 10px;
          background: #fbfdfb;
        }
        textarea {
          min-height: 90px;
          resize: vertical;
        }
        button {
          padding: 10px 15px;
          border: 0;
          border-radius: 10px;
          background: #087a4d;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }
        .formActions {
          margin-top: 15px;
        }
        .secondary {
          background: #edf4ef;
          color: #275342;
        }
        .livePreview {
          margin-top: 20px;
          padding: 16px;
          border-radius: 17px;
          background: #f2f8f4;
          border: 1px dashed #b8d3c0;
        }
        .previewLabel {
          margin-bottom: 12px;
          display: flex;
          justify-content: space-between;
        }
        .previewLabel span {
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          color: #087a4d;
        }
        .previewLabel small {
          color: #7a8b82;
        }
        .mobileCard {
          width: 230px;
          min-height: 190px;
          padding: 16px;
          border-radius: 20px;
          background: #fff;
          border: 1px solid #dbe7de;
          box-shadow: 0 5px 12px #173d2e18;
          display: flex;
          flex-direction: column;
        }
        .mobileIcon {
          width: 48px;
          height: 48px;
          border-radius: 15px;
          background: #e8f5eb;
          display: grid;
          place-items: center;
          font-size: 25px;
        }
        .mobileCard b {
          margin-top: 13px;
          font-size: 15px;
          line-height: 20px;
        }
        .mobileCard p {
          margin: 7px 0;
          font-size: 11px;
          line-height: 16px;
          color: #718078;
        }
        .mobileCard > span {
          margin-top: auto;
          font-size: 10px;
          font-weight: 900;
          color: #087a4d;
        }
        .markdownToolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          padding: 9px;
          border: 1px solid #292929;
          border-bottom: 0;
          border-radius: 9px 9px 0 0;
          background: #303030;
        }
        .markdownToolbar button {
          height: 34px;
          padding: 5px 10px;
          border: 1px solid #555;
          border-radius: 6px;
          background: #3b3b3b;
          color: #fff;
          display: flex;
          align-items: center;
          gap: 6px;
          font:
            600 11px Arial,
            sans-serif;
        }
        .markdownToolbar button b,
        .markdownToolbar button em {
          min-width: 13px;
          font:
            700 14px Georgia,
            serif;
          color: #d9f0e0;
        }
        .markdownToolbar button:hover {
          background: #505050;
          border-color: #777;
        }
        .hiddenImageInput {
          display: none;
        }
        .markdownToolbar button:disabled {
          opacity: 0.55;
          cursor: wait;
        }
        .markdownToolbar button:active {
          transform: translateY(1px);
          background: #087a4d;
        }
        .markdownToolbar button:focus-visible {
          outline: 2px solid #8bd5a8;
          outline-offset: 1px;
        }
        .markdownToolbar button.selected {
          background: #087a4d;
          border-color: #20a46e;
          color: #fff;
        }
        .instantPreview {
          border: 1px solid #b8d3c0;
          border-top: 0;
          background: #fff;
        }
        .instantPreview > div {
          padding: 7px 11px;
          background: #e6f3e9;
          display: flex;
          justify-content: space-between;
        }
        .instantPreview > div b {
          font-size: 9px;
          letter-spacing: 0.8px;
          color: #087a4d;
        }
        .instantPreview > div span {
          font-size: 9px;
          color: #718078;
        }
        .instantPreview article {
          max-height: 180px;
          overflow: auto;
          padding: 13px 16px;
          line-height: 1.65;
          color: #203f31;
        }
        .instantPreview article h1,
        .instantPreview article h2,
        .instantPreview article h3 {
          color: #075b3b;
        }
        .instantPreview article img {
          max-width: 100%;
          border-radius: 9px;
        }
        .instantPreview + input + textarea,
        .markdownToolbar + input + textarea {
          border-radius: 0 0 11px 11px;
        }
        .markdownHelp {
          margin-top: 10px;
          padding: 13px;
          border-radius: 12px;
          background: #fff8df;
          border: 1px solid #ead99b;
          display: grid;
          gap: 7px;
          font-size: 11px;
          color: #594e2d;
        }
        .markdownPreview {
          margin-top: 13px;
          border: 1px solid #d6e4da;
          border-radius: 14px;
          overflow: hidden;
          background: #fff;
        }
        .markdownPreview > div {
          padding: 10px 13px;
          background: #075b3b;
          color: #fff;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .markdownPreview > div > b {
          font-size: 9px;
          letter-spacing: 1px;
        }
        .markdownPreview > div button {
          padding: 5px 9px;
          background: #ffffff22;
        }
        .markdownPreview article {
          padding: 20px;
          line-height: 1.75;
          color: #263f34;
        }
        .markdownPreview article h1,
        .markdownPreview article h2,
        .markdownPreview article h3,
        .markdownPreview article h4 {
          color: #075b3b;
        }
        .markdownPreview article img {
          max-width: 100%;
          border-radius: 10px;
        }
        .markdownPreview article blockquote {
          margin-left: 0;
          padding: 10px 15px;
          border-left: 4px solid #b89536;
          background: #fff9e7;
        }
        .contentUpload small {
          display: block;
          margin: -1px 0 8px;
          color: #73837a;
          font-weight: 400;
          line-height: 1.5;
        }
        .richEditor {
          min-height: 440px;
          padding: 20px;
          border: 1px solid #cfddd3;
          border-radius: 0 0 11px 11px;
          background: #fff;
          color: #203f31;
          font:
            16px/1.75 Arial,
            sans-serif;
          outline: none;
          overflow: auto;
        }
        .richEditor:focus {
          border-color: #087a4d;
          box-shadow: 0 0 0 3px #087a4d18;
        }
        .richEditor:empty:before {
          content: attr(data-placeholder);
          color: #8a9890;
        }
        .richEditor h1 {
          font-size: 32px;
        }
        .richEditor h2 {
          font-size: 26px;
        }
        .richEditor h3 {
          font-size: 21px;
        }
        .richEditor h1,
        .richEditor h2,
        .richEditor h3 {
          margin: 20px 0 10px;
          color: #075b3b;
          line-height: 1.3;
        }
        .richEditor p {
          margin: 9px 0;
        }
        .richEditor blockquote {
          margin: 14px 0;
          padding: 12px 16px;
          border-left: 4px solid #b89536;
          border-radius: 0 9px 9px 0;
          background: #fff8df;
          color: #4e472e;
        }
        .richEditor ul,
        .richEditor ol {
          padding-left: 26px;
        }
        .richEditor li {
          margin: 7px 0;
        }
        .richEditor a {
          color: #087a4d;
          text-decoration: underline;
        }
        .richEditor img {
          display: block;
          max-width: 100%;
          height: auto;
          margin: 16px auto;
          border-radius: 12px;
          box-shadow: 0 4px 14px #173d2e22;
        }
        .check {
          grid-column: 1/-1;
          display: flex;
          gap: 8px;
          align-items: center;
        }
        .check input {
          width: auto;
        }
        .list h3 {
          margin-top: 23px;
          padding-bottom: 8px;
          border-bottom: 1px solid #e2ebe5;
        }
        .cat {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 13px 0;
        }
        .cat i {
          width: 42px;
          height: 42px;
          border-radius: 13px;
          background: #e7f4ea;
          display: grid;
          place-items: center;
        }
        .cat div:nth-child(2) {
          flex: 1;
        }
        .cat small {
          display: block;
          margin-top: 4px;
          color: #718078;
        }
        .cat button,
        .chapter button {
          padding: 7px 9px;
          margin-left: 5px;
        }
        .delete {
          background: #b54d3b !important;
        }
        .chapter {
          margin: 5px 0 5px 52px;
          padding: 10px;
          border-radius: 11px;
          background: #f4f8f5;
          display: flex;
          align-items: center;
          gap: 9px;
        }
        .chapter span {
          color: #087a4d;
          font-weight: 900;
        }
        .chapter b {
          flex: 1;
          font-size: 12px;
        }
        @media (max-width: 900px) {
          .layout {
            grid-template-columns: 1fr;
          }
          .page {
            padding: 14px;
          }
          .grid {
            grid-template-columns: 1fr;
          }
          .wide {
            grid-column: auto;
          }
        }
      `}</style>
    </main>
  );
}
