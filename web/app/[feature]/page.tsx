import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSeoForSlug, INDEXABLE_SLUGS, NON_INDEXABLE_SLUGS, SITE_URL, VALID_FEATURE_SLUGS } from "../seo";

type FeaturePageProps = { params: Promise<{ feature: string }> };

export async function generateMetadata({ params }: FeaturePageProps): Promise<Metadata> {
  const { feature } = await params;
  if (!VALID_FEATURE_SLUGS.has(feature)) return {};
  const seo = getSeoForSlug(feature);
  const socialImage = seo.socialImage ?? { url: "/images/deen-islam-social.png", width: 1200, height: 630, alt: seo.title };
  const canonical = `${SITE_URL}/${feature}`;
  const indexable = INDEXABLE_SLUGS.has(feature) && !NON_INDEXABLE_SLUGS.has(feature);

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical },
    robots: { index: indexable, follow: indexable },
    openGraph: {
      type: "website",
      siteName: "Deen Islam",
      url: canonical,
      title: seo.title,
      description: seo.description,
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [{ url: socialImage.url, alt: socialImage.alt }],
    },
  };
}

export default async function FeaturePage({ params }: FeaturePageProps) {
  const { feature } = await params;
  if (!VALID_FEATURE_SLUGS.has(feature)) notFound();

  const { default: HomePage } = await import("../page");
  return <HomePage initialFeatureSlug={feature} />;
}
