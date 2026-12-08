"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./BookmarksLibrary.module.css";

const key = "deenislam_web_bookmarks";
const categories = [
  ["Quran", "/quran", ["Quran"]],
  ["Tafsir", "/tafsir", ["Tafsir"]],
  ["Hadith", "/hadith", ["Hadith"]],
  ["Duas", "/duas-and-amol", ["Dua & Azkar", "Duas", "Duas & Amol"]],
  ["Books", "/islamic-books", ["Islamic Books", "Books"]],
  ["Islamic Lifestyle", "/islamic-lifestyle", ["Islamic Lifestyle"]],
  ["Prophets", "/prophets", ["Prophets"]],
  ["Sahaba", "/sahaba", ["Sahaba"]],
  ["Islamic History", "/islamic-history", ["Islamic History"]],
] as const;

function readBookmarks(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(stored) ? stored.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function bookmarkCategory(value: string) {
  const section = value.split(" · ", 1)[0];
  return categories.find(([,, aliases]) => aliases.some((alias) => alias === section))?.[0]
    || (value.includes("\n\n") ? "Islamic History" : "Other");
}

export default function BookmarksLibrary({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const refresh = () => setItems(readBookmarks());
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const grouped = new Map<string, { value: string; index: number }[]>();
  items.forEach((value, index) => {
    const category = bookmarkCategory(value);
    const group = grouped.get(category) || [];
    group.push({ value, index });
    grouped.set(category, group);
  });
  const shown = active ? grouped.get(active) || [] : [];
  const route = categories.find(([title]) => title === active)?.[1];
  function remove(value: string) {
    const current = readBookmarks();
    const index = current.indexOf(value);
    if (index < 0) {
      setItems(current);
      return;
    }
    const next = current.filter((_, position) => position !== index);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      setError("");
    } catch {
      setError("Could not remove this bookmark. Try again.");
    }
  }
  return (
    <section className={styles.library} aria-labelledby="bookmark-title">
      <header className={styles.header}>
        <button type="button" className={styles.back} onClick={active ? () => setActive(null) : onBack} aria-label={active ? "Back to categories" : "Back"}>‹</button>
        <div><h2 id="bookmark-title">Bookmarks</h2><p>{items.length} shortlisted {items.length === 1 ? "item" : "items"}</p></div>
      </header>
      <div className={styles.hero}><h3>Your saved library</h3><p>Everything you bookmark is kept here and organized by section.</p></div>
      {error && <p role="alert">{error}</p>}
      {active === null ? (
        <div className={styles.grid}>
          {[...categories.map(([title]) => title), ...(grouped.has("Other") ? ["Other"] : [])].map((title) => (
            <button className={styles.category} type="button" key={title} onClick={() => setActive(title)}>
              <span className={styles.icon} aria-hidden="true">{title[0]}</span>
              <strong>{title}</strong>
              <small>{grouped.get(title)?.length || 0} bookmarked</small>
              <span className={styles.arrow} aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className={styles.listHead}>
            <button className={styles.backCategories} type="button" onClick={() => setActive(null)}>‹ Categories</button>
            <div><h3>{active}</h3><p>{shown.length} shortlisted</p></div>
          </div>
          {shown.length ? (
            <ul className={styles.items}>
              {shown.map(({ value, index }) => {
                const [first, ...rest] = value.split(" · ");
                const title = bookmarkCategory(value) !== "Other" && rest.length && !first.includes("\n") ? rest.join(" · ") : value.split("\n")[0];
                return (
                  <li key={index} className={styles.item}>
                    <span className={styles.icon} aria-hidden="true">★</span>
                    <strong>{title}</strong>
                    {route && <Link href={route} className={styles.sectionLink}>Open section</Link>}
                    <button type="button" className={styles.remove} aria-label={`Remove bookmark ${title}`} onClick={() => {
                      if (window.confirm("Remove this bookmark?")) remove(value);
                    }}>×</button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={styles.empty}><span aria-hidden="true">☆</span><h3>No bookmarks here</h3><p>Bookmark content from this section and it will appear here.</p></div>
          )}
        </>
      )}
    </section>
  );
}
