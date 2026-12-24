import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { homeLocaleFromPath, homeLocalePaths } from "../home-locales";
import { getSeoForSlug, INDEXABLE_SLUGS, NON_INDEXABLE_SLUGS, SITE_URL, VALID_FEATURE_SLUGS } from "../seo";

type FeaturePageProps = { params: Promise<{ feature: string }> };

export async function generateMetadata({ params }: FeaturePageProps): Promise<Metadata> {
  const { feature } = await params;
  const locale = homeLocaleFromPath(`/${feature}`);
  if (locale) {
    const copy = {
      en: getSeoForSlug("home"),
      bn: { title: "দ্বীন ইসলাম | কুরআন, হাদিস ও নামাজের সময়", description: "কুরআন পড়ুন, হাদিস ও দোয়া জানুন এবং নামাজের সময় ও কিবলার দিক দেখুন।" },
      ar: { title: "دين الإسلام | القرآن والحديث ومواقيت الصلاة", description: "اقرأ القرآن والأحاديث والأدعية، وتعرّف على مواقيت الصلاة واتجاه القبلة." },
    }[locale as "en" | "bn" | "ar"] ?? getSeoForSlug("home");
    const canonical = `${SITE_URL}${homeLocalePaths[locale]}`;
    return { title: copy.title, description: copy.description, alternates: { canonical, languages: { en: "/en", bn: "/bn", ar: "/ar", "x-default": "/" } }, openGraph: { title: copy.title, description: copy.description, url: canonical } };
  }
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
  const locale = homeLocaleFromPath(`/${feature}`);
  if (locale) {
    const { default: HomePage } = await import("../page");
    return <HomePage initialLanguage={locale} />;
  }
  if (!VALID_FEATURE_SLUGS.has(feature)) notFound();

  const { default: HomePage } = await import("../page");
  return <HomePage initialFeatureSlug={feature} />;
}
