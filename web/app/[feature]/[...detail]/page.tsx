import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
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

export async function generateMetadata({
  params,
}: DetailPageProps): Promise<Metadata> {
  const { feature, detail } = await params;
  if (!VALID_FEATURE_SLUGS.has(feature)) return {};
  const seo = getSeoForSlug(feature);
  const path = [feature, ...detail].map(encodeURIComponent).join("/");
  const canonical = `${SITE_URL}/${path}`;
  const indexable =
    INDEXABLE_SLUGS.has(feature) && !NON_INDEXABLE_SLUGS.has(feature);
  const detailTitle = decodeURIComponent(detail.at(-1) || "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
  const title = detailTitle ? `${detailTitle} | ${seo.title}` : seo.title;

  return {
    title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical },
    robots: { index: indexable, follow: indexable },
    openGraph: {
      type: "article",
      siteName: "Deen Islam",
      url: canonical,
      title,
      description: seo.description,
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
      description: seo.description,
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
