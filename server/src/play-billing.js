const crypto = require("node:crypto");
const { ObjectId } = require("mongodb");
const { GoogleAuth, OAuth2Client } = require("google-auth-library");

const PACKAGE = "com.digitalnexgen.deenislam";
const AD_FREE = { planId: "ad-free", months: 1, productId: "enjoy_deen_islam_without_ads", basePlanId: "monthly" };
const PROVIDER = "google_play";
const publisher = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + PACKAGE;
const publisherAuth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/androidpublisher"] });
const oidc = new OAuth2Client();
const entitled = new Set(["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_IN_GRACE_PERIOD", "SUBSCRIPTION_STATE_CANCELED"]);
const digest = value => crypto.createHash("sha256").update(value).digest("hex");

function effectivePaidEntitlement(account, now = new Date()) {
  account ??= {};
  const existing = account.paidPremiumUntil ? new Date(account.paidPremiumUntil) : null;
  const play = account.playPremiumUntil ? new Date(account.playPremiumUntil) : null;
  if (play && play > now && (!existing || existing <= now || play >= existing)) {
    return { until: play, plan: account.playPremiumPlan, source: PROVIDER };
  }
  return { until: existing, plan: account.premiumPlan, source: account.premiumSource };
}

function parseMapping(value = "[]") {
  const rows = JSON.parse(value);
  if (!Array.isArray(rows) || rows.length > 100) throw new Error("Invalid Google Play mapping");
  const app = new Set(), store = new Set();
  return rows.map(({ planId, months, productId, basePlanId }) => {
    if (![planId, productId, basePlanId].every(x => typeof x === "string" && /^[a-z0-9][a-z0-9._-]{0,149}$/.test(x)) ||
        !Number.isInteger(months) || months < 1 || months > 12) throw new Error("Invalid Google Play plan");
    const appKey = planId + ":" + months, storeKey = productId + ":" + basePlanId;
    if (app.has(appKey) || store.has(storeKey)) throw new Error("Duplicate Google Play plan");
    app.add(appKey);
    store.add(storeKey);
    return { planId, months, productId, basePlanId };
  });
}

function verifiedSubscription(response, mapping, now = new Date()) {
  const state = response.subscriptionState;
  const matches = (response.lineItems || []).flatMap(item => {
    const plan = mapping.find(row => row.productId === item.productId && row.basePlanId === item.offerDetails?.basePlanId);
    if (!plan) return [];
    const expiresAt = new Date(item.expiryTime || 0);
    if (!Number.isFinite(expiresAt.getTime())) return [];
    return [{ ...plan, expiresAt, orderId: item.latestSuccessfulOrderId || response.latestOrderId || null,
      autoRenew: item.autoRenewingPlan?.autoRenewEnabled === true }];
  }).sort((a, b) => b.expiresAt - a.expiresAt);
  const selected = matches[0];
  if (!selected) return null;
  return {
    ...selected,
    state,
    active: entitled.has(state) && selected.expiresAt > now,
    pending: state === "SUBSCRIPTION_STATE_PENDING",
    acknowledged: response.acknowledgementState === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED",
  };
}

function configuration() {
  const mapping = parseMapping(process.env.PLAY_BILLING_PLAN_MAP);
  const secret = process.env.PLAY_BILLING_SECRET || "";
  return { mapping: [...mapping.filter(item => item.planId !== AD_FREE.planId && item.productId !== AD_FREE.productId), AD_FREE], key: secret.length >= 32 ? Buffer.from(digest(secret), "hex") : null };
}

const accountId = (key, userId) => crypto.createHmac("sha256", key).update("play-account:" + String(userId)).digest("hex");
function seal(key, token) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const value = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), value].map(part => part.toString("base64url")).join(".");
}
function unseal(key, packed) {
  const [iv, tag, data] = packed.split(".").map(part => Buffer.from(part, "base64url"));
  const cipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(data), cipher.final()]).toString("utf8");
}

function failure(status, message) {
  return Object.assign(new Error(message), { publicStatus: status });
}

function createPlayBillingRouter({ client, purchases, accounts, users, optionalUserId, getPublisherClient = () => publisherAuth.getClient() }) {
  const router = require("express").Router();
  const rate = new Map();
  function hit(userId) {
    const minute = Math.floor(Date.now() / 60000), key = String(userId);
    if (rate.size >= 5000) {
      for (const [id, entry] of rate) if (entry.minute !== minute) rate.delete(id);
    }
    const previous = rate.get(key);
    if (!previous && rate.size >= 5000) throw failure(429, "Try again in a minute.");
    const count = previous?.minute === minute ? previous.count + 1 : 1;
    rate.set(key, { minute, count });
    if (count > 25) throw failure(429, "Try again in a minute.");
  }
  const guarded = handler => async (req, res) => {
    try {
      const userId = optionalUserId(req);
      if (!userId || !(await users().findOne({ _id: userId, accountStatus: { $in: ["active", null] } }, { projection: { _id: 1 } }))) {
        throw failure(401, "Sign in to use Google Play Billing.");
      }
      hit(userId);
      return res.set("Cache-Control", "no-store").json({ data: await handler(req, userId) });
    } catch (error) {
      if (!error.publicStatus) console.error("Google Play Billing request failed", error.code || error.name);
      return res.status(error.publicStatus || 503).json({ message: error.publicStatus ? error.message : "Google Play verification is temporarily unavailable. Try Restore Purchases later." });
    }
  };

  async function verify(token, userId, config, snapshot) {
    if (typeof token !== "string" || !/^[\x21-\x7e]{8,4096}$/.test(token)) throw failure(400, "Invalid Google Play purchase token.");
    const transactionId = digest(token), observedAt = snapshot?.observedAt ?? new Date();
    const query = { provider: PROVIDER, transactionId };
    const already = await purchases().findOne(query);
    if (already && String(already.userId) !== String(userId)) throw failure(409, "This purchase belongs to another Deen Islam account.");

    const google = await getPublisherClient();
    let data;
    try {
      if (snapshot) data = snapshot.data;
      else ({ data } = await google.request({
        url: publisher + "/purchases/subscriptionsv2/tokens/" + encodeURIComponent(token), timeout: 10000,
      }));
    } catch (error) {
      if ([400, 404, 410].includes(error.response?.status)) throw failure(422, "Google Play could not verify this purchase.");
      throw error;
    }
    const item = verifiedSubscription(data, config.mapping);
    if (!item) throw failure(422, "The Google Play product or base plan is not mapped.");
    const obfuscated = data.externalAccountIdentifiers?.obfuscatedExternalAccountId;
    const linkedId = data.linkedPurchaseToken ? digest(data.linkedPurchaseToken) : null;
    const linkedQuery = linkedId ? { provider: PROVIDER, transactionId: linkedId } : null;
    const ownerKey = "user:" + String(userId);

    const result = await client.withSession(session => session.withTransaction(async () => {
      const row = await purchases().findOne(query, { session });
      const linked = linkedQuery ? await purchases().findOne(linkedQuery, { session }) : null;
      if ((row && String(row.userId) !== String(userId)) || (linked && String(linked.userId) !== String(userId)) ||
          (obfuscated && obfuscated !== accountId(config.key, userId)) || (!row && !linked && !obfuscated)) {
        throw failure(409, "Google Play could not match the purchase to this Deen Islam account.");
      }
      if (!snapshot?.revocation && row?.verifiedAt > observedAt) return { status: row.subscriptionState, active: row.entitled && !row.superseded && row.expiresAt > observedAt, productId: row.productId, expiresAt: row.expiresAt };
      const revocation = snapshot?.revocation;
      const revoked = Boolean(revocation || row?.accessRevokedAt);
      const active = item.active && !revoked;
      await purchases().updateOne(query, {
        $setOnInsert: {
          provider: PROVIDER, transactionId, userId, source: "google_play_verified",
          purchasedAt: Number.isFinite(Date.parse(data.startTime)) ? new Date(data.startTime) : observedAt,
        },
        $set: {
          tokenCiphertext: seal(config.key, token), productId: item.productId, basePlanId: item.basePlanId,
          productName: item.planId, planId: item.planId, durationMonths: item.months, expiresAt: item.expiresAt,
          orderId: item.orderId, autoRenew: item.autoRenew && !revoked, subscriptionState: item.state, entitled: active,
          status: revoked ? "refunded" : item.pending ? "pending" : active ? "paid" : "inactive",
          ...(revocation || {}),
          acknowledged: item.acknowledged, verifiedAt: observedAt,
        },
      }, { upsert: true, session });
      if (linked && !item.pending && !row?.superseded) {
        await purchases().updateOne(linkedQuery, { $set: { superseded: true } }, { session });
      }
      const activePurchases = { provider: PROVIDER, userId, entitled: true, superseded: { $ne: true }, expiresAt: { $gt: observedAt } };
      const top = await purchases().find({ ...activePurchases, planId: { $ne: AD_FREE.planId } }, { session })
        .sort({ expiresAt: -1, verifiedAt: -1 }).limit(1).next();
      const adFree = await purchases().find({ ...activePurchases, planId: AD_FREE.planId }, { session })
        .sort({ expiresAt: -1, verifiedAt: -1 }).limit(1).next();
      await accounts().updateOne({ ownerKey }, {
        $setOnInsert: { ownerKey, verificationUserId: crypto.randomUUID(), createdAt: observedAt },
        $set: { playPremiumUntil: top?.expiresAt ?? null, playPremiumPlan: top?.planId ?? null, playPremiumUpdatedAt: observedAt, playAdFreeUntil: adFree?.expiresAt ?? null },
      }, { upsert: true, session });
      return { status: item.state, active: active && !row?.superseded, productId: item.productId, expiresAt: item.expiresAt };
    }));

    if (result.active && !item.acknowledged) {
      try {
        await google.request({
          method: "POST", url: publisher + "/purchases/subscriptions/" + encodeURIComponent(item.productId) +
            "/tokens/" + encodeURIComponent(token) + ":acknowledge", data: {}, timeout: 10000,
        });
      } catch (error) {
        // Another restore or RTDN delivery may have acknowledged it in parallel.
        const latest = await google.request({
          url: publisher + "/purchases/subscriptionsv2/tokens/" + encodeURIComponent(token), timeout: 10000,
        }).catch(() => null);
        if (latest?.data?.acknowledgementState !== "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED") throw error;
      }
      await purchases().updateOne(query, { $set: { acknowledged: true } });
    }
    return result;
  }

  router.post(["/api/admin/billing-history/:id/cancel-renewal", "/api/admin/billing-history/:id/revoke-access"], async (req, res) => {
    if (req.admin?.adminRole !== "super_admin") {
      return res.status(403).json({ message: "Super Admin access is required." });
    }
    if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
      return res.status(400).json({ message: "Invalid billing record." });
    }
    const revoke = req.path?.endsWith("/revoke-access");
    const refund = req.body?.refund;
    if (revoke && !["full", "prorated"].includes(refund)) {
      return res.status(400).json({ message: "Choose a full or prorated refund before revoking access." });
    }

    try {
      const { key, mapping } = configuration();
      if (!key) throw failure(503, "Google Play billing is not configured.");
      const query = {
        _id: new ObjectId(req.params.id), provider: PROVIDER,
        superseded: { $ne: true },
      };
      const row = await purchases().findOne(query);
      if (!row?.tokenCiphertext) throw failure(404, "Google Play subscription not found.");
      if (revoke && row.accessRevokedAt) return res.json({ message: "Subscription access has already been revoked." });
      const google = await getPublisherClient();
      const token = unseal(key, row.tokenCiphertext);
      const url = publisher + "/purchases/subscriptionsv2/tokens/" + encodeURIComponent(token);
      const { data } = await google.request({ url, timeout: 10000 });
      const item = verifiedSubscription(data, mapping);
      if (!item || item.productId !== row.productId || (row.basePlanId && item.basePlanId !== row.basePlanId)) {
        throw failure(409, "Google Play returned a different subscription. Refresh and try again.");
      }
      if (revoke) {
        if (!item.active) {
          await verify(token, row.userId, { key, mapping }, { data });
          throw failure(409, "Google Play reports this subscription is inactive. The account has been synchronized.");
        }
        await google.request({
          url: url + ":revoke", method: "POST", timeout: 10000,
          data: { revocationContext: {
            [refund === "full" ? "fullRefund" : "proratedRefund"]: {},
            ...(data.etag ? { etag: data.etag } : {}),
          } },
        });
        const observedAt = new Date();
        await verify(token, row.userId, { key, mapping }, {
          data: { ...data, subscriptionState: "SUBSCRIPTION_STATE_EXPIRED" },
          observedAt,
          revocation: { accessRevokedAt: observedAt, accessRevokedBy: req.admin.adminId, refundType: refund },
        });
        return res.json({ message: "Subscription access revoked. Google Play will process the selected refund." });
      }
      if (!(item.expiresAt > new Date()) || (!item.autoRenew && !item.active)) {
        throw failure(409, "This subscription is no longer active.");
      }
      if (item.autoRenew) {
        await google.request({
          url: url + ":cancel",
          method: "POST",
          timeout: 10000,
          data: { cancellationContext: {
            cancellationType: "USER_REQUESTED_STOP_RENEWALS",
            ...(data.etag ? { etag: data.etag } : {}),
          } },
        });
      }
      await purchases().updateOne(query, { $set: {
        autoRenew: false,
        ...(item.autoRenew ? { renewalCancelledAt: new Date(), renewalCancelledBy: req.admin.adminId } : {}),
      } });
      return res.json({ message: "Auto-renewal is off. Paid access continues until the current period ends." });
    } catch (error) {
      const status = error.response?.status;
      if (status === 403) return res.status(502).json({ message: "Google Play rejected the billing service account's permission for this action." });
      if ([409, 412].includes(status)) return res.status(409).json({ message: "The subscription changed in Google Play. Refresh and try again." });
      return res.status(error.publicStatus || 502).json({ message: error.publicStatus ? error.message : "Unable to confirm this action with Google Play. Refresh and try again." });
    }
  });

  router.get("/api/account/google-play/catalog", guarded(async (req, userId) => {
    const config = configuration();
    if (!config.key || !config.mapping.length) {
      throw failure(503, "Google Play subscriptions are not configured on the billing server.");
    }
    const items = req.query?.scope === "ad-free" ? [AD_FREE] : config.mapping.filter(item => item.planId !== AD_FREE.planId);
    if (!items.length) {
      throw failure(503, "No active Premium plans are linked to Google Play subscriptions.");
    }
    await getPublisherClient();
    const id = accountId(config.key, userId), ownerKey = "user:" + String(userId);
    await accounts().updateOne({ ownerKey }, {
      $setOnInsert: { ownerKey, verificationUserId: crypto.randomUUID(), createdAt: new Date() },
      $set: { playObfuscatedAccountId: id },
    }, { upsert: true });
    const account = await accounts().findOne({ ownerKey });
    return { items, accountId: id, adFreeUntil: account?.playAdFreeUntil ?? null };
  }));
  router.post("/api/account/google-play/verify", guarded(async (req, userId) => {
    const config = configuration();
    if (!config.key || !config.mapping.length) throw failure(503, "Google Play Billing is not configured.");
    return verify(req.body?.purchaseToken, userId, config);
  }));
  router.post("/api/account/google-play/restore", guarded(async (_req, userId) => {
    const config = configuration();
    if (!config.key) throw failure(503, "Google Play Billing is not configured.");
    const rows = await purchases().find({ provider: PROVIDER, userId, tokenCiphertext: { $type: "string" }, superseded: { $ne: true } })
      .sort({ verifiedAt: -1 }).limit(5).toArray();
    const results = [];
    for (const row of rows) {
      try { results.push(await verify(unseal(config.key, row.tokenCiphertext), userId, config)); }
      catch (error) { if (error.publicStatus !== 422) throw error; }
    }
    return results;
  }));
  router.post("/api/billing/google-play/rtdn", async (req, res) => {
    const audience = process.env.PLAY_RTDN_AUDIENCE, email = process.env.PLAY_RTDN_SERVICE_ACCOUNT;
    if (!audience || !email) return res.sendStatus(503);
    const token = /^Bearer (\S+)$/i.exec(req.get("authorization") || "")?.[1];
    if (!token) return res.sendStatus(401);
    try {
      const payload = (await oidc.verifyIdToken({ idToken: token, audience })).getPayload();
      if (!payload?.email_verified || payload.email !== email) return res.sendStatus(403);
    } catch { return res.sendStatus(401); }
    let notification;
    try {
      const packed = req.body?.message?.data;
      if (typeof packed !== "string" || packed.length > 16000) return res.sendStatus(400);
      notification = JSON.parse(Buffer.from(packed, "base64").toString("utf8"));
    } catch { return res.sendStatus(400); }
    if (notification.packageName !== PACKAGE) return res.sendStatus(400);
    const purchaseToken = notification.subscriptionNotification?.purchaseToken || notification.voidedPurchaseNotification?.purchaseToken;
    if (typeof purchaseToken !== "string" || !/^[\x21-\x7e]{8,4096}$/.test(purchaseToken)) return res.sendStatus(204);
    try {
      const config = configuration();
      if (!config.key) return res.sendStatus(503);
      const row = await purchases().findOne({ provider: PROVIDER, transactionId: digest(purchaseToken) });
      if (row) {
        await verify(purchaseToken, row.userId, config);
      } else {
        const observedAt = new Date();
        const google = await getPublisherClient();
        const { data } = await google.request({
          url: publisher + "/purchases/subscriptionsv2/tokens/" + encodeURIComponent(purchaseToken), timeout: 10000,
        });
        const external = data.externalAccountIdentifiers?.obfuscatedExternalAccountId;
        const account = typeof external === "string" && /^[a-f0-9]{64}$/.test(external)
          ? await accounts().findOne({ playObfuscatedAccountId: external }) : null;
        const linked = !account && typeof data.linkedPurchaseToken === "string"
          ? await purchases().findOne({ provider: PROVIDER, transactionId: digest(data.linkedPurchaseToken) }) : null;
        const match = /^user:([a-f\d]{24})$/i.exec(account?.ownerKey || (linked ? "user:" + linked.userId : ""));
        const owner = match
          ? await users().findOne({ _id: new ObjectId(match[1]), accountStatus: { $in: ["active", null] } })
          : null;
        if (owner) await verify(purchaseToken, owner._id, config, { data, observedAt });
      }
      return res.sendStatus(204);
    } catch (error) {
      if (error.publicStatus === 422 || [400, 404, 410].includes(error.response?.status)) return res.sendStatus(204);
      console.error("Google Play RTDN reconciliation failed", error.code || error.name);
      return res.sendStatus(503);
    }
  });
  return router;
}

module.exports = { createPlayBillingRouter, effectivePaidEntitlement, parseMapping, verifiedSubscription };
