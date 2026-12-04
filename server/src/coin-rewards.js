const { ObjectId } = require("mongodb");

function positiveInt(name, fallback, max) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1 || value > max) {
    throw new Error(`Invalid ${name}`);
  }
  return value;
}

const BATCH_COOLDOWN_MS = 120_000;
const config = Object.freeze({
  adsRequired: positiveInt("ADMOB_ADS_REQUIRED", 30, 10000),
  coinsPerBatch: positiveInt("ADMOB_COINS_PER_BATCH", 5, 10000),
  progressExpires: false,
  timeZone: process.env.ADMOB_REWARD_TIME_ZONE || "Asia/Dhaka",
});
const dateFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: config.timeZone, dateStyle: "short" });
const rewardMarker = "mobile_coin_v1";
const adUnit = () => (process.env.ADMOB_ANDROID_REWARDED_AD_UNIT_ID || "").trim();
const configured = () => /^ca-app-pub-\d+\/\d+$/.test(adUnit()) && !adUnit().startsWith("ca-app-pub-3940256099942544/");
const day = (date = new Date()) => dateFormat.format(date);
const source = "admob_mobile_coin";

function safeOwner(key) {
  const id = key.startsWith("user:") ? key.slice(5) : "";
  return /^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null;
}

function applyReward(account, rules = config) {
  const progress = (account.coinAdProgress ?? 0) + 1;
  const credited = Math.floor(progress / rules.adsRequired) * rules.coinsPerBatch;
  if (!Number.isSafeInteger((account.coinBalance ?? 0) + credited)) {
    throw new Error("Coin balance exceeds the supported range");
  }
  return { progress: progress % rules.adsRequired, credited };
}

function registerCoinRewards(router, { client, users, accounts, events, authenticatedOwner, accountFor, verifySsv }) {
  async function active(key, session) {
    const id = safeOwner(key);
    return id && users().findOne({ _id: id, accountStatus: { $in: ["active", null] } }, { projection: { _id: 1 }, session });
  }
  const requireAccount = (handler) => async (req, res) => {
    try {
      const key = authenticatedOwner(req);
      if (!(await active(key))) return res.status(401).json({ message: "Sign in to use Rewards." });
      return await handler(res, key);
    } catch {
      return res.status(503).json({ message: "Rewards are temporarily unavailable." });
    }
  };

  router.get("/api/rewards/summary", requireAccount(async (res, ownerKey) => {
    const account = await accountFor(accounts(), ownerKey);
    const completedToday = await events().countDocuments({
      ownerKey, source, status: "verified", rewardDay: day(),
    });
    res.set("Cache-Control", "no-store").json({ data: {
      ...config, enabled: configured(), verificationUserId: account.verificationUserId,
      coinBalance: account.coinBalance ?? 0, completed: account.coinAdProgress ?? 0,
      totalVerified: account.coinAdsVerified ?? 0, completedToday,
      cooldownUntil: account.coinAdCooldownUntil ?? null,
    } });
  }));

  router.get("/api/rewards/history", requireAccount(async (res, ownerKey) => {
    const rows = await events().find({ ownerKey, source }, {
      projection: { _id: 0, transactionId: 1, status: 1, createdAt: 1, coins: 1 },
    }).sort({ createdAt: -1 }).limit(100).toArray();
    res.set("Cache-Control", "no-store").json({ data: rows });
  }));

  router.get("/api/ads/admob/ssv", async (req, res) => {
    if (!configured()) return res.sendStatus(503);
    try {
      const query = await verifySsv(req);
      if (!query) return res.sendStatus(401);
      const unit = query.get("ad_unit");
      const transactionId = query.get("transaction_id") || "";
      const verificationUserId = query.get("user_id") || "";
      const timestamp = Number(query.get("timestamp"));
      const rewardAmount = Number(query.get("reward_amount"));
      const rewardType = query.get("reward_item") || "";
      const now = Date.now();
      if (query.get("custom_data") !== rewardMarker ||
          ![adUnit(), adUnit().split("/")[1]].includes(unit) ||
          !/^[\w-]{1,128}$/.test(transactionId) ||
          !/^[\da-f-]{36}$/i.test(verificationUserId) ||
          !Number.isSafeInteger(rewardAmount) || rewardAmount < 1 || !rewardType.trim() || rewardType.length > 80 ||
          !Number.isSafeInteger(timestamp) || timestamp < now - 7 * 86400000 ||
          timestamp > now + 5 * 60000) return res.sendStatus(400);

      const createdAt = new Date(timestamp);
      const rewardDay = day(createdAt);
      const outcome = await client.withSession(session => session.withTransaction(async () => {
        if (await events().findOne({ transactionId }, { session })) return 200;
        const account = await accounts().findOne({ verificationUserId }, { session });
        if (!account || !(await active(account.ownerKey, session))) return 400;
        const ownerKey = account.ownerKey;
        const cooldown = timestamp < Number(account.coinAdCooldownUntil ?? 0);
        const status = cooldown ? "cooldown" : "verified";
        const reward = status === "verified" ? applyReward(account) : { credited: 0 };
        if (status === "verified") {
          await accounts().updateOne({ _id: account._id }, {
            $set: {
              coinAdProgress: reward.progress,
              ...(reward.credited > 0 ? { coinAdCooldownUntil: new Date(Date.now() + BATCH_COOLDOWN_MS) } : {}),
            },
            $inc: { coinAdsVerified: 1, coinBalance: reward.credited },
          }, { session });
        }
        await events().insertOne({
          ownerKey, transactionId, source, provider: "google_admob", adType: "rewarded",
          adUnitId: unit, rewardDay, createdAt, verifiedAt: new Date(),
          rewardAmount, rewardType, coins: reward.credited, status,
        }, { session });
        return 200;
      }));
      return res.sendStatus(outcome);
    } catch (error) {
      if (error.code === 11000 && await events().findOne({
        transactionId: typeof req.query.transaction_id === "string" ? req.query.transaction_id : null,
      }).catch(() => null)) return res.sendStatus(200);
      console.error("Mobile AdMob reward processing failed", error.code || error.name);
      return res.sendStatus(503);
    }
  });
}

module.exports = { registerCoinRewards, applyReward };
