const express = require("express");
const jwt = require("jsonwebtoken");

const AUDIT_RETENTION_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;
function auditCutoff(requestedDays) {
  const days = Number(requestedDays);
  return new Date(Date.now() - ([1, 7, 30, AUDIT_RETENTION_DAYS].includes(days) ? days : AUDIT_RETENTION_DAYS) * DAY_MS);
}
const ACTIVITY_SAMPLE = "work_sample";
const CONTENT_PATH = /^\/api\/admin\/(?:books|library-books|quran|tafsir|hadith|duas|amol|blogs|masala|sahaba|prophets|islamic-history|islamic-lifestyle|daily-prayer)(?:[/?]|$)/;
const AUXILIARY_CONTENT_PATH = /\/(?:cover-upload|icon-upload|image-upload|extract-pdf|commentary-match)(?:\?|$)/;

function createAdminAuditRouter(getLogs, getAdmins, jwtSecret) {
  const router = express.Router();
  const actor = (req) => {
    const raw = String(req.get("authorization") || "").replace(
      /^Bearer\s+/i,
      "",
    );
    if (!raw) return null;
    try {
      const p = jwt.verify(raw, jwtSecret);
      return p.role === "admin" ? p : null;
    } catch {
      return null;
    }
  };
  const canView = (p) =>
    p &&
    (p.adminRole === "super_admin" ||
      p.permissions?.includes("*") ||
      p.permissions?.includes("audit.view"));
  router.post("/api/admin/activity-log/sample", async (req, res, next) => {
    const email = actor(req)?.email;
    if (!email) return res.sendStatus(401);
    const { id, seconds, clicks } = req.body || {};
    if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id) ||
        !Number.isInteger(seconds) || seconds < 0 || seconds > 20 ||
        !Number.isInteger(clicks) || clicks < 0 || clicks > 300 ||
        (seconds === 0 && clicks === 0)) return res.sendStatus(400);
    try {
      const now = new Date();
      await getLogs().updateOne({ _id: "work:" + email + ":" + id }, {
        $setOnInsert: { email, action: ACTIVITY_SAMPLE, seconds, clicks, createdAt: now },
      }, { upsert: true });
      res.sendStatus(204);
    } catch (error) {
      if (error.code === 11000) return res.sendStatus(204);
      next(error);
    }
  });
  router.get("/api/admin/activity-log/mine", async (req, res, next) => {
    const email = actor(req)?.email;
    if (!email) return res.status(401).json({ message: "Sign in to view your activity." });
    try {
      const scope = { email, createdAt: { $gte: auditCutoff(req.query.days) } };
      const activityFilter = { ...scope, action: { $ne: ACTIVITY_SAMPLE } };
      const action = req.query.action;
      if (["create", "update", "delete", "login", "login_failed", "login_code_requested", "action"].includes(action)) activityFilter.action.$eq = action;
      if (req.query.status === "success" || req.query.status === "failed") activityFilter.success = req.query.status === "success";
      const logs = getLogs();
      const [items, summaries] = await Promise.all([
        logs.find(activityFilter, { projection: {
        action: 1, method: 1, path: 1, contentLabel: 1, success: 1, createdAt: 1,
        } }).sort({ createdAt: -1 }).toArray(),
        logs.aggregate([
          { $match: { ...scope, $or: [
            { action: ACTIVITY_SAMPLE },
            { action: { $in: ["create", "update"] }, success: true, path: { $regex: CONTENT_PATH, $not: AUXILIARY_CONTENT_PATH } },
          ] } },
          { $group: {
            _id: null,
            adds: { $sum: { $cond: [{ $eq: ["$action", "create"] }, 1, 0] } },
            edits: { $sum: { $cond: [{ $eq: ["$action", "update"] }, 1, 0] } },
            seconds: { $sum: "$seconds" },
            clicks: { $sum: "$clicks" },
          } },
          { $project: { _id: 0 } },
        ]).toArray(),
      ]);
      res.set("Cache-Control", "no-store").json({
        data: items.map(({ _id, ...row }) => ({ ...row, id: String(_id) })),
        summary: summaries[0] || { adds: 0, edits: 0, seconds: 0, clicks: 0 },
      });
    } catch (error) {
      next(error);
    }
  });
  router.get("/api/admin/activity-log", async (req, res) => {
    try {
      const p = actor(req);
      if (!canView(p))
        return res.status(403).json({
          message: "You do not have permission to view admin activity.",
        });
      const limit = req.query.limit == null ? 0 : Math.min(500, Math.max(20, Math.floor(Number(req.query.limit) || 200))),
        query = { createdAt: { $gte: auditCutoff() }, action: { $ne: ACTIVITY_SAMPLE } };
      if (req.query.role) query.adminRole = String(req.query.role);
      if (req.query.action) query.action.$eq = String(req.query.action);
      if (req.query.email)
        query.email = {
          $regex: String(req.query.email).replace(/[^a-zA-Z0-9@._+-]/g, ""),
          $options: "i",
        };
      const items = await getLogs()
        .find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();
      res.json({
        data: items.map((x) => ({
          ...x,
          id: x._id.toString(),
          _id: undefined,
        })),
      });
    } catch (error) {
      console.error("Admin audit read failed:", error);
      res.status(500).json({ message: "Unable to load admin activity." });
    }
  });
  router.use((req, res, next) => {
    if (
      !req.path.startsWith("/api/admin/") ||
      req.method === "GET" ||
      req.path === "/api/admin/activity-log" ||
      req.get("x-deletion-approval")
    )
      return next();
    const started = Date.now(),
      p = actor(req),
      login = ['/api/admin/login','/api/admin/verify-login-code'].includes(req.path),
      email = login
        ? String(req.body?.email || "")
            .trim()
            .toLowerCase()
        : p?.email || "",
      adminRole = p?.adminRole || (login ? "unknown" : "");
    res.on("finish", () => {
      const action = login
          ? res.statusCode < 400
            ? req.path === '/api/admin/login' ? 'login_code_requested' : "login"
            : "login_failed"
          : req.method === "POST"
            ? "create"
            : req.method === "PUT" || req.method === "PATCH"
              ? "update"
              : req.method === "DELETE"
                ? "delete"
                : "action",
        safeKeys = Object.keys(req.body || {})
          .filter(
            (key) =>
              ![
                "password",
                "currentPassword",
                "newPassword",
                "confirmPassword",
                "token",
                "passwordHash",
              ].includes(key),
          )
          .slice(0, 20);
      void (async () => {
        const account =
          login && email
            ? await getAdmins().findOne({ email }, { projection: { role: 1 } })
            : null;
        await getLogs().insertOne({
          email: req.admin?.email || email,
          adminRole: req.admin?.adminRole || account?.role || adminRole,
          action,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          success: res.statusCode < 400,
          changedFields: safeKeys,
          contentLabel: login
            ? ""
            : String(
                req.body?.title ||
                  req.body?.name ||
                  req.body?.duaName ||
                  req.body?.label ||
                  req.body?.heading ||
                  "",
              )
                .trim()
                .slice(0, 180),
          contentId: login
            ? ""
            : String(
                req.body?.slug ||
                  req.body?.key ||
                  req.body?.id ||
                  req.body?.contentId ||
                  decodeURIComponent(
                    req.path.split("/").filter(Boolean).pop() || "",
                  ),
              )
                .trim()
                .slice(0, 180),
          contentCategory: login
            ? ""
            : String(
                req.body?.category ||
                  req.body?.type ||
                  req.body?.collection ||
                  "",
              )
                .trim()
                .slice(0, 100),
          contentLanguage: login
            ? ""
            : String(req.body?.language || req.body?.languageCode || "")
                .trim()
                .slice(0, 80),
          ip: String(req.ip || req.socket?.remoteAddress || "").slice(0, 100),
          userAgent: String(req.get("user-agent") || "").slice(0, 300),
          durationMs: Date.now() - started,
          createdAt: new Date(),
        });
      })().catch((error) => console.error("Admin audit write failed:", error));
    });
    next();
  });
  return router;
}
function startAdminAuditCleanup(getLogs, getCompletedRequests) {
  const cleanup = async () => {
    const cutoff = auditCutoff();
    const [result] = await Promise.all([
      getLogs().deleteMany({ createdAt: { $lt: cutoff } }),
      getCompletedRequests?.().deleteMany({
        status: { $in: ["approved", "rejected"] },
        createdAt: { $lt: cutoff },
      }),
    ]);
    if (result.deletedCount)
      console.log(
        `Admin audit cleanup removed ${result.deletedCount} record(s) older than ${AUDIT_RETENTION_DAYS} days.`,
      );
  };
  void cleanup().catch((error) =>
    console.error("Admin audit cleanup failed:", error),
  );
  const timer = setInterval(() => {
    void cleanup().catch((error) =>
      console.error("Admin audit cleanup failed:", error),
    );
  }, 60 * 60 * 1000);
  if (typeof timer.unref === "function") timer.unref();
  return timer;
}
module.exports = { createAdminAuditRouter, startAdminAuditCleanup, auditCutoff, isContentWritePath: path => CONTENT_PATH.test(path) && !AUXILIARY_CONTENT_PATH.test(path) };
