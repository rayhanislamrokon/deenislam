const express = require("express");
const { ObjectId } = require("mongodb");

const privateView = row => ({
  id: String(row._id), question: row.question, answer: row.answer || "",
  createdAt: row.createdAt, answeredAt: row.answeredAt || null,
});
const clean = (value, limit) => typeof value === "string" && value.trim().length <= limit ? value.trim() : "";

function createIslamicQuestionsRouter(getQuestions, getUsers, getUserId) {
  const router = express.Router();
  const root = "/api/islamic-questions";
  const admin = "/api/admin/islamic-questions";
  router.use([root, admin], (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

  async function signedIn(req, res, next) {
    const id = getUserId(req);
    const user = id && await getUsers().findOne({ _id: id }, { projection: { accountStatus: 1 } });
    if (!user || (user.accountStatus && user.accountStatus !== "active")) {
      return res.status(401).json({ message: "Sign in with an active account to ask a question." });
    }
    req.questionOwner = id;
    next();
  }

  function reviewer(req, res, next) {
    const account = req.admin;
    if (account?.adminRole === "super_admin" ||
        (account?.adminRole === "admin" && account.permissions?.includes("islamic_questions.manage"))) return next();
    res.status(403).json({ message: "Islamic Questions permission is required." });
  }

  async function list(req, res, filter, projection, map) {
    if (req.query.before) {
      if (!ObjectId.isValid(req.query.before)) return res.status(400).json({ message: "Invalid page cursor." });
      filter._id = { $lt: new ObjectId(req.query.before) };
    }
    const rows = await getQuestions().find(filter, { projection }).sort({ _id: -1 }).limit(31).toArray();
    const page = rows.slice(0, 30);
    res.json({ data: page.map(map), next: rows.length > 30 ? String(page.at(-1)._id) : null });
  }

  router.get(root + "/public", (req, res) =>
    list(req, res, { published: true }, { publicQuestion: 1, publicAnswer: 1 }, row => ({
      id: String(row._id), question: row.publicQuestion, answer: row.publicAnswer,
    })),
  );
  router.get(root + "/mine", signedIn, (req, res) =>
    list(req, res, { userId: req.questionOwner }, { question: 1, answer: 1, createdAt: 1, answeredAt: 1 }, privateView),
  );
  router.post(root, signedIn, async (req, res) => {
    const question = clean(req.body?.question, 4000);
    if (question.length < 10) return res.status(400).json({ message: "Enter a question between 10 and 4,000 characters." });
    const row = { userId: req.questionOwner, question, answer: "", published: false, createdAt: new Date(), revision: 1 };
    const result = await getQuestions().insertOne(row);
    res.status(201).json({ data: privateView({ ...row, _id: result.insertedId }) });
  });

  router.use(admin, reviewer);
  router.get(admin, (req, res) => list(req, res, {}, {
    question: 1, answer: 1, createdAt: 1, answeredAt: 1, published: 1, publicQuestion: 1, publicAnswer: 1, revision: 1,
  }, row => ({
    ...privateView(row), published: row.published === true, revision: row.revision,
    publicQuestion: row.publicQuestion || "", publicAnswer: row.publicAnswer || "",
  })));
  router.patch(admin + "/:id", async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid question." });
    const answer = clean(req.body?.answer, 12000);
    const published = req.body?.published === true;
    const publicQuestion = clean(req.body?.publicQuestion, 4000);
    const publicAnswer = clean(req.body?.publicAnswer, 12000);
    if (!answer) return res.status(400).json({ message: "Enter a private reply first." });
    if (published && (!publicQuestion || !publicAnswer || req.body?.anonymized !== true)) {
      return res.status(400).json({ message: "Add a public question and answer with identifying details removed." });
    }
    if (published && /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(publicQuestion + "\n" + publicAnswer)) {
      return res.status(400).json({ message: "Remove email addresses from the public copy." });
    }
    const changes = { answer, answeredAt: new Date(), published, publicQuestion, publicAnswer };
    const row = await getQuestions().findOneAndUpdate(
      { _id: new ObjectId(req.params.id), revision: Number(req.body?.revision) },
      { $set: changes, $inc: { revision: 1 } }, { returnDocument: "after" },
    );
    if (!row) return res.status(409).json({ message: "This question changed. Refresh before saving again." });
    res.json({ data: { ...privateView(row), published, publicQuestion, publicAnswer, revision: row.revision } });
  });
  router.use([root, admin], (error, _req, res, _next) => {
    console.error("Islamic Questions request failed:", error?.name);
    res.status(500).json({ message: "Unable to complete the Islamic Questions request." });
  });
  return router;
}

module.exports = { createIslamicQuestionsRouter };
