const jwt = require('jsonwebtoken');
const {ObjectId} = require('mongodb');

const sections = {
  team:'admins.manage', dashboard:'dashboard.view', analytics:'dashboard.view',
  'web-insights':'dashboard.view', devices:'devices.view', 'user-countries':'devices.view',
  'premium-plans':'premium_packages.manage', 'ad-history':'ads.view', 'ad-user-daily':'ads.view',
  'reward-analytics':'rewards.view', 'ad-revenue':'revenue.view', billing:'billing.view',
  'billing-history':'billing.view', 'library-books':'books.manage', books:'pdf_books.manage',
  'islamic-lifestyle':'lifestyle.manage', prophets:'prophets.manage', sahaba:'sahaba.manage',
  'islamic-history':'islamic_history.manage', blogs:'blogs.manage', masala:'masala.manage',
  quran:'quran.manage', tafsir:'tafsir.manage', hadith:'hadith.manage', duas:'duas.manage',
  amol:'amol.manage', 'daily-prayer':'daily_prayer.manage', 'about-content':'about.manage',
  'privacy-content':'privacy.manage', 'terms-content':'privacy.manage', 'help-content':'privacy.manage',
  notifications:'notifications.manage', 'home-events':'notifications.manage',
  'daily-featured-content':'notifications.manage', newsletter:'newsletter.manage',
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
  if(root === 'session' || root === 'change-password') return true;
  if(root === 'activity-log' && ((path === '/api/admin/activity-log/mine' && method === 'GET') || (path === '/api/admin/activity-log/sample' && method === 'POST'))) return true;
  if(root === 'content-requests') return method === 'GET' && ['/api/admin/content-requests/mine', '/api/admin/content-requests/history'].includes(path);
  if(root === 'media' || root === 'content-engagement') return permissions.some(p => /\.manage$/.test(p) || p === '*' || p === 'dashboard.view');
  if(root === 'users') return has(/\/premium(?:\/|$)/.test(path) ? 'premium.manage' : method === 'GET' ? 'users.view' : 'users.manage');
  // Shared cover uploads are used by both book editors.
  if(path === '/api/admin/books/cover-upload') return ['books.manage','pdf_books.manage','sahaba.manage','amol.manage'].some(has);
  return Boolean(sections[root] && has(sections[root]));
}
function createAdminAccess(getAdmins, secret, adminKey, getBooks) {
  return async (req,res,next) => {
    if(!req.path.startsWith('/api/admin/')) return next();
    const root = req.path.split('/')[3];
    if(publicActions.has(root)) return next();
    if(adminKey && req.get('x-admin-key') === adminKey) return next();
    try {
      const token = String(req.get('authorization') || '').replace(/^Bearer\s+/i,'');
      const claims = jwt.verify(token,secret);
      if(claims.role !== 'admin') return res.status(403).json({message:'Admin access is required.'});
      const query = claims.adminId && ObjectId.isValid(claims.adminId)
        ? {_id:new ObjectId(claims.adminId)} : {email:String(claims.email || '').toLowerCase()};
      const account = await getAdmins().findOne(query);
      if(!account || account.active !== true) return res.status(401).json({message:'Admin account is inactive or unavailable.'});
      const permissions = account.role === 'super_admin' ? ['*'] : Array.isArray(account.permissions) ? account.permissions : [];
      const current = {...claims, adminRole:account.role, permissions};
      if(!allowed(current,req.path,req.method)) return res.status(403).json({message:'This team account does not have access to this section.'});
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
      if(root === 'session' && req.method === 'GET') return res.json({data:{token:refreshed, permissions, adminRole:account.role}});
      next();
    } catch(error) {
      if(error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') return res.status(401).json({message:'Admin session is invalid or expired.'});
      return res.status(503).json({message:'Unable to verify section access. Please try again.'});
    }
  };
}
module.exports = {createAdminAccess, allowed};
