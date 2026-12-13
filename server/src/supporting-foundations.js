const express = require("express");
const { randomUUID } = require("node:crypto");
const { createBookCoverUpload } = require("./s3-books");

function createSupportingFoundationsRouter(getSettings) {
  const router = express.Router();
  const adminPath = "/api/admin/supporting-foundations";
  const settings = { _id: "primary" };

  async function list(_req, res, publishedOnly) {
    try {
      const document = await getSettings().findOne(settings, { projection: { supportingFoundations: 1 } });
      const cards = document?.supportingFoundations || [];
      res.set("Cache-Control", "no-store").json({ data: publishedOnly ? cards.filter(card => card.published) : cards });
    } catch {
      res.status(500).json({ message: "Unable to load supporting foundations." });
    }
  }

  router.get("/api/supporting-foundations", (req, res) => list(req, res, true));
  router.get(adminPath, (req, res) => list(req, res, false));

  router.post(adminPath + "/logo-upload", async (req, res) => {
    try {
      const data = await createBookCoverUpload({
        fileName: String(req.body?.fileName || "").slice(0, 180),
        contentType: req.body?.contentType,
        bookTitle: "Supporting Foundations",
      });
      res.json({ data });
    } catch (error) {
      res.status(400).json({ message: error.message || "Unable to prepare logo upload." });
    }
  });

  async function save(req, res) {
    const { id: legacyId, name, logo, role, published } = req.body || {};
    const id = req.params.id || (req.method === "PUT" ? legacyId : undefined);
    const title = typeof name === "string" ? name.trim() : "";
    const image = typeof logo === "string" ? logo.trim() : "";
    let imageUrl;
    try { imageUrl = new URL(image); } catch {}
    const validImage = imageUrl?.protocol === "https:" ||
      (imageUrl?.protocol === "http:" && ["localhost", "127.0.0.1"].includes(imageUrl.hostname) &&
        imageUrl.pathname.startsWith("/api/media/"));
    if (!title || title.length > 120 || !validImage || image.length > 2048 ||
        !["sponsor", "donor"].includes(role) || typeof published !== "boolean" ||
        (id !== undefined && typeof id !== "string")) {
      return res.status(400).json({ message: "Enter a name, valid logo URL, and select Sponsor or Donor." });
    }

    const card = { id: id || randomUUID(), name: title, logo: image, role, published };
    try {
      if (id) {
        const updated = await getSettings().updateOne(
          { ...settings, "supportingFoundations.id": id },
          { $set: { "supportingFoundations.$": card } },
        );
        if (!updated.matchedCount) return res.status(404).json({ message: "Foundation card was not found." });
      } else {
        await getSettings().updateOne(settings, { $push: { supportingFoundations: card } }, { upsert: true });
      }
      res.json({ data: card });
    } catch {
      res.status(500).json({ message: "Unable to save the foundation card." });
    }
  }

  router.post(adminPath, save);
  router.put(adminPath + "/:id", save);
  router.put(adminPath, save);

  return router;
}

module.exports = { createSupportingFoundationsRouter };
