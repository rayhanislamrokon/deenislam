const express = require("express");
const jwt = require("jsonwebtoken");

const SECTION_PERMISSION = {
  quran: "quran.manage",
  tafsir: "tafsir.manage",
  hadith: "hadith.manage",
  books: "books.manage",
  pdf_books: "pdf_books.manage",
  blogs: "blogs.manage",
  masala: "masala.manage",
  duas: "duas.manage",
  amol: "amol.manage",
  sahaba: "sahaba.manage",
  prophets: "prophets.manage",
  islamic_history: "islamic_history.manage",
  islamic_lifestyle: "lifestyle.manage",
  daily_prayer: "daily_prayer.manage",
};

function authenticate(req, secret) {
  try {
    const token = String(req.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const payload = jwt.verify(token, secret);
    return payload.role === "admin" ? payload : null;
  } catch {
    return null;
  }
}

function allowedSections(admin) {
  if (admin.adminRole === "super_admin" || admin.permissions?.includes("*")) return Object.keys(SECTION_PERMISSION);
  return Object.entries(SECTION_PERMISSION).filter(([, permission]) => admin.permissions?.includes(permission)).map(([section]) => section);
}


const BOOK_SECTIONS = ["books", "pdf_books"];
const NON_LIBRARY_CATEGORIES = ["Sahaba", "Male Sahaba", "Female Sahabiyat", "Amol"];
const validateRankedBooks = [
  { $set: { bookSlug: { $let: {
    vars: { parts: { $filter: {
      input: { $split: [{ $ifNull: ["$_id.contentId", ""] }, "/"] },
      cond: { $ne: ["$this", ""] },
    } } },
    in: { $cond: [
      { $in: [{ $arrayElemAt: ["$parts", 0] }, ["books", "library-books", "pdf-books"]] },
      { $arrayElemAt: ["$parts", 1] },
      { $arrayElemAt: ["$parts", 0] },
    ] },
  } } } },
  { $lookup: {
    from: "books", localField: "bookSlug", foreignField: "slug", as: "rankedBooks",
    pipeline: [
      { $match: { published: { $ne: false }, category: { $nin: NON_LIBRARY_CATEGORIES } } },
      { $project: { title: 1, isPdf: { $or: [
        { $eq: ["$category", "PDF Books"] },
        { $ne: [{ $ifNull: ["$extraction.sourceFile", ""] }, ""] },
      ] } } },
    ],
  } },
  { $set: { rankedBook: { $arrayElemAt: [{ $filter: {
    input: "$rankedBooks", as: "book",
    cond: { $eq: ["$book.isPdf", { $eq: ["$_id.section", "pdf_books"] }] },
  } }, 0] } } },
  { $match: { $or: [
    { "_id.section": { $nin: BOOK_SECTIONS } },
    { "rankedBook._id": { $exists: true } },
  ] } },
  { $set: { title: { $ifNull: ["$rankedBook.title", "$title"] } } },
];

function createContentEngagementAdminRouter(getAnalytics, jwtSecret) {
  const router = express.Router();
  router.get("/api/admin/content-engagement", async (req, res) => {
    const admin = authenticate(req, jwtSecret);
    if (!admin) return res.status(401).json({ message: "Admin session is invalid or expired." });
    try {
      const days = Math.max(1, Math.min(90, Math.floor(Number(req.query.days) || 30)));
      const sections = allowedSections(admin);
      const superAdmin = admin.adminRole === "super_admin" || admin.permissions?.includes("*");
      const requestedSection = String(req.query.section || "").trim().toLowerCase();
      if (requestedSection && !sections.includes(requestedSection)) return res.status(403).json({ message: "You do not have access to this content category." });
      if (!sections.length && !superAdmin) return res.json({ data: { days, scope: [], totals: { views: 0, readers: 0, webViews: 0, webReaders: 0, appViews: 0, appReaders: 0, staySeconds: 0, completions: 0 }, sections: [], topContent: [], daily: [], dailyBySection: {} } });
      const now = new Date();
      const dhakaOffset = 6 * 3600000;
      const endDate = new Date(now.getTime() + dhakaOffset).toISOString().slice(0, 10);
      const from = new Date(Date.parse(endDate + "T00:00:00+06:00") - (days - 1) * 86400000);
      const match = { type: { $in: ["content_view", "content_heartbeat", "content_complete"] }, createdAt: { $gte: from, $lte: now }, section: requestedSection || { $in: sections } };
      const contentId = String(req.query.contentId || "").trim().slice(0,180);
      if (contentId && !requestedSection) return res.status(400).json({message:"Select a category before opening content details."});
      if (contentId) match.contentId = contentId;
      const ranking = ['views','readers','staySeconds'].includes(req.query.metric) ? req.query.metric : 'views';
      const collection = getAnalytics();
      const [totalsRows, sectionRows, contentRows, dailyRows] = await Promise.all([
        collection.aggregate([{ $match: match }, { $group: { _id: null, views: { $sum: { $cond: [{ $eq: ["$type", "content_view"] }, 1, 0] } }, readers: { $addToSet: "$deviceId" }, webViews: { $sum: { $cond: [{ $and: [{ $eq: ["$type", "content_view"] }, { $eq: ["$platform", "web"] }] }, 1, 0] } }, appViews: { $sum: { $cond: [{ $and: [{ $eq: ["$type", "content_view"] }, { $ne: ["$platform", "web"] }] }, 1, 0] } }, webReaders: { $addToSet: { $cond: [{ $eq: ["$platform", "web"] }, "$deviceId", "$$REMOVE"] } }, appReaders: { $addToSet: { $cond: [{ $ne: ["$platform", "web"] }, "$deviceId", "$$REMOVE"] } }, staySeconds: { $sum: "$durationSeconds" }, completions: { $sum: { $cond: [{ $eq: ["$type", "content_complete"] }, 1, 0] } } } }]).toArray(),
        collection.aggregate([{ $match: match }, { $group: { _id: "$section", views: { $sum: { $cond: [{ $eq: ["$type", "content_view"] }, 1, 0] } }, readers: { $addToSet: "$deviceId" }, staySeconds: { $sum: "$durationSeconds" }, completions: { $sum: { $cond: [{ $eq: ["$type", "content_complete"] }, 1, 0] } } } }, { $sort: { views: -1 } }]).toArray(),
        collection.aggregate([{ $match: { ...match, type: { $in: ["content_view", "content_heartbeat"] } } }, { $group: { _id: { section: "$section", contentId: "$contentId" }, title: { $last: "$contentTitle" }, views: { $sum: { $cond: [{ $eq: ["$type", "content_view"] }, 1, 0] } }, readers: { $addToSet: "$deviceId" }, staySeconds: { $sum: "$durationSeconds" } } }, { $set: { readerCount: { $size: { $filter: { input: '$readers', as: 'reader', cond: { $and: [{ $ne: ['$$reader',null] }, { $ne: ['$$reader',''] }] } } } } } }, { $sort: { [ranking === 'readers' ? 'readerCount' : ranking]: -1, views: -1, staySeconds: -1 } }, ...validateRankedBooks, { $limit: 20 }]).toArray(),
        collection.aggregate([{ $match: match }, { $group: { _id: { date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Dhaka" } }, section: "$section", type: "$type" }, count: { $sum: 1 }, readers: { $addToSet: "$deviceId" }, staySeconds: { $sum: "$durationSeconds" } } }, { $sort: { "_id.date": 1 } }]).toArray(),
      ]);
      const totals = totalsRows[0] || { views: 0, readers: [], staySeconds: 0, completions: 0 };
      const dailyMap = new Map();
      const sectionDaily = new Map();
      function addDay(map, row) {
        const { date, type } = row._id;
        const day = map.get(date) || { date, views: 0, readers: new Set(), staySeconds: 0, completions: 0 };
        if (type === "content_view") day.views += row.count;
        if (type === "content_complete") day.completions += row.count;
        day.staySeconds += row.staySeconds || 0;
        for (const id of row.readers) if (id) day.readers.add(id);
        map.set(date, day);
      }
      const serializeDays = map => [...map.values()].map(day => ({ ...day, readers: day.readers.size }));
      for (const row of dailyRows) {
        const { section } = row._id;
        const sectionDays = sectionDaily.get(section) || new Map();
        addDay(dailyMap, row);
        addDay(sectionDays, row);
        sectionDaily.set(section, sectionDays);
      }
      const sectionStats = new Map(sectionRows.map(row => [row._id, row]));
      const visibleSections = requestedSection ? [requestedSection] : sections;
      res.json({ data: {
        days,
        scope: sections,
        superAdmin,
        selectedSection: requestedSection || "all",
        totals: { views: totals.views || 0, readers: (totals.readers || []).filter(Boolean).length, webViews: totals.webViews || 0, webReaders: (totals.webReaders || []).filter(Boolean).length, appViews: totals.appViews || 0, appReaders: (totals.appReaders || []).filter(Boolean).length, staySeconds: totals.staySeconds || 0, completions: totals.completions || 0 },
        sections: visibleSections.map(section => {
          const row = sectionStats.get(section) || {};
          return { section, views: row.views || 0, readers: (row.readers || []).filter(Boolean).length, staySeconds: row.staySeconds || 0, completions: row.completions || 0 };
        }),
        topContent: contentRows.map(row => ({ section: row._id.section || "other", contentId: row._id.contentId || "", title: row.title || row._id.contentId || "Untitled", views: row.views || 0, readers: (row.readers || []).filter(Boolean).length, staySeconds: row.staySeconds || 0 })),
        endDate,
        daily: serializeDays(dailyMap),
        dailyBySection: Object.fromEntries(visibleSections.map(section => [section, serializeDays(sectionDaily.get(section) || new Map())])),
      } });
    } catch (error) {
      console.error("Content engagement analytics failed:", error);
      res.status(500).json({ message: "Unable to load content engagement analytics." });
    }
  });
  return router;
}

module.exports = { createContentEngagementAdminRouter, allowedSections, SECTION_PERMISSION };
