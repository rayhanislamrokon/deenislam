const jwt = require('jsonwebtoken');
const {createHash} = require('node:crypto');
const {ObjectId} = require('mongodb');
const {createBookCoverUpload, adminProfileImageUrl, deleteBookCover, promoteDraftMedia} = require('./s3-books');
const {publicTeamProfile, defaultFounder} = require('./team-management');
const {handleAdminMfa} = require('./admin-mfa');

function adminProfile(account, fallbackEmail) {
  return {
    name: account.name || '',
    email: account.email || fallbackEmail || '',
    role: account.role,
    title: account.profileTitle || '',
    description: account.profileDescription || '',
    avatarUrl: account.profileImageUrl || '',
    joinedAt: account.createdAt || null,
  };
}

async function updateOwnProfile(admins, account, body, fallbackEmail, res) {
  const {name, title, description, imageKey, imageReceipt} = body || {};
  if (description !== undefined && (typeof description !== 'string' || description.trim().length > 500))
    return res.status(400).json({message:'Keep the description within 500 characters.'});
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 ||
      typeof title !== 'string' || title.trim().length > 100) {
    return res.status(400).json({message:'Enter a full name and keep the name and role title within 100 characters.'});
  }
  const update = {name:name.trim(), profileTitle:title.trim(), updatedAt:new Date()};
  if (description !== undefined) update.profileDescription = description.trim();
  if (imageKey !== undefined) {
    const avatarUrl = imageKey === '' ? '' : adminProfileImageUrl(String(account._id), imageKey, imageReceipt);
    if (imageKey !== '' && !avatarUrl) return res.status(400).json({message:'Upload a valid profile image before saving.'});
    update.profileImageKey = imageKey;
    update.profileImageUrl = avatarUrl;
  }
  const media = await promoteDraftMedia(update);
  const image = imageKey ?? account.profileImageKey ?? '';
  const teamRequest = {
    id: new ObjectId(), name: update.name, title: update.profileTitle,
    description: update.profileDescription ?? account.profileDescription,
    imageKey: image, submittedAt: update.updatedAt,
  };
  let previous;
  try {
    previous = await admins.findOneAndUpdate(
      {_id:account._id, active:true, updatedAt: account.updatedAt === undefined ? {$exists:false} : account.updatedAt},
      {$set:{...update, teamRequest}}, {returnDocument:'before'},
    );
  } catch (error) {
    await media.rollback();
    throw error;
  }
  if (!previous) {
    await media.rollback();
    return res.status(409).json({message:'Your profile changed during save. Reopen My Profile and try again.'});
  }
  await media.commit().catch((error) => console.error('Profile media finalization failed:', error?.name));
  if (imageKey !== undefined && previous.profileImageKey && previous.profileImageKey !== imageKey &&
      previous.publishedTeamProfile?.imageKey !== previous.profileImageKey) {
    try {
      await deleteBookCover(previous.profileImageKey, true);
    } catch (error) {
      console.error('Profile image cleanup failed:', error?.name);
    }
  }
  return res.json({data:adminProfile({...previous, ...update}, fallbackEmail), teamReviewQueued:true});
}

function createPublicTeamHandler(getAdmins, founderEmail, getMembers) {
  const founder = String(founderEmail || '').trim().toLowerCase();
  const memberKey = (kind, id) => createHash('sha256').update(kind + ':' + String(id)).digest('hex');
  return async (_req, res) => {
    try {
      const [accounts, members, founderAccount] = await Promise.all([
        getAdmins().find({active:true, "publishedTeamProfile.name":{$type:"string"}},
          {projection:{email:1,publishedTeamProfile:1}}).toArray(),
        getMembers().find({}).toArray(),
        getAdmins().findOne({email:founder}, {projection:{teamProfileRemoved:1}}),
      ]);
      const data = [
        ...accounts.map(({_id, email, publishedTeamProfile}) => ({
          ...publicTeamProfile(publishedTeamProfile, email?.toLowerCase() === founder),
          id: memberKey('profile', _id),
        })),
        ...members.map((member) => ({...publicTeamProfile(member), id: memberKey('manual', member._id)})),
      ].sort((a,b) => Number(b.featured)-Number(a.featured) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
      if (!founderAccount?.teamProfileRemoved && !data.some((profile) => profile.featured)) {
        data.unshift(publicTeamProfile(defaultFounder, true));
      }
      res.set('Cache-Control', 'no-store').json({data, showDefaultFounder:!founderAccount?.teamProfileRemoved});
    } catch {
      res.status(503).json({message:'Team profiles are temporarily unavailable.'});
    }
  };
}

const sections = {
  team:'admins.manage', dashboard:'dashboard.view', analytics:'dashboard.view',
  'web-insights':'dashboard.view', devices:'devices.view', 'user-countries':'devices.view',
  'premium-plans':'premium_packages.manage', 'ad-history':'ads.view', 'ad-user-daily':'ads.view',
  'reward-analytics':'rewards.view', 'ad-revenue':'revenue.view', billing:'billing.view',
  'billing-history':'billing.view', 'library-books':'books.manage', books:'pdf_books.manage',
  'islamic-lifestyle':'lifestyle.manage', prophets:'prophets.manage', sahaba:'sahaba.manage',
  'islamic-history':'islamic_history.manage', blogs:'blogs.manage', masala:'masala.manage',
  'islamic-questions':'islamic_questions.manage',
  quran:'quran.manage', tafsir:'tafsir.manage', hadith:'hadith.manage', duas:'duas.manage',
  amol:'amol.manage', 'daily-prayer':'daily_prayer.manage', 'about-content':'about.manage',
  'privacy-content':'privacy.manage', 'terms-content':'privacy.manage', 'help-content':'privacy.manage',
  notifications:'notifications.manage', 'home-events':'notifications.manage',
  'daily-featured-content':'notifications.manage', newsletter:'newsletter.manage',
  'volunteer-applications':'volunteers.manage',
  'activity-log':'audit.view', 'deletion-requests':'deletions.review',
  'user-deletion-requests':'deletions.review', 'app-config':'settings.manage',
};
const publicActions = new Set(['login','verify-login-code','forgot-password','verify-reset-code','reset-password']);
function allowed(user, path, method) {
  if(user.adminRole === 'super_admin') return true;
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];
  const has = p => permissions.includes('*') || permissions.includes(p);
  const root = path.split('/')[3];
  if(root === 'library-books' && method === 'GET' && ['sahaba.manage','amol.manage','pdf_books.manage'].some(has)) return true;
  if(root === 'library-books' && ['POST','PUT','PATCH'].includes(method) && ['sahaba.manage','amol.manage','pdf_books.manage'].some(has)) return true;
  if(root === 'session' || root === 'change-password' || root === 'security') return true;
  if(path === '/api/admin/profile') return method === 'PATCH';
  if(path === '/api/admin/profile/image-upload') return method === 'POST';
  if(root === 'activity-log' && ((path === '/api/admin/activity-log/mine' && method === 'GET') || (path === '/api/admin/activity-log/sample' && method === 'POST'))) return true;
  if(root === 'content-requests') return method === 'GET' && ['/api/admin/content-requests/mine', '/api/admin/content-requests/history'].includes(path);
  if(root === 'media' || root === 'content-engagement') return permissions.some(p => /\.manage$/.test(p) || p === '*' || p === 'dashboard.view');
  if(root === 'users') return has(/\/premium(?:\/|$)/.test(path) ? 'premium.manage' : method === 'GET' ? 'users.view' : 'users.manage');
  if(path === '/api/admin/books/cover-upload' && method === 'POST') {
    return ['books.manage','pdf_books.manage','sahaba.manage','amol.manage',
      'hadith.manage','tafsir.manage','lifestyle.manage','prophets.manage',
      'islamic_history.manage','duas.manage','blogs.manage','daily_prayer.manage',
      'notifications.manage'].some(has);
  }
  return Boolean(sections[root] && has(sections[root]));
}
function createAdminAccess(getAdmins, secret, adminKey, getBooks) {
  return async (req,res,next) => {
    if(!req.path.startsWith('/api/admin/')) return next();
    const root = req.path.split('/')[3];
    if(publicActions.has(root)) return next();
    if(root !== 'homepage-popup' && adminKey && req.get('x-admin-key') === adminKey) return next();
    try {
      const token = String(req.get('authorization') || '').replace(/^Bearer\s+/i,'');
      const claims = jwt.verify(token,secret);
      if(claims.role !== 'admin') return res.status(403).json({message:'Admin access is required.'});
      const query = claims.adminId && ObjectId.isValid(claims.adminId)
        ? {_id:new ObjectId(claims.adminId)} : {email:String(claims.email || '').toLowerCase()};
      const account = await getAdmins().findOne(query);
      if(!account || account.active !== true) return res.status(401).json({message:'Admin account is inactive or unavailable.'});
      const permissions = account.role === 'super_admin' ? ['*'] : Array.isArray(account.permissions) ? account.permissions : [];
      const current = {...claims, adminId:String(account._id), adminRole:account.role, permissions};
      if(!allowed(current,req.path,req.method)) return res.status(403).json({message:'This team account does not have access to this section.'});
      if(root === 'security') return await handleAdminMfa(req, res, getAdmins(), account, current, secret);
      if(req.path === '/api/admin/profile/image-upload' && req.method === 'POST') {
        const profileOwner = String(account._id);
        if (!/^[a-f0-9]{24}$/.test(profileOwner)) return res.status(400).json({message:'This account cannot upload a profile image.'});
        try {
          const data = await createBookCoverUpload({
            fileName:String(req.body?.fileName || '').slice(0,180),
            contentType:req.body?.contentType,
            profileOwner,
          });
          return res.json({data});
        } catch (error) {
          return res.status(400).json({message:error.message || 'Unable to prepare profile image upload.'});
        }
      }
      if(req.path === '/api/admin/profile' && req.method === 'PATCH') {
        return await updateOwnProfile(getAdmins(), account, req.body, current.email, res);
      }
      if(root === 'library-books' && ['POST','PUT','PATCH'].includes(req.method) && account.role !== 'super_admin' && !permissions.includes('*') && !permissions.includes('books.manage')) {
        const manages = category => (permissions.includes('sahaba.manage') && ['Sahaba','Male Sahaba','Female Sahabiyat'].includes(category)) || (permissions.includes('amol.manage') && category === 'Amol') || (permissions.includes('pdf_books.manage') && category === 'PDF Books');
        if(!manages(req.body?.category)) return res.status(403).json({message:'You can submit content only for your assigned categories.'});
        if(req.method !== 'POST') {
          const slug = decodeURIComponent(req.path.split('/').pop());
          if(!/^pending-[a-f0-9]{24}$/.test(slug)) {
            const existing = getBooks && await getBooks().findOne({slug});
            if(!existing || !manages(existing.category)) return res.status(403).json({message:'This content belongs to another category.'});
          }
        }
        req.scopedLibraryWrite = true;
      }
      // All existing section routers must receive the current database permissions,
      // including approval/draft middleware, rather than stale login claims.
      const refreshed = jwt.sign(current,secret);
      req.headers.authorization = 'Bearer ' + refreshed;
      req.admin = current;
      if(root === 'library-books' && req.method === 'GET' && ['sahaba.manage','amol.manage'].some(p=>permissions.includes(p)) && !permissions.includes('*') && !permissions.includes('books.manage') && !permissions.includes('pdf_books.manage')) {
        const sahaba = item => (permissions.includes('sahaba.manage') && ['Sahaba','Male Sahaba','Female Sahabiyat'].includes(item?.category)) || (permissions.includes('amol.manage') && item?.category === 'Amol');
        const json = res.json.bind(res);
        res.json = body => {
          if(res.statusCode >= 400 || !body?.data) return json(body);
          if(Array.isArray(body.data)) return json({...body,data:body.data.filter(sahaba)});
          if(!sahaba(body.data)) return res.status(403).json({message:'This account can read only its assigned content categories.'});
          return json(body);
        };
      }
      if(root === 'session' && req.method === 'GET') return res.json({data:{
        token:refreshed, permissions, adminRole:account.role,
        profile:adminProfile(account, current.email),
      }});
      next();
    } catch(error) {
      if(error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') return res.status(401).json({message:'Admin session is invalid or expired.'});
      return res.status(503).json({message:'Unable to verify section access. Please try again.'});
    }
  };
}
module.exports = {createAdminAccess, createPublicTeamHandler, allowed};
