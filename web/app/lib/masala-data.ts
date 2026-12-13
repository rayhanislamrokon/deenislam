import type { ContentDates } from "../components/ContentStatusBadge";

export type MasalaPageData = { number: number; markdown?: string; text?: string };
export type MasalaPart = { id: string; title: string; description?: string; content?: string; reference?: string; pages?: MasalaPageData[] };
export type MasalaCategory = ContentDates & { id: string; title: string; description?: string; language: string; categoryKey?: string; icon?: string; customIcon?: string; order?: number; published: boolean; hidden?: boolean; topics?: { id: string; title: string; parts: MasalaPart[] }[] };
export const MASALA_DEFAULTS = [
  { key: "Prayer", bn: "নামাজ", icon: "Landmark" },
  { key: "Fasting", bn: "রোজা", icon: "MoonStar" },
  { key: "Zakat", bn: "যাকাত", icon: "HandHeart" },
  { key: "Hajj & Umrah", bn: "হজ ও উমরাহ", icon: "Building2" },
  { key: "Marriage & Family", bn: "বিবাহ ও পরিবার", icon: "HeartHandshake" },
  { key: "Halal & Haram", bn: "হালাল ও হারাম", icon: "Scale" },
];
export function masalaLanguage(language: string) { return language.toLowerCase().replace(/_/g, "-").split("-")[0]; }
export function masalaCategories(rows: MasalaCategory[], language: string): MasalaCategory[] {
  const lang = masalaLanguage(language);
  const matching = rows.filter(c => c.published && masalaLanguage(c.language || "en") === lang);
  const defaults = MASALA_DEFAULTS.flatMap((item, index) => {
    const saved = matching.filter(c => c.categoryKey === item.key || (!c.categoryKey && c.title === item.key));
    if (saved.length) return saved.filter(c => !c.hidden);
    return [{ id: `default-${index}`, title: lang === "bn" ? item.bn : item.key, categoryKey: item.key, icon: item.icon, language: lang, published: true, order: index, topics: [] }];
  });
  return [...defaults, ...matching.filter(c => !c.hidden && !MASALA_DEFAULTS.some(d => c.categoryKey === d.key || (!c.categoryKey && c.title === d.key)))].sort((a,b) => (a.order || 0) - (b.order || 0));
}
export function masalaParts(category: MasalaCategory) {
  return (category.topics || []).flatMap(topic => (topic.parts || []).map(part => ({ ...part, category, topicTitle: topic.title, pages: part.pages?.length ? part.pages.map((page, index) => ({ number: index + 1, markdown: page.markdown || page.text || "" })) : [{ number: 1, markdown: part.content || "" }] })));
}
export function masalaText(value = "") { return value.replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ").trim(); }
export function masalaMatches(category: MasalaCategory, part: ReturnType<typeof masalaParts>[number], term: string) {
  return masalaText([category.title, category.description, part.title, part.description, part.topicTitle, part.reference, ...part.pages.map(p => p.markdown)].join(" ")).toLocaleLowerCase().includes(term.toLocaleLowerCase());
}
export function masalaHtml(content: string) {
  const escaped = (s: string) => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  if (!/<[a-z][\s\S]*>/i.test(content)) return content.split(/\n{2,}/).map(block => `<p>${escaped(block).replace(/\n/g,"<br>")}</p>`).join("");
  return content.replace(/<(script|style|iframe|object|embed|svg|form)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<(?:script|iframe|object|embed|form)\b[^>]*\/?\s*>/gi, "").replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/\s(?:href|src)\s*=\s*(?:"\s*(?:javascript|vbscript):[^"]*"|'\s*(?:javascript|vbscript):[^']*'|(?:javascript|vbscript):[^\s>]*)/gi, "");
}

export const categoryPath = (category: string) => '/masala/' + encodeURIComponent(category);
export const partPath = (category: string, part: string) => `${categoryPath(category)}/${encodeURIComponent(part)}`;
export function routeSlugs<T extends { id: string }>(items: T[], label: (item: T) => string, fallback: string, reserved: string[] = []) {
  const used = new Set([...reserved, ...items.map(item => item.id)]);
  return new Map(items.map(item => {
    const base = masalaText(label(item)).normalize("NFC").toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").slice(0, 64).replace(/^-+|-+$/g, "") || fallback;
    let slug = base;
    for (let suffix = 2; used.has(slug); suffix++) slug = base + "-" + suffix;
    used.add(slug);
    return [item.id, slug] as const;
  }));
}
