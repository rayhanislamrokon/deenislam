const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const QRCode = require('qrcode');

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const noChallenge = {loginChallengeId:'', loginCodeHash:'', loginCodeExpiresAt:'', loginCodeAttempts:'', loginMethod:''};
const noSetup = {mfaSetupSecret:'', mfaSetupExpiresAt:'', mfaSetupAttempts:''};
const issuer = 'Deen Islam Admin';

function encryptionKey(secret) {
  return crypto.createHmac('sha256', secret).update('deen-admin-totp-encryption-v1').digest();
}

function seal(seed, secret, accountId) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(secret), iv);
  cipher.setAAD(Buffer.from(String(accountId)));
  const encrypted = Buffer.concat([cipher.update(seed), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

function open(value, secret, accountId) {
  const data = Buffer.from(value, 'base64url');
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(secret), data.subarray(0, 12));
  decipher.setAAD(Buffer.from(String(accountId)));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
}

function base32(seed) {
  let output = '', bits = 0, buffer = 0;
  for (const byte of seed) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += alphabet[(buffer >>> bits) & 31];
    }
  }
  return bits ? output + alphabet[(buffer << (5 - bits)) & 31] : output;
}

function matchingStep(encrypted, code, secret, accountId, timestamp = Date.now()) {
  if (!encrypted || typeof code !== 'string' || !/^\d{6}$/.test(code)) return null;
  const seed = open(encrypted, secret, accountId);
  const current = Math.floor(timestamp / 30_000);
  for (const step of [current, current - 1, current + 1]) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));
    const digest = crypto.createHmac('sha1', seed).update(counter).digest();
    const offset = digest[digest.length - 1] & 15;
    const digits = String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
    if (crypto.timingSafeEqual(Buffer.from(digits), Buffer.from(code))) return step;
  }
  return null;
}

const methods = account => ({ email: account.mfaEmailEnabled !== false, authenticator: Boolean(account.mfaSecret) });
const field = (account, key) => account[key] === undefined ? { $exists: false } : account[key];

async function handleAdminMfa(req, res, admins, account, claims, secret) {
  res.set('Cache-Control', 'no-store');
  const path = req.path.replace(/^\/api\/admin\/security\/?/, '');
  const remainingMs = Number.isFinite(claims.mfaAt)
    ? Math.max(0, claims.mfaAt + 10 * 60_000 - Date.now())
    : 0;
  if (req.method === 'GET' && !path) return res.json({ data: methods(account), remainingMs });
  if (req.method !== 'POST' || !['setup', 'confirm', 'methods'].includes(path))
    return res.status(404).json({ message: 'Security action not found.' });
  if (!remainingMs)
    return res.status(403).json({
      code: 'RECENT_SIGN_IN_REQUIRED',
      message: 'Sign out and sign in again before changing verification settings.',
    });

  const filter = { _id: account._id, active: true, passwordHash: account.passwordHash,
    mfaSecret: field(account, 'mfaSecret'), mfaEmailEnabled: field(account, 'mfaEmailEnabled') };
  if (path === 'confirm') {
    const pending = await admins.findOneAndUpdate({
      ...filter, mfaSetupSecret: { $exists: true },
      mfaSetupExpiresAt: { $gt: new Date() }, mfaSetupAttempts: { $lt: 5 },
    }, { $inc: { mfaSetupAttempts: 1 } }, { returnDocument: 'before' });
    const step = matchingStep(pending?.mfaSetupSecret, req.body?.code, secret, account._id);
    if (step === null) return res.status(400).json({ message: 'Incorrect or expired code. Start setup again if needed.' });
    const result = await admins.updateOne({
      ...filter, mfaSetupSecret: pending.mfaSetupSecret, mfaSetupExpiresAt: { $gt: new Date() },
    }, { $set: { mfaSecret: pending.mfaSetupSecret, mfaLastStep: step }, $unset: { ...noSetup, ...noChallenge } });
    if (!result.matchedCount) return res.status(409).json({ message: 'Security settings changed. Reload and try again.' });
    return res.json({ data: { ...methods(account), authenticator: true } });
  }

  const password = req.body?.password;
  if (typeof password !== 'string' || !await bcrypt.compare(password, account.passwordHash))
    return res.status(401).json({ message: 'Current password is incorrect.' });
  if (path === 'setup') {
    if (account.mfaSecret) return res.status(409).json({ message: 'Authenticator is already enabled.' });
    const seed = crypto.randomBytes(20);
    const key = base32(seed);
    const uri = 'otpauth://totp/' + encodeURIComponent(issuer) + ':' + encodeURIComponent(account.email) + '?issuer=' + encodeURIComponent(issuer) + '&secret=' + key;
    const qr = await QRCode.toDataURL(uri, { width: 240, margin: 2 });
    const result = await admins.updateOne(filter, { $set: {
      mfaSetupSecret: seal(seed, secret, account._id), mfaSetupExpiresAt: new Date(Date.now() + 10 * 60_000), mfaSetupAttempts: 0,
    } });
    if (!result.matchedCount) return res.status(409).json({ message: 'Security settings changed. Reload and try again.' });
    return res.json({ data: { key, qr } });
  }

  const { email, authenticator } = req.body || {};
  if (typeof email !== 'boolean' || typeof authenticator !== 'boolean' || (!email && !authenticator))
    return res.status(400).json({ message: 'Keep at least one verification method enabled.' });
  if (authenticator && !account.mfaSecret)
    return res.status(400).json({ message: 'Set up Authenticator before enabling it.' });
  if (!authenticator && !(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS))
    return res.status(400).json({ message: 'Email delivery must be configured before using email as the only method.' });
  if (!email && claims.mfaMethod !== 'authenticator')
    return res.status(403).json({ message: 'Sign in with Authenticator before disabling email codes.' });
  const result = await admins.updateOne(filter, {
    $set: { mfaEmailEnabled: email },
    $unset: { ...noSetup, ...noChallenge, ...(!authenticator ? {mfaSecret:'', mfaLastStep:''} : {}) },
  });
  if (!result.matchedCount) return res.status(409).json({ message: 'Security settings changed. Reload and try again.' });
  return res.json({ data: { email, authenticator } });
}

module.exports = { handleAdminMfa, matchingStep, methods, noChallenge };
