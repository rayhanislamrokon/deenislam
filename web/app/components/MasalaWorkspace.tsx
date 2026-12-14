"use client";
import { ContentStatusBadge } from "./ContentStatusBadge";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Building2, CheckCircle2, HandHeart, HeartHandshake, HelpCircle, Landmark, Layers, MessageCircleQuestion, MoonStar, Scale, Search, ShieldCheck, X } from "lucide-react";
import { categoryPath, partPath, routeSlugs, MASALA_DEFAULTS, masalaCategories, masalaParts, masalaMatches, masalaText, masalaHtml, type MasalaCategory } from "../lib/masala-data";
import "./masala-reader.css";
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
const CACHE_KEY = `masala:published:${API}`;
const CACHE_MAX_AGE = 60_000;
const ICONS = { BookOpen, Landmark, MoonStar, HandHeart, Building2, HeartHandshake, Scale };
export function MasalaWorkspace({ query = "", language = "en" }: { query?: string; language?: string }) {
  const isBn = language.toLowerCase().replace("_", "-").startsWith("bn");
  const [rows, setRows] = useState<MasalaCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedPart, setSelectedPart] = useState("");
  const [pageNumber, setPageNumber] = useState(0);
  const [search, setSearch] = useState("");
  const pendingRequest = useRef<AbortSignal | null>(null);
  const readLocation = useCallback(() => {
    const params = new URLSearchParams(location.search);
    const segments = location.pathname.split('/').filter(Boolean);
    const legacyPath = segments[1] === 'category' && (segments.length === 3 || segments.length === 5);
    const categoryIndex = legacyPath ? 2 : 1;
    const category = segments[0] === 'masala' ? decodeURIComponent(segments[categoryIndex] || '') : '';
    setSelectedCategory(category || params.get("category") || "All");
    const legacyPart = params.get('part') || '';
    const legacyPrefix = `${category || params.get('category')}:`;
    const partSegment = segments[categoryIndex + 1] === 'part' && segments[categoryIndex + 2]
      ? segments[categoryIndex + 2]
      : segments[categoryIndex + 1];
    setSelectedPart(partSegment
      ? decodeURIComponent(partSegment)
      : legacyPart.startsWith(legacyPrefix) ? legacyPart.slice(legacyPrefix.length) : legacyPart);
    setPageNumber(Math.max(0, (Number(params.get("page")) || 1) - 1));
  }, []);
  const navigate = (category: string, part = "", page = 0) => {
    setSelectedCategory(category); setSelectedPart(part); setPageNumber(page);
    const url = new URL(location.href);
    url.pathname = category === 'All' ? '/masala' : part ? partPath(category, part) : categoryPath(category);
    for (const key of ["category", "part", "page"]) url.searchParams.delete(key);
    if (part && page > 0) url.searchParams.set("page", String(page + 1));
    history.pushState({}, "", url.pathname + url.search + url.hash);
  };
  const load = useCallback(async (signal?: AbortSignal) => {
    if (pendingRequest.current && !pendingRequest.current.aborted) return;
    const timeout = AbortSignal.timeout(10_000);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    pendingRequest.current = requestSignal;
    try {
      const response = await fetch(API + "/api/masala", { cache: "no-store", signal: requestSignal });
      if (!response.ok) throw new Error("Unable to load Mas'ala content.");
      const body = await response.json();
      if (!Array.isArray(body.data)) throw new Error("Invalid Mas'ala response.");
      if (!requestSignal.aborted) {
        setRows(body.data);
        setError("");
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), rows: body.data }));
        } catch {
          // Storage may be unavailable. The current response is still usable.
        }
      }
    } catch (e) { if (!signal?.aborted) setError(e instanceof Error ? e.message : "Unable to load content."); }
    finally {
      if (pendingRequest.current === requestSignal) pendingRequest.current = null;
      if (!signal?.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    readLocation();
    try {
      const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (Array.isArray(cached?.rows) && Date.now() - cached.savedAt < CACHE_MAX_AGE) {
        setRows(cached.rows);
        setLoading(false);
      }
    } catch {
      // Fetch fresh content if the cache is unavailable.
    }
    void load(controller.signal);
    const refresh = () => { if (document.visibilityState === "visible") void load(controller.signal); };
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh); window.addEventListener("popstate", readLocation);
    const events = typeof EventSource !== "undefined" ? new EventSource(API + "/api/content/events") : null;
    events?.addEventListener("content-version", refresh);
    return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("popstate", readLocation); events?.close(); };
  }, [load, readLocation]);
  const categories = useMemo(() => masalaCategories(rows, language), [rows, language]);
  const categorySlugs = useMemo(() => routeSlugs(categories, category => category.categoryKey || category.title, "topic", ["category"]), [categories]);
  const selected = categories.find(category => category.id === selectedCategory || categorySlugs.get(category.id) === selectedCategory);
  const partLists = useMemo(() => new Map(categories.map(category => {
    const parts = masalaParts(category);
    return [category.id, { parts, slugs: routeSlugs(parts, part => part.title, "part") }] as const;
  })), [categories]);
  const selectedList = selected && partLists.get(selected.id);
  const activePart = selectedList?.parts.find(part => part.id === selectedPart || selectedList.slugs.get(part.id) === selectedPart);
  const categoryRoute = (id: string) => categorySlugs.get(id) || id;
  const partRoute = (categoryId: string, id: string) => partLists.get(categoryId)?.slugs.get(id) || id;
  const canonicalPath = selected && (!selectedPart || activePart)
    ? activePart ? partPath(categoryRoute(selected.id), partRoute(selected.id, activePart.id)) : categoryPath(categoryRoute(selected.id))
    : undefined;
  useEffect(() => {
    if (!canonicalPath) return;
    const url = new URL(location.href);
    url.pathname = canonicalPath;
    url.searchParams.delete("category");
    url.searchParams.delete("part");
    if (url.href !== location.href) history.replaceState(history.state, "", url.href);
  }, [canonicalPath, selectedCategory, selectedPart]);
  const term = (search || query).trim();
  const parts = useMemo(() => categories.flatMap(c => masalaParts(c)).filter(p => (selectedCategory === "All" || p.category.id === selected?.id) && (!term || masalaMatches(p.category, p, term))), [categories, selectedCategory, selected, term]);
  const displayedCategories = categories.filter(c => !term || masalaText(c.title + " " + (c.description || "")).toLowerCase().includes(term.toLowerCase()) || masalaParts(c).some(p => masalaMatches(c, p, term)));
  const categoryIconName = selected?.icon || MASALA_DEFAULTS.find(item => item.key === selected?.categoryKey)?.icon || 'BookOpen';
  const CategoryIcon = ICONS[categoryIconName as keyof typeof ICONS] || BookOpen;
  const scrollToQuestions = () => document.getElementById("questions")?.scrollIntoView({ behavior: "smooth" });
  if (selectedPart) {
    const part = activePart;
    const page = part ? Math.min(pageNumber, part.pages.length - 1) : 0;
    return (
      <section className='masala-workspace masala-category-page masala-part-page'>
        <div className='masala-category-navigation'>
          <a className='masala-category-back-button' href={selectedCategory === 'All' ? '/masala' : categoryPath(categoryRoute(selected?.id || selectedCategory))}>
            <ArrowLeft size={16} />{isBn ? 'পার্টের তালিকায় ফিরুন' : 'Back to parts'}
          </a>
        </div>
        {loading ? <p role='status'>{isBn ? 'লোড হচ্ছে…' : 'Loading answer…'}</p>
          : error && !part ? <div className='masala-load-error' role='alert'>{error}<button type='button' onClick={() => void load()}>Retry</button></div>
          : part ? <article className='masala-qa-article masala-part-article'>
            <header className='masala-part-heading'>
              <span className='masala-qa-cat-pill'>{part.category.title}</span>
              <h1>{part.title}<ContentStatusBadge item={part.category} contentKey={'masala:' + part.category.id} reading /></h1>
              {part.description && <p>{part.description}</p>}
            </header>
            <div className='masala-reader-content deen-rich-content' lang={part.category.language} dir='auto' dangerouslySetInnerHTML={{ __html: masalaHtml(part.pages[page]?.markdown || '') }} />
            {part.reference && <div className='masala-qa-reference-pill'><CheckCircle2 size={16} /><span>{isBn ? 'সূত্র: ' : 'Reference: '}{part.reference}</span></div>}
            {part.pages.length > 1 && <nav className='masala-page-controls' aria-label={isBn ? 'কনটেন্টের পৃষ্ঠা' : 'Content pages'}>
              <button type='button' disabled={page === 0} onClick={() => navigate(categoryRoute(part.category.id), partRoute(part.category.id, part.id), page - 1)}><ArrowLeft size={15} />{isBn ? 'আগের পৃষ্ঠা' : 'Previous page'}</button>
              <span>{isBn ? 'পৃষ্ঠা' : 'Page'} {page + 1} / {part.pages.length}</span>
              <button type='button' disabled={page + 1 === part.pages.length} onClick={() => navigate(categoryRoute(part.category.id), partRoute(part.category.id, part.id), page + 1)}>{isBn ? 'পরের পৃষ্ঠা' : 'Next page'}<ArrowRight size={15} /></button>
            </nav>}
          </article> : <p role='status'>{isBn ? 'এই পার্টটি পাওয়া যায়নি।' : 'This part could not be found.'}</p>}
      </section>
    );
  }
  return <section className={`masala-workspace ${selectedCategory !== 'All' ? 'masala-category-page' : ''}`}>
      {selectedCategory !== 'All' && <>
        <div className="masala-category-navigation"><a className="masala-category-back-button" href='/masala'><ArrowLeft size={16}/>{isBn ? 'সব বিষয়ে ফিরুন' : 'Back to topics'}</a></div>
        <header className="masala-category-hero">
          <div className="masala-category-hero-copy"><span className="masala-category-eyebrow">{isBn ? 'দ্বীনি জীবন • বিষয়ভিত্তিক নির্দেশনা' : 'FAITH IN PRACTICE · TOPIC LIBRARY'}</span><h1>{selected?.title || (loading ? '…' : (isBn ? 'মাসআলা' : "Mas’ala"))}{selected && <ContentStatusBadge item={selected} contentKey={"masala:" + selected.id} reading />}</h1><p>{selected?.description ? masalaText(selected.description) : isBn ? 'কুরআন ও সুন্নাহর আলোকে দৈনন্দিন জীবনের প্রশ্ন, উত্তর ও প্রয়োজনীয় দিকনির্দেশনা পড়ুন।' : 'Explore everyday questions, thoughtful answers and practical guidance rooted in the Qur’an and Sunnah.'}</p><div className="masala-category-hero-meta"><span><Layers size={15}/>{selected ? masalaParts(selected).length : 0} {isBn ? 'প্রকাশিত পার্ট' : 'published parts'}</span><span><BookOpen size={15}/>{language.toUpperCase()} {isBn ? 'পাঠাগার' : 'library'}</span></div></div>
          <div className="masala-category-emblem" aria-hidden="true"><div><CategoryIcon size={68} strokeWidth={1.2}/></div><span>بِسْمِ اللَّهِ</span></div>
        </header>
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
          <a className="masala-hero-badge-item" href="/islamic-questions">
            <MessageCircleQuestion size={16} />
            <span>{isBn ? "ইসলামিক প্রশ্ন করুন" : "Ask an Islamic question"}</span>
          </a>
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
          const active = selected?.id === category.id;
          return <a href={categoryPath(categoryRoute(category.id))} key={category.id} className={`masala-topic-btn ${active ? "selected" : ""}`}><div className="masala-topic-icon">{category.customIcon ? (category.customIcon.startsWith("https://") || category.customIcon.startsWith("http://")) ? <img src={category.customIcon} alt="" width={26} height={26}/> : <span>{category.customIcon}</span> : <Icon size={24}/>}</div><div className="masala-topic-meta"><h3>{category.title}<ContentStatusBadge item={category} contentKey={"masala:" + category.id} /></h3><p>{isBn ? "পার্ট ও কনটেন্ট দেখুন" : "View parts & content"}</p></div><span className="masala-topic-badge">{count}</span></a>;
        })}</div>
      </section>}
      <section id="questions" className="scroll-mt-6 pt-4" aria-labelledby="qa-section-heading">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h2 id="qa-section-heading" className="masala-section-heading"><MessageCircleQuestion size={24}/>{selected?.title || (isBn ? "মাসআলা ও সমাধান" : "Mas'ala Parts & Answers")}</h2><button type="button" className="masala-reset-btn" onClick={() => { navigate("All"); setSearch(""); }}>{isBn ? "সব মাসআলা" : "View all parts"}<ArrowRight size={14}/></button></div>
        {selected?.description && <p className="masala-category-description">{masalaText(selected.description)}</p>}
        {selectedCategory !== "All" && !selected && <p>{isBn ? "এই ভাষায় ক্যাটাগরিটি পাওয়া যায়নি।" : "This category is unavailable in the selected language."}</p>}
        <div className="masala-qa-list">{parts.map(part => (
          <article key={`${part.category.id}:${part.id}`} className="masala-qa-article">
            <a href={partPath(categoryRoute(part.category.id), partRoute(part.category.id, part.id))} className="masala-qa-trigger">
              <span className="masala-qa-cat-pill">{part.category.title}</span>
              <div className="masala-qa-part-copy">
                <h3 className="masala-qa-question">{part.title}</h3>
                {part.description && <small>{part.description}</small>}
              </div>
              <span className="masala-qa-chevron" aria-hidden="true"><ArrowRight size={16}/></span>
            </a>
          </article>
        ))}</div>
        {!parts.length && <div className="masala-empty-state"><HelpCircle size={40}/><h3>{isBn ? "কোনো প্রকাশিত কনটেন্ট পাওয়া যায়নি" : "No published content found"}</h3><p>{term ? (isBn ? "অন্য শব্দ দিয়ে খুঁজুন।" : "Try another search term.") : (isBn ? "এই ভাষা ও ক্যাটাগরির প্রকাশিত মাসআলা এখানে দেখা যাবে।" : "Published parts for this language and category will appear here.")}</p></div>}
      </section>
      </>}
    </section>;
}
