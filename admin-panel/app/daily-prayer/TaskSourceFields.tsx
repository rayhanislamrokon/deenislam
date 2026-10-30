"use client";

import { useEffect, useState } from "react";

type Props = {
  api: string;
  token: string;
  item: any;
  onPatch: (patch: Record<string, unknown>) => void;
  onAddExtra: (task: Record<string, unknown>) => void;
};

const plain = (value: unknown) =>
  String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const SAHABA_CATEGORIES = new Set(["sahaba", "male sahaba", "female sahabiyat"]);

const sahabaId = (row: any) =>
  String(row?.slug || row?.id || row?._id || "").trim();

const positiveCount = (value: unknown) => {
  const count = Number(value);
  return Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0;
};

const normalizeSahabaStory = (value: any) => {
  const source = value && typeof value === "object" ? value : {};
  const nested = [source.story, source.book, source.data].find(
    (candidate) => candidate && typeof candidate === "object" && !Array.isArray(candidate),
  );
  const row = nested ? { ...source, ...nested } : source;
  const parts = Array.isArray(row.parts)
    ? row.parts
    : Array.isArray(row.pages)
      ? row.pages
      : [];
  const inferredPageCount = parts.reduce((total: number, part: any) => {
    if (Array.isArray(part?.pages)) return total + part.pages.length;
    return total + (plain(part?.markdown || part?.text || part?.content) ? 1 : 0);
  }, 0);

  return {
    ...row,
    title: plain(row.title || row.name || row.storyTitle),
    category: plain(row.category || row.type),
    partCount: positiveCount(row.partCount) || parts.length,
    pageCount: positiveCount(row.pageCount) || inferredPageCount,
  };
};

const isUsableSahabaStory = (row: any) =>
  row?.published !== false &&
  SAHABA_CATEGORIES.has(plain(row?.category).toLocaleLowerCase()) &&
  Boolean(sahabaId(row)) &&
  Boolean(plain(row?.title)) &&
  positiveCount(row?.partCount) > 0 &&
  positiveCount(row?.pageCount) > 0;

const normalizedDuaCategory = (value: unknown) => {
  const category = plain(value);
  return category || "Uncategorized";
};

const duaQuality = (row: any) =>
  [row.arabic, row.pronunciation, row.meaning, row.source, row.description]
    .filter((value) => plain(value))
    .length;

const lifestylePages = (chapter: any) => {
  const pages: Array<{ title: string; content: string }> = [];
  const add = (title: string, value: unknown) => {
    const content = Array.isArray(value)
      ? value.map(plain).filter(Boolean).join("\n\n")
      : plain(value);
    if (content) pages.push({ title, content });
  };
  if (Array.isArray(chapter?.pages) && chapter.pages.length) {
    chapter.pages.forEach((page: any, index: number) =>
      add(page.title || `Page ${index + 1}`, page.markdown || page.text),
    );
    if (pages.length) return pages;
  }
  if (chapter?.quran) {
    add(
      chapter.quran.reference || "Quran guidance",
      [chapter.quran.arabic, chapter.quran.meaning, chapter.quran.lesson],
    );
  }
  const introductionBlocks = (Array.isArray(chapter?.introduction) ? chapter.introduction : [])
    .flatMap((content: unknown) =>
      String(content || "")
        .replace(/<\/(?:p|div|section|article|h[1-6]|blockquote|li)>/gi, "\n")
        .split(/\n{1,}/)
        .map(plain)
        .filter(Boolean),
    );
  introductionBlocks.forEach((content: string, index: number) =>
    add(`Reading page ${index + 1}`, content),
  );
  add("Key lessons", chapter?.lessons);
  add("Action plan", chapter?.actions);
  add("Mistakes to avoid", chapter?.mistakes);
  add("Checklist", chapter?.checklist);
  add("Practice", chapter?.practice);
  add("Reflection", chapter?.reflection);
  add("Summary", chapter?.summary);
  add(
    "Sources",
    (Array.isArray(chapter?.sources) ? chapter.sources : []).map(
      (source: any) => [source.label, source.note, source.url].filter(Boolean).join(" — "),
    ),
  );
  return pages;
};

const prophetPartPages = (part: any) => {
  const blocks = String(part?.story || "")
    .replace(/<\/(?:p|div|section|article|h[1-6]|blockquote|li)>/gi, "\n")
    .split(/\n{1,}/)
    .map(plain)
    .filter(Boolean);
  const pages = blocks.map((content, index) => ({
    title: `Story page ${index + 1}`,
    content,
  }));
  if (plain(part?.reference))
    pages.push({ title: "Quran / verified source", content: plain(part.reference) });
  return pages;
};

const historyChapterPages = (chapter: any) => {
  const pages = String(chapter?.content || "")
    .replace(/<\/(?:p|div|section|article|h[1-6]|blockquote|li)>/gi, "\n")
    .split(/\n{1,}/)
    .map(plain)
    .filter(Boolean)
    .map((content, index) => ({ title: `History page ${index + 1}`, content }));
  if (plain(chapter?.about)) pages.unshift({ title: "About this chapter", content: plain(chapter.about) });
  if (plain(chapter?.reference)) pages.push({ title: "Verified references", content: plain(chapter.reference) });
  return pages;
};

export default function TaskSourceFields({ api, token, item, onPatch, onAddExtra }: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [appliedDuaId, setAppliedDuaId] = useState("");
  const [appliedHadithId, setAppliedHadithId] = useState("");
  const [applyingHadith, setApplyingHadith] = useState(false);
  const [hadithCollections, setHadithCollections] = useState<any[]>([]);
  const [collection, setCollection] = useState("");
  const [duaCategory, setDuaCategory] = useState("");
  const [duaQuery, setDuaQuery] = useState("");
  const [amolParts, setAmolParts] = useState<any[]>([]);
  const [selectedAmolParts, setSelectedAmolParts] = useState<number[]>([]);
  const [appliedAmolSignature, setAppliedAmolSignature] = useState("");
  const [bookParts, setBookParts] = useState<any[]>([]);
  const [selectedBookPart, setSelectedBookPart] = useState(0);
  const [bookStartPage, setBookStartPage] = useState(1);
  const [bookEndPage, setBookEndPage] = useState(1);
  const [appliedBookSignature, setAppliedBookSignature] = useState("");
  const [lifestyleCategory, setLifestyleCategory] = useState("");
  const [selectedLifestylePart, setSelectedLifestylePart] = useState("");
  const [lifestyleStartPage, setLifestyleStartPage] = useState(1);
  const [lifestyleEndPage, setLifestyleEndPage] = useState(1);
  const [appliedLifestyleSignature, setAppliedLifestyleSignature] = useState("");
  const [selectedProphetPart, setSelectedProphetPart] = useState(0);
  const [prophetStartPage, setProphetStartPage] = useState(1);
  const [prophetEndPage, setProphetEndPage] = useState(1);
  const [appliedProphetSignature, setAppliedProphetSignature] = useState("");
  const [selectedHistoryPart, setSelectedHistoryPart] = useState(0);
  const [historyStartPage, setHistoryStartPage] = useState(1);
  const [historyEndPage, setHistoryEndPage] = useState(1);
  const [appliedHistorySignature, setAppliedHistorySignature] = useState("");
  const [tafsirSources, setTafsirSources] = useState<any[]>([]);
  const [tafsirSourceId, setTafsirSourceId] = useState(String(item.tafsirSourceId || ""));
  const [startAyah, setStartAyah] = useState(Number(item.startAyah) || 1);
  const [endAyah, setEndAyah] = useState(
    (Number(item.startAyah) || 1) + (Number(item.ayahCount) || 1) - 1,
  );

  const supported = item.type === "quran" || item.type === "tafsir" || item.type === "hadith" || item.type === "dua" || item.type === "amol" || item.type === "books" || item.type === "islamicLifestyle" || item.type === "prophets" || item.type === "sahaba" || item.type === "islamicHistory";
  useEffect(() => {
    if (!supported || !token) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    Promise.all(
      (item.type === "tafsir"
        ? ["/api/admin/daily-prayer/content-options?type=quran", "/api/admin/daily-prayer/tafsir-sources"]
        : item.type === "hadith"
          ? ["/api/hadith/collection-cards"]
        : item.type === "dua"
          ? ["/api/duas/admin-content?language=en"]
        : item.type === "amol" || item.type === "books" || item.type === "sahaba"
          ? ["/api/admin/library-books"]
        : item.type === "islamicLifestyle"
          ? ["/api/admin/islamic-lifestyle"]
        : item.type === "prophets"
          ? ["/api/admin/prophets"]
        : item.type === "islamicHistory"
          ? ["/api/admin/islamic-history"]
        : [`/api/admin/daily-prayer/content-options?type=${item.type}`]
      ).map(async (path) => {
        const response = await fetch(`${api}${path}`, {
          headers: { Authorization: `Bearer ${token}` }, signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok) throw Error(body.message || "Unable to load content.");
        return Array.isArray(body.data) ? body.data : [];
      }),
    )
      .then(([contentRows, sourceRows = []]) => {
        if (item.type === "hadith") {
          setHadithCollections(contentRows);
          setRows([]);
          setCollection((current) => current || String(contentRows[0]?.id || ""));
        } else if (item.type === "amol") {
          setRows(contentRows.filter((row: any) => row.category === "Amol"));
        } else if (item.type === "books") {
          setRows(contentRows.filter((row: any) => row.category !== "Amol" && row.published !== false));
        } else if (item.type === "sahaba") {
          const sahabaRows = contentRows
            .map(normalizeSahabaStory)
            .filter(isUsableSahabaStory)
            .sort((first: any, second: any) => plain(first.title).localeCompare(plain(second.title)));
          setRows(sahabaRows);
          setSelectedId((current) =>
            sahabaRows.some((row: any) => sahabaId(row) === current) ? current : "",
          );
        } else if (item.type === "islamicLifestyle") {
          setRows(contentRows.filter((row: any) => row.published !== false));
        } else if (item.type === "prophets") {
          setRows(contentRows.filter((row: any) => row.published !== false));
        } else if (item.type === "islamicHistory") {
          setRows(contentRows.filter((row: any) => row.published !== false));
        } else setRows(contentRows);
        setTafsirSources(sourceRows);
        if (item.type === "tafsir" && !tafsirSourceId && sourceRows[0])
          setTafsirSourceId(String(sourceRows[0].sourceId || sourceRows[0].id));
      })
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [api, token, item.type, supported]);

  useEffect(() => {
    if (item.type !== "dua") return;
    let active = true;
    const refreshDuas = async () => {
      try {
        const response = await fetch(
          `${api}/api/duas/admin-content?language=en&refresh=${Date.now()}`,
          { cache: "no-store" },
        );
        const body = await response.json();
        if (!response.ok || !Array.isArray(body.data) || !active) return;
        setRows((current) => {
          const next = body.data;
          const currentKey = current.map((row) => `${row.id || row.key}:${row.name}`).join("|");
          const nextKey = next.map((row: any) => `${row.id || row.key}:${row.name}`).join("|");
          return currentKey === nextKey ? current : next;
        });
      } catch {}
    };
    const onFocus = () => void refreshDuas();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refreshDuas();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    const timer = window.setInterval(() => void refreshDuas(), 30000);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(timer);
    };
  }, [api, item.type]);

  const allDuaRows: any[] = item.type === "dua"
    ? rows.filter((row) => plain(row.name))
    : [];
  const duaCategories = Array.from(
    new Set(allDuaRows.map((row) => normalizedDuaCategory(row.category))),
  ).sort((a, b) => a.localeCompare(b));
  const duaRows = item.type === "dua"
    ? [...allDuaRows
        .filter((row) => normalizedDuaCategory(row.category) === duaCategory)
        .reduce<Map<string, any>>((map, row) => {
          const key = `${plain(row.name).toLocaleLowerCase()}|${plain(row.arabic)}`;
          const current = map.get(key);
          if (!current || duaQuality(row) > duaQuality(current)) map.set(key, row);
          return map;
        }, new Map<string, any>()).values()]
        .filter((row) => !duaQuery || `${plain(row.name)} ${plain(row.meaning)}`.toLocaleLowerCase().includes(duaQuery.toLocaleLowerCase()))
        .sort((a, b) => plain(a.name).localeCompare(plain(b.name)))
    : [];
  useEffect(() => {
    if (item.type !== "dua" || !rows.length) return;
    setDuaCategory((current) =>
      current && duaCategories.includes(current)
        ? current
        : duaCategories[0] || "",
    );
    setSelectedId("");
    setAppliedDuaId("");
  }, [item.type, rows]);

  useEffect(() => {
    if (item.type !== "hadith" || !collection) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setRows([]);
    fetch(`${api}/api/hadith/collections/${encodeURIComponent(collection)}?language=en`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw Error(body.message || "Unable to load this Hadith collection.");
        const collectionName = String(body.collection?.name || hadithCollections.find((row) => String(row.id) === collection)?.title || collection);
        setRows((Array.isArray(body.data) ? body.data : []).map((row: any) => ({
          ...row,
          id: row.id || `${collection}-${row.no}`,
          collectionId: row.cid || collection,
          collectionName,
          hadithNumber: String(row.no || row.hadithNumber || ""),
          title: row.title || `Hadith ${row.no || ""}`,
          text: row.text || "",
          arabic: row.arabic || "",
          pronunciation: row.pronunciation || "",
          reference: row.reference || "",
          source: row.source || "",
        })));
      })
      .catch((reason) => { if (reason.name !== "AbortError") setError(reason.message); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [api, collection, hadithCollections, item.type]);
  useEffect(() => {
    if (item.type !== "amol" || !selectedId) {
      setAmolParts([]);
      setSelectedAmolParts([]);
      return;
    }
    const selected = rows.find((row) => String(row.slug || row.id || row._id) === selectedId);
    if (!selected?.slug) return;
    const controller = new AbortController();
    setLoading(true);
    fetch(`${api}/api/admin/library-books/${encodeURIComponent(selected.slug)}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw Error(body.message || "Unable to load Amol parts.");
        const savedParts = Array.isArray(body.data?.pages)
          ? body.data.pages
          : Array.isArray(body.data?.parts)
            ? body.data.parts
            : [];
        const parts = savedParts.length
          ? savedParts
          : body.data?.content
            ? [{ number: 1, title: body.data.title || "Complete Amol", text: body.data.content, markdown: body.data.content }]
            : [];
        setAmolParts(parts);
        setSelectedAmolParts([]);
      })
      .catch((reason) => { if (reason.name !== "AbortError") setError(reason.message); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [api, item.type, rows, selectedId, token]);
  useEffect(() => {
    if ((item.type !== "books" && item.type !== "sahaba") || !selectedId) {
      setBookParts([]);
      setSelectedBookPart(0);
      setBookStartPage(1);
      setBookEndPage(1);
      return;
    }
    const selected = rows.find((row) => String(row.slug || row.id || row._id) === selectedId);
    if (!selected?.slug) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(`${api}/api/admin/library-books/${encodeURIComponent(selected.slug)}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw Error(body.message || "Unable to load book parts.");
        const saved = Array.isArray(body.data?.pages) ? body.data.pages : [];
        const parts = saved.length
          ? saved.map((part: any, index: number) => ({
              ...part,
              title: plain(part.title) || `Part ${index + 1}`,
              pages: Array.isArray(part.pages) && part.pages.length ? part.pages : [part],
            }))
          : body.data?.content
            ? [{ title: "Full Book", pages: [{ number: 1, text: body.data.content, markdown: body.data.content }] }]
            : [];
        setBookParts(parts);
        setSelectedBookPart(0);
        setBookStartPage(1);
        setBookEndPage(Math.min(1, parts[0]?.pages?.length || 1));
      })
      .catch((reason) => { if (reason.name !== "AbortError") setError(reason.message); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [api, item.type, rows, selectedId, token]);
  const hadithRows = item.type === "hadith" ? rows : [];
  const selectedAmol = item.type === "amol"
    ? rows.find((row) => String(row.slug || row.id || row._id) === selectedId)
    : null;
  const selectedBook = item.type === "books" || item.type === "sahaba"
    ? rows.find((row) => String(row.slug || row.id || row._id) === selectedId)
    : null;
  const activeBookPart = bookParts[selectedBookPart];
  const activeBookPages = Array.isArray(activeBookPart?.pages) ? activeBookPart.pages : [];
  const lifestyleCategories = item.type === "islamicLifestyle"
    ? rows.filter((row) => row.kind === "category")
    : [];
  const lifestyleParts = item.type === "islamicLifestyle"
    ? rows
        .filter((row) => row.kind !== "category" && row.parentCategorySlug === lifestyleCategory)
        .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
        .flatMap((row) => Array.isArray(row.pages) && row.pages.length
          ? row.pages.map((part: any, index: number) => ({
              ...row,
              ...part,
              id: `${row.id || row.slug}:part:${index}`,
              sourceId: String(row.id || row.slug || ""),
              partIndex: index,
              title: part.title || `${row.title} · Part ${index + 1}`,
              pages: Array.isArray(part.pages) ? part.pages : [],
            }))
          : [row])
    : [];
  const activeLifestylePart = lifestyleParts.find(
    (row) => String(row.id || row.slug) === selectedLifestylePart,
  );
  const activeLifestylePages = activeLifestylePart ? lifestylePages(activeLifestylePart) : [];
  const selectedProphet = item.type === "prophets"
    ? rows.find((row) => String(row.id || row.slug) === selectedId)
    : null;
  const prophetParts = Array.isArray(selectedProphet?.parts) ? selectedProphet.parts : [];
  const activeProphetPart = prophetParts[selectedProphetPart];
  const activeProphetPages = activeProphetPart ? prophetPartPages(activeProphetPart) : [];
  const selectedHistory = item.type === "islamicHistory"
    ? rows.find((row) => String(row.id || row.slug) === selectedId)
    : null;
  const historyParts = Array.isArray(selectedHistory?.chapters) ? selectedHistory.chapters : [];
  const activeHistoryPart = historyParts[selectedHistoryPart];
  const activeHistoryPages = activeHistoryPart ? historyChapterPages(activeHistoryPart) : [];
  useEffect(() => {
    if (item.type !== "islamicLifestyle" || !rows.length) return;
    setLifestyleCategory((current) =>
      current && lifestyleCategories.some((row) => row.slug === current)
        ? current
        : String(lifestyleCategories[0]?.slug || ""),
    );
  }, [item.type, rows]);
  useEffect(() => {
    if (item.type !== "amol") return;
    if (selectedId && !rows.some((row) => String(row.slug || row.id || row._id) === selectedId)) {
      setSelectedId("");
      setAmolParts([]);
      setSelectedAmolParts([]);
    }
  }, [item.type, rows, selectedId]);
  useEffect(() => {
    if (item.type !== "hadith" || !hadithRows.length) return;
    const currentExists = hadithRows.some(
      (row) => String(row.id || row.hadithNumber) === selectedId,
    );
    if (!currentExists) {
      setSelectedId(String(hadithRows[0].id || hadithRows[0].hadithNumber));
      setAppliedHadithId("");
    }
  }, [hadithRows, item.type, selectedId]);

  if (!supported) return null;

  async function applyQuran() {
    const surah = rows.find((row) => String(row.number) === selectedId);
    if (!surah) return;
    const max = Math.max(1, Number(surah.numberOfAyahs) || 1);
    const start = Math.max(1, Math.min(startAyah, max));
    const end = Math.max(start, Math.min(endAyah, max));
    setLoading(true);
    try {
      const response = await fetch(
        `${api}/api/admin/daily-prayer/quran/${surah.number}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const body = await response.json();
      if (!response.ok) throw Error(body.message || "Unable to load Ayahs.");
      const ayahs = Array.isArray(body.data?.ayahs) ? body.data.ayahs.slice(start - 1, end) : [];
      const name = surah.englishName || surah.name;
      onPatch({
        title: "Quran Reading",
        subtitle: `Surah ${name} - Ayah ${start}-${end}`,
        instruction: `Read and reflect on Ayah ${start} to ${end}.`,
        detailArabic: ayahs.map((ayah: any) => ayah.text || "").filter(Boolean).join(" ﴿ "),
        detailMeaning: ayahs.map((ayah: any) => ayah.translation || ayah.translations?.en || "").filter(Boolean).join(" "),
        ayahs: ayahs.map((ayah: any, index: number) => ({
          number: Number(ayah.numberInSurah) || start + index,
          arabic: String(ayah.text || ""),
          pronunciation: String(
            ayah.pronunciations?.en || ayah.transliteration || "",
          ),
          meaning: String(ayah.translations?.en || ayah.translation || ""),
        })),
        contentId: `surah-${surah.number}:${start}-${end}`,
        surahNumber: Number(surah.number),
        surahName: name,
        startAyah: start,
        ayahCount: end - start + 1,
        maxAyahs: max,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load Ayahs.");
    } finally {
      setLoading(false);
    }
  }

  async function applyTafsir() {
    const surah = rows.find((row) => String(row.number) === selectedId);
    if (!surah || !tafsirSourceId) return;
    const max = Math.max(1, Number(surah.numberOfAyahs) || 1);
    const start = Math.max(1, Math.min(startAyah, max));
    const end = Math.max(start, Math.min(endAyah, max));
    setLoading(true); setError("");
    try {
      const response = await fetch(`${api}/api/admin/daily-prayer/tafsir/${encodeURIComponent(tafsirSourceId)}/${surah.number}?start=${start}&end=${end}`, { headers: { Authorization: `Bearer ${token}` } });
      const body = await response.json();
      if (!response.ok) throw Error(body.message || "Unable to load Tafsir.");
      const selected = Array.isArray(body.data) ? body.data : [];
      if (!selected.length) throw Error("No Tafsir content is available for this selection.");
      const source = tafsirSources.find((row) => String(row.sourceId || row.id) === tafsirSourceId);
      const name = surah.englishName || surah.name;
      onPatch({
        title: "Tafsir Study", subtitle: `Surah ${name} - Ayah ${start}-${end}`,
        instruction: `Study the Tafsir of Ayah ${start} to ${end}.`,
        detailMeaning: selected.map((row: any) => plain(row.text || row.commentary || row.content)).join("\n\n"),
        tafsirAyahs: selected.map((row: any) => ({ number: Number(row.ayahNumber), text: plain(row.text || row.commentary || row.content) })),
        contentId: `tafsir-${tafsirSourceId}:${surah.number}:${start}-${end}`,
        tafsirSourceId, tafsirSourceName: source?.name || selected[0]?.sourceName || "Tafsir",
        surahNumber: Number(surah.number), surahName: name, startAyah: start,
        ayahCount: end - start + 1, maxAyahs: max,
      });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load Tafsir."); }
    finally { setLoading(false); }
  }

  function applyDua(addAnother = false) {
    const row = duaRows.find((entry) => String(entry.id || entry.key) === selectedId);
    if (!row) return;
    const dua = {
      id: String(row.id || row.key || ""),
      title: plain(row.name) || "Today's Dua",
      arabic: String(row.arabic || ""),
      pronunciation: plain(row.pronunciation),
      meaning: plain(row.meaning),
      source: plain(row.source),
    };
    const existing = Array.isArray(item.duas) && item.duas.length
      ? item.duas
      : item.contentId
        ? [{ id: String(item.contentId), title: plain(item.title), arabic: String(item.detailArabic || ""), pronunciation: plain(item.duaPronunciation), meaning: plain(item.detailMeaning), source: plain(item.duaSource) }]
        : [];
    const duas = addAnother
      ? [...existing.filter((entry: any) => String(entry.id) !== dua.id), dua]
      : [dua];
    const result = {
      type: "dua",
      title: duas.length > 1 ? "Dua & Azkar" : dua.title,
      subtitle: duas.length > 1 ? `${duas.length} Duas selected` : plain(row.description) || normalizedDuaCategory(row.category),
      instruction: row.source ? `Read, understand and reflect. Source: ${plain(row.source)}` : "Read, understand and reflect on this Dua.",
      detailArabic: dua.arabic,
      detailMeaning: dua.meaning,
      duaPronunciation: dua.pronunciation,
      duaSource: dua.source,
      contentId: dua.id,
      duas,
      rewardPoints: Number(item.rewardPoints) || 10,
    };
    onPatch(result);
    setAppliedDuaId(selectedId);
  }

  function applyAmol(row: any, addAnother = false) {
    if (!row) return;
    const pages = amolParts.filter((_, index) => selectedAmolParts.includes(index));
    const content = plain(
      pages.map((part: any) => Array.isArray(part.pages) && part.pages.length
        ? part.pages.map((page: any) => page.markdown || page.text || page.content).join("\n\n")
        : part.markdown || part.text || part.content).join("\n\n"),
    );
    const partNames = pages.map((part: any, index) => plain(part.title) || `Part ${selectedAmolParts[index] + 1}`);
    const result = {
      type: "amol",
      title: plain(row.title) || "Today's Amol",
      subtitle: partNames.length ? partNames.join(" · ") : plain(row.description) || "Daily Islamic practice",
      instruction: "Read and complete this Amol.",
      detailMeaning: content || plain(row.description),
      contentId: String(row.slug || row.id || row._id || ""),
      amolParts: pages.map((part: any, index) => ({
        number: selectedAmolParts[index] + 1,
        title: partNames[index],
        content: plain(Array.isArray(part.pages) ? part.pages.map((page: any) => page.markdown || page.text || page.content).join("\n\n") : part.markdown || part.text || part.content),
      })),
      rewardPoints: Number(item.rewardPoints) || 10,
    };
    if (addAnother)
      onAddExtra({ id: `amol-${row.slug || row.id || Date.now()}-${Date.now()}`, ...result });
    else onPatch(result);
    setAppliedAmolSignature(`${result.contentId}:${selectedAmolParts.join(",")}:${addAnother ? "extra" : "main"}`);
  }

  function applyBook() {
    if (!selectedBook || !activeBookPart || !activeBookPages.length) return;
    const max = activeBookPages.length;
    const start = Math.max(1, Math.min(bookStartPage, max));
    const end = Math.max(start, Math.min(bookEndPage, max));
    const pages = activeBookPages.slice(start - 1, end);
    const partTitle = plain(activeBookPart.title) || `Part ${selectedBookPart + 1}`;
    const pageText = (page: any) => String(page.markdown || page.text || page.content || "").trim();
    const result = {
      type: "books",
      title: plain(selectedBook.title) || "Islamic Book Reading",
      subtitle: `${partTitle} · Page ${start}${end > start ? `-${end}` : ""}`,
      instruction: `Read ${partTitle}, page ${start}${end > start ? ` to ${end}` : ""}.`,
      detailMeaning: pages.map(pageText).filter(Boolean).join("\n\n"),
      contentId: String(selectedBook.slug || selectedBook.id || selectedBook._id || ""),
      bookSlug: String(selectedBook.slug || ""),
      bookTitle: plain(selectedBook.title),
      bookAuthor: plain(selectedBook.author),
      bookPartNumber: selectedBookPart + 1,
      bookPartTitle: partTitle,
      bookStartPage: start,
      bookEndPage: end,
      bookPages: pages.map((page: any, index: number) => ({
        number: Number(page.number) || start + index,
        originalPage: Number(page.originalPage) || Number(page.number) || start + index,
        text: pageText(page),
        imageUrl: String(page.imageUrl || ""),
      })),
      rewardPoints: Number(item.rewardPoints) || 10,
    };
    onPatch(result);
    setAppliedBookSignature(`${result.contentId}:${selectedBookPart}:${start}-${end}`);
  }

  function applySahaba() {
    if (!selectedBook || !activeBookPart || !activeBookPages.length) return;
    const max = activeBookPages.length;
    const start = Math.max(1, Math.min(bookStartPage, max));
    const end = Math.max(start, Math.min(bookEndPage, max));
    const pages = activeBookPages.slice(start - 1, end);
    const partTitle = plain(activeBookPart.title) || `Part ${selectedBookPart + 1}`;
    const pageText = (page: any) => String(page.markdown || page.text || page.content || "").trim();
    const result = {
      type: "sahaba",
      title: plain(selectedBook.title) || "Life of a Sahabi",
      subtitle: `${partTitle} · Page ${start}${end > start ? `-${end}` : ""}`,
      instruction: `Read and reflect on ${partTitle}, page ${start}${end > start ? ` to ${end}` : ""}.`,
      detailMeaning: pages.map(pageText).filter(Boolean).join("\n\n"),
      contentId: String(selectedBook.slug || selectedBook.id || selectedBook._id || ""),
      sahabaSlug: String(selectedBook.slug || ""),
      sahabaTitle: plain(selectedBook.title),
      sahabaPartNumber: selectedBookPart + 1,
      sahabaPartTitle: partTitle,
      sahabaStartPage: start,
      sahabaEndPage: end,
      sahabaPages: pages.map((page: any, index: number) => ({
        number: Number(page.number) || start + index,
        originalPage: Number(page.originalPage) || Number(page.number) || start + index,
        text: pageText(page),
        imageUrl: String(page.imageUrl || ""),
      })),
      rewardPoints: Number(item.rewardPoints) || 10,
    };
    onPatch(result);
    setAppliedBookSignature(`sahaba:${result.contentId}:${selectedBookPart}:${start}-${end}`);
  }

  function applyLifestyle() {
    if (!activeLifestylePart || !activeLifestylePages.length) return;
    const category = lifestyleCategories.find((row) => row.slug === lifestyleCategory);
    const max = activeLifestylePages.length;
    const start = Math.max(1, Math.min(lifestyleStartPage, max));
    const end = Math.max(start, Math.min(lifestyleEndPage, max));
    const pages = activeLifestylePages.slice(start - 1, end);
    const result = {
      type: "islamicLifestyle",
      title: plain(activeLifestylePart.title) || "Islamic Lifestyle",
      subtitle: `${plain(category?.title) || "Islamic Lifestyle"} · Page ${start}${end > start ? `-${end}` : ""}`,
      instruction: `Read and reflect on page ${start}${end > start ? ` to ${end}` : ""}.`,
      detailArabic: String(activeLifestylePart.quran?.arabic || ""),
      detailMeaning: pages.map((page) => `${page.title}\n${page.content}`).join("\n\n"),
      contentId: String(activeLifestylePart.id || activeLifestylePart.slug || ""),
      lifestyleCategorySlug: lifestyleCategory,
      lifestyleCategoryTitle: plain(category?.title),
      lifestylePartId: String(activeLifestylePart.id || activeLifestylePart.slug || ""),
      lifestylePartTitle: plain(activeLifestylePart.title),
      lifestyleStartPage: start,
      lifestyleEndPage: end,
      lifestylePages: pages.map((page, index) => ({ number: start + index, ...page })),
      rewardPoints: Number(item.rewardPoints) || 10,
    };
    onPatch(result);
    setAppliedLifestyleSignature(`${lifestyleCategory}:${result.lifestylePartId}:${start}-${end}`);
  }

  function applyProphet() {
    if (!selectedProphet || !activeProphetPart || !activeProphetPages.length) return;
    const max = activeProphetPages.length;
    const start = Math.max(1, Math.min(prophetStartPage, max));
    const end = Math.max(start, Math.min(prophetEndPage, max));
    const pages = activeProphetPages.slice(start - 1, end);
    const partTitle = plain(activeProphetPart.title) || `Part ${selectedProphetPart + 1}`;
    const result = {
      type: "prophets",
      title: plain(selectedProphet.name) || "Story of a Prophet",
      subtitle: `${partTitle} · Page ${start}${end > start ? `-${end}` : ""}`,
      instruction: `Read and reflect on ${partTitle}, page ${start}${end > start ? ` to ${end}` : ""}.`,
      detailArabic: String(selectedProphet.arabic || ""),
      detailMeaning: pages.map((page) => `${page.title}\n${page.content}`).join("\n\n"),
      contentId: String(selectedProphet.id || selectedProphet.slug || ""),
      prophetSlug: String(selectedProphet.slug || ""),
      prophetName: plain(selectedProphet.name),
      prophetPartNumber: selectedProphetPart + 1,
      prophetPartTitle: partTitle,
      prophetStartPage: start,
      prophetEndPage: end,
      prophetPages: pages.map((page, index) => ({ number: start + index, ...page })),
      rewardPoints: Number(item.rewardPoints) || 10,
    };
    onPatch(result);
    setAppliedProphetSignature(`${result.contentId}:${selectedProphetPart}:${start}-${end}`);
  }

  function applyHistory() {
    if (!selectedHistory || !activeHistoryPart || !activeHistoryPages.length) return;
    const max = activeHistoryPages.length;
    const start = Math.max(1, Math.min(historyStartPage, max));
    const end = Math.max(start, Math.min(historyEndPage, max));
    const pages = activeHistoryPages.slice(start - 1, end);
    const partTitle = plain(activeHistoryPart.title) || `Part ${selectedHistoryPart + 1}`;
    const result = {
      type: "islamicHistory",
      title: plain(selectedHistory.title) || "Islamic History",
      subtitle: `${partTitle} · Page ${start}${end > start ? `-${end}` : ""}`,
      instruction: `Read and reflect on ${partTitle}, page ${start}${end > start ? ` to ${end}` : ""}.`,
      detailMeaning: pages.map((page) => `${page.title}\n${page.content}`).join("\n\n"),
      contentId: String(selectedHistory.id || selectedHistory.slug || ""),
      historySlug: String(selectedHistory.slug || ""),
      historyTitle: plain(selectedHistory.title),
      historyPartNumber: selectedHistoryPart + 1,
      historyPartTitle: partTitle,
      historyStartPage: start,
      historyEndPage: end,
      historyPages: pages.map((page, index) => ({ number: start + index, ...page })),
      rewardPoints: Number(item.rewardPoints) || 10,
    };
    onPatch(result);
    setAppliedHistorySignature(`${result.contentId}:${selectedHistoryPart}:${start}-${end}`);
  }

  function hadithTask(row: any) {
    const number = String(row.hadithNumber || row.id || "");
    const source = String(row.collectionName || row.collectionId || "HadeethEnc");
    return {
      type: "hadith",
      title: row.title || `Hadith ${number}`,
      subtitle: `${source} - Hadith ${number}`,
      instruction: row.reference || row.source || "Read and reflect on this Hadith.",
      detailArabic: plain(row.arabic),
      detailMeaning: plain(row.text || row.meaning),
      hadithPronunciation: String(row.pronunciation || ""),
      hadithExplanation: String(row.explanation || ""),
      hadithEssence: String(row.benefits || row.essence || ""),
      hadithSource: String(row.reference || row.source || ""),
      contentId: String(row.id || number),
      hadithCollection: source,
      hadithCollectionId: String(row.collectionId || row.cid || ""),
      hadithNumber: number,
      rewardPoints: Number(item.rewardPoints) || 20,
    };
  }

  async function applyHadith(row: any, addAnother = false) {
    setApplyingHadith(true);
    setError("");
    try {
      const response = await fetch(`${api}/api/hadith/explanation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: row.text || row.meaning || "" }),
      });
      const body = await response.json();
      const commentary = response.ok && body.data ? body.data : {};
      const result = hadithTask({
        ...row,
        explanation: row.explanation || commentary.explanation,
        benefits: row.benefits || row.essence || commentary.benefits,
        source: commentary.source || row.source,
      });
      if (addAnother)
        onAddExtra({ id: `hadith-${row.id || row.hadithNumber}-${Date.now()}`, ...result });
      else onPatch(result);
      setAppliedHadithId(selectedId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to import Hadith details.");
    } finally {
      setApplyingHadith(false);
    }
  }

  const selectedHadith = hadithRows.find(
    (row) => String(row.id || row.hadithNumber) === selectedId,
  );
  const selectedDua = item.type === "dua"
    ? allDuaRows.find((row: any) => String(row.id || row.key) === selectedId)
    : null;
  const usableSahabaRows = item.type === "sahaba"
    ? rows.map(normalizeSahabaStory).filter(isUsableSahabaStory)
    : [];
  return (
    <div className="sourceFields">
      <div className="sourceTitle">
        <b>{item.type === "quran" ? "Quran Ayah selector" : item.type === "tafsir" ? "Tafsir Ayah selector" : item.type === "dua" ? "Dua selector" : item.type === "amol" ? "Amol selector" : item.type === "books" ? "Book reading selector" : item.type === "islamicLifestyle" ? "Islamic Lifestyle selector" : item.type === "prophets" ? "Prophet story selector" : item.type === "sahaba" ? "Sahaba story selector" : item.type === "islamicHistory" ? "Islamic History selector" : "Hadith selector"}</b>
        <small>Data will be loaded from your existing server content.</small>
      </div>
      {loading && !rows.length ? <p>Loading...</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {!loading && item.type === "hadith" && !rows.length && !error ? <p className="error">No Hadith content was found on the server.</p> : null}
      {item.type === "islamicHistory" ? (
        <div className="sourceGrid bookGrid historyGrid">
          <div className="bookStep">
            <div className="stepHeading"><span>1</span><div><b>Select an Islamic History period</b><small>Choose published history content from your server.</small></div></div>
            <div className="bookOptions">{rows.length ? rows.map((period) => { const id=String(period.id || period.slug); const active=selectedId===id; return <button type="button" className={active ? "selected" : ""} key={id} onClick={() => { setSelectedId(id); setSelectedHistoryPart(0); setHistoryStartPage(1); setHistoryEndPage(1); setAppliedHistorySignature(""); }}><span><b>{plain(period.title) || "Untitled history period"}</b><small>{plain(period.range) || plain(period.subtitle) || plain(period.summary).slice(0,100)} · {Array.isArray(period.chapters) ? period.chapters.length : 0} parts</small></span><strong>{active ? "Selected ✓" : "Select"}</strong></button>; }) : <p>No published Islamic History content found.</p>}</div>
          </div>
          <div className={`bookStep ${selectedHistory ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>2</span><div><b>Select a history part</b><small>{selectedHistory ? `${plain(selectedHistory.title)} has ${historyParts.length} parts.` : "Select a history period first."}</small></div></div>
            {historyParts.length ? <div className="partOptions">{historyParts.map((part: any, index: number) => { const pages=historyChapterPages(part); return <button type="button" className={selectedHistoryPart === index ? "selected" : ""} key={`${index}-${part.title}`} onClick={() => { setSelectedHistoryPart(index); setHistoryStartPage(1); setHistoryEndPage(1); setAppliedHistorySignature(""); }}><strong>PART {String(index + 1).padStart(2,"0")}</strong><span>{plain(part.title) || `Part ${index + 1}`}</span><small>{pages.length} pages</small></button>; })}</div> : selectedHistory ? <p className="bookNotice error">No chapters are saved in this history period.</p> : <p className="bookNotice">Select a history period to load its parts.</p>}
          </div>
          <div className={`bookStep rangeStep ${activeHistoryPart ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>3</span><div><b>Choose page range</b><small>{activeHistoryPart ? `${plain(activeHistoryPart.title)} has ${activeHistoryPages.length} content pages.` : "Select a history part first."}</small></div></div>
            <div className="pageRange"><label>From page<input type="number" min="1" max={activeHistoryPages.length || 1} value={historyStartPage} disabled={!activeHistoryPart} onChange={(e) => { const next=Math.max(1,Math.min(Number(e.target.value)||1,activeHistoryPages.length||1)); setHistoryStartPage(next); setHistoryEndPage((current) => Math.max(next,current)); setAppliedHistorySignature(""); }}/></label><span>→</span><label>To page<input type="number" min={historyStartPage} max={activeHistoryPages.length || 1} value={historyEndPage} disabled={!activeHistoryPart} onChange={(e) => { setHistoryEndPage(Math.max(historyStartPage,Math.min(Number(e.target.value)||historyStartPage,activeHistoryPages.length||1))); setAppliedHistorySignature(""); }}/></label><div className="rangeSummary"><b>{Math.max(0,historyEndPage-historyStartPage+1)}</b><small>page{historyEndPage-historyStartPage+1 === 1 ? "" : "s"} selected</small></div></div>
          </div>
          {appliedHistorySignature === `${selectedId}:${selectedHistoryPart}:${historyStartPage}-${historyEndPage}` ? <div className="bookSuccess">✓ Islamic History pages added. Save Plan to publish it.</div> : null}
          <button type="button" className="applyBook" disabled={!selectedHistory || !activeHistoryPart || !activeHistoryPages.length || loading} onClick={applyHistory}>{appliedHistorySignature === `${selectedId}:${selectedHistoryPart}:${historyStartPage}-${historyEndPage}` ? "History pages applied ✓" : "Apply selected History pages"}</button>
        </div>
      ) : item.type === "sahaba" ? (
        <div className="sourceGrid bookGrid sahabaGrid">
          <div className="bookStep bookLibrary">
            <div className="stepHeading"><span>1</span><div><b>Select a Sahaba story</b><small>{usableSahabaRows.length ? `${usableSahabaRows.length} published stories with saved parts and pages.` : "Choose published Sahaba content from your server."}</small></div></div>
          <div className="bookOptions">{usableSahabaRows.length ? usableSahabaRows.map((row) => { const id=sahabaId(row); const active=Boolean(id) && id===selectedId; const partCount=positiveCount(row.partCount); const pageCount=positiveCount(row.pageCount); return <button type="button" className={active ? "selected" : ""} key={id} onClick={() => { setSelectedId(id); setBookParts([]); setSelectedBookPart(0); setBookStartPage(1); setBookEndPage(1); setAppliedBookSignature(""); }}><span><b>{plain(row.title)}</b><small>{plain(row.category)} · {partCount} part{partCount === 1 ? "" : "s"} · {pageCount} page{pageCount === 1 ? "" : "s"}</small></span><strong>{active ? "Selected ✓" : "Select"}</strong></button>; }) : <p className="bookNotice">No published Sahaba stories with saved parts and pages were found. Add the story content first, then return here.</p>}</div>
          </div>
          <div className={`bookStep ${selectedBook ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>2</span><div><b>Select a story part</b><small>{selectedBook ? plain(selectedBook.title) : "Select a Sahaba story first."}</small></div></div>
            {selectedBook && loading && !bookParts.length ? <p className="bookNotice">Loading story parts...</p> : bookParts.length ? <div className="partOptions">{bookParts.map((part, index) => <button type="button" className={selectedBookPart === index ? "selected" : ""} key={`${index}-${part.title}`} onClick={() => { setSelectedBookPart(index); setBookStartPage(1); setBookEndPage(1); setAppliedBookSignature(""); }}><strong>PART {String(index + 1).padStart(2,"0")}</strong><span>{plain(part.title) || `Part ${index + 1}`}</span><small>{Array.isArray(part.pages) ? part.pages.length : 0} pages</small></button>)}</div> : selectedBook && !loading ? <p className="bookNotice error">No parts or pages are saved in this Sahaba story.</p> : null}
          </div>
          <div className={`bookStep rangeStep ${activeBookPart ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>3</span><div><b>Choose page range</b><small>{activeBookPart ? `${plain(activeBookPart.title)} has ${activeBookPages.length} pages.` : "Select a story part first."}</small></div></div>
            <div className="pageRange"><label>From page<input type="number" min="1" max={activeBookPages.length || 1} value={bookStartPage} disabled={!activeBookPart} onChange={(e) => { const next=Math.max(1,Math.min(Number(e.target.value)||1,activeBookPages.length||1)); setBookStartPage(next); setBookEndPage((current) => Math.max(next,current)); setAppliedBookSignature(""); }}/></label><span>→</span><label>To page<input type="number" min={bookStartPage} max={activeBookPages.length || 1} value={bookEndPage} disabled={!activeBookPart} onChange={(e) => { setBookEndPage(Math.max(bookStartPage,Math.min(Number(e.target.value)||bookStartPage,activeBookPages.length||1))); setAppliedBookSignature(""); }}/></label><div className="rangeSummary"><b>{Math.max(0,bookEndPage-bookStartPage+1)}</b><small>page{bookEndPage-bookStartPage+1 === 1 ? "" : "s"} selected</small></div></div>
          </div>
          {appliedBookSignature === `sahaba:${selectedId}:${selectedBookPart}:${bookStartPage}-${bookEndPage}` ? <div className="bookSuccess">✓ Sahaba story pages added. Save Plan to publish it.</div> : null}
          <button type="button" className="applyBook" disabled={!selectedBook || !activeBookPart || !activeBookPages.length || loading} onClick={applySahaba}>{appliedBookSignature === `sahaba:${selectedId}:${selectedBookPart}:${bookStartPage}-${bookEndPage}` ? "Sahaba pages applied ✓" : "Apply selected Sahaba pages"}</button>
        </div>
      ) : item.type === "prophets" ? (
        <div className="sourceGrid bookGrid prophetGrid">
          <div className="bookStep">
            <div className="stepHeading"><span>1</span><div><b>Select a Prophet</b><small>Choose a published Prophet story from your server.</small></div></div>
            <div className="bookOptions">{rows.length ? rows.map((prophet) => { const id=String(prophet.id || prophet.slug); const active=selectedId===id; return <button type="button" className={active ? "selected" : ""} key={id} onClick={() => { setSelectedId(id); setSelectedProphetPart(0); setProphetStartPage(1); setProphetEndPage(1); setAppliedProphetSignature(""); }}><span><b>{plain(prophet.name) || "Unnamed Prophet"}</b><small>{plain(prophet.arabic) || plain(prophet.summary).slice(0,100)} · {Array.isArray(prophet.parts) ? prophet.parts.length : 0} parts</small></span><strong>{active ? "Selected ✓" : "Select"}</strong></button>; }) : <p>No published Prophet content found.</p>}</div>
          </div>
          <div className={`bookStep ${selectedProphet ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>2</span><div><b>Select a story part</b><small>{selectedProphet ? `${plain(selectedProphet.name)} has ${prophetParts.length} parts.` : "Select a Prophet first."}</small></div></div>
            {prophetParts.length ? <div className="partOptions">{prophetParts.map((part: any, index: number) => { const pages=prophetPartPages(part); return <button type="button" className={selectedProphetPart === index ? "selected" : ""} key={`${index}-${part.title}`} onClick={() => { setSelectedProphetPart(index); setProphetStartPage(1); setProphetEndPage(1); setAppliedProphetSignature(""); }}><strong>PART {String(index + 1).padStart(2,"0")}</strong><span>{plain(part.title) || `Part ${index + 1}`}</span><small>{pages.length} pages</small></button>; })}</div> : selectedProphet ? <p className="bookNotice error">No story parts are saved for this Prophet.</p> : <p className="bookNotice">Select a Prophet to load story parts.</p>}
          </div>
          <div className={`bookStep rangeStep ${activeProphetPart ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>3</span><div><b>Choose page range</b><small>{activeProphetPart ? `${plain(activeProphetPart.title)} has ${activeProphetPages.length} content pages.` : "Select a story part first."}</small></div></div>
            <div className="pageRange"><label>From page<input type="number" min="1" max={activeProphetPages.length || 1} value={prophetStartPage} disabled={!activeProphetPart} onChange={(e) => { const next=Math.max(1,Math.min(Number(e.target.value)||1,activeProphetPages.length||1)); setProphetStartPage(next); setProphetEndPage((current) => Math.max(next,current)); setAppliedProphetSignature(""); }}/></label><span>→</span><label>To page<input type="number" min={prophetStartPage} max={activeProphetPages.length || 1} value={prophetEndPage} disabled={!activeProphetPart} onChange={(e) => { setProphetEndPage(Math.max(prophetStartPage,Math.min(Number(e.target.value)||prophetStartPage,activeProphetPages.length||1))); setAppliedProphetSignature(""); }}/></label><div className="rangeSummary"><b>{Math.max(0,prophetEndPage-prophetStartPage+1)}</b><small>page{prophetEndPage-prophetStartPage+1 === 1 ? "" : "s"} selected</small></div></div>
          </div>
          {appliedProphetSignature === `${selectedId}:${selectedProphetPart}:${prophetStartPage}-${prophetEndPage}` ? <div className="bookSuccess">✓ Prophet story pages added. Save Plan to publish it.</div> : null}
          <button type="button" className="applyBook" disabled={!selectedProphet || !activeProphetPart || !activeProphetPages.length || loading} onClick={applyProphet}>{appliedProphetSignature === `${selectedId}:${selectedProphetPart}:${prophetStartPage}-${prophetEndPage}` ? "Prophet pages applied ✓" : "Apply selected Prophet pages"}</button>
        </div>
      ) : item.type === "islamicLifestyle" ? (
        <div className="sourceGrid bookGrid lifestyleGrid">
          <div className="bookStep">
            <div className="stepHeading"><span>1</span><div><b>Select your Islamic Lifestyle category</b><small>Choose a published category from your server content.</small></div></div>
            <div className="categoryCards">{lifestyleCategories.length ? lifestyleCategories.map((category) => { const active=lifestyleCategory===category.slug; const count=rows.filter((row) => row.kind !== "category" && row.parentCategorySlug === category.slug).length; return <button type="button" className={active ? "selected" : ""} key={category.slug} onClick={() => { setLifestyleCategory(category.slug); setSelectedLifestylePart(""); setLifestyleStartPage(1); setLifestyleEndPage(1); setAppliedLifestyleSignature(""); }}><i>{category.icon || "🌿"}</i><span><b>{plain(category.title)}</b><small>{plain(category.subtitle) || `${count} parts available`}</small></span><strong>{count} PART{count === 1 ? "" : "S"}</strong></button>; }) : <p>No published Lifestyle category found.</p>}</div>
          </div>
          <div className={`bookStep ${lifestyleCategory ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>2</span><div><b>Select a part</b><small>{lifestyleParts.length ? `${lifestyleParts.length} parts available in this category.` : "Choose a category with saved parts."}</small></div></div>
            {lifestyleParts.length ? <div className="partOptions">{lifestyleParts.map((part, index) => { const id=String(part.id || part.slug); const pages=lifestylePages(part); return <button type="button" className={selectedLifestylePart === id ? "selected" : ""} key={id} onClick={() => { setSelectedLifestylePart(id); setLifestyleStartPage(1); setLifestyleEndPage(1); setAppliedLifestyleSignature(""); }}><strong>PART {String(index + 1).padStart(2,"0")}</strong><span>{plain(part.title)}</span><small>{pages.length} pages</small></button>; })}</div> : <p className="bookNotice">No published parts are available in this category.</p>}
          </div>
          <div className={`bookStep rangeStep ${activeLifestylePart ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>3</span><div><b>Choose page range</b><small>{activeLifestylePart ? `${plain(activeLifestylePart.title)} has ${activeLifestylePages.length} content pages.` : "Select a part first."}</small></div></div>
            <div className="pageRange"><label>From page<input type="number" min="1" max={activeLifestylePages.length || 1} value={lifestyleStartPage} disabled={!activeLifestylePart} onChange={(e) => { const next=Math.max(1,Math.min(Number(e.target.value)||1,activeLifestylePages.length||1)); setLifestyleStartPage(next); setLifestyleEndPage((current) => Math.max(next,current)); setAppliedLifestyleSignature(""); }}/></label><span>→</span><label>To page<input type="number" min={lifestyleStartPage} max={activeLifestylePages.length || 1} value={lifestyleEndPage} disabled={!activeLifestylePart} onChange={(e) => { setLifestyleEndPage(Math.max(lifestyleStartPage,Math.min(Number(e.target.value)||lifestyleStartPage,activeLifestylePages.length||1))); setAppliedLifestyleSignature(""); }}/></label><div className="rangeSummary"><b>{Math.max(0,lifestyleEndPage-lifestyleStartPage+1)}</b><small>page{lifestyleEndPage-lifestyleStartPage+1 === 1 ? "" : "s"} selected</small></div></div>
          </div>
          {appliedLifestyleSignature === `${lifestyleCategory}:${selectedLifestylePart}:${lifestyleStartPage}-${lifestyleEndPage}` ? <div className="bookSuccess">✓ Lifestyle part and page range added. Save Plan to publish it.</div> : null}
          <button type="button" className="applyBook" disabled={!activeLifestylePart || !activeLifestylePages.length || loading} onClick={applyLifestyle}>{appliedLifestyleSignature === `${lifestyleCategory}:${selectedLifestylePart}:${lifestyleStartPage}-${lifestyleEndPage}` ? "Lifestyle pages applied ✓" : "Apply selected Lifestyle pages"}</button>
        </div>
      ) : item.type === "books" ? (
        <div className="sourceGrid bookGrid">
          <div className="bookStep bookLibrary">
            <div className="stepHeading"><span>1</span><div><b>Select your book</b><small>Choose a published book from your library.</small></div></div>
            <div className="bookOptions">{rows.length ? rows.map((row) => { const id=String(row.slug || row.id || row._id); const active=id===selectedId; return <button type="button" className={active ? "selected" : ""} key={id} onClick={() => { setSelectedId(id); setBookParts([]); setAppliedBookSignature(""); }}><span><b>{plain(row.title) || "Untitled book"}</b><small>{plain(row.author) || plain(row.category) || "Islamic book"} · {Number(row.partCount) || 0} parts · {Number(row.pageCount) || 0} pages</small></span><strong>{active ? "Selected ✓" : "Select"}</strong></button>; }) : <p>No published books found.</p>}</div>
          </div>
          <div className={`bookStep ${selectedBook ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>2</span><div><b>Select a part</b><small>{selectedBook ? plain(selectedBook.title) : "Select a book first."}</small></div></div>
            {selectedBook && loading && !bookParts.length ? <p className="bookNotice">Loading book parts...</p> : bookParts.length ? <div className="partOptions">{bookParts.map((part, index) => <button type="button" className={selectedBookPart === index ? "selected" : ""} key={`${index}-${part.title}`} onClick={() => { setSelectedBookPart(index); setBookStartPage(1); setBookEndPage(1); setAppliedBookSignature(""); }}><strong>PART {String(index + 1).padStart(2,"0")}</strong><span>{plain(part.title) || `Part ${index + 1}`}</span><small>{Array.isArray(part.pages) ? part.pages.length : 0} pages</small></button>)}</div> : selectedBook && !loading ? <p className="bookNotice error">No parts or pages are saved in this book.</p> : null}
          </div>
          <div className={`bookStep rangeStep ${activeBookPart ? "" : "disabledStep"}`}>
            <div className="stepHeading"><span>3</span><div><b>Choose page range</b><small>{activeBookPart ? `${plain(activeBookPart.title)} has ${activeBookPages.length} pages.` : "Select a part first."}</small></div></div>
            <div className="pageRange"><label>From page<input type="number" min="1" max={activeBookPages.length || 1} value={bookStartPage} disabled={!activeBookPart} onChange={(e) => { const next=Math.max(1,Math.min(Number(e.target.value)||1,activeBookPages.length||1)); setBookStartPage(next); setBookEndPage((current) => Math.max(next,current)); setAppliedBookSignature(""); }}/></label><span>→</span><label>To page<input type="number" min={bookStartPage} max={activeBookPages.length || 1} value={bookEndPage} disabled={!activeBookPart} onChange={(e) => { setBookEndPage(Math.max(bookStartPage,Math.min(Number(e.target.value)||bookStartPage,activeBookPages.length||1))); setAppliedBookSignature(""); }}/></label><div className="rangeSummary"><b>{Math.max(0, bookEndPage - bookStartPage + 1)}</b><small>page{bookEndPage - bookStartPage + 1 === 1 ? "" : "s"} selected</small></div></div>
          </div>
          {appliedBookSignature === `${selectedId}:${selectedBookPart}:${bookStartPage}-${bookEndPage}` ? <div className="bookSuccess">✓ Book and page range added to this card. Save Plan to publish it.</div> : null}
          <button type="button" className="applyBook" disabled={!selectedBook || !activeBookPart || !activeBookPages.length || loading} onClick={applyBook}>{appliedBookSignature === `${selectedId}:${selectedBookPart}:${bookStartPage}-${bookEndPage}` ? "Book range applied ✓" : "Apply selected book pages"}</button>
        </div>
      ) : item.type === "amol" ? (
        <div className="sourceGrid amolGrid">
          <div style={{gridColumn:"1 / -1"}}><b style={{display:"block",marginBottom:7,fontSize:10}}>Choose an Amol</b><div style={{display:"grid",gap:6,maxHeight:210,overflowY:"auto",padding:7,border:"1px solid #c9e1d1",borderRadius:11,background:"#fff"}}>{rows.length ? rows.map((row) => { const id=String(row.slug || row.id || row._id),active=id===selectedId; return <button type="button" key={id} onClick={() => { setSelectedId(id); setAmolParts([]); setSelectedAmolParts([]); }} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,width:"100%",minHeight:46,padding:"9px 12px",border:`1px solid ${active ? "#70bb8c" : "#e1ebe4"}`,borderRadius:9,background:active ? "#e2f3e8" : "#fff",color:"#173d2e",textAlign:"left"}}><span><b style={{display:"block"}}>{plain(row.title) || "Untitled Amol"}</b><small style={{display:"block",marginTop:3,color:"#6b7c73"}}>{Number(row.partCount) || Number(row.pageCount) || 0} part{(Number(row.partCount) || Number(row.pageCount) || 0) === 1 ? "" : "s"}</small></span><strong style={{color:"#087a4d"}}>{active ? "Selected ✓" : "Select"}</strong></button>; }) : <p style={{margin:0,padding:13,color:"#7b8c84"}}>No published Amol found.</p>}</div></div>
          {selectedAmol ? <div className="amolParts" style={{gridColumn:"1 / -1",display:"grid",gap:8,padding:14,border:"1px solid #c9e1d1",borderRadius:12,background:"#fff"}}><div className="amolPartsHead" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}><div><b style={{display:"block",color:"#173d2e"}}>Choose parts</b><small style={{display:"block",marginTop:4,color:"#63766c"}}>{plain(selectedAmol.title)} · {selectedAmolParts.length} selected</small></div>{amolParts.length ? <button type="button" onClick={() => setSelectedAmolParts(selectedAmolParts.length === amolParts.length ? [] : amolParts.map((_, index) => index))}>{selectedAmolParts.length === amolParts.length ? "Clear all" : "+ Add all"}</button> : null}</div>{loading && !amolParts.length ? <p style={{margin:0,padding:12,borderRadius:8,background:"#f3f8f4",color:"#63766c"}}>Loading parts...</p> : amolParts.length ? amolParts.map((part, index) => { const added=selectedAmolParts.includes(index); return <article style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:11,border:`1px solid ${added ? "#75bc91" : "#dce9df"}`,borderRadius:10,background:added ? "#e4f3e9" : "#f7faf8"}} key={`${index}-${part.title || "part"}`}><span><strong style={{marginRight:10,color:"#087a4d"}}>PART {String(index + 1).padStart(2,"0")}</strong><b>{plain(part.title) || `Part ${index + 1}`}</b></span><button type="button" onClick={() => setSelectedAmolParts((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index].sort((a,b) => a-b))}>{added ? "Remove" : "+ Add"}</button></article>; }) : <div style={{padding:13,borderRadius:9,background:"#fff4f1",color:"#a33"}}><b>No parts saved in this Amol</b><small style={{display:"block",marginTop:4}}>Open Amol Content and add at least one part first.</small></div>}</div> : <div style={{gridColumn:"1 / -1",padding:14,border:"1px dashed #b8d4c1",borderRadius:11,textAlign:"center",color:"#63766c"}}>Select an Amol to load its parts.</div>}
          {appliedAmolSignature.startsWith(`${selectedId}:${selectedAmolParts.join(",")}:`) ? <div style={{gridColumn:"1 / -1",padding:"10px 13px",border:"1px solid #8bc7a1",borderRadius:9,background:"#e3f4e9",color:"#076840",fontWeight:800}}>✓ {selectedAmolParts.length} part{selectedAmolParts.length === 1 ? "" : "s"} added to the Amol card. Save Plan to publish it.</div> : null}
          <button type="button" disabled={!selectedAmol || !selectedAmolParts.length || loading} onClick={() => applyAmol(selectedAmol, false)}>{appliedAmolSignature === `${selectedId}:${selectedAmolParts.join(",")}:main` ? "Applied ✓" : `Apply ${selectedAmolParts.length || ""} selected part${selectedAmolParts.length === 1 ? "" : "s"}`}</button>
          <button type="button" className="extra" disabled={!selectedAmol || !selectedAmolParts.length || loading} onClick={() => applyAmol(selectedAmol, true)}>+ Create another Amol card</button>
        </div>
      ) : item.type === "dua" ? (
        <div className="sourceGrid duaGrid">
          <div className="categoryPicker"><b>Category</b><div>{duaCategories.map((name) => <button type="button" className={duaCategory === name ? "active" : ""} onClick={() => { setDuaCategory(name); setDuaQuery(""); setSelectedId(""); setAppliedDuaId(""); }} key={name}>{name} <small>{allDuaRows.filter((row) => normalizedDuaCategory(row.category) === name).length}</small></button>)}</div></div>
          <label>Search Dua<input value={duaQuery} onChange={(e) => { setDuaQuery(e.target.value); setSelectedId(""); setAppliedDuaId(""); }} placeholder="Type a Dua name..." /></label>
          <div className="duaChoice"><b>Select a Dua from {duaCategory || "category"}</b><div className="duaOptions" key={`${duaCategory}:${duaQuery}`}>{duaRows.length ? duaRows.map((row) => { const id=String(row.id || row.key); return <button type="button" className={selectedId === id ? "selected" : ""} onClick={() => { setSelectedId(id); setAppliedDuaId(""); }} key={id}><span>{plain(row.name)}</span><small>{plain(row.meaning).slice(0,90)}</small></button>; }) : <p>No matching Dua found in this category.</p>}</div><small>{duaRows.length} Duas in {duaCategory || "this category"}</small></div>
          {selectedDua ? <div className="duaPreview"><b>{plain(selectedDua.name)}</b>{selectedDua.arabic ? <p dir="rtl">{selectedDua.arabic}</p> : null}{selectedDua.pronunciation ? <em>{plain(selectedDua.pronunciation)}</em> : null}{selectedDua.meaning ? <span>{plain(selectedDua.meaning)}</span> : null}</div> : <p className="selectHint">Search or select one Dua from the server list.</p>}
          <button type="button" disabled={!selectedDua || loading} onClick={() => applyDua(false)}>{loading ? "Loading..." : appliedDuaId === selectedId && selectedId ? "Dua Applied ✓" : "Apply Dua"}</button>
          <button type="button" className="extra" disabled={!selectedDua || loading} onClick={() => applyDua(true)}>+ Add another Dua</button>
        </div>
      ) : item.type === "quran" ? (
        <div className="sourceGrid quranGrid">
          <label>Surah<select value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setStartAyah(1); setEndAyah(5); }}><option value="">Select Surah</option>{rows.map((row) => <option key={row.number} value={row.number}>{row.number}. {row.englishName || row.name} ({row.numberOfAyahs} Ayahs)</option>)}</select></label>
          <label>Start Ayah<input type="number" min="1" value={startAyah} onChange={(e) => setStartAyah(Math.max(1, Number(e.target.value) || 1))}/></label>
          <label>End Ayah<input type="number" min={startAyah} value={endAyah} onChange={(e) => setEndAyah(Math.max(startAyah, Number(e.target.value) || startAyah))}/></label>
          <button type="button" disabled={!selectedId || loading} onClick={() => void applyQuran()}>{loading ? "Loading..." : "Apply Ayahs"}</button>
        </div>
      ) : item.type === "tafsir" ? (
        <div className="sourceGrid tafsirGrid">
          <label>Tafsir source<select value={tafsirSourceId} onChange={(e) => setTafsirSourceId(e.target.value)}><option value="">Select source</option>{tafsirSources.map((row) => <option key={String(row.sourceId || row.id)} value={String(row.sourceId || row.id)}>{row.name}</option>)}</select></label>
          <label>Surah<select value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setStartAyah(1); setEndAyah(1); }}><option value="">Select Surah</option>{rows.map((row) => <option key={row.number} value={row.number}>{row.number}. {row.englishName || row.name} ({row.numberOfAyahs} Ayahs)</option>)}</select></label>
          <label>Start Ayah<input type="number" min="1" value={startAyah} onChange={(e) => setStartAyah(Math.max(1, Number(e.target.value) || 1))}/></label>
          <label>End Ayah<input type="number" min={startAyah} value={endAyah} onChange={(e) => setEndAyah(Math.max(startAyah, Number(e.target.value) || startAyah))}/></label>
          <button type="button" disabled={!selectedId || !tafsirSourceId || loading} onClick={() => void applyTafsir()}>{loading ? "Loading..." : "Apply Tafsir"}</button>
        </div>
      ) : (
        <div className="sourceGrid hadithGrid">
          <label>Hadith collection<select value={collection} disabled={loading && !hadithCollections.length} onChange={(e) => { setCollection(e.target.value); setSelectedId(""); setAppliedHadithId(""); }}><option value="">Select collection</option>{hadithCollections.map((row) => <option value={String(row.id)} key={String(row.id)}>{row.title}</option>)}</select></label>
          <label>Hadith number<select value={selectedId} disabled={loading || !hadithRows.length} onChange={(e) => { setSelectedId(e.target.value); setAppliedHadithId(""); }}><option value="">Select Hadith</option>{hadithRows.map((row) => { const number=String(row.hadithNumber||row.id||""); return <option value={String(row.id||number)} key={String(row.id||number)}>{number} - {plain(row.title||row.text).slice(0,70)}</option>; })}</select></label>
          <button type="button" disabled={!selectedHadith || applyingHadith} onClick={() => selectedHadith && void applyHadith(selectedHadith)}>{applyingHadith ? "Importing details..." : appliedHadithId === selectedId && selectedId ? "Hadith Applied ✓" : "Apply Hadith"}</button>
          <button type="button" className="extra" disabled={!selectedHadith || applyingHadith} onClick={() => selectedHadith && void applyHadith(selectedHadith, true)}>+ Add another Hadith</button>
        </div>
      )}
      <style jsx>{`.sourceFields{grid-column:1/-1;padding:16px;border:1px solid #b8dbc4;border-radius:13px;background:#eef8f1}.sourceTitle b,.sourceTitle small{display:block}.sourceTitle small{margin-top:3px;color:#63766c;font-size:10px}.sourceGrid{display:grid;gap:12px;margin-top:13px;align-items:end}.quranGrid,.tafsirGrid,.hadithGrid,.duaGrid,.amolGrid{grid-template-columns:repeat(6,minmax(0,1fr))}.bookGrid{grid-template-columns:1fr}.bookStep{padding:15px;border:1px solid #c7dfcf;border-radius:13px;background:#fff}.disabledStep{opacity:.62}.stepHeading{display:flex;align-items:center;gap:10px;margin-bottom:12px}.stepHeading>span{display:grid;place-items:center;width:30px;height:30px;flex:none;border-radius:50%;background:#087a4d;color:#fff;font-weight:900}.stepHeading b,.stepHeading small{display:block}.stepHeading small{margin-top:3px;color:#6a7d73}.bookOptions{display:grid;gap:7px;max-height:245px;overflow:auto}.bookOptions>button{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:58px;padding:10px 13px;border:1px solid #dde9e0;border-radius:10px;background:#f9fbfa;color:#173d2e;text-align:left}.bookOptions>button.selected{border-color:#68b486;background:#e4f3e9;box-shadow:inset 4px 0 #087a4d}.bookOptions b,.bookOptions small{display:block}.bookOptions small{margin-top:4px;color:#65786e}.bookOptions strong{color:#087a4d}.partOptions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.partOptions>button{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;min-height:54px;padding:10px 12px;border:1px solid #dce8df;border-radius:10px;background:#f8fbf9;color:#173d2e;text-align:left}.partOptions>button.selected{border-color:#68b486;background:#e4f3e9}.partOptions strong{color:#087a4d;font-size:10px}.partOptions small{color:#6b7c73}.pageRange{display:grid;grid-template-columns:1fr auto 1fr 1fr;align-items:end;gap:12px}.pageRange>span{padding-bottom:13px;color:#087a4d;font-size:20px;font-weight:900}.rangeSummary{display:flex;align-items:center;gap:9px;min-height:43px;padding:8px 12px;border-radius:10px;background:#e6f4eb}.rangeSummary b{font-size:22px;color:#087a4d}.rangeSummary small{color:#526a5e}.bookNotice{margin:0;padding:12px;border-radius:9px;background:#f3f8f4}.bookSuccess{padding:11px 13px;border:1px solid #86c49c;border-radius:10px;background:#e3f4e9;color:#076840;font-weight:800}.applyBook{width:100%;height:46px;border:0;border-radius:10px;background:#087a4d;color:#fff;font-weight:900}.applyBook:disabled{opacity:.5}.duaGrid>label{grid-column:1/-1}.categoryPicker,.duaGrid .duaChoice,.amolGrid label,.duaPreview,.selectHint{grid-column:1/-1}.categoryPicker>b,.duaChoice>b{display:block;margin-bottom:7px;font-size:10px}.categoryPicker>div{display:flex;gap:6px;overflow-x:auto;padding:2px 0 7px}.categoryPicker button{height:34px!important;flex:0 0 auto;padding:0 11px!important;border:1px solid #bdd9c6!important;background:#fff!important;color:#315e4d!important}.categoryPicker button.active{border-color:#087a4d!important;background:#087a4d!important;color:#fff!important}.duaOptions{display:grid;max-height:245px;overflow:auto;border:1px solid #c9e1d1;border-radius:10px;background:#fff}.duaOptions>button{display:grid!important;grid-template-columns:minmax(150px,.8fr) 1.4fr!important;gap:12px!important;height:auto!important;min-height:52px;padding:9px 12px!important;border:0!important;border-bottom:1px solid #e5eee8!important;border-radius:0!important;background:#fff!important;color:#173c30!important;text-align:left!important;white-space:normal!important}.duaOptions>button:last-child{border-bottom:0!important}.duaOptions>button:hover,.duaOptions>button.selected{background:#dff2e6!important}.duaOptions>button.selected{box-shadow:inset 4px 0 #087a4d}.duaOptions span{font-weight:900}.duaOptions small{margin:0!important;color:#63766c;font-weight:500;line-height:1.35}.duaOptions>p{margin:0;padding:15px;color:#7b8c84}.duaChoice>small{display:block;margin-top:6px;color:#63766c}.duaPreview{display:grid;gap:7px;padding:13px;border:1px solid #c9e1d1;border-radius:10px;background:#fff}.duaPreview b{color:#075c43}.duaPreview p{margin:0;text-align:right;font-size:23px;line-height:1.7}.duaPreview em{color:#587066;line-height:1.6}.duaPreview span{line-height:1.6}.selectHint{margin:0;padding:12px;border-radius:9px;background:#e2f0e7;color:#587066}.duaGrid>button,.amolGrid button{grid-column:span 3}.quranGrid label:nth-child(1){grid-column:1/-1}.quranGrid label:nth-child(2),.quranGrid label:nth-child(3),.quranGrid button{grid-column:span 2}.tafsirGrid label:nth-child(1),.tafsirGrid label:nth-child(2),.hadithGrid label{grid-column:span 3}.tafsirGrid label:nth-child(3),.tafsirGrid label:nth-child(4),.tafsirGrid button{grid-column:span 2}.hadithGrid button{grid-column:span 3}.sourceGrid label{font-size:10px;font-weight:800}.sourceGrid select,.sourceGrid input{margin-top:5px;width:100%;min-width:0}.sourceGrid>button{height:43px;padding:0 14px;border:0;border-radius:9px;background:#087a4d;color:#fff;font-weight:900;white-space:nowrap}.sourceGrid>button:disabled{opacity:.5}.sourceGrid>.extra{background:#dfeee4;color:#075c43}.error{color:#a33}@media(max-width:900px){.quranGrid,.tafsirGrid,.hadithGrid,.duaGrid,.amolGrid{grid-template-columns:1fr 1fr}.partOptions,.pageRange{grid-template-columns:1fr}.pageRange>span{display:none}.duaGrid>label,.duaGrid>button,.amolGrid button,.quranGrid label:nth-child(n),.quranGrid button,.tafsirGrid label:nth-child(n),.tafsirGrid button,.hadithGrid label,.hadithGrid button{grid-column:span 1}.categoryPicker,.duaGrid .duaChoice,.amolGrid label,.duaPreview,.selectHint,.quranGrid label:nth-child(1),.tafsirGrid label:nth-child(1),.tafsirGrid label:nth-child(2),.hadithGrid label{grid-column:1/-1}.duaOptions>button{grid-template-columns:1fr!important}}`}</style>
      <style jsx>{`.categoryCards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:260px;overflow:auto}.categoryCards>button{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:11px;min-height:68px;padding:11px 13px;border:1px solid #dce8df;border-radius:12px;background:#f9fbfa;color:#173d2e;text-align:left}.categoryCards>button.selected{border-color:#68b486;background:#e4f3e9;box-shadow:inset 4px 0 #087a4d}.categoryCards i{display:grid;place-items:center;width:39px;height:39px;border-radius:11px;background:#e5f2e9;font-size:20px;font-style:normal}.categoryCards b,.categoryCards small{display:block}.categoryCards small{margin-top:4px;color:#65786e}.categoryCards strong{color:#087a4d;font-size:9px}@media(max-width:900px){.categoryCards{grid-template-columns:1fr}}`}</style>
    </div>
  );
}
