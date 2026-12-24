"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Clock3, Moon, Mosque, Sun, Sunrise, Sunset } from "lucide-react";
import "./prayer-timing-settings.css";

const prayers = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
type Prayer = (typeof prayers)[number];
const prayerIcons = { Fajr: Sunrise, Sunrise, Dhuhr: Sun, Asr: Mosque, Maghrib: Sunset, Isha: Moon };
const mainPrayers = prayers.filter(name => name !== "Sunrise");
const endKey = { Fajr: "Sunrise", Dhuhr: "Asr", Asr: "Maghrib", Maghrib: "Isha", Isha: "Fajr" } as const;
const previewZone = "Asia/Dhaka";
const timeZones = ["UTC", ...Intl.supportedValuesOf("timeZone")];

function clockMinutes(value?: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value ?? "");
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function adjustedClock(value?: string, offset = 0) {
  const base = clockMinutes(value);
  if (base === null || !Number.isInteger(offset)) return "";
  const minutes = ((base + offset) % 1440 + 1440) % 1440;
  return [Math.floor(minutes / 60), minutes % 60].map(part => String(part).padStart(2, "0")).join(":");
}

function clock(value?: string, offset = 0) {
  const time = adjustedClock(value, offset);
  if (!time) return "—";
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}:${time.slice(3)} ${hour >= 12 ? "PM" : "AM"}`;
}

export default function PrayerTimingSettings({ api }: { api: string }) {
  const [zone, setZone] = useState(previewZone);
  const [loadedZone, setLoadedZone] = useState("");
  const [offsets, setOffsets] = useState<Partial<Record<Prayer, string>>>({});
  const [endOffsets, setEndOffsets] = useState<Partial<Record<Prayer, string>>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<Prayer>("Fajr");
  const [preview, setPreview] = useState<Partial<Record<Prayer, string>>>({});
  const [nextFajr, setNextFajr] = useState<string>();
  const [previewLoading, setPreviewLoading] = useState(true);

  async function request(timeZone: string, save = false) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${api.replace(/\/$/, "")}/api/admin/daily-prayer/timing-settings/${encodeURIComponent(timeZone)}`, {
        method: save ? "PUT" : "GET",
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("deenislam_admin_token") || ""}`,
          "Content-Type": "application/json",
        },
        ...(save ? { body: JSON.stringify({
          offsets: Object.fromEntries(prayers.map(name => [name, Number(offsets[name] || 0)])),
          endOffsets: Object.fromEntries(mainPrayers.filter(name => endOffsets[name] != null && endOffsets[name] !== "").map(name => [name, Number(endOffsets[name])])),
        }) } : {}),
      });
      const result = await response.json().catch(() => null);
      if (!result) {
        throw new Error(response.status === 404
          ? "Prayer Timing API is unavailable. Restart the updated API server, then load the time zone again."
          : `Could not read settings from the API (HTTP ${response.status}).`);
      }
      if (!response.ok) throw new Error(result.message || "Unable to load prayer settings.");
      if (response.status === 202) {
        setMessage("Sent for Super Admin approval.");
      } else {
        setLoadedZone(timeZone);
        setOffsets(Object.fromEntries(prayers.map(name => [name, String(result.data.offsets[name] ?? 0)])));
        setEndOffsets(Object.fromEntries(mainPrayers.map(name => [name, String(result.data.endOffsets?.[name] ?? "")])));
        if (save) setMessage("Prayer time adjustments saved.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load prayer settings.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { void request(previewZone); }, [api]);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    const stamp = (date: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: previewZone, year: "numeric", month: "2-digit", day: "2-digit" })
      .format(date).replaceAll("/", "-");
    const timings = (date: Date) => fetch(`https://api.aladhan.com/v1/timingsByCity/${stamp(date)}?city=Dhaka&country=Bangladesh&method=1&school=1`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject());
    setPreviewLoading(true);
    void timings(new Date())
      .then(result => { if (active) setPreview(result.data?.timings ?? {}); })
      .catch(() => {})
      .finally(() => {
        if (active) setPreviewLoading(false);
      });
    void timings(new Date(Date.now() + 86_400_000)).then(result => {
      if (active) setNextFajr(result.data?.timings?.Fajr);
    }).catch(() => {});
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, []);

  const showPreview = (loadedZone || zone.trim()) === previewZone;
  const disabled = busy || !loadedZone || loadedZone !== zone.trim();
  const SelectedIcon = prayerIcons[selected];
  const offsetFor = (name: Prayer) => Number(offsets[name] || 0);
  const selectedOffset = offsetFor(selected);
  const offsetOutOfRange = [...prayers.map(offsetFor), ...Object.values(endOffsets).map(Number)]
    .some(value => !Number.isInteger(value) || Math.abs(value) > 30);
  const editTime = (name: Prayer, value: string, endBase?: string) => {
    const base = clockMinutes(endBase ?? preview[name]);
    const target = clockMinutes(value);
    if (base === null) return;
    const minutes = target === null ? 0 : (target - base + 2160) % 1440 - 720;
    if (endBase !== undefined) setEndOffsets(current => ({ ...current, [name]: target === null ? "" : String(minutes) }));
    else setOffsets(current => ({ ...current, [name]: String(minutes) }));
  };
  const row = (name: Prayer) => {
    const Icon = prayerIcons[name];
    const linked = name === "Sunrise" ? null : endKey[name];
    const endBase = linked ? adjustedClock(name === "Isha" ? nextFajr : preview[linked], -1) : "";
    const endAdjustment = endOffsets[name] || "";
    const endValue = adjustedClock(endBase, endAdjustment === "" && linked ? offsetFor(linked) : Number(endAdjustment));
    return (
      <div className={`timing-row${selected === name ? " timing-row-active" : ""}`} key={name}>
        <span className="timing-row-icon"><Icon size={21} aria-hidden="true" /></span>
        <div className="timing-row-copy">
          <strong>{name}</strong>
          {showPreview && <div className="timing-comparison">
            <span><small>Calculated</small> {clock(preview[name])}</span>
            <ArrowRight size={14} aria-hidden="true" />
            <label className="timing-clock-edit">
              <small>Start</small>
              <input type="time" aria-label={`${name} start time`} value={adjustedClock(preview[name], offsetFor(name))}
                disabled={clockMinutes(preview[name]) === null} onFocus={() => setSelected(name)}
                onChange={event => editTime(name, event.currentTarget.value)} />
            </label>
            {linked && <label className="timing-clock-edit">
              <small>End</small>
              <input type="time" aria-label={`${name} end time`} value={endValue} disabled={!endBase}
                onFocus={() => setSelected(name)} onChange={event => editTime(name, event.currentTarget.value, endBase)} />
            </label>}
          </div>}
        </div>
        <div className="timing-offsets"><label className="timing-offset">
          <span>Start min</span>
          <input aria-label={`${name} adjustment in minutes`} type="number" min={-30} max={30} step={1} value={offsets[name] ?? 0}
            onFocus={() => setSelected(name)} onChange={event => setOffsets(current => ({ ...current, [name]: event.target.value }))} />
        </label>
        {linked && <label className="timing-offset">
          <span>End min</span>
          <input aria-label={`${name} end adjustment in minutes`} type="number" min={-30} max={30} step={1} placeholder="Auto" value={endAdjustment}
            onFocus={() => setSelected(name)} onChange={event => setEndOffsets(current => ({ ...current, [name]: event.target.value }))} />
        </label>}</div>
      </div>
    );
  };

  return (
    <section className="timing-settings" aria-label="Prayer Time Adjustments">
      <div className="timing-heading">
        <div><h2>Prayer Time Adjustments</h2><p>Adjust start and end times by up to 30 minutes. Leave End min blank to use the automatic end time.</p></div>
        <form className="timing-zone" onSubmit={event => { event.preventDefault(); if (!busy && zone.trim()) void request(zone.trim()); }}>
          <label>
            Time zone
            <input list="prayer-time-zones" value={zone} onChange={event => setZone(event.target.value)}
              placeholder="Search time zones" autoComplete="off" spellCheck={false} required disabled={busy} />
          </label>
          <datalist id="prayer-time-zones">
            {timeZones.map(timeZone => <option key={timeZone} value={timeZone} />)}
          </datalist>
          <button disabled={busy || !zone.trim()}>{busy && !loadedZone ? "Loading…" : "Load time zone"}</button>
        </form>
      </div>
      {loadedZone && loadedZone !== zone.trim() && (
        <p className="timing-zone-notice" role="status">Load {zone.trim() || "a time zone"} to edit its prayer times.</p>
      )}
      <form onSubmit={event => { event.preventDefault(); if (!disabled && !offsetOutOfRange) void request(loadedZone, true); }}>
        <div className="timing-hero">
          <div className="timing-hero-main">
            <div>
              <span className="timing-hero-name">{selected}</span>
              <strong>{showPreview && preview[selected] ? clock(preview[selected], selectedOffset) : `${selectedOffset > 0 ? "+" : ""}${selectedOffset} min`}</strong>
              <small>{showPreview ? previewLoading ? "Loading Dhaka preview…" : preview[selected] ? `Dhaka preview · AlAdhan${loadedZone ? "" : " · saved adjustments unavailable"}` : "Dhaka preview unavailable" : loadedZone || "Choose a time zone"}</small>
            </div>
            <span className="timing-hero-icon"><SelectedIcon size={25} aria-hidden="true" /></span>
          </div>
          <div className="timing-steps" role="group" aria-label="Preview prayer">
            {mainPrayers.map(name => {
              const Icon = prayerIcons[name];
              return <button type="button" aria-pressed={selected === name} key={name} onClick={() => setSelected(name)}>
                <span><Icon size={18} aria-hidden="true" /></span>{name}
              </button>;
            })}
          </div>
        </div>
        <fieldset disabled={disabled} className="timing-fields">
          <legend className="timing-visually-hidden">Prayer adjustments in minutes</legend>
          <div className="timing-rows">{mainPrayers.map(row)}</div>
          <h3>Additional Times</h3>
          <div className="timing-rows">{row("Sunrise")}</div>
        </fieldset>
        <div className="timing-actions">
          <p role="status">{offsetOutOfRange ? "Choose a time within 30 minutes of the calculated time, using whole minutes." : message}</p>
          <button disabled={disabled || offsetOutOfRange}><Clock3 size={17} aria-hidden="true" />{busy ? "Please wait…" : "Save adjustments"}</button>
        </div>
      </form>
    </section>
  );
}
