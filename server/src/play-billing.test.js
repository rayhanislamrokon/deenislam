const { test } = require("node:test");
const assert = require("node:assert/strict");
const { ObjectId } = require("mongodb");
const { createPlayBillingRouter, effectivePaidEntitlement, parseMapping, verifiedSubscription } = require("./play-billing");

const mapping = [{ planId: "essential", months: 1, productId: "deen_islam_premium", basePlanId: "monthly" }];
const now = new Date("2026-11-27T00:00:00.000Z");
function receipt(state = "ACTIVE", expiresAt = new Date(now.getTime() + 86400000)) {
  return {
    subscriptionState: "SUBSCRIPTION_STATE_" + state,
    acknowledgementState: "ACKNOWLEDGEMENT_STATE_PENDING",
    startTime: now.toISOString(),
    lineItems: [{ productId: "deen_islam_premium", expiryTime: expiresAt.toISOString(),
      offerDetails: { basePlanId: "monthly" }, autoRenewingPlan: { autoRenewEnabled: state === "ACTIVE" } }],
  };
}

test("mapping identifies the exact Play base plan and rejects ambiguous rows", () => {
  assert.deepEqual(parseMapping(JSON.stringify(mapping)), mapping);
  assert.throws(() => parseMapping(JSON.stringify([...mapping, { ...mapping[0] }])));
  assert.equal(verifiedSubscription(receipt(), [{ ...mapping[0], basePlanId: "wrong" }], now), null);
  assert.equal(verifiedSubscription(receipt(), mapping, now).planId, "essential");
});

test("Play grace period and cancellation keep verified access until expiry", () => {
  for (const state of ["ACTIVE", "IN_GRACE_PERIOD", "CANCELED"]) {
    assert.equal(verifiedSubscription(receipt(state), mapping, now).active, true);
    assert.equal(verifiedSubscription(receipt(state, now), mapping, now).active, false);
  }
  for (const state of ["PENDING", "ON_HOLD", "PAUSED", "EXPIRED", "PENDING_PURCHASE_CANCELED"]) {
    assert.equal(verifiedSubscription(receipt(state), mapping, now).active, false);
  }
});

test("Google Play revocation does not remove an independent premium grant", () => {
  const existing = new Date(now.getTime() + 1000), play = new Date(now.getTime() + 2000);
  const account = { paidPremiumUntil: existing, premiumPlan: "pro", premiumSource: "admin_complimentary", playPremiumUntil: play, playPremiumPlan: "standard" };
  assert.equal(effectivePaidEntitlement(account, now).plan, "standard");
  assert.equal(effectivePaidEntitlement({ ...account, playPremiumUntil: null }, now).plan, "pro");
  assert.equal(effectivePaidEntitlement(null, now).until, null);
});

test("authenticated verification persists ownership, restores and reconciles a renewal", async () => {
  const previous = [process.env.PLAY_BILLING_PLAN_MAP, process.env.PLAY_BILLING_SECRET];
  process.env.PLAY_BILLING_PLAN_MAP = JSON.stringify(mapping);
  process.env.PLAY_BILLING_SECRET = "fixture-secret-at-least-thirty-two-chars";
  try {
    const owner = new ObjectId(), other = new ObjectId(), payment = new Map(), premium = new Map();
    const apply = (records, key, update) => {
      const existing = records.get(key);
      records.set(key, { ...(existing ?? update.$setOnInsert), ...update.$set });
    };
    const accounts = {
      findOne: async q => premium.get(q.ownerKey), updateOne: async (q, update) => apply(premium, q.ownerKey, update) };
    const purchaseKey = q => q.transactionId ?? [...payment].find(([, row]) => String(row._id) === String(q._id) && !row.superseded)?.[0];
    const purchases = {
      findOne: async q => payment.get(purchaseKey(q)),
      updateOne: async (q, update) => apply(payment, purchaseKey(q), update),
      find: q => {
        const rows = [...payment.values()].filter(row => String(row.userId) === String(q.userId) &&
          !row.superseded && (typeof q.planId === "string" ? row.planId === q.planId : !q.planId || row.planId !== q.planId.$ne) && (!q.entitled || (row.entitled && row.expiresAt > q.expiresAt.$gt)));
        return { sort: () => ({ limit: () => ({ next: async () => rows[0], toArray: async () => rows }) }) };
      },
    };
    let acknowledgements = 0;
    let cancellations = 0;
    let revocations = 0;
    let googleData;
    let unavailable = false;
    const router = createPlayBillingRouter({
      client: { withSession: run => run({ withTransaction: callback => callback() }) },
      accounts: () => accounts, purchases: () => purchases,
      users: () => ({ findOne: async query => ({ _id: query._id }) }),
      optionalUserId: req => req.userId,
      getPublisherClient: async () => ({
        request: async args => {
          if (unavailable) throw new Error("test upstream unavailable");
          if (args.url.endsWith(":cancel")) {
            assert.equal(args.method, "POST");
            assert.equal(args.data.cancellationContext.cancellationType, "USER_REQUESTED_STOP_RENEWALS");
            cancellations++;
            googleData.lineItems[0].autoRenewingPlan.autoRenewEnabled = false;
            return {};
          }
          if (args.url.endsWith(":revoke")) {
            assert.deepEqual(args.data.revocationContext, { proratedRefund: {} });
            revocations++;
            return {};
          }
          if (args.method === "POST") {
            acknowledgements++;
            googleData.acknowledgementState = "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED";
            return { data: {} };
          }
          return { data: googleData };
        },
      }),
    });
    async function request(path, userId, body, query) {
      const layer = router.stack.find(item => item.route.path === "/api/account/google-play/" + path);
      const res = {
        code: 200, set() { return this; }, status(code) { this.code = code; return this; },
        json(value) { this.value = value; return this; },
      };
      await layer.route.stack[0].handle({ userId, body, query }, res);
      return res;
    }
    assert.equal((await request("catalog", null)).code, 401);
    const catalog = await request("catalog", owner);
    assert.deepEqual(catalog.value.data.items, mapping);
    const purchaseToken = "fixture-token-12345678", tomorrow = new Date(Date.now() + 86400000);
    googleData = receipt("PENDING", tomorrow);
    googleData.externalAccountIdentifiers = { obfuscatedExternalAccountId: catalog.value.data.accountId };
    assert.equal((await request("verify", owner, { purchaseToken })).value.data.active, false);
    assert.equal(acknowledgements, 0);
    googleData.subscriptionState = "SUBSCRIPTION_STATE_ACTIVE";
    assert.equal((await request("verify", owner, { purchaseToken })).value.data.active, true);
    assert.equal(acknowledgements, 1);
    assert.equal((await request("verify", other, { purchaseToken })).code, 409);
    assert.equal((await request("verify", owner, { purchaseToken })).code, 200);
    assert.equal(acknowledgements, 1);
    assert.equal(payment.size, 1);
    assert.ok(![...payment.values()][0].tokenCiphertext.includes(purchaseToken));
    const expiryAfterRenewal = new Date(tomorrow.getTime() + 86400000);
    googleData.lineItems[0].expiryTime = expiryAfterRenewal.toISOString();
    assert.equal((await request("restore", owner, {})).value.data[0].active, true);
    assert.equal(premium.get("user:" + owner).playPremiumUntil.toISOString(), expiryAfterRenewal.toISOString());
    const premiumPurchase = [...payment.values()][0];
    premiumPurchase._id = new ObjectId();
    googleData.lineItems[0].autoRenewingPlan.autoRenewEnabled = true;
    const cancel = router.stack.find(layer => [].concat(layer.route.path).includes("/api/admin/billing-history/:id/cancel-renewal")).route.stack[0].handle;
    const cancellation = async adminRole => {
      const res = { code: 200, status(code) { this.code = code; return this; }, json() { return this; } };
      await cancel({ admin: { adminRole, adminId: "test-admin" }, params: { id: String(premiumPurchase._id) } }, res);
      return res.code;
    };
    assert.equal(await cancellation("admin"), 403);
    assert.equal(await cancellation("super_admin"), 200);
    assert.equal(await cancellation("super_admin"), 200);
    assert.equal(cancellations, 1);
    assert.ok([...payment.values()][0].renewalCancelledAt instanceof Date);
    assert.equal([...payment.values()][0].autoRenew, false);
    assert.equal(premium.get("user:" + owner).playPremiumUntil.toISOString(), expiryAfterRenewal.toISOString());
    googleData.subscriptionState = "SUBSCRIPTION_STATE_ON_HOLD";
    assert.equal((await request("restore", owner, {})).value.data[0].active, false);
    assert.equal(premium.get("user:" + owner).playPremiumUntil, null);
    unavailable = true;
    assert.equal((await request("verify", owner, { purchaseToken })).code, 503);
    assert.equal(premium.get("user:" + owner).playPremiumUntil, null);
    unavailable = false;
    const adFree = (await request("catalog", owner, undefined, { scope: "ad-free" })).value.data.items[0];
    assert.equal(adFree.productId, "enjoy_deen_islam_without_ads");
    googleData = receipt("ACTIVE", tomorrow);
    googleData.lineItems[0].productId = adFree.productId;
    googleData.externalAccountIdentifiers = { obfuscatedExternalAccountId: catalog.value.data.accountId };
    const purchase = await request("verify", owner, { purchaseToken: "ad-free-fixture-token" });
    assert.equal(purchase.value.data.active, true);
    assert.deepEqual(premium.get("user:" + owner).playAdFreeUntil, tomorrow);
    assert.equal(premium.get("user:" + owner).playPremiumUntil, null);
    const adFreeRow = [...payment.values()].find(row => row.productId === adFree.productId);
    adFreeRow._id = new ObjectId();
    const revoke = async (refund) => {
      const res = { code: 200, status(code) { this.code = code; return this; }, json() { return this; } };
      await cancel({ admin: { adminRole: "super_admin", adminId: "test-admin" }, params: { id: String(adFreeRow._id) }, path: "/api/admin/billing-history/example/revoke-access", body: { refund } }, res);
      return res.code;
    };
    assert.equal(await revoke(undefined), 400);
    assert.equal(await revoke("prorated"), 200);
    assert.equal(await revoke("prorated"), 200);
    assert.equal(revocations, 1);
    assert.equal(premium.get("user:" + owner).playAdFreeUntil, null);
    assert.equal((await request("verify", owner, { purchaseToken: "ad-free-fixture-token" })).value.data.active, false);

  } finally {
    for (const [i, key] of ["PLAY_BILLING_PLAN_MAP", "PLAY_BILLING_SECRET"].entries()) {
      if (previous[i] === undefined) delete process.env[key]; else process.env[key] = previous[i];
    }
  }
});
