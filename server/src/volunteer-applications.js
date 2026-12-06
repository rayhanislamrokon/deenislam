const express = require("express");
const multer = require("multer");
const sharp = require("sharp");
const { PDFDocument } = require("pdf-lib");
const { ObjectId } = require("mongodb");
const { randomUUID, randomBytes, hkdfSync, createCipheriv, createDecipheriv } = require("node:crypto");
const { volunteerPhotoKey, putVolunteerPhoto, getStoredImage, deleteBookCover } = require("./s3-books");

const uploads = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 3, fields: 12, fieldSize: 20000, parts: 16 },
}).fields([{ name: "photo", maxCount: 1 }, { name: "document", maxCount: 1 }, { name: "documentBack", maxCount: 1 }]);
const documentTypes = new Set(["Passport", "Driving Licence", "National ID (NID)"]);
const areas = new Set([
  "Content & Data Input", "Research & Verification", "Translation", "Design & Media",
  "Technical Support", "Community Support", "Content Review", "Other Contributions",
]);
const clean = (value) => typeof value === "string" ? value.trim() : "";
const adminPath = "/api/admin/volunteer-applications";
const publicPath = "/api/volunteer-applications";
const decisionRetentionSeconds = 60 * 24 * 60 * 60;
const decisionStatuses = ["rejected", "deleted"];
const decisionCutoff = () => new Date(Date.now() - decisionRetentionSeconds * 1000);

function createVolunteerRouter(getCollection, secret, getUserId) {
  const router = express.Router();
  const documentKey = secret && Buffer.from(hkdfSync("sha256", secret, "", "deen-islam/volunteer-identity/v1", 32));
  const attempts = new Map();
  async function requireApplicant(req, res, next) {
    const userId = await getUserId(req);
    if (!userId) return res.status(401).json({ message: "Sign in to apply or view your volunteer decisions." });
    req.volunteerUserId = userId;
    res.set("Cache-Control", "private, no-store");
    next();
  }
  router.get(publicPath + "/mine", requireApplicant, async (req, res) => {
    const rows = await getCollection().find({
      userId: req.volunteerUserId,
      $or: [
        { status: { $in: ["pending", "approved"] } },
        { status: { $in: decisionStatuses }, decidedAt: { $gt: decisionCutoff() } },
      ],
    }, {
      projection: { status: 1, createdAt: 1, approvedAt: 1, decidedAt: 1 },
    }).sort({ _id: -1 }).limit(50).toArray();
    res.json({ data: rows.map(({ _id, ...row }) => ({ ...row, id: _id.toString() })) });
  });
  router.post(publicPath, requireApplicant, (req, res, next) => {
    const windowMs = 10 * 60 * 1000;
    const now = Date.now();
    const ip = req.ip || req.socket.remoteAddress;
    for (const [key, state] of attempts) {
      if (state.until <= now) attempts.delete(key);
      else break;
    }
    const state = attempts.get(ip);
    if (state?.count >= 8 || (!state && attempts.size >= 10000)) {
      return res.status(429).json({ message: "Too many attempts. Please try again later." });
    }
    if (state) state.count++;
    else attempts.set(ip, { until: now + windowMs, count: 1 });
    uploads(req, res, (error) => {
      if (error) return res.status(400).json({ message: "Each identity image must be up to 5 MB." });
      next();
    });
  }, async (req, res) => {
    const body = req.body || {};
    if (clean(body.website)) return res.status(201).json({ message: "Application submitted." });
    const name = clean(body.name);
    const email = clean(body.email).toLowerCase();
    const location = clean(body.location);
    const address = clean(body.address);
    if (!address) return res.status(400).json({ message: "Enter your address." });
    if (address.length > 250) return res.status(400).json({ message: "Enter an address of up to 250 characters." });
    const message = clean(body.message);
    if (!message || message.length > 4500) return res.status(400).json({ message: "Enter a message of up to 4500 characters." });
    const phone = clean(body.phone).replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
    const phoneDigits = phone.replace(/\D/g, "");
    if (phone.length > 32 || !/^\+?[\d ()-]+$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      return res.status(400).json({ message: "Enter a valid phone number." });
    }
    const interests = [...new Set(clean(body.interests).split(/\r?\n/))];
    if (name.length < 2 || name.length > 100 || email.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || !location || location.length > 120 || !interests.every((area) => areas.has(area))) {
      return res.status(400).json({ message: "Check your name, email, location and selected volunteer areas." });
    }
    const photo = req.files?.photo?.[0];
    if (!photo?.size || photo.size > 2 * 1024 * 1024) return res.status(400).json({ message: "Choose a profile image up to 2 MB." });
    const collection = getCollection();
    const _id = new ObjectId();
    const proof = req.files?.document?.[0];
    const back = req.files?.documentBack?.[0];
    const documentType = clean(body.documentType);
    if (!proof || !documentTypes.has(documentType)) {
      return res.status(400).json({ message: "Select an identity document type and upload the matching document." });
    }
    if (documentType === "Passport" ? Boolean(back) : !back) {
      return res.status(400).json({ message: documentType === "Passport" ? "Upload only the passport photo page." : "Upload both front and back images." });
    }
    if (!documentKey) return res.status(503).json({ message: "Identity verification is temporarily unavailable." });
    async function encryptDocument(file) {
      const pdf = file.buffer.subarray(0, 5).toString("ascii") === "%PDF-";
      let content;
      if (pdf) {
        const document = await PDFDocument.load(file.buffer, { updateMetadata: false });
        if (!document.getPageCount()) throw new Error("Empty PDF");
        const optimized = await document.save({ useObjectStreams: true, updateFieldAppearances: false });
        content = optimized.length < file.buffer.length ? optimized : file.buffer;
      } else {
        const image = sharp(file.buffer, { limitInputPixels: 20_000_000 });
        if (!["jpeg", "png", "webp"].includes((await image.metadata()).format)) throw new Error("Invalid document image");
        content = await image.rotate().resize(2500, 2500, { fit: "inside", withoutEnlargement: true }).webp({ quality: 94 }).toBuffer();
        if (content.length > 5 * 1024 * 1024) throw new Error("Document image too large");
      }
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", documentKey, iv);
      cipher.setAAD(Buffer.from(_id.toString()));
      return { iv, bytes: Buffer.concat([cipher.update(content), cipher.final()]), tag: cipher.getAuthTag(), pdf };
    }
    let identityDocument, identityDocumentBack;
    try {
      identityDocument = await encryptDocument(proof);
      if (back) identityDocumentBack = await encryptDocument(back);
    } catch {
      return res.status(400).json({ message: "Choose readable JPG, PNG, WebP or unlocked PDF files up to 5 MB each." });
    }
    let photoKey = "";
    let bytes;
    if (photo) {
      if (photo.size > 2 * 1024 * 1024) return res.status(400).json({ message: "Choose a profile image up to 2 MB." });
      try {
        const image = sharp(photo.buffer, { limitInputPixels: 20_000_000 });
        const { format } = await image.metadata();
        if (!["jpeg", "png", "webp"].includes(format)) throw new Error("Unsupported image");
        bytes = await image.rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 85 }).toBuffer();
        photoKey = volunteerPhotoKey(randomUUID());
      } catch {
        return res.status(400).json({ message: "Choose a valid JPG, PNG or WebP profile image." });
      }
    }

    const application = { _id, userId: req.volunteerUserId, name, email, phone, location, address, interests, message, photoKey, documentType, identityDocument, ...(identityDocumentBack ? { identityDocumentBack, hasDocumentBack: true } : {}), createdAt: new Date() };
    try {
      // Keep the key in MongoDB before uploading so a failed cleanup can be retried.
      await collection.insertOne({ ...application, status: bytes ? "uploading" : "pending" });
      if (bytes) {
        try {
          await putVolunteerPhoto(photoKey, bytes);
          await collection.updateOne({ _id }, { $set: { status: "pending" } });
        } catch (error) {
          const failed = await collection.updateOne({ _id, status: "uploading" }, { $set: { status: "deleting" } });
          if (failed.modifiedCount) {
            await deleteBookCover(photoKey, true);
            await collection.deleteOne({ _id, status: "deleting" });
            throw error;
          }
          if (!await collection.findOne({ _id, status: "pending" })) throw error;
        }
      }
      res.status(201).json({ message: "Application submitted." });
    } catch (error) {
      console.error("Volunteer submission failed:", error.name);
      res.status(503).json({ message: "Could not submit your application right now. Please try again." });
    }
  });

  router.use(adminPath, (req, res, next) => {
    if (!req.admin) return res.status(401).json({ message: "Sign in as an authorized admin." });
    res.set("Cache-Control", "private, no-store");
    next();
  });

  router.get(adminPath + "/count", async (_req, res) => {
    const count = await getCollection().countDocuments({ status: "pending" });
    res.json({ count });
  });

  router.get(adminPath, async (req, res) => {
    const limit = 30;
    const before = clean(req.query.before);
    if (before && !ObjectId.isValid(before)) return res.status(400).json({ message: "Invalid page." });
    const filter = req.query.history === "1"
      ? { status: { $in: decisionStatuses }, decidedAt: { $gt: decisionCutoff() } }
      : { status: { $in: ["pending", "approved", "deleting"] } };
    if (before) filter._id = { $lt: new ObjectId(before) };
    const rows = await getCollection().aggregate([
      { $match: filter },
      { $sort: { _id: -1 } },
      { $limit: limit + 1 },
      { $unset: ["identityDocument", "identityDocumentBack", "passwordHash", "userId", "cleanupDecision"] },
    ]).toArray();
    const data = rows.slice(0, limit).map(({ _id, photoKey, ...application }) => ({
      ...application, id: _id.toString(), hasPhoto: Boolean(photoKey),
    }));
    res.json({ data, next: rows.length > limit ? data.at(-1).id : null });
  });

  router.param("id", (req, res, next, id) => {
    if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid application ID." });
    req.volunteerId = new ObjectId(id);
    next();
  });

  router.get(adminPath + "/:id/photo", async (req, res) => {
    const row = await getCollection().findOne({ _id: req.volunteerId, status: { $in: ["pending", "approved"] } });
    if (!row?.photoKey) return res.status(404).json({ message: "Photo not found." });
    const image = await getStoredImage(row.photoKey);
    res.set("X-Content-Type-Options", "nosniff").type("image/webp")
      .send(Buffer.from(await image.Body.transformToByteArray()));
  });

  router.get(adminPath + "/:id/document", async (req, res) => {
    const back = req.query.side === "back";
    const field = back ? "identityDocumentBack" : "identityDocument";
    const row = await getCollection().findOne({ _id: req.volunteerId, status: { $in: ["pending", "approved"] } },
      { projection: { [field]: 1 } });
    if (!row?.[field]) return res.status(404).json({ message: "Identity document not found." });
    if (!documentKey) return res.status(503).json({ message: "Identity documents are temporarily unavailable." });
    const { iv, bytes, tag, pdf } = row[field];
    const buffer = (value) => Buffer.isBuffer(value) ? value : Buffer.from(value.value());
    const decipher = createDecipheriv("aes-256-gcm", documentKey, buffer(iv));
    decipher.setAAD(Buffer.from(row._id.toString()));
    decipher.setAuthTag(buffer(tag));
    const content = Buffer.concat([decipher.update(buffer(bytes)), decipher.final()]);
    res.set("X-Content-Type-Options", "nosniff")
      .attachment(pdf ? "identity-document.pdf" : `identity-document-${back ? "back" : "front"}.webp`)
      .send(content);
  });

  router.post(adminPath + "/:id/approve", async (req, res) => {
    const result = await getCollection().updateOne({ _id: req.volunteerId, status: "pending" },
      { $set: { status: "approved", approvedAt: new Date() } });
    if (!result.matchedCount) return res.status(409).json({ message: "This application is no longer pending." });
    res.json({ message: "Application approved." });
  });

  async function remove(req, res) {
    const collection = getCollection();
    const _id = req.volunteerId;
    const statuses = req.method === "DELETE" ? ["pending", "approved", "deleting"] : ["pending", "deleting"];
    const decision = req.method === "DELETE" ? "deleted" : "rejected";
    const row = await collection.findOneAndUpdate({ _id, status: { $in: statuses } },
      [{ $set: { status: "deleting", cleanupDecision: { $ifNull: ["$cleanupDecision", decision] } } }],
      { returnDocument: "after" });
    if (!row) return res.status(409).json({ message: "This application is no longer available for that action." });
    try {
      if (row.photoKey) await deleteBookCover(row.photoKey, true);
      const status = row.cleanupDecision;
      await collection.replaceOne({ _id, status: "deleting" }, {
        _id, status, createdAt: row.createdAt, decidedAt: new Date(),
        ...(row.userId ? { userId: row.userId } : {}),
        ...(row.approvedAt ? { approvedAt: row.approvedAt } : {}),
      });
      res.json({ message: status === "rejected" ? "Application rejected and its files removed." : "Application deleted and its files removed." });
    } catch (error) {
      console.error("Volunteer cleanup failed:", error.name);
      res.status(503).json({ message: "Cleanup is incomplete. Retry Delete to finish removing the application and its files." });
    }
  }
  router.post(adminPath + "/:id/reject", remove);
  router.delete(adminPath + "/:id", remove);
  router.use((error, req, res, next) => {
    if (!req.path.startsWith(adminPath) && !req.path.startsWith(publicPath)) return next(error);
    console.error("Volunteer request failed:", error.name);
    res.status(500).json({ message: "The volunteer application service is temporarily unavailable." });
  });
  return router;
}

module.exports = { createVolunteerRouter, decisionRetentionSeconds };
