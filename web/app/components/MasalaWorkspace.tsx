"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Building2, CheckCircle2, ChevronDown, HandHeart, HeartHandshake, HelpCircle, Landmark, Layers, MessageCircleQuestion, MoonStar, Scale, Search, ShieldCheck, X } from "lucide-react";
import { MASALA_DEFAULTS, masalaCategories, masalaParts, masalaMatches, masalaText, masalaHtml, type MasalaCategory } from "../lib/masala-data";
import "./masala-reader.css";
import { withMasalaDemo } from '../lib/masala-demo';
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
const ICONS = { BookOpen, Landmark, MoonStar, HandHeart, Building2, HeartHandshake, Scale };
export function MasalaWorkspace({ query = "", language = "en" }: { query?: string; language?: string }) {
  const isBn = language.toLowerCase().replace("_", "-").startsWith("bn");
  const [rows, setRows] = useState<MasalaCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [expandedPart, setExpandedPart] = useState("");
  const [pageNumber, setPageNumber] = useState(0);
  const [search, setSearch] = useState("");
  const [demoEnabled, setDemoEnabled] = useState(false);
  const readLocation = useCallback(() => {
    const params = new URLSearchParams(location.search);
    setDemoEnabled(['localhost','127.0.0.1'].includes(location.hostname) || location.protocol === 'deen:' || params.get('demo') === '1');
    const segments = location.pathname.split('/').filter(Boolean);
    const category = segments[0] === 'masala' && segments[1] === 'category' ? decodeURIComponent(segments[2] || '') : '';
    setSelectedCategory(category || params.get("category") || "All");
    setExpandedPart(params.get("part") || "");
    setPageNumber(Math.max(0, (Number(params.get("page")) || 1) - 1));
  }, []);
  const navigate = (category: string, part = "", page = 0) => {
    setSelectedCategory(category); setExpandedPart(part); setPageNumber(page);
    const url = new URL(location.href);
    url.pathname = category === 'All' ? '/masala' : '/masala/category/' + encodeURIComponent(category);
    for (const key of ["category", "part", "page"]) url.searchParams.delete(key);
    if (part) { url.searchParams.set("part", part); if (page > 0) url.searchParams.set("page", String(page + 1)); }
    history.pushState({}, "", url.pathname + url.search + url.hash);
  };
  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch(API + "/api/masala", { cache: "no-store", signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error("Unable to load Mas'ala content.");
      const body = await response.json();
      if (!Array.isArray(body.data)) throw new Error("Invalid Mas'ala response.");
      if (!signal?.aborted) { setRows(body.data); setError(""); }
    } catch (e) { if (!signal?.aborted) setError(e instanceof Error ? e.message : "Unable to load content."); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal); readLocation();
    const refresh = () => { if (document.visibilityState === "visible") void load(controller.signal); };
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh); window.addEventListener("popstate", readLocation);
    const events = typeof EventSource !== "undefined" ? new EventSource(API + "/api/content/events") : null;
    events?.addEventListener("content-version", refresh);
    return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("popstate", readLocation); events?.close(); };
  }, [load, readLocation]);
  const categories = useMemo(() => withMasalaDemo(masalaCategories(rows, language), demoEnabled), [rows, language, demoEnabled]);
  const term = (search || query).trim();
  const parts = useMemo(() => categories.flatMap(c => masalaParts(c)).filter(p => (selectedCategory === "All" || p.category.id === selectedCategory) && (!term || masalaMatches(p.category, p, term))), [categories, selectedCategory, term]);
  const displayedCategories = categories.filter(c => !term || masalaText(c.title + " " + (c.description || "")).toLowerCase().includes(term.toLowerCase()) || masalaParts(c).some(p => masalaMatches(c, p, term)));
  const selected = categories.find(c => c.id === selectedCategory);
  useEffect(() => {
    if (!demoEnabled || !selected || expandedPart || new URLSearchParams(location.search).has('part')) return;
    const demo = masalaParts(selected).find(part => part.id === 'demo-part');
    if (demo) setExpandedPart(`${selected.id}:${demo.id}`);
  }, [demoEnabled, selected, expandedPart]);
  const categoryIconName = selected?.icon || MASALA_DEFAULTS.find(item => item.key === selected?.categoryKey)?.icon || 'BookOpen';
  const CategoryIcon = ICONS[categoryIconName as keyof typeof ICONS] || BookOpen;
  const scrollToQuestions = () => document.getElementById("questions")?.scrollIntoView({ behavior: "smooth" });
  return <section className={`masala-workspace ${selectedCategory !== 'All' ? 'masala-category-page' : ''}`}>
      {selectedCategory !== 'All' && <>
        <div className="masala-category-navigation"><a className="masala-category-back-button" href={demoEnabled ? '/masala?demo=1' : '/masala'}><ArrowLeft size={16}/>{isBn ? 'সব বিষয়ে ফিরুন' : 'Back to topics'}</a></div>
        <header className="masala-category-hero">
          <div className="masala-category-hero-copy"><span className="masala-category-eyebrow">{isBn ? 'দ্বীনি জীবন • বিষয়ভিত্তিক নির্দেশনা' : 'FAITH IN PRACTICE · TOPIC LIBRARY'}</span><h1>{selected?.title || (loading ? '…' : (isBn ? 'মাসআলা' : "Mas’ala"))}</h1><p>{selected?.description ? masalaText(selected.description) : isBn ? 'কুরআন ও সুন্নাহর আলোকে দৈনন্দিন জীবনের প্রশ্ন, উত্তর ও প্রয়োজনীয় দিকনির্দেশনা পড়ুন।' : 'Explore everyday questions, thoughtful answers and practical guidance rooted in the Qur’an and Sunnah.'}</p><div className="masala-category-hero-meta"><span><Layers size={15}/>{selected ? masalaParts(selected).length : 0} {isBn ? 'প্রকাশিত পার্ট' : 'published parts'}</span><span><BookOpen size={15}/>{language.toUpperCase()} {isBn ? 'পাঠাগার' : 'library'}</span></div></div>
          <div className="masala-category-emblem" aria-hidden="true"><div><CategoryIcon size={68} strokeWidth={1.2}/></div><span>بِسْمِ اللَّهِ</span></div>
        </header>
        <nav className="masala-category-links" aria-label="Masala topics">{categories.map(category => <a href={'/masala/category/' + encodeURIComponent(category.id)} key={category.id} aria-current={selectedCategory === category.id ? 'page' : undefined}>{category.title}<ArrowRight size={13}/></a>)}</nav>
        <div className="masala-category-toolbar"><div><span className="masala-category-eyebrow">{isBn ? 'জানুন ও আমল করুন' : 'READ · UNDERSTAND · PRACTISE'}</span><h2>{isBn ? 'প্রশ্ন ও উত্তর' : 'Questions & guidance'}</h2></div><label className="masala-category-search"><Search size={18}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={isBn ? 'এই বিষয়ে খুঁজুন…' : 'Search within this topic…'} aria-label="Search within topic"/>{search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={16}/></button>}</label></div>
      </>}
      {/* 1. HERO SECTION WITH EMBEDDED SEARCH */}
      {selectedCategory === 'All' && <header className='masala-hero-banner'>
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
      </header>}

      {error && <div role="alert" className="masala-load-error">{error}<button type="button" onClick={() => void load()}>Retry</button></div>}
      {loading ? <p role="status">{isBn ? "মাসআলা লোড হচ্ছে…" : "Loading Mas'ala…"}</p> : <>
      {selectedCategory === 'All' && <section className="mb-8" aria-labelledby="browse-topics-title">
        <div className="mb-5 flex items-center justify-between"><h2 id="browse-topics-title" className="masala-section-heading"><Layers size={22}/>{isBn ? "ক্যাটাগরি অনুযায়ী মাসআলা" : "Browse by Topics"}</h2><span className="masala-topic-badge">{categories.length} {isBn ? "ক্যাটাগরি" : "Categories"}</span></div>
        <div className="masala-topics-grid">{displayedCategories.map(category => {
          const fallback = MASALA_DEFAULTS.find(d => d.key === category.categoryKey);
          const Icon = ICONS[(category.icon || fallback?.icon || "BookOpen") as keyof typeof ICONS] || BookOpen;
          const count = masalaParts(category).length;
          const active = selectedCategory === category.id;
          return <a href={"/masala/category/" + encodeURIComponent(category.id)} key={category.id} className={`masala-topic-btn ${active ? "selected" : ""}`}><div className="masala-topic-icon">{category.customIcon ? (category.customIcon.startsWith("https://") || category.customIcon.startsWith("http://")) ? <img src={category.customIcon} alt="" width={26} height={26}/> : <span>{category.customIcon}</span> : <Icon size={24}/>}</div><div className="masala-topic-meta"><h3>{category.title}</h3><p>{isBn ? "পার্ট ও কনটেন্ট দেখুন" : "View parts & content"}</p></div><span className="masala-topic-badge">{count}</span></a>;
        })}</div>
      </section>}
      <section id="questions" className="scroll-mt-6 pt-4" aria-labelledby="qa-section-heading">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h2 id="qa-section-heading" className="masala-section-heading"><MessageCircleQuestion size={24}/>{selected?.title || (isBn ? "মাসআলা ও সমাধান" : "Mas'ala Parts & Answers")}</h2><button type="button" className="masala-reset-btn" onClick={() => { navigate("All"); setSearch(""); }}>{isBn ? "সব মাসআলা" : "View all parts"}<ArrowRight size={14}/></button></div>
        {selected?.description && <p className="masala-category-description">{masalaText(selected.description)}</p>}
        {selectedCategory !== "All" && !selected && <p>{isBn ? "এই ভাষায় ক্যাটাগরিটি পাওয়া যায়নি।" : "This category is unavailable in the selected language."}</p>}
        <div className="masala-qa-list">{parts.map(part => {
          const key = `${part.category.id}:${part.id}`;
          const open = expandedPart === key;
          const page = Math.min(pageNumber, part.pages.length - 1);
          return <article key={key} className={`masala-qa-article ${open ? "open" : ""}`}><button type="button" aria-expanded={open} className="masala-qa-trigger" onClick={() => navigate(part.category.id, open ? "" : key)}><span className="masala-qa-cat-pill">{part.category.title}</span><div className="masala-qa-part-copy"><h3 className="masala-qa-question">{part.title}</h3>{part.description && <small>{part.description}</small>}</div><div className="masala-qa-chevron"><ChevronDown size={16}/></div></button>{open && <div className="masala-qa-panel"><div className="masala-reader-content deen-rich-content" lang={part.category.language} dir={["ar","ur","fa","he","ps"].includes(part.category.language) ? "rtl" : "auto"} dangerouslySetInnerHTML={{ __html: masalaHtml(part.pages[page]?.markdown || "") }}/>{part.reference && <div className="masala-qa-reference-pill"><CheckCircle2 size={16}/><span>{isBn ? "সূত্র: " : "Reference: "}{part.reference}</span></div>}<nav className="masala-page-controls" aria-label="Content pages"><button type="button" disabled={page === 0} onClick={() => navigate(part.category.id, key, page - 1)}><ArrowLeft size={15}/>{isBn ? "আগের পৃষ্ঠা" : "Previous page"}</button><span>{isBn ? "পৃষ্ঠা" : "Page"} {page + 1} / {part.pages.length}</span><button type="button" disabled={page + 1 === part.pages.length} onClick={() => navigate(part.category.id, key, page + 1)}>{isBn ? "পরের পৃষ্ঠা" : "Next page"}<ArrowRight size={15}/></button></nav></div>}</article>;
        })}</div>
        {!parts.length && <div className="masala-empty-state"><HelpCircle size={40}/><h3>{isBn ? "কোনো প্রকাশিত কনটেন্ট পাওয়া যায়নি" : "No published content found"}</h3><p>{term ? (isBn ? "অন্য শব্দ দিয়ে খুঁজুন।" : "Try another search term.") : (isBn ? "এই ভাষা ও ক্যাটাগরির প্রকাশিত মাসআলা এখানে দেখা যাবে।" : "Published parts for this language and category will appear here.")}</p></div>}
      </section>
      </>}
    </section>;
}
