import type { Metadata } from "next";
import VolunteerForm from "../components/VolunteerForm";

export const metadata: Metadata = {
  title: "Become a Volunteer | Deen Islam",
  description: "Apply to volunteer with the Deen Islam team.",
  alternates: { canonical: "/volunteer" },
};

export default function VolunteerPage() {
  return <VolunteerForm />;
}
