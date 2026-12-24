import { useEffect, useState } from "react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
type Offsets = Partial<Record<string, number>>;
const noOffsets: Offsets = {};
const defaultSettings = { timeZone: "", offsets: noOffsets, endOffsets: noOffsets };

export function usePrayerTimingSettings(timeZone: string) {
  const [settings, setSettings] = useState(defaultSettings);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`${API}/api/prayer-timing-settings?timeZone=${encodeURIComponent(timeZone)}`);
        if (!response.ok) return;
        const { data } = await response.json();
        if (active && data?.offsets) {
          const next = { timeZone, offsets: data.offsets, endOffsets: data.endOffsets || noOffsets };
          setSettings(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
        }
      } catch {}
    };
    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [timeZone]);
  return settings.timeZone === timeZone ? settings : defaultSettings;
}

export function usePrayerTimingOffsets(timeZone: string) {
  return usePrayerTimingSettings(timeZone).offsets;
}

export function shiftPrayerClock(value: string, offset = 0) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match || !Number.isInteger(offset) || Math.abs(offset) > 30 || offset === 0) return value;
  const minutes = (Number(match[1]) * 60 + Number(match[2]) + offset + 1440) % 1440;
  return [Math.floor(minutes / 60), minutes % 60].map(part => String(part).padStart(2, "0")).join(":");
}
