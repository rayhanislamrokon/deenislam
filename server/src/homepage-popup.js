const express = require("express");
const { createBookCoverUpload, deleteBookCover, managedCoverKey } = require("./s3-books");
const animations = new Set(["none", "fade", "zoom", "slide"]);
const mediaFolder = "Homepage Popup";

function createHomepagePopupRouter(getSettings) {
  const router = express.Router();
  const path = "/api/admin/homepage-popup";
  const key = { _id: "homepage-popup" };

  async function load(_req, res, publicOnly) {
    try {
      const saved = await getSettings().findOne(key, { projection: { _id: 0 } });
      const data = publicOnly
        ? saved?.enabled && saved.imageUrl
          ? { id: "homepage-popup", imageUrl: saved.imageUrl, link: saved.link, animation: saved.animation || "none", updatedAt: saved.updatedAt }
          : null
        : saved;
      res.set("Cache-Control", "no-store").json({ data });
    } catch {
      res.status(500).json({ message: "Unable to load the homepage popup." });
    }
  }

  router.get("/api/homepage-popup", (req, res) => load(req, res, true));
  router.get(path, (req, res) => load(req, res, false));
  router.post(path + "/logo-upload", async (req, res) => {
    try {
      const data = await createBookCoverUpload({
        fileName: String(req.body?.fileName || "").slice(0, 180),
        contentType: req.body?.contentType,
        bookTitle: mediaFolder,
      });
      res.json({ data });
    } catch (error) {
      res.status(400).json({ message: error.message || "Unable to prepare the image upload." });
    }
  });
  router.put(path, async (req, res) => {
    const { imageUrl, link, enabled, animation } = req.body || {};
    const data = {
      imageUrl: String(imageUrl || "").trim().slice(0, 2048),
      link: String(link || "").trim().slice(0, 2048),
      enabled: enabled === true,
      animation: animations.has(animation) ? animation : "none",
      updatedAt: new Date(),
    };
    data.imageKey = managedCoverKey(data.imageUrl, mediaFolder);
    const safeLink = /^https?:\/\/[^\s]+$/i;
    if (data.enabled && !data.imageUrl) {
      return res.status(400).json({ message: "Add an image before enabling the popup." });
    }
    if ((data.imageUrl && !safeLink.test(data.imageUrl)) ||
        (data.link && !safeLink.test(data.link) && !/^\/(?![\/\\])[^\\\s]*$/.test(data.link))) {
      return res.status(400).json({ message: "Enter a valid image URL and destination link." });
    }
    try {
      await getSettings().updateOne({ ...key, deleting: { $ne: true } }, { $set: data }, { upsert: true });
      res.json({ data, message: "Homepage popup saved." });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: "The popup is changing. Refresh and try again." });
      res.status(500).json({ message: "Unable to save the homepage popup." });
    }
  });
  router.delete(path, async (_req, res) => {
    try {
      const store = getSettings();
      const saved = await store.findOneAndUpdate(key, {
        $set: { deleting: true, enabled: false },
      }, { returnDocument: "after" });
      if (!saved) return res.json({ message: "Homepage popup deleted." });

      const imageKey = managedCoverKey(saved.imageUrl, mediaFolder);
      if (imageKey) await deleteBookCover(imageKey, true);
      await store.deleteOne({ ...key, deleting: true, updatedAt: saved.updatedAt });
      res.json({ message: "Homepage popup deleted." });
    } catch (error) {
      console.error("Homepage popup deletion failed:", error?.name);
      res.status(503).json({ message: "Unable to finish deleting the popup. Try Delete popup again." });
    }
  });
  return router;
}

module.exports = { createHomepagePopupRouter };
