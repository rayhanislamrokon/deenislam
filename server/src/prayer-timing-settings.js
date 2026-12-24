const express = require("express");

const prayers = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
const endPrayers = prayers.filter(name => name !== "Sunrise");
const validOffset = value => Number.isInteger(value) && Math.abs(value) <= 30;

function canonicalZone(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 80) return null;
  try {
    return new Intl.DateTimeFormat("en", { timeZone: value.trim() }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

function createPrayerTimingSettingsRouter(getSettings) {
  const router = express.Router();
  const read = async (req, res, next) => {
    const timeZone = canonicalZone(req.params.zone || req.query.timeZone);
    if (!timeZone) return res.status(400).json({ message: "Enter a valid time zone." });
    try {
      const item = await getSettings().findOne({ _id: `prayer-timings:${timeZone}` });
      res.set("Cache-Control", "no-store");
      return res.json({ data: { timeZone, offsets: item?.offsets || {}, endOffsets: item?.endOffsets || {} } });
    } catch (error) {
      return next(error);
    }
  };
  router.get("/api/prayer-timing-settings", read);
  router.get("/api/admin/daily-prayer/timing-settings/:zone", read);
  router.put("/api/admin/daily-prayer/timing-settings/:zone", async (req, res, next) => {
    if (req.admin?.adminRole !== "super_admin") {
      return res.status(403).json({ message: "Super Admin approval is required to publish changes." });
    }
    const timeZone = canonicalZone(req.params.zone);
    const offsets = req.body?.offsets;
    const endOffsets = req.body?.endOffsets;
    if (!timeZone || !offsets || !prayers.every((name) => validOffset(offsets[name])) ||
      (endOffsets !== undefined && (!endOffsets || typeof endOffsets !== "object" || Array.isArray(endOffsets) ||
        !Object.entries(endOffsets).every(([name, value]) => endPrayers.includes(name) && validOffset(value))))) {
      return res.status(400).json({ message: "Use a valid time zone and whole-minute adjustments from −30 to +30." });
    }
    const data = { timeZone, offsets: Object.fromEntries(prayers.map((name) => [name, offsets[name]])) };
    try {
      const saved = await getSettings().findOneAndUpdate(
        { _id: `prayer-timings:${timeZone}` },
        { $set: { ...data, ...(endOffsets === undefined ? {} : { endOffsets }), updatedAt: new Date() } },
        { upsert: true, returnDocument: "after" },
      );
      return res.json({ data: { ...data, endOffsets: saved?.endOffsets || {} } });
    } catch (error) {
      return next(error);
    }
  });
  return router;
}

module.exports = { createPrayerTimingSettingsRouter };
