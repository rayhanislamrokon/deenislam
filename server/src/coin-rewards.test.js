const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const test = require("node:test");
const { applyReward } = require("./coin-rewards");
const { verifySsv } = require("./rewards");

test("29 verified ads earn zero coins, the 30th credits five, and the next starts a new batch", () => {
  const rules = { adsRequired: 30, coinsPerBatch: 5 };
  let account = { coinAdProgress: 0, coinBalance: 0 };
  for (let i = 0; i < 31; i++) {
    const next = applyReward(account, rules);
    assert.equal(next.credited, i === 29 ? 5 : 0);
    account = { coinAdProgress: next.progress, coinBalance: account.coinBalance + next.credited };
  }
  assert.deepEqual(account, { coinAdProgress: 1, coinBalance: 5 });
  assert.deepEqual(applyReward({ coinAdProgress: 30 }, rules), { progress: 1, credited: 5 });
  assert.throws(() => applyReward({ coinAdProgress: 29, coinBalance: Number.MAX_SAFE_INTEGER }, rules));
});

test("SSV verifies the original query bytes and rejects tampering and duplicate parameters", async () => {
  const pair = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const keys = async () => new Map([["123", pair.publicKey]]);
  function request(content) {
    const signature = crypto.sign("sha256", Buffer.from(content), pair.privateKey).toString("base64url");
    return { originalUrl: "/api/ads/admob/ssv?" + content + "&signature=" + signature + "&key_id=123" };
  }
  const signed = request("custom_data=mobile_coin_v1&user_id=abc%2B123");
  assert.equal((await verifySsv(signed, keys)).get("user_id"), "abc+123");
  assert.equal(await verifySsv({ originalUrl: signed.originalUrl.replace("%2B", "%2b") }, keys), null);
  assert.equal(await verifySsv(request("user_id=one&user_id=two"), keys), null);
  assert.equal(await verifySsv({ originalUrl: signed.originalUrl + "&user_id=another" }, keys), null);
});
test("mobile reward endpoints enforce sign-in, ad unit, multiple same-day batches, cooldown and replay protection", async t => {
  const { registerCoinRewards } = require("./coin-rewards");
  const previousUnit = process.env.ADMOB_ANDROID_REWARDED_AD_UNIT_ID;
  process.env.ADMOB_ANDROID_REWARDED_AD_UNIT_ID = "ca-app-pub-1234567890123456/1234567890";
  try {
    const routes = new Map();
    const account = { _id: 1, ownerKey: "user:111111111111111111111111", verificationUserId: crypto.randomUUID() };
    const completed = new Map();
    const accounts = {
      findOne: async query => query.verificationUserId === account.verificationUserId ? account : null,
      updateOne: async (_, update) => {
        Object.assign(account, update.$set);
        for (const [key, value] of Object.entries(update.$inc)) account[key] = (account[key] ?? 0) + value;
      },
    };
    const events = {
      findOne: async ({ transactionId }) => completed.get(transactionId),
      insertOne: async event => completed.set(event.transactionId, event),
      countDocuments: async filter => [...completed.values()].filter(event =>
        Object.entries(filter).every(([key, value]) => event[key] === value)).length,
    };
    registerCoinRewards({ get: (route, handler) => routes.set(route, handler) }, {
      accounts: () => accounts, events: () => events,
      users: () => ({ findOne: async ({ _id }) => String(_id) === account.ownerKey.slice(5) ? { _id } : null }),
      client: { withSession: callback => callback({ withTransaction: run => run() }) },
      accountFor: async () => account,
      authenticatedOwner: req => req.ownerKey ?? "",
      verifySsv: async req => req.fixture ?? null,
    });
    async function call(route, req = {}) {
      const res = {
        code: 200,
        status(code) { this.code = code; return this; },
        sendStatus(code) { return this.status(code); },
        json(body) { this.body = body; return this; },
        set() { return this; },
      };
      await routes.get(route)(req, res);
      return res;
    }
    const callback = "/api/ads/admob/ssv";
    const summary = "/api/rewards/summary";
    const rules = (await call(summary, { ownerKey: account.ownerKey })).body.data;
    assert.equal((await call(summary)).code, 401);
    assert.equal((await call(callback)).code, 401);
    function complete(id, offset = 0, overrides = {}) {
      return call(callback, { fixture: new URLSearchParams({
        ad_unit: "1234567890", custom_data: "mobile_coin_v1", user_id: account.verificationUserId,
        reward_amount: "1", reward_item: "progress", transaction_id: id, timestamp: String(Date.now() - offset * 86400000), ...overrides,
      }) });
    }
    assert.equal((await complete("wrong_unit", 0, { ad_unit: "000" })).code, 400);
    assert.equal((await complete("missing_account", 0, { user_id: crypto.randomUUID() })).code, 400);
    const clock = t.mock.method(Date, "now", () => Date.parse("2026-11-28T06:00:00Z"));
    const start = Date.now();
    for (let i = 0; i < rules.adsRequired; i++) {
      assert.equal((await complete("first_batch_" + i)).code, 200);
    }
    assert.equal((await complete("first_batch_0")).code, 200);
    assert.equal(account.coinAdsVerified, rules.adsRequired);
    assert.equal(account.coinBalance, rules.coinsPerBatch);
    const cooldownUntil = Number(account.coinAdCooldownUntil);
    assert.equal(cooldownUntil - start, 120_000);

    clock.mock.mockImplementation(() => cooldownUntil - 1);
    assert.equal((await complete("too_soon")).code, 200);
    assert.equal(completed.get("too_soon").status, "cooldown");
    assert.equal(account.coinAdProgress, 0);

    clock.mock.mockImplementation(() => cooldownUntil);
    for (let i = 0; i < rules.adsRequired; i++) {
      assert.equal((await complete("second_batch_" + i)).code, 200);
    }
    assert.equal(account.coinAdsVerified, rules.adsRequired * 2);
    assert.equal(account.coinBalance, rules.coinsPerBatch * 2);

    clock.mock.mockImplementation(() => cooldownUntil + 120_000);
    assert.equal((await complete("third_batch")).code, 200);
    assert.equal(completed.get("third_batch").status, "verified");
    assert.equal(account.coinAdProgress, 1);

    clock.mock.mockImplementation(() => start + 86_400_000);
    const nextDay = (await call(summary, { ownerKey: account.ownerKey })).body.data;
    assert.equal(nextDay.coinBalance, rules.coinsPerBatch * 2);
    assert.equal(nextDay.completed, 1);
  } finally {
    if (previousUnit === undefined) delete process.env.ADMOB_ANDROID_REWARDED_AD_UNIT_ID;
    else process.env.ADMOB_ANDROID_REWARDED_AD_UNIT_ID = previousUnit;
  }
});