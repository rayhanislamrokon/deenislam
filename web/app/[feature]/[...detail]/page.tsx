import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { categoryPath, masalaCategories, masalaLanguage, masalaParts, masalaText, partPath, routeSlugs, type MasalaCategory } from "../../lib/masala-data";
import {
  getSeoForSlug,
  INDEXABLE_SLUGS,
  NON_INDEXABLE_SLUGS,
  SITE_URL,
  VALID_FEATURE_SLUGS,
} from "../../seo";

type DetailPageProps = {
  params: Promise<{ feature: string; detail: string[] }>;
};

async function getMasalaSeo(detail: string[]) {
  const legacy = detail[0] === "category" && (detail.length === 2 || detail.length === 4);
  const [topicSlug, second, third] = legacy ? detail.slice(1) : detail;
  const partSlug = second === "part" && third ? third : second;
  const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
  let rows: MasalaCategory[] = [];
  try {
    const response = await fetch(api + "/api/masala", { signal: AbortSignal.timeout(2000) });
    if (response.ok) {
      const payload = await response.json();
      if (Array.isArray(payload.data)) rows = payload.data;
    }
  } catch {
    // Default topics can still provide metadata when the content API is unavailable.
  }

  for (const language of new Set(["en", ...rows.map(row => masalaLanguage(row.language || "en"))])) {
    const categories = masalaCategories(rows, language);
    const slugs = routeSlugs(categories, category => category.categoryKey || category.title, "topic", ["category"]);
    const category = categories.find(item => item.id === topicSlug || slugs.get(item.id) === topicSlug);
    if (!category) continue;
    const slug = slugs.get(category.id) || topicSlug;
    const parts = masalaParts(category);
    const partSlugs = routeSlugs(parts, part => part.title, "part");
    const part = parts.find(item => item.id === partSlug || partSlugs.get(item.id) === partSlug);
    if (partSlug && !part) continue;

    const topic = masalaText(category.title);
    const heading = part ? masalaText(part.title) : topic;
    const summary = part
      ? masalaText(part.description) || masalaText(part.pages[0]?.markdown)
      : masalaText(category.description);
    const description = summary || `Explore Islamic questions and practical guidance about ${topic} in the Deen Islam Mas'ala library.`;
    return {
      title: `${heading} | ${part ? topic + " Mas'ala" : "Islamic Mas'ala"} | Deen Islam`,
      description: description.length > 160 ? description.slice(0, 157).trimEnd() + "…" : description,
      keywords: Array.from(new Set([heading, topic, ...getSeoForSlug("masala").keywords])),
      canonical: SITE_URL + (part ? partPath(slug, partSlugs.get(part.id) || part.id) : categoryPath(slug)),
    };
  }
}

export async function generateMetadata({
  params,
}: DetailPageProps): Promise<Metadata> {
  const { feature, detail } = await params;
  if (!VALID_FEATURE_SLUGS.has(feature)) return {};
  const seo = getSeoForSlug(feature);
  const masalaSeo = feature === "masala" ? await getMasalaSeo(detail) : undefined;
  const path = [feature, ...detail].map(encodeURIComponent).join("/");
  const canonical = masalaSeo?.canonical || `${SITE_URL}/${path}`;
  const indexable =
    INDEXABLE_SLUGS.has(feature) && !NON_INDEXABLE_SLUGS.has(feature);
  const detailTitle = (detail.at(-1) || "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
  const title = masalaSeo?.title || (detailTitle ? `${detailTitle} | ${seo.title}` : seo.title);
  const description = masalaSeo?.description || seo.description;

  return {
    title,
    description,
    keywords: masalaSeo?.keywords || seo.keywords,
    alternates: { canonical },
    robots: { index: indexable, follow: indexable },
    openGraph: {
      type: "article",
      siteName: "Deen Islam",
      url: canonical,
      title,
      description,
      images: [
        {
          url: "/images/deen-islam-social.png",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/images/deen-islam-social.png"],
    },
  };
}

export default async function FeatureDetailPage({ params }: DetailPageProps) {
  const { feature, detail } = await params;
  if (feature === "duas-amol") redirect("/duas-and-amol/" + detail.map(encodeURIComponent).join("/"));
  if (!VALID_FEATURE_SLUGS.has(feature)) notFound();

  const { default: HomePage } = await import("../../page");
  return <HomePage initialFeatureSlug={feature} />;
}
