const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectVersionsCommand,
} = require("@aws-sdk/client-s3");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const sharp = require("sharp");
let mediaDrafts;
const draftLifetimeMs = 30 * 24 * 60 * 60 * 1000;
const draftBytes = (data) => Buffer.isBuffer(data) ? data : Buffer.from(data.value());

async function configureMediaDrafts(collection) {
  await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  mediaDrafts = collection;
}

async function stageImage(key, bytes) {
  if (!mediaDrafts) throw new Error("Media drafts are not available.");
  const expiresAt = new Date(Date.now() + draftLifetimeMs);
  const { matchedCount } = await mediaDrafts.updateOne({ _id: key },
    { $setOnInsert: { data: bytes, expiresAt } }, { upsert: true });
  if (matchedCount && !await mediaDrafts.findOne({ _id: key, data: { $exists: true } }, { projection: { _id: 1 } }))
    throw new Error("This image upload link was already used.");
}

async function putImage(key, bytes, cacheControl = "public, max-age=31536000, immutable") {
  const { clientOptions, bucket } = config();
  const client = new S3Client(clientOptions);
  const { VersionId } = await client.send(new PutObjectCommand({
    Bucket: bucket, Key: key, Body: bytes, ContentType: "image/webp",
    CacheControl: cacheControl,
  }));
  return { key, VersionId, client, bucket };
}

function volunteerPhotoKey(id) {
  return `${mediaPrefix()}/b2/volunteer-applications/${id}.webp`;
}

function isVolunteerPhoto(key) {
  return key.startsWith(`${mediaPrefix()}/b2/volunteer-applications/`);
}

async function putVolunteerPhoto(key, bytes) {
  await putImage(key, bytes, "private, no-store");
}

async function promoteDraftMedia(value) {
  const keys = [...collectManagedMediaKeys(value)].filter((key) => key.startsWith(`${mediaPrefix()}/b2/`));
  const uploaded = [];
  async function rollback() {
    await Promise.allSettled(uploaded.filter(({ VersionId }) => VersionId).map(
      ({ client, bucket, key, VersionId }) => client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key, VersionId })),
    ));
  }
  try {
    for (const key of keys) {
      const draft = await mediaDrafts?.findOne({ _id: key, data: { $exists: true } });
      if (draft) uploaded.push(await putImage(key, draftBytes(draft.data)));
    }
  } catch (error) {
    await rollback();
    throw error;
  }
  return {
    async commit() {
      if (uploaded.length) await mediaDrafts.updateMany(
        { _id: { $in: uploaded.map(({ key }) => key) } }, { $unset: { data: "" } },
      );
    },
    rollback,
  };
}

const mediaEditors = new Set([
  "books", "library-books", "blogs", "masala", "notifications", "home-events", "homepage-popup",
  "hadith", "tafsir", "daily-prayer", "islamic-lifestyle", "islamic-history",
  "prophets", "duas", "about-content", "privacy-content", "terms-content", "help-content", "supporting-foundations",
]);

async function saveDraftMedia(req, res, next) {
  if (!["POST", "PUT", "PATCH"].includes(req.method) ||
      !req.path.startsWith("/api/admin/") || !mediaEditors.has(req.path.split("/")[3]) ||
      /\/(?:cover-upload|icon-upload|image-upload|logo-upload|extract-pdf)$/.test(req.path) || !req.body)
    return next();
  const { removedCoverImages, ...retained } = req.body;
  try {
    const media = await promoteDraftMedia(retained);
    res.once("finish", () => {
      const complete = res.statusCode >= 200 && res.statusCode < 300 ? media.commit() : media.rollback();
      void complete.catch((error) => console.error("Media draft finalization failed:", error?.name));
    });
    next();
  } catch (error) {
    console.error("Media draft promotion failed:", error?.name);
    res.status(503).json({ message: "Unable to upload selected images to Backblaze B2. Try saving again." });
  }
}

async function discardDraftImages(value) {
  const keys = [...collectManagedMediaKeys(value)];
  if (keys.length) await mediaDrafts?.deleteMany({ _id: { $in: keys }, data: { $exists: true } });
  return keys;
}
const mediaPrefix = () => String(process.env.AWS_S3_UPLOAD_PREFIX || "uploads")
  .replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9/_-]/g, "") || "uploads";
function config() {
  const uploadPrefix = mediaPrefix();
  const proxyBase = `${String(process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 6002}`).replace(/\/$/, "")}/api/media`;
  const { B2_S3_ENDPOINT: endpoint, B2_BUCKET, B2_KEY_ID, B2_APPLICATION_KEY } = process.env;
  const region = /^https:\/\/s3\.([a-z0-9-]+)\.backblazeb2\.com\/?$/i.exec(endpoint || "")?.[1];
  if (!region || !B2_BUCKET || !B2_KEY_ID || !B2_APPLICATION_KEY)
    throw new Error("Configure the B2 S3 endpoint, bucket, and application key on the server.");
  return {
    bucket: B2_BUCKET,
    uploadPrefix,
    publicBase: proxyBase,
    clientOptions: {
      region,
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId: B2_KEY_ID, secretAccessKey: B2_APPLICATION_KEY },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    },
  };
}
function storageForKey(key) {
  if (key.startsWith(`${mediaPrefix()}/b2/`)) return config();
  // Existing media URLs use their original keys and can still point to S3.
  const region = process.env.AWS_REGION;
  const bucket = process.env.AWS_S3_BUCKET || process.env.AWS_S3_BOOKS_BUCKET;
  return region && bucket ? { clientOptions: { region }, bucket } : config();
}
function bookFolderName(title) {
  return String(title || "").trim().normalize("NFC").toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-").slice(0, 100).replace(/^-+|-+$/g, "")
    || "untitled-book";
}
function isB2CoverKey(key, prefix = mediaPrefix()) {
  const root = prefix + "/b2/";
  if (typeof key !== "string" || !key.startsWith(root)) return false;
  return /^(?:images\/|book-manager\/[^/]+\/(?:covers|content)\/|admin-profiles\/[a-f0-9]{24}\/)[^/]+\.webp$/u.test(key.slice(root.length));
}
function publicMediaUrl(base, key) {
  return base + "/" + key.split("/").map(encodeURIComponent).join("/");
}
async function createBookCoverUpload({ fileName, contentType, bookTitle, bookMediaKind, profileOwner }) {
  const sourceType = String(contentType || "").toLowerCase();
  if (sourceType !== "image/webp")
    throw new Error("Convert the image to WebP before uploading.");
  const { name } = require("path").parse(String(fileName || "image"));
  const safe =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "image";
  const { uploadPrefix, publicBase } = config();
  const kind = bookMediaKind === "content" ? "content" : "covers";
  const folder = profileOwner ? `admin-profiles/${profileOwner}`
    : bookTitle ? `book-manager/${bookFolderName(bookTitle)}/${kind}` : "images";
  const key = `${uploadPrefix}/b2/${folder}/${Date.now()}-${crypto.randomBytes(8).toString("hex")}-${safe}.webp`;
  if (!process.env.JWT_SECRET)
    throw new Error("JWT_SECRET is required for secure media uploads.");
  const token = jwt.sign({ purpose: "media-upload", key }, process.env.JWT_SECRET, {
    expiresIn: 300,
  });
  const apiBase = String(
    process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 6002}`,
  ).replace(/\/$/, "");
  return {
    key,
    uploadUrl: `${apiBase}/api/media-upload/${encodeURIComponent(token)}`,
    publicUrl: publicMediaUrl(publicBase, key),
    contentType: sourceType,
    expiresIn: 300,
  };
}
function adminProfileImageUrl(owner, key, receipt) {
  if (!isB2CoverKey(key) || !key.startsWith(`${mediaPrefix()}/b2/admin-profiles/${owner}/`))
    return "";
  try {
    const claims = jwt.verify(receipt, process.env.JWT_SECRET);
    if (claims.purpose !== "discard-upload" || claims.key !== key) return "";
  } catch {
    return "";
  }
  return publicMediaUrl(config().publicBase, key);
}
async function storeUploadedImage(token, input) {
  if (!process.env.JWT_SECRET) throw new Error("Media upload is not configured.");
  const payload = jwt.verify(String(token || ""), process.env.JWT_SECRET);
  if (payload?.purpose !== "media-upload" || !payload.key)
    throw new Error("Invalid media upload token.");
  const { uploadPrefix } = config();
  const key = String(payload.key);
  if (!isB2CoverKey(key, uploadPrefix)) throw new Error("Invalid media key.");
  const source = Buffer.isBuffer(input) ? input : Buffer.from(input || []);
  if (!source.length) throw new Error("Image file is empty.");
  const metadata = await sharp(source, { failOn: "error", limitInputPixels: 40_000_000 }).metadata();
  if (metadata.format !== "webp" || !metadata.width || !metadata.height)
    throw new Error("Upload a valid WebP image.");
  const contentType = "image/webp";
  await stageImage(key, source);
  const cleanupToken = jwt.sign({ purpose: "discard-upload", key }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  return { key, contentType, cleanupToken, bytes: source.length, width: metadata.width, height: metadata.height };
}
async function deleteDiscardedUploads(tokens, current, previous, isReferenced = async () => false) {
  if (!Array.isArray(tokens)) return;
  const retained = collectManagedMediaKeys(current);
  const previousKeys = collectManagedMediaKeys(previous);
  const discarded = new Set();
  for (const token of tokens.slice(0, 100)) {
    try {
      const claims = jwt.verify(token, process.env.JWT_SECRET);
      if (claims.purpose === "discard-upload" &&
          isB2CoverKey(claims.key) &&
          !retained.has(claims.key) && !previousKeys.has(claims.key))
        discarded.add(claims.key);
    } catch {
      // Expired or invalid receipts do not authorize a deletion.
    }
  }
  await Promise.all([...discarded].map(async (key) => {
    if (!await isReferenced(key)) await deleteBookCover(key, true);
  }));
}
async function storePdfPageImage({ input, fileName, pageNumber, bookTitle, publish = false }) {
  const source = Buffer.isBuffer(input) ? input : Buffer.from(input || []);
  if (!source.length) throw new Error("Rendered PDF page is empty.");
  const { uploadPrefix, publicBase } = config();
  const safe = require("path")
    .parse(String(fileName || "pdf-book"))
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 45) || "pdf-book";
  const folder = bookTitle ? "book-manager/" + bookFolderName(bookTitle) + "/pdf-pages" : "pdf-pages";
  const key = `${uploadPrefix}/b2/${folder}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}-${safe}-page-${pageNumber}.webp`;
  const webp = (await sharp(source).metadata()).format === "webp"
    ? source
    : await sharp(source).webp({ quality: 84 }).toBuffer();
  if (publish) await putImage(key, webp);
  else await stageImage(key, webp);
  return { key, publicUrl: publicMediaUrl(publicBase, key), bytes: webp.length };
}
async function deleteBookCover(key, permanent = false) {
  const safe = String(key || "").trim();
  if (!safe) return false;
  if (!managedMediaKey(safe) || managedMediaKey(safe) !== safe)
    throw new Error("Invalid book cover key.");
  if (mediaDrafts && (await mediaDrafts.deleteOne({ _id: safe, data: { $exists: true } })).deletedCount)
    return true;
  const { clientOptions, bucket } = storageForKey(safe);
  const client = new S3Client(clientOptions);
  if (permanent && safe.startsWith(`${mediaPrefix()}/b2/`)) {
    const versions = [];
    let KeyMarker, VersionIdMarker, page;
    do {
      page = await client.send(new ListObjectVersionsCommand({ Bucket: bucket, Prefix: safe, KeyMarker, VersionIdMarker }));
      versions.push(...(page.Versions || []), ...(page.DeleteMarkers || []));
      KeyMarker = page.NextKeyMarker;
      VersionIdMarker = page.NextVersionIdMarker;
    } while (page.IsTruncated);
    for (const version of versions) {
      if (version.Key === safe && version.VersionId) {
        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: safe, VersionId: version.VersionId }));
      }
    }
    return true;
  }
  await client.send(
    new DeleteObjectCommand({ Bucket: bucket, Key: safe }),
  );
  return true;
}
function managedMediaKey(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  let candidate = raw;
  try {
    const url = new URL(raw);
    const marker = "/api/media/";
    const index = url.pathname.indexOf(marker);
    candidate = index >= 0 ? url.pathname.slice(index + marker.length) : url.pathname.replace(/^\/+/, "");
  } catch {
    const marker = "/api/media/";
    const index = raw.indexOf(marker);
    if (index >= 0) candidate = raw.slice(index + marker.length).split(/[?#\s"'<>]/, 1)[0];
  }
  try { candidate = decodeURIComponent(candidate); } catch {}
  candidate = candidate.replace(/^\/+/, "").split(/[?#\s"'<>]/, 1)[0];
  const uploadPrefix = mediaPrefix();
  return candidate.startsWith(`${uploadPrefix}/`) || candidate.startsWith("books/covers/") ? candidate : "";
}

function managedCoverKey(value, title) {
  try {
    const logo = new URL(value);
    const api = new URL(process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 6002}`);
    if (logo.origin !== api.origin && !["localhost", "127.0.0.1"].includes(logo.hostname)) return "";
    if (!logo.pathname.startsWith("/api/media/")) return "";
    const key = managedMediaKey(value);
    const root = `${mediaPrefix()}/b2/book-manager/${bookFolderName(title)}/covers/`;
    return key.startsWith(root) && /^[a-z0-9-]+\.webp$/i.test(key.slice(root.length)) ? key : "";
  } catch {
    return "";
  }
}
const supportingFoundationLogoKey = value => managedCoverKey(value, "Supporting Foundations");
function collectManagedMediaKeys(value, keys = new Set(), seen = new Set()) {
  if (value == null) return keys;
  if (typeof value === "string") {
    const direct = managedMediaKey(value);
    if (direct) keys.add(direct);
    const matches = value.match(/(?:https?:\/\/[^\s"'<>]+)?\/api\/media\/[^\s"'<>]+/g) || [];
    for (const match of matches) {
      const key = managedMediaKey(match);
      if (key) keys.add(key);
    }
    return keys;
  }
  if (typeof value !== "object" || seen.has(value)) return keys;
  seen.add(value);
  for (const item of Array.isArray(value) ? value : Object.values(value))
    collectManagedMediaKeys(item, keys, seen);
  return keys;
}
async function deleteStoredImages(value) {
  const keys = [...collectManagedMediaKeys(value)];
  if (!keys.length) return [];
  await Promise.all(keys.map((key) => deleteBookCover(key, true)));
  return keys;
}
async function deleteReplacedImages(previous, next, permanent = true, isReferenced = async () => false) {
  const oldKeys = collectManagedMediaKeys(previous);
  const newKeys = collectManagedMediaKeys(next);
  const removed = [...oldKeys].filter((key) => !newKeys.has(key));
  await Promise.all(removed.map(async (key) => {
    if (!await isReferenced(key)) await deleteBookCover(key, permanent);
  }));
  return removed;
}
async function cleanupReplacedImages(previous, next) {
  try {
    await deleteReplacedImages(previous, next);
    return "";
  } catch (error) {
    console.error("Saved media cleanup failed:", error?.name);
    return " Some removed files could not be deleted from storage.";
  }
}
async function getStoredImage(key) {
  const safe = String(key || "").trim();
  if (!managedMediaKey(safe) || managedMediaKey(safe) !== safe)
    throw new Error("Invalid media key.");
  const draft = await mediaDrafts?.findOne({ _id: safe, data: { $exists: true } });
  if (draft) return {
    ContentType: "image/webp",
    CacheControl: "private, no-store",
    Body: { transformToByteArray: async () => draftBytes(draft.data) },
  };
  const { clientOptions, bucket } = storageForKey(safe);
  return new S3Client(clientOptions).send(
    new GetObjectCommand({ Bucket: bucket, Key: safe }),
  );
}
module.exports = {
  volunteerPhotoKey,
  isVolunteerPhoto,
  putVolunteerPhoto,
  createBookCoverUpload,
  configureMediaDrafts,
  promoteDraftMedia,
  saveDraftMedia,
  discardDraftImages,
  adminProfileImageUrl,
  storeUploadedImage,
  deleteDiscardedUploads,
  storePdfPageImage,
  deleteBookCover,
  managedMediaKey,
  supportingFoundationLogoKey,
  managedCoverKey,
  collectManagedMediaKeys,
  deleteStoredImages,
  deleteReplacedImages,
  cleanupReplacedImages,
  getStoredImage,
};
