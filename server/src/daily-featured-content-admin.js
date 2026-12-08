const { publicationFields, isPublishedOnPlatform, visibleOnPlatform } = require("./publication-targets");
const express = require("express");
const jwt = require("jsonwebtoken");
const englishHadiths = require("../../web/app/data/hadeethenc-en.json");
const arabicHadiths = new Map(
  require("../../web/app/data/hadeethenc-ar.json").map(row => [row.id, row.text]),
);
const dailyHadiths = englishHadiths.filter(row => row.text && arabicHadiths.get(row.id));
const featuredDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dayNumber(date) {
  const parts = Object.fromEntries(featuredDate.formatToParts(date).map(({ type, value }) => [type, value]));
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86400000;
}

const defaults = {
  ayah: {
    sourceType: "quran",
    surahNumber: 94,
    ayahNumber: 6,
    arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
    translation: "Indeed, with hardship comes ease.",
    source: "Surah Ash-Sharh (94:6)",
    link: "/quran",
    published: true,
  },
  hadith: {
    sourceType: "hadith",
    hadithId: "",
    arabic: "مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ",
    translation: "Whoever guides someone to goodness will have a reward like the one who does it.",
    source: "Sahih Muslim (1893)",
    link: "/hadith/hadeethenc/hadith-5354",
    published: true,
  },
};

const text = (value, max) => String(value || "").trim().slice(0, max);
function authenticate(req, secret) {
  try {
    const token = String(req.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const payload = jwt.verify(token, secret);
    const allowed = payload.role === "admin" && (payload.adminRole === "super_admin" || payload.permissions?.includes("*") || payload.permissions?.includes("notifications.manage"));
    return allowed ? payload : null;
  } catch { return null; }
}
function cleanCard(input, fallback) {
  return {
    sourceType: fallback.sourceType,
    ...(fallback.sourceType === "quran" ? { surahNumber: Math.max(1, Math.min(114, Number(input?.surahNumber) || fallback.surahNumber)), ayahNumber: Math.max(1, Number(input?.ayahNumber) || fallback.ayahNumber) } : { hadithId: text(input?.hadithId, 80) }),
    arabic: text(input?.arabic, 800) || fallback.arabic,
    translation: text(input?.translation, 1200) || fallback.translation,
    source: text(input?.source, 240) || fallback.source,
    link: text(input?.link, 500) || fallback.link,
    published: input?.published !== false,
    ...publicationFields(input),
  };
}
function publicData(item) {
  const stored = item?.dailyFeaturedContent || {};
  return {
    ayah: { ...defaults.ayah, ...(stored.ayah || {}) },
    hadith: { ...defaults.hadith, ...(stored.hadith || {}) },
  };
}

const language = value => /^[a-z]{2,3}(?:-[a-z]{2,8})?$/i.test(String(value || "")) ? String(value).toLowerCase() : "en";

async function rotatingData(data, day, lang, sources) {
  if (data.ayah.published) {
    const number = day % 114 + 1;
    const surah = await sources.surahs().findOne({ number }, {
      projection: { number: 1, englishName: 1, name: 1, ayahs: 1 },
    });
    if (surah?.ayahs?.length) {
      const ayah = surah.ayahs[Math.floor(day / 114) % surah.ayahs.length];
      data.ayah = {
        ...defaults.ayah,
        surahNumber: number,
        ayahNumber: ayah.numberInSurah,
        arabic: ayah.text,
        translation: lang === "ar" ? ayah.text : ayah.translations?.[lang] || ayah.translation || ayah.translations?.en || "",
        source: `${surah.englishName || surah.name || "Surah"} (${number}:${ayah.numberInSurah})`,
        link: `/quran/surah-${number}`,
      };
    } else {
      data.ayah = defaults.ayah;
    }
  }
  if (data.hadith.published) {
    const row = dailyHadiths[day % dailyHadiths.length];
    const arabic = arabicHadiths.get(row.id);
    data.hadith = {
      ...defaults.hadith,
      arabic,
      translation: lang === "ar" ? arabic : row.text,
      source: `HadeethEnc #${row.id}`,
      link: row.source,
    };
  }
  return data;
}

async function localizedData(item, lang, sources, req) {
  const data = publicData(item);
  for (const kind of ["ayah", "hadith"]) {
    if (!isPublishedOnPlatform(data[kind], req)) data[kind] = { ...defaults[kind], published: false };
  }
  const day = dayNumber(new Date());
  const updatedAt = new Date(item?.dailyFeaturedContent?.updatedAt || 0);
  if (!Number.isFinite(updatedAt.getTime()) || dayNumber(updatedAt) !== day) {
    return rotatingData(data, day, lang, sources);
  }
  if (data.ayah.published && data.ayah.surahNumber && data.ayah.ayahNumber) {
    const surah = await sources.surahs().findOne({ number: Number(data.ayah.surahNumber) }, { projection: { _id: 0 } });
    const ayah = surah?.ayahs?.find(row => Number(row.numberInSurah) === Number(data.ayah.ayahNumber));
    if (ayah) data.ayah = { ...data.ayah, arabic: ayah.text || data.ayah.arabic, translation: (lang === "ar" ? ayah.text : ayah.translations?.[lang] || ayah.translation || ayah.translations?.en) || data.ayah.translation, source: `${surah.englishName || surah.name || "Surah"} (${surah.number}:${ayah.numberInSurah})`, link: `/quran/surah-${surah.number}` };
  }
  if (data.hadith.published && data.hadith.hadithId) {
    const { ObjectId } = require("mongodb");
    if (ObjectId.isValid(data.hadith.hadithId)) {
      const row = await sources.hadith().findOne({ _id: new ObjectId(data.hadith.hadithId), published: { $ne: false }, ...visibleOnPlatform(req) });
      const translated = lang === "en" ? null : row?.translations?.[lang];
      if (row) data.hadith = { ...data.hadith, arabic: row.arabic || data.hadith.arabic, translation: (lang === "ar" ? row.arabic : translated?.text || row.text) || data.hadith.translation, source: translated?.reference || translated?.source || row.reference || row.source || `${row.collectionName || "Hadith"} ${row.hadithNumber || ""}`.trim(), link: row.collectionId && row.hadithNumber ? `/hadith/${encodeURIComponent(row.collectionId)}/hadith-${encodeURIComponent(row.hadithNumber)}` : "/hadith" };
    } else {
      const match = /^(?:source|existing)-([a-z]+)-([\w.:-]+)$/i.exec(data.hadith.hadithId);
      if (match) data.hadith.link = `/hadith/${match[1]}/hadith-${encodeURIComponent(match[2])}`;
    }
  }
  return data;
}

function createDailyFeaturedContentRouter(getSettings, jwtSecret, sources) {
  const router = express.Router();
  router.get("/api/daily-featured-content", async (_req, res) => {
    try {
      const item = await getSettings().findOne({ _id: "primary" }, { projection: { dailyFeaturedContent: 1 } });
      res.set("Cache-Control", "no-store");
      res.json({ data: await localizedData(item, language(_req.query.language), sources, _req) });
    } catch (error) {
      console.error("Daily featured content load failed:", error);
      res.status(500).json({ message: "Unable to load daily content." });
    }
  });
  router.use("/api/admin/daily-featured-content", (req, res, next) => {
    const admin = authenticate(req, jwtSecret);
    if (!admin) return res.status(403).json({ message: "Home content permission is required." });
    req.dailyFeaturedAdmin = admin;
    next();
  });
  router.get("/api/admin/daily-featured-content", async (_req, res) => {
    try {
      const item = await getSettings().findOne({ _id: "primary" }, { projection: { dailyFeaturedContent: 1 } });
      res.json({ data: publicData(item) });
    } catch { res.status(500).json({ message: "Unable to load daily content." }); }
  });
  router.put("/api/admin/daily-featured-content", async (req, res) => {
    try {
      const dailyFeaturedContent = {
        ayah: cleanCard(req.body?.ayah, defaults.ayah),
        hadith: cleanCard(req.body?.hadith, defaults.hadith),
        updatedAt: new Date(),
        updatedBy: req.dailyFeaturedAdmin?.email || "",
      };
      await getSettings().updateOne({ _id: "primary" }, { $set: { dailyFeaturedContent }, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
      res.json({ data: dailyFeaturedContent, message: "Today's selections are published. Automatic rotation resumes at midnight in Dhaka for visible cards." });
    } catch (error) {
      console.error("Daily featured content save failed:", error);
      res.status(500).json({ message: "Unable to save daily content." });
    }
  });
  return router;
}

module.exports = { createDailyFeaturedContentRouter };
