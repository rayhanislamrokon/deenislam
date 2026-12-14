const { auditCutoff, isContentWritePath } = require("./admin-audit");
const express = require('express');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { createDraftReadMiddleware, savePending, draftData, owner } = require('./content-drafts');
// Default to approval for every admin data mutation, including future sections.
// Authentication, review decisions and upload/extraction preparation do not publish data.
const OPERATIONAL = new Set(['login','verify-login-code','forgot-password','verify-reset-code','reset-password','change-password','activity-log','content-requests','deletion-requests','user-deletion-requests']);
const CONTENT = { has: root => !!root && !OPERATIONAL.has(root) };
function requiresApproval(method, path) {
  const clean = String(path).split('?')[0];
  return clean.startsWith('/api/admin/') && CONTENT.has(clean.split('/')[3]) &&
    ['POST','PUT','PATCH'].includes(method) &&
    !/\/(?:cover-upload|icon-upload|image-upload|extract-pdf|commentary-match)$/.test(clean) &&
    !/^\/api\/admin\/(?:supporting-foundations|homepage-popup)\/logo-upload$/.test(clean) &&
    !/^\/api\/admin\/media(?:\/|$)/.test(clean);
}
function requestTitle(payload) {
  const title = payload?.title || payload?.name || payload?.label;
  return typeof title === 'string' ? title.trim().slice(0, 180) : '';
}
function closeRequest(status, item) {
  const now = new Date();
  return { $set: { status, contentTitle: requestTitle(item.payload), reviewedAt: now, updatedAt: now },
    $unset: { payload: '', lastError: '', openEditKey: '' } };
}
function createContentApprovalRouter(getRequests, secret, port, getAuditLogs) {
  const router = express.Router();
  const actor = req => { try { const user = req.admin || jwt.verify(String(req.get('authorization') || '').replace(/^Bearer\s+/i,''), secret); return user.role === 'admin' && (user.email || user.sub) ? user : null; } catch { return null; } };
  const superOnly = (req,res,next) => { if (actor(req)?.adminRole !== 'super_admin') return res.status(403).json({message:'Only Super Admin can review content changes.'}); next(); };
  router.get('/api/admin/content-requests/mine', async (req,res,next) => {
    const user=actor(req);if(!user)return res.status(401).json({message:'Sign in to view your pending work.'});
    try { const rows=await getRequests().find({requestedBy:owner(user),status:{$in:['pending','processing']}}).sort({updatedAt:-1,createdAt:-1}).toArray();res.json({data:rows.map(item=>({...item,id:String(item._id),draft:draftData(item)}))}); }catch(e){next(e);}
  });
  router.get('/api/admin/content-requests/history', async (req, res, next) => {
    const user = actor(req);
    if (!user) return res.status(401).json({ message: 'Sign in to view your request history.' });
    try {
      const cutoff = auditCutoff(req.query.days);
      const rows = await getRequests().find({
        requestedBy: owner(user),
        createdAt: { $gte: cutoff },
      }, { projection: {
        action: 1, resourceType: 1, path: 1, status: 1, revision: 1, createdAt: 1, updatedAt: 1,
        reviewedAt: 1, contentTitle: 1, 'payload.title': 1, 'payload.name': 1, 'payload.label': 1,
      } }).sort({ createdAt: -1 }).toArray();
      const data = rows.map(({ _id, payload, ...row }) => ({
        ...row, id: String(_id), contentTitle: row.contentTitle || requestTitle(payload),
      }));
      if (getAuditLogs && user.email) {
        const priorSubmissions = await getAuditLogs().find({
          email: user.email, statusCode: { $in: [200, 201, 202, 204] }, createdAt: { $gte: cutoff },
          action: { $in: ['create', 'update'] },
        }, { projection: { method: 1, path: 1, contentLabel: 1, createdAt: 1, statusCode: 1 } })
          .sort({ createdAt: -1 }).toArray();
        for (const log of priorSubmissions) {
          if (!requiresApproval(log.method, log.path) || (log.statusCode !== 202 && !isContentWritePath(log.path))) continue;
          const action = log.method === 'POST' ? 'add' : 'edit';
          const represented = rows.some(row => row.path === log.path && row.action === action &&
            [row.createdAt, row.updatedAt].some(date => date && Math.abs(new Date(date) - new Date(log.createdAt)) < 5000));
          if (represented) continue;
          data.push({
            id: 'audit-' + String(log._id), action, path: log.path,
            resourceType: log.path.split('/')[3]?.split('?')[0],
            contentTitle: log.contentLabel || '', status: log.statusCode === 202 ? 'review result unavailable' : 'saved', createdAt: log.createdAt,
          });
        }
      }
      data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      res.set('Cache-Control', 'no-store').json({ data });
    } catch (error) {
      next(error);
    }
  });
  router.use(createDraftReadMiddleware(getRequests,actor,CONTENT));
  router.get('/api/admin/content-requests/count', superOnly, async (_req, res, next) => {
    try {
      const count = await getRequests().countDocuments({ status: { $in: ['pending', 'processing'] } });
      res.set('Cache-Control', 'no-store').json({ count });
    } catch (error) {
      next(error);
    }
  });
  router.get('/api/admin/content-requests', superOnly, async (req,res,next) => {
    try {
      const store = getRequests();
      const summary = req.query.summary === '1';
      const pending = store.find({status:{$in:['pending','processing']}}, summary ? {
        projection: { action:1, path:1, resourceType:1, requestedBy:1, status:1, revision:1,
          createdAt:1, updatedAt:1, lastError:1, 'payload.title':1, 'payload.name':1,
          'payload.label':1, 'payload.published':1 },
      } : {});
      const [pendingRows, reviewed] = await Promise.all([
        (summary ? pending.sort({createdAt:-1}) : pending.sort({createdAt:-1}).limit(300)).toArray(),
        store.find({status:{$in:['approved','rejected']}, reviewedAt:{$gte:auditCutoff(30)}}, {
          projection: { action:1, resourceType:1, path:1, contentTitle:1, requestedBy:1, status:1, reviewedAt:1 },
        }).sort({reviewedAt:-1}).toArray(),
      ]);
      res.set('Cache-Control', 'no-store').json({
        data: pendingRows.map(({_id,...row}) => ({...row,id:String(_id)})),
        reviewed: reviewed.map(({_id,payload,...row}) => ({...row,id:String(_id)})),
      });
    } catch(e) { next(e); }
  });
  router.get('/api/admin/content-requests/:id', superOnly, async (req, res, next) => {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({message:'Invalid request ID.'});
    try {
      const item = await getRequests().findOne({
        _id: new ObjectId(req.params.id), status: {$in: ['pending', 'processing']},
      });
      if (!item) return res.status(404).json({message:'This request is no longer pending.'});
      const {_id, ...row} = item;
      res.set('Cache-Control', 'no-store').json({data:{...row,id:String(_id)}});
    } catch (error) { next(error); }
  });
  router.patch('/api/admin/content-requests/:id', superOnly, async (req,res,next) => {
    let id;
    try {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({message:'Invalid request ID.'});
      id = new ObjectId(req.params.id);
      if (!['approve','reject'].includes(req.body.decision)) return res.status(400).json({message:'Choose approve or reject.'});
      const revisionFilter=req.body.revision == null ? {} : Number(req.body.revision)===1 ? { $or:[{revision:1},{revision:{$exists:false}}] } : {revision:Number(req.body.revision)};
      if (req.body.decision === 'reject') {
        const filter = { _id: id, status: 'pending', ...revisionFilter };
        const item = await getRequests().findOne(filter);
        if (!item) return res.status(409).json({message:'Request is no longer pending.'});
        const result = await getRequests().updateOne({ ...filter, revision: item.revision ?? { $exists: false } }, closeRequest('rejected', item));
        return res.status(result.matchedCount ? 200 : 409).json({message:result.matchedCount ? 'Pending change rejected. Live content is unchanged.' : 'Request is no longer pending.'});
      }
      const item = await getRequests().findOneAndUpdate({_id:id,status:'pending',...revisionFilter},{$set:{status:'processing'}},{returnDocument:'after'});
      if (!item) return res.status(409).json({message:'This draft changed or is no longer pending. Refresh and review its latest revision.'});
      const root = item.path.split('?')[0].split('/')[3];
      if (!requiresApproval(item.method,item.path)) throw Error('Invalid stored operation.');
      const response = await fetch(`http://127.0.0.1:${port}${item.path}`, {
        method:item.method, headers:{'Content-Type':'application/json',Authorization:req.get('authorization')}, body:JSON.stringify(item.payload),
      });
      const result = await response.json().catch(()=>({}));
      if (!response.ok || response.status === 202) {
        await getRequests().updateOne({_id:id},{$set:{status:'pending',lastError:result.message || 'Publishing failed.'}});
        const status = [400, 413, 422].includes(response.status) ? response.status : 409;
        return res.status(status).json({message:result.message || 'Publishing failed. Live content was not approved.'});
      }
      await getRequests().updateOne({_id:id,status:'processing'},closeRequest('approved', item));
      const isDraft = result.data?.published === false || (result.data?.published == null && item.payload?.published === false);
      res.json({message:isDraft ? 'Change approved and saved as a draft. Enable Published and submit it for approval to show it on Web and App.' : 'Change approved and saved. Published content is available through the public API.',data:result.data,publicationStatus:isDraft?'draft':'saved'});
    } catch(e) { if(id) await getRequests().updateOne({_id:id,status:'processing'},{$set:{status:'pending',lastError:e.message}}).catch(()=>{}); next(e); }
  });
  router.use(async (req,res,next) => {
    const root = req.path.split('/')[3];
    if (!requiresApproval(req.method,req.path)) return next();
    const user = actor(req);
    if (!user || user.adminRole === 'super_admin') return next();
    // Team credentials/roles have always been restricted to Super Admin.
    // Do not persist account passwords as reviewable content drafts.
    if (root === 'team') return res.status(403).json({message:'Only Super Admin can manage team accounts.'});
    if (!req.is('application/json')) return res.status(415).json({message:'Submit content as JSON for Super Admin approval.'});
    try {
      const item=await savePending(getRequests,user,req,root);
      if(item.error)return res.status(item.error).json({message:item.message});
      res.status(202).json({message:'Latest draft saved for Super Admin approval. You can continue editing your pending work. Live content is unchanged.',data:{requestId:String(item._id),status:'pending',draft:draftData(item)}});
    } catch(e) { next(e); }
  });
  return router;
}
module.exports = { createContentApprovalRouter, requiresApproval };
