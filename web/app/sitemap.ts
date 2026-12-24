import type { MetadataRoute } from "next";
import { INDEXABLE_SLUGS, SITE_URL } from "./seo";
import { homeLocalePaths } from "./home-locales";

export default function sitemap(): MetadataRoute.Sitemap {
  const slugs = Array.from(INDEXABLE_SLUGS);

  const pages = slugs.map((slug) => {
    const isHome = slug === "home";
    const route = isHome ? "" : `/${slug}`;
    const isHighPriority = isHome || slug === "quran" || slug === "hadith" || slug === "blogs";

    return {
      url: `${SITE_URL}${route}`,
      lastModified: new Date(),
      changeFrequency: isHome || slug === "blogs" ? "daily" as const : "weekly" as const,
      priority: isHome ? 1.0 : isHighPriority ? 0.9 : 0.8,
    };
  });
  return [...pages, ...Object.values(homeLocalePaths).map(path => ({ url: `${SITE_URL}${path}`, changeFrequency: "daily" as const, priority: 1 }))];
}
