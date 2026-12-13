"use client";
import { ContentStatusBadge, type ContentDates } from "./ContentStatusBadge";

import { useEffect, useRef, useState } from "react";
import { DeenIcon } from "./DeenIcon";
import styles from "./DeenIslamTeam.module.css";
import VolunteerForm from "./VolunteerForm";

type TeamMember = ContentDates & { id?: string; name: string; title: string; description?: string; avatarPath: string; featured: boolean };
const teamApi = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");

export default function DeenIslamTeam() {
  const [profiles, setProfiles] = useState<TeamMember[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showDefaultFounder, setShowDefaultFounder] = useState(true);
  const [showVolunteerForm, setShowVolunteerForm] = useState(false);
  const formRegion = useRef<HTMLDivElement>(null);
  const joinButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (showVolunteerForm) {
      formRegion.current?.focus({ preventScroll: true });
      formRegion.current?.scrollIntoView({ block: "start" });
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      joinButton.current?.focus();
    }
  }, [showVolunteerForm]);
  useEffect(() => {
    let request: AbortController | undefined;
    let lastSnapshot: string | undefined;
    async function loadProfiles() {
      request?.abort();
      const current = new AbortController();
      request = current;
      try {
        const response = await fetch(teamApi + "/api/deen-islam-team", { signal: current.signal, cache: "no-store" });
        if (!response.ok) throw Error("Team profiles unavailable");
        const { data, showDefaultFounder } = await response.json();
        if (!Array.isArray(data)) throw Error("Invalid team response");
        if (!current.signal.aborted) {
          const snapshot = JSON.stringify([data, showDefaultFounder !== false]);
          if (snapshot === lastSnapshot) return;
          lastSnapshot = snapshot;
          setProfiles(data);
          setShowDefaultFounder(showDefaultFounder !== false);
          setLoadFailed(false);
        }
      } catch {
        if (!current.signal.aborted && lastSnapshot === undefined) setLoadFailed(true);
      }
    }
    void loadProfiles();
    window.addEventListener("focus", loadProfiles);
    const refresh = window.setInterval(() => {
      if (!document.hidden) void loadProfiles();
    }, 30_000);
    return () => {
      window.clearInterval(refresh);
      request?.abort();
      window.removeEventListener("focus", loadProfiles);
    };
  }, []);
  const founder = profiles?.find((profile) => profile.featured);
  const founderDescription = founder?.description?.trim() || "Leads product vision and platform development.";
  if (showVolunteerForm) {
    return (
      <div ref={formRegion} tabIndex={-1} aria-label="Volunteer registration">
        <VolunteerForm onBack={() => {
          restoreFocus.current = true;
          setShowVolunteerForm(false);
        }} />
      </div>
    );
  }
  const members = profiles?.filter((profile) => !profile.featured && profile.name.trim()) || [];
  return (
    <section className={styles.team} aria-labelledby="team-heading">
      <header className={styles.hero}>
        <div className={styles.brand}>
          <img src="/deen-islam-app-icon.png" alt="" width={54} height={54} />
          <span>Deen Islam</span>
        </div>
        <h1 id="team-heading">Meet Our Team</h1>
        <div className={styles.ornament} aria-hidden="true">✧</div>
        <p>Building a helpful Islamic platform with sincerity, knowledge, and care.</p>
      </header>

      {(founder || showDefaultFounder) && <article className={styles.founder}>
        <div className={styles.founderFrame}>
          <img className={styles.founderPhoto}
            src={founder?.avatarPath ? teamApi + founder.avatarPath : "/images/deen-team-founder-rayhan.jpg"}
            alt={founder?.name || "Rayhan Islam Rokon"} />
        </div>
        <div className={styles.founderCopy}>
          <span className={styles.role}><DeenIcon name="Crown" size={17} /> {founder?.title || "Founder & Developer"}</span>
          <h2>{founder?.name || "Rayhan Islam Rokon"}{founder && <ContentStatusBadge item={founder} existing={!founder.createdAt} />}</h2>
          {founderDescription && <p>{founderDescription}</p>}
        </div>
      </article>}

      {loadFailed && <p role="status" className={styles.teamStatus}>Team profiles are temporarily unavailable.</p>}
      <div className={styles.cards} aria-label="Team members">
        {members.map((member, index) => (
          <article className={`${styles.card} ${styles.memberCard}`} key={member.id || `${member.name}-${index}`}>
            <div className={`${styles.founderFrame} ${styles.memberFrame}`}>
              {member.avatarPath
                ? <img className={styles.memberPhoto} src={teamApi + member.avatarPath} alt="" />
                : <span className={styles.memberInitials} aria-hidden="true">
                    {member.name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase()}
                  </span>}
            </div>
            <div className={styles.memberCopy}>
              <h2>{member.name}<ContentStatusBadge item={member} existing={!member.createdAt} /></h2>
              {member.title && <p className={styles.memberRole}>{member.title}</p>}
              {member.description && <p className={styles.memberDescription}>{member.description}</p>}
            </div>
          </article>
        ))}
        <article className={`${styles.card} ${styles.volunteers}`}>
          <div className={`${styles.art} ${styles.volunteerArt}`} aria-hidden="true" />
          <div>
            <h2><span className={styles.icon}><DeenIcon name="Community" size={22} /></span>Volunteer Contributors</h2>
            <p>Help with research, content data, and improvements.</p>
          </div>
        </article>
      </div>

      <div className={styles.ending}>
        <section className={styles.mission}>
          <h2>Our Mission</h2>
          <ul>
            <li>Provide authentic and reliable Islamic knowledge.</li>
            <li>Build helpful tools for daily life and worship.</li>
            <li>Make Islamic knowledge easy to access for Muslims everywhere.</li>
          </ul>
        </section>
        <section className={styles.invitation} aria-label="Volunteer with Deen Islam">
          <DeenIcon name="Community" size={36} />
          <button ref={joinButton} type="button" onClick={() => setShowVolunteerForm(true)}>
            Join as a Volunteer <span aria-hidden="true">→</span>
          </button>
          <p>Contact us to help build Deen Islam for the Ummah.</p>
        </section>
      </div>
    </section>
  );
}
