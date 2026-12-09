const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const {matchingStep, methods, noChallenge} = require('./admin-mfa');

function adminLoginEmail(code) {
  return {
    subject: 'Your DeenIslam Admin sign-in code',
    text: [
      'DeenIslam Admin sign-in verification',
      `Your sign-in code is ${code}. It expires in 5 minutes.`,
      'Do not share this code. If you did not request this sign-in, change your password.',
    ].join("\n\n"),
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>DeenIslam Admin verification</title></head>
<body style="margin:0;padding:0;background-color:#eef4ef;font-family:Arial,Helvetica,sans-serif;color:#182b24;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#eef4ef;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background-color:#ffffff;border:1px solid #dce8df;border-radius:18px;">
<tr><td align="center" bgcolor="#064735" style="padding:25px 20px;background-color:#064735;border-radius:17px 17px 0 0;">
<div style="color:#f3d88f;font-size:12px;line-height:18px;font-weight:bold;letter-spacing:2px;">ADMIN PORTAL</div>
<div style="margin-top:5px;color:#ffffff;font-size:27px;line-height:34px;font-weight:bold;">DeenIslam</div>
</td></tr>
<tr><td style="padding:28px 22px 24px;">
<h1 style="margin:0 0 10px;color:#12392b;font-size:23px;line-height:30px;">Verify your sign-in</h1>
<p style="margin:0 0 20px;color:#41574c;font-size:15px;line-height:23px;">Enter this code in the DeenIslam Admin Portal to finish signing in.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#edf8f2;border:1px solid #b9e5d0;border-radius:12px;">
<tr><td align="center" style="padding:16px 8px 5px;color:#16533c;font-size:12px;line-height:18px;font-weight:bold;letter-spacing:1px;">SIGN-IN CODE</td></tr>
<tr><td align="center" dir="ltr" style="padding:0 8px 7px;color:#064735;font-family:Consolas,Courier New,monospace;font-size:32px;line-height:44px;font-weight:bold;letter-spacing:5px;">${code}</td></tr>
<tr><td align="center" style="padding:0 8px 15px;color:#28664e;font-size:13px;line-height:20px;">Expires in <strong>5 minutes</strong></td></tr>
</table>
<p style="margin:20px 0 8px;color:#193d2e;font-size:14px;line-height:21px;"><strong>Keep this code private.</strong></p>
<p style="margin:0;color:#41574c;font-size:14px;line-height:21px;">If you did not request this sign-in, change your admin password.</p>
</td></tr>
<tr><td align="center" style="padding:15px 16px;border-top:1px solid #e4eee7;color:#52685d;font-size:12px;line-height:18px;">DeenIslam Admin &middot; Automated sign-in verification</td></tr>
</table>
</td></tr>
</table>
</body></html>`,
  };
}

function registerAdminLogin(router, getAdmins, auth, roles, defaults, sendMail) {
  const hash = code => crypto.createHmac('sha256', auth.jwtSecret).update(code).digest('hex');
  router.post('/api/admin/login', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (!auth.jwtSecret) return res.status(503).json({message:'Admin verification is not configured.'});
      const email = String(req.body.email || '').trim().toLowerCase();
      const account = await getAdmins().findOne({email, active:true});
      if (!account || !await bcrypt.compare(String(req.body.password || ''), account.passwordHash))
        return res.status(401).json({message:'Incorrect email or password.'});
      const available = methods(account);
      const requested = req.body.method;
      const method = !requested || requested === 'auto' ? (available.authenticator ? 'authenticator' : 'email') : requested;
      if ((method !== 'email' && method !== 'authenticator') || !available[method])
        return res.status(400).json({message:'That verification method is disabled. Choose an enabled method.'});
      if (method === 'email' && !(auth.smtpHost && auth.smtpUser && auth.smtpPass) && !sendMail)
        return res.status(503).json({message:'Admin verification email is not configured. Contact the server administrator.'});
      const now = new Date(), challengeId = crypto.randomBytes(32).toString('hex');
      const code = String(crypto.randomInt(100000, 1000000));
      const reserved = await getAdmins().updateOne({
        _id:account._id, active:true, passwordHash:account.passwordHash,
        mfaSecret:account.mfaSecret ?? {$exists:false},
        mfaEmailEnabled:account.mfaEmailEnabled ?? {$exists:false},
        $or:[{loginCodeSentAt:{$exists:false}},{loginCodeSentAt:{$lte:new Date(+now-60000)}}],
      }, {$set:{loginChallengeId:challengeId,loginMethod:method,loginCodeHash:method === 'email' ? hash(code) : '',loginCodeExpiresAt:new Date(+now+300000),loginCodeSentAt:now,loginCodeAttempts:0}});
      if (!reserved.modifiedCount) return res.status(429).json({message:'Please wait 60 seconds before requesting another login code.'});
      if (method === 'authenticator')
        return res.json({data:{challengeId,email,method,expiresIn:300},message:'Enter the current code from your authenticator app.'});
      try {
        const mail = {from:auth.mailFrom || auth.smtpUser, to:email, ...adminLoginEmail(code)};
        if (sendMail) await sendMail(mail);
        else await nodemailer.createTransport({host:auth.smtpHost,port:Number(auth.smtpPort||587),secure:String(auth.smtpSecure)==='true',auth:{user:auth.smtpUser,pass:auth.smtpPass},connectionTimeout:10000,socketTimeout:15000}).sendMail(mail);
      } catch {
        await getAdmins().updateOne({_id:account._id,loginChallengeId:challengeId},{$unset:{...noChallenge,loginCodeSentAt:''}});
        return res.status(503).json({message:'Unable to send the login code. Please try again.'});
      }
      res.json({data:{challengeId,email,method,expiresIn:300},message:'A 6-digit verification code has been sent to your email.'});
    } catch { res.status(500).json({message:'Unable to start admin login.'}); }
  });
  router.post('/api/admin/verify-login-code', async (req,res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const challengeId=String(req.body.challengeId||''), code=String(req.body.code||'').trim();
      if (!/^[a-f0-9]{64}$/.test(challengeId) || !/^\d{6}$/.test(code)) return res.status(400).json({message:'Enter the complete 6-digit login code.'});
      const query={active:true,loginChallengeId:challengeId,loginCodeExpiresAt:{$gt:new Date()},loginCodeAttempts:{$lt:5}};
      // Reserve an attempt atomically before comparing, including concurrent requests.
      const account=await getAdmins().findOneAndUpdate(query,{$inc:{loginCodeAttempts:1}},{returnDocument:'before',includeResultMetadata:false});
      const method = account?.loginMethod === 'authenticator' ? 'authenticator' : 'email';
      const step = account && method === 'authenticator' ? matchingStep(account.mfaSecret, code, auth.jwtSecret, account._id) : null;
      const valid = account && (method === 'authenticator' ? step !== null : methods(account).email && account.loginCodeHash === hash(code));
      if (!valid) return res.status(400).json({message:'Login code is invalid or expired. Request a new code if needed.'});
      const consumed=await getAdmins().updateOne({
        _id:account._id,active:true,loginChallengeId:challengeId,loginCodeHash:account.loginCodeHash,loginCodeExpiresAt:{$gt:new Date()},
        ...(step !== null ? {mfaSecret:account.mfaSecret,$or:[{mfaLastStep:{$exists:false}},{mfaLastStep:{$lt:step}}]} : {}),
      },{$set:{lastLoginAt:new Date(),...(step !== null ? {mfaLastStep:step} : {})},$unset:noChallenge});
      if (!consumed.modifiedCount) return res.status(400).json({message:'This login code has already been used or expired.'});
      const adminRole=roles.includes(account.role)?account.role:'admin',permissions=Array.isArray(account.permissions)?account.permissions:defaults[adminRole];
      const token=jwt.sign({role:'admin',adminRole,permissions,email:account.email,adminId:account._id.toString(),mfaMethod:method,mfaAt:Date.now()},auth.jwtSecret,{expiresIn:'8h'});
      req.admin={email:account.email,adminRole};
      res.json({data:{token,email:account.email,adminRole,permissions,expiresIn:'8h'}});
    } catch {res.status(500).json({message:'Unable to verify the login code.'});}
  });
}
module.exports={registerAdminLogin};
