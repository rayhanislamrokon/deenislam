import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Islamic Mas'ala (Q&A) | Deen Islam",
  description:
    "Explore Islamic questions and answers about prayer, fasting, zakat, Hajj, marriage and halal living.",
  alternates: {
    canonical: "https://deenislam.app/masala",
  },
};

export default async function Page() {
  const { default: HomePage } = await import("../page");
  return <HomePage initialFeatureSlug="masala" />;
}
