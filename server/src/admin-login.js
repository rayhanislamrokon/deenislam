const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

function registerAdminLogin(router, getAdmins, auth, roles, defaults, sendMail) {
  const hash = code => crypto.createHmac('sha256', auth.jwtSecret).update(code).digest('hex');
  router.post('/api/admin/login', async (req, res) => {
    try {
      if (!auth.jwtSecret || !(auth.smtpHost && auth.smtpUser && auth.smtpPass) && !sendMail)
        return res.status(503).json({message:'Admin verification email is not configured. Contact the server administrator.'});
      const email = String(req.body.email || '').trim().toLowerCase();
      const account = await getAdmins().findOne({email, active:true});
      if (!account || !await bcrypt.compare(String(req.body.password || ''), account.passwordHash))
        return res.status(401).json({message:'Incorrect email or password.'});
      const now = new Date(), challengeId = crypto.randomBytes(32).toString('hex');
      const code = String(crypto.randomInt(100000, 1000000));
      const reserved = await getAdmins().updateOne({_id:account._id, $or:[{loginCodeSentAt:{$exists:false}},{loginCodeSentAt:{$lte:new Date(+now-60000)}}]}, {$set:{loginChallengeId:challengeId,loginCodeHash:hash(code),loginCodeExpiresAt:new Date(+now+300000),loginCodeSentAt:now,loginCodeAttempts:0}});
      if (!reserved.modifiedCount) return res.status(429).json({message:'Please wait 60 seconds before requesting another login code.'});
      try {
        const mail = {from:auth.mailFrom || auth.smtpUser,to:email,subject:'DeenIslam Admin login verification',text:`Your DeenIslam Admin login code is ${code}. It expires in 5 minutes. Do not share this code. If you did not request this login, change your password.`};
        if (sendMail) await sendMail(mail);
        else await nodemailer.createTransport({host:auth.smtpHost,port:Number(auth.smtpPort||587),secure:String(auth.smtpSecure)==='true',auth:{user:auth.smtpUser,pass:auth.smtpPass},connectionTimeout:10000,socketTimeout:15000}).sendMail(mail);
      } catch {
        await getAdmins().updateOne({_id:account._id,loginChallengeId:challengeId},{$unset:{loginChallengeId:'',loginCodeHash:'',loginCodeExpiresAt:'',loginCodeSentAt:'',loginCodeAttempts:''}});
        return res.status(503).json({message:'Unable to send the login code. Please try again.'});
      }
      res.json({data:{challengeId,email,expiresIn:300},message:'A 6-digit verification code has been sent to your email.'});
    } catch { res.status(500).json({message:'Unable to start admin login.'}); }
  });
  router.post('/api/admin/verify-login-code', async (req,res) => {
    try {
      const challengeId=String(req.body.challengeId||''), code=String(req.body.code||'').trim();
      if (!/^[a-f0-9]{64}$/.test(challengeId) || !/^\d{6}$/.test(code)) return res.status(400).json({message:'Enter the complete 6-digit login code.'});
      const query={active:true,loginChallengeId:challengeId,loginCodeExpiresAt:{$gt:new Date()},loginCodeAttempts:{$lt:5}};
      // Reserve an attempt atomically before comparing, including concurrent requests.
      const account=await getAdmins().findOneAndUpdate(query,{$inc:{loginCodeAttempts:1}},{returnDocument:'before',includeResultMetadata:false});
      if (!account || account.loginCodeHash!==hash(code)) return res.status(400).json({message:'Login code is invalid or expired. Request a new code if needed.'});
      const consumed=await getAdmins().updateOne({_id:account._id,active:true,loginChallengeId:challengeId,loginCodeHash:account.loginCodeHash,loginCodeExpiresAt:{$gt:new Date()}},{$set:{lastLoginAt:new Date()},$unset:{loginChallengeId:'',loginCodeHash:'',loginCodeExpiresAt:'',loginCodeAttempts:''}});
      if (!consumed.modifiedCount) return res.status(400).json({message:'This login code has already been used or expired.'});
      const adminRole=roles.includes(account.role)?account.role:'admin',permissions=Array.isArray(account.permissions)?account.permissions:defaults[adminRole];
      const token=jwt.sign({role:'admin',adminRole,permissions,email:account.email,adminId:account._id.toString()},auth.jwtSecret,{expiresIn:'8h'});
      req.admin={email:account.email,adminRole};
      res.json({data:{token,email:account.email,adminRole,permissions,expiresIn:'8h'}});
    } catch {res.status(500).json({message:'Unable to verify the login code.'});}
  });
}
module.exports={registerAdminLogin};
