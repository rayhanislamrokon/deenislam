import type { MetadataRoute } from "next";
import { INDEXABLE_SLUGS, SITE_URL } from "./seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const slugs = Array.from(INDEXABLE_SLUGS);

  return slugs.map((slug) => {
    const isHome = slug === "home";
    const route = isHome ? "" : `/${slug}`;
    const isHighPriority = isHome || slug === "quran" || slug === "hadith" || slug === "blogs";

    return {
      url: `${SITE_URL}${route}`,
      lastModified: new Date(),
      changeFrequency: isHome || slug === "blogs" ? "daily" : "weekly",
      priority: isHome ? 1.0 : isHighPriority ? 0.9 : 0.8,
    };
  });
}
