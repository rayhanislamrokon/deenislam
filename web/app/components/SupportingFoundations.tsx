import { useEffect, useState } from "react";
import "./supporting-foundations.css";

type Foundation = { id: string; name: string; logo: string; role: "sponsor" | "donor" };
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");

export function SupportingFoundations({ language }: { language: string }) {
  const [supportingFoundations, setSupportingFoundations] = useState<Foundation[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(API + "/api/supporting-foundations", { signal: controller.signal });
        if (!response.ok) return;
        const { data } = await response.json();
        if (!controller.signal.aborted && Array.isArray(data)) setSupportingFoundations(data);
      } catch {
        // Keep the currently displayed cards if a refresh fails.
      }
    }
    void load();
    window.addEventListener("focus", load);
    return () => {
      controller.abort();
      window.removeEventListener("focus", load);
    };
  }, []);
  if (!supportingFoundations.length) return null;
  const isBangla = /^bn(?:[-_]|$)/i.test(language);

  return (
    <section className="panel supporting-foundations" aria-labelledby="supporting-foundations-title">
      <h2 id="supporting-foundations-title">
        {isBangla ? "সহযোগী ফাউন্ডেশন" : "Supporting Foundations"}
      </h2>
      <div className="supporting-foundations-viewport">
        <ul className="supporting-foundations-track" dir="ltr" style={{ animationDuration: `${20 + supportingFoundations.length * 3}s` }}>
          {supportingFoundations.map(({ id, name, logo, role }) => (
            <li key={id} className="supporting-foundations-card">
              <img src={logo} alt="" width={160} height={64} loading="lazy" decoding="async" />
              <strong>{name}</strong>
              <small>{role === "sponsor" ? (isBangla ? "স্পনসর" : "Sponsor") : (isBangla ? "দাতা" : "Donor")}</small>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
