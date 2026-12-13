import type { Metadata } from "next";
import { getSeoForSlug, SITE_URL } from "../seo";

const { title, description, keywords } = getSeoForSlug("masala");
const canonical = SITE_URL + "/masala";
const image = "/images/deen-islam-social.png";
export const metadata: Metadata = {
  title,
  description,
  keywords,
  alternates: { canonical },
  openGraph: { title, description, url: canonical, type: "website", siteName: "Deen Islam", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default async function Page() {
  const { default: HomePage } = await import("../page");
  return <HomePage initialFeatureSlug="masala" />;
}
