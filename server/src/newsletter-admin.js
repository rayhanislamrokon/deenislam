const express = require("express");
const jwt = require("jsonwebtoken");
const { ObjectId } = require("mongodb");

const normalizeEmail = (value) => String(value || "").trim().toLowerCase().slice(0, 254);
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function canManage(req, secret) {
  try {
    const token = String(req.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const payload = jwt.verify(token, secret);
    return payload.role === "admin" && (
      payload.adminRole === "super_admin" ||
      payload.permissions?.includes("*") ||
      payload.permissions?.includes("newsletter.manage") ||
      payload.permissions?.includes("notifications.manage")
    );
  } catch {
    return false;
  }
}

const output = ({ _id, ...item }) => ({ id: _id.toString(), ...item });

function createNewsletterRouter(getCollection, jwtSecret) {
  const router = express.Router();

  router.post("/api/newsletter/subscribe", async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!isEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });
    const source = ["web", "app"].includes(req.body?.source) ? req.body.source : "web";
    try {
      const now = new Date();
      const result = await getCollection().findOneAndUpdate(
        { email },
        {
          $set: { email, source, status: "subscribed", updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true, returnDocument: "after" },
      );
      res.status(201).json({ data: output(result), message: "You are subscribed to the Deen Islam newsletter." });
    } catch (error) {
      console.error("Newsletter subscription failed:", error);
      res.status(500).json({ message: "Unable to subscribe right now. Please try again." });
    }
  });

  router.use("/api/admin/newsletter", (req, res, next) => {
    if (!canManage(req, jwtSecret)) return res.status(403).json({ message: "Newsletter permission is required." });
    next();
  });

  router.get("/api/admin/newsletter", async (req, res) => {
    try {
      const search = String(req.query.search || "").trim().slice(0, 100);
      const filter = search ? { email: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {};
      const [rows, total, web, app] = await Promise.all([
        getCollection().find(filter).sort({ createdAt: -1 }).limit(1000).toArray(),
        getCollection().countDocuments({ status: "subscribed" }),
        getCollection().countDocuments({ status: "subscribed", source: "web" }),
        getCollection().countDocuments({ status: "subscribed", source: "app" }),
      ]);
      res.set("Cache-Control", "no-store");
      res.json({ data: rows.map(output), summary: { total, web, app } });
    } catch {
      res.status(500).json({ message: "Unable to load newsletter subscribers." });
    }
  });

  router.delete("/api/admin/newsletter/:id", async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid subscriber." });
    await getCollection().deleteOne({ _id: new ObjectId(req.params.id) });
    res.json({ message: "Subscriber removed." });
  });

  return router;
}

module.exports = { createNewsletterRouter };
