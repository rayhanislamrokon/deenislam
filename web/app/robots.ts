import type { MetadataRoute } from "next";
import { NON_INDEXABLE_SLUGS, SITE_URL } from "./seo";

export default function robots(): MetadataRoute.Robots {
  const disallowed = [
    "/api/",
    "/admin/",
    ...Array.from(NON_INDEXABLE_SLUGS).map((slug) => `/${slug}`),
    ...Array.from(NON_INDEXABLE_SLUGS).map((slug) => `/${slug}/`),
  ];

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: disallowed,
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
