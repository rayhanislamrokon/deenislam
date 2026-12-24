export type ReadingEntry = {
  key: string;
  title: string;
  detail: string;
  href: string;
  cover: string;
  percent?: number;
};

const key = "deenislam_web_continue_reading";

export function readRecentReading(): ReadingEntry[] {
  try {
    const entries = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

export function saveRecentReading(entry: ReadingEntry) {
  try {
    localStorage.setItem(key, JSON.stringify([entry, ...readRecentReading().filter(row => row.key !== entry.key)].slice(0, 20)));
  } catch {}
}

export function dailyProgressKey(date = new Date()) {
  return `deenislam_daily_tasks_${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
