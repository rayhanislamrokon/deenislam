const express = require("express");
const { ObjectId } = require("mongodb");
const { createBookCoverUpload, adminProfileImageUrl, promoteDraftMedia } = require("./s3-books");
const defaultFounder = {
  name: "Rayhan Islam Rokon",
  title: "Founder & Developer",
  description: "Leads product vision and platform development.",
};

function publicTeamProfile(profile, featured = false) {
  return {
    name: profile.name,
    title: profile.title,
    ...(featured
      ? { description: profile.description?.trim() || defaultFounder.description }
      : typeof profile.description === "string" ? { description: profile.description } : {}),
    avatarPath: profile.imageKey ? "/api/media/" + profile.imageKey.split("/").map(encodeURIComponent).join("/") : "",
    ...(profile.createdAt ? { createdAt: profile.createdAt } : {}),
    ...(profile.updatedAt ? { updatedAt: profile.updatedAt } : {}),
    featured,
  };
}

function createTeamManagement(getAdmins, getMembers, founderEmail = "") {
  const router = express.Router();
  const path = "/api/admin/team-profiles";
  const founder = { email: founderEmail.trim().toLowerCase(), teamProfileRemoved: { $ne: true } };
  const published = { "publishedTeamProfile.name": { $exists: true } };
  router.use(path, (req, res, next) => {
    if (req.admin?.adminRole !== "super_admin") return res.status(403).json({ message: "Super Admin access is required." });
    res.set("Cache-Control", "private, no-store");
    next();
  });

  router.get(path + "/count", async (_req, res) => {
    res.json({ count: await getAdmins().countDocuments({ active: true, "teamRequest.id": { $exists: true } }) });
  });

  router.get(path, async (_req, res) => {
    const [admins, manual] = await Promise.all([
      getAdmins().find({ active: true, $or: [{ "teamRequest.id": { $exists: true } }, published, founder] },
        { projection: { email: 1, teamProfileRemoved: 1, teamRequest: 1, publishedTeamProfile: 1 } }).toArray(),
      getMembers().find({}).toArray(),
    ]);
    const members = manual.map((row) => ({ ...publicTeamProfile(row), id: String(row._id), source: "manual" }));
    const requests = [];
    for (const row of admins) {
      const profile = row.publishedTeamProfile || (row.email === founder.email && !row.teamProfileRemoved
        ? defaultFounder : null);
      if (profile) members.push({
        ...publicTeamProfile(profile),
        description: row.email === founder.email ? profile.description?.trim() || defaultFounder.description : profile.description || "",
        id: String(row._id), source: "profile",
      });
      if (row.teamRequest) requests.push({
        ...publicTeamProfile(row.teamRequest), id: String(row._id), requestId: String(row.teamRequest.id), submittedAt: row.teamRequest.submittedAt,
      });
    }
    members.sort((a, b) => a.name.localeCompare(b.name));
    requests.sort((a, b) => b.submittedAt - a.submittedAt);
    res.json({ data: { members, requests } });
  });

  router.post(path + "/image-upload", async (req, res) => {
    const data = await createBookCoverUpload({
      fileName: String(req.body?.fileName || "").slice(0, 180),
      contentType: req.body?.contentType,
      profileOwner: req.admin.adminId,
    });
    res.json({ data });
  });

  router.post(path + "/:id/decision", async (req, res) => {
    const { requestId, decision } = req.body || {};
    if (!ObjectId.isValid(req.params.id) || typeof requestId !== "string" || !ObjectId.isValid(requestId) || !["approve", "reject"].includes(decision)) {
      return res.status(400).json({ message: "Choose a valid request and decision." });
    }
    const filter = { _id: new ObjectId(req.params.id), active: true, "teamRequest.id": new ObjectId(requestId) };
    const updates = [];
    if (decision === "approve") updates.push({ $set: {
      publishedTeamProfile: { $mergeObjects: ["$teamRequest", {
        createdAt: { $ifNull: ["$publishedTeamProfile.createdAt", { $ifNull: ["$publishedTeamProfile.submittedAt", "$$NOW"] }] },
        updatedAt: "$$NOW",
      }] },
      teamProfileRemoved: false,
    } });
    updates.push({ $unset: "teamRequest" });
    const result = await getAdmins().updateOne(filter, updates);
    if (!result.matchedCount) return res.status(409).json({ message: "The request changed. Refresh and review the latest submission." });
    res.json({ message: decision === "approve" ? "Team profile published." : "Team profile request rejected." });
  });

  function memberTarget(req) {
    if (!["manual", "profile"].includes(req.params.source) || !ObjectId.isValid(req.params.id)) return null;
    const linked = req.params.source === "profile";
    return {
      linked,
      collection: linked ? getAdmins() : getMembers(),
      filter: { _id: new ObjectId(req.params.id), ...(linked ? { active: true, $or: [published, founder] } : {}) },
    };
  }

  async function save(req, res) {
    const editing = req.method === "PATCH";
    const target = editing ? memberTarget(req) : null;
    if (editing && !target) return res.status(400).json({ message: "Invalid team member." });
    const { name, title, description, imageKey, imageReceipt } = req.body || {};
    if (description !== undefined && (typeof description !== "string" || description.trim().length > 500)) {
      return res.status(400).json({ message: "Keep the description within 500 characters." });
    }
    if (typeof name !== "string" || typeof title !== "string" || !name.trim() || !title.trim() || name.trim().length > 100 || title.trim().length > 100) {
      return res.status(400).json({ message: "Enter a name and role title of up to 100 characters each." });
    }
    if (imageKey !== undefined && imageKey !== "" && (typeof imageKey !== "string" || !adminProfileImageUrl(req.admin.adminId, imageKey, imageReceipt))) {
      return res.status(400).json({ message: "Upload a valid team photo before saving." });
    }
    const profile = { name: name.trim(), title: title.trim(), updatedAt: new Date() };
    if (description !== undefined) profile.description = description.trim();
    if (imageKey !== undefined) profile.imageKey = imageKey;
    const media = await promoteDraftMedia(profile);
    try {
      if (!target) await getMembers().insertOne({ ...profile, createdAt: profile.updatedAt });
      else {
        const updates = target.linked ? Object.fromEntries(Object.entries(profile).map(([key, value]) => ["publishedTeamProfile." + key, value])) : profile;
        const result = await target.collection.updateOne(target.filter, { $set: updates });
        if (!result.matchedCount) {
          await media.rollback();
          return res.status(404).json({ message: "Team member not found." });
        }
      }
    } catch (error) {
      await media.rollback();
      throw error;
    }
    await media.commit().catch((error) => console.error("Team photo finalization failed:", error?.name));
    res.json({ message: "Team member published." });
  }
  router.post(path, save);
  router.patch(path + "/:source/:id", save);
  router.delete(path + "/:source/:id", async (req, res) => {
    const target = memberTarget(req);
    if (!target) return res.status(400).json({ message: "Invalid team member." });
    const result = target.linked
      ? await target.collection.updateOne(target.filter, { $set: { teamProfileRemoved: true }, $unset: { publishedTeamProfile: "", teamRequest: "" } })
      : await target.collection.deleteOne(target.filter);
    if (!(result.matchedCount || result.deletedCount)) return res.status(404).json({ message: "Team member not found." });
    res.json({ message: "Team member removed from the public team." });
  });
  router.use(path, (error, _req, res, _next) => {
    console.error("Team management failed:", error?.name);
    res.status(500).json({ message: "Could not complete the team operation." });
  });
  return router;
}

module.exports = { createTeamManagement, publicTeamProfile, defaultFounder };
