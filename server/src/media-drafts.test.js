const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const express = require("express");
const sharp = require("sharp");
const { S3Client } = require("@aws-sdk/client-s3");
const media = require("./s3-books");

test("image previews stay out of Backblaze until save and failed saves preserve the previous images", async (t) => {
  const env = {
    JWT_SECRET: "media-draft-test",
    B2_S3_ENDPOINT: "https://s3.us-east-005.backblazeb2.com",
    B2_BUCKET: "test",
    B2_KEY_ID: "test",
    B2_APPLICATION_KEY: "test",
    AWS_S3_UPLOAD_PREFIX: "uploads",
  };
  const previousEnv = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  Object.assign(process.env, env);
  t.after(() => {
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const drafts = new Map();
  await media.configureMediaDrafts({
    createIndex: async () => {},
    async updateOne({ _id }, update) {
      if (drafts.has(_id)) return { matchedCount: 1 };
      drafts.set(_id, update.$setOnInsert);
      return { matchedCount: 0 };
    },
    async findOne({ _id }) { return drafts.get(_id)?.data ? drafts.get(_id) : null; },
    async deleteOne({ _id }) {
      return { deletedCount: drafts.get(_id)?.data && drafts.delete(_id) ? 1 : 0 };
    },
    async updateMany({ _id: { $in: keys } }) {
      for (const key of keys) delete drafts.get(key).data;
    },
  });

  const versions = new Map();
  let nextVersion = 0;
  t.mock.method(S3Client.prototype, "send", async ({ input, constructor }) => {
    if (constructor.name === "PutObjectCommand") {
      const VersionId = String(++nextVersion);
      versions.set(VersionId, { Key: input.Key, VersionId, bytes: input.Body });
      return { VersionId };
    }
    if (constructor.name === "ListObjectVersionsCommand")
      return { Versions: [...versions.values()].filter((entry) => entry.Key.startsWith(input.Prefix)) };
    if (constructor.name === "DeleteObjectCommand") {
      assert.equal(versions.get(input.VersionId)?.Key, input.Key);
      versions.delete(input.VersionId);
      return {};
    }
    throw Error("Unexpected storage operation");
  });

  const bytes = await sharp({ create: { width: 4, height: 4, channels: 3, background: "blue" } }).webp().toBuffer();
  async function stage(name) {
    const image = await media.createBookCoverUpload({ fileName: name, contentType: "image/webp" });
    await media.storeUploadedImage(new URL(image.uploadUrl).pathname.split("/").pop(), bytes);
    return image;
  }
  const first = await stage("old-1.webp");
  const second = await stage("old-2.webp");
  assert.equal(versions.size, 0);
  assert.deepEqual(await (await media.getStoredImage(first.key)).Body.transformToByteArray(), bytes);

  let saved = [];
  const app = express();
  app.use(express.json(), media.saveDraftMedia);
  app.put("/api/admin/library-books/test", async (req, res) => {
    if (req.body.rejectSave) return res.sendStatus(400);
    const previous = saved;
    saved = req.body.coverImages;
    await media.deleteReplacedImages(previous, saved);
    res.json({ ok: true });
  });
  const server = app.listen(0);
  t.after(() => server.close());
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}/api/admin/library-books/test`;
  const save = async (body) => {
    const response = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    await response.text();
    await new Promise(setImmediate);
    return response.status;
  };
  const liveKeys = () => [...versions.values()].map(({ Key }) => Key).sort();
  assert.equal(await save({ coverImages: [first, second] }), 200);
  assert.deepEqual(liveKeys(), [first.key, second.key].sort());

  const next = await stage("new-1.webp");
  const last = await stage("new-2.webp");
  const removedBeforeSave = await stage("preview-only.webp");
  assert.deepEqual(liveKeys(), [first.key, second.key].sort());
  assert.equal(await save({ coverImages: [next, last], rejectSave: true }), 400);
  assert.deepEqual(liveKeys(), [first.key, second.key].sort());
  assert.equal(await save({ coverImages: [next, last], removedCoverImages: [removedBeforeSave] }), 200);
  assert.deepEqual(liveKeys(), [next.key, last.key].sort());
});
