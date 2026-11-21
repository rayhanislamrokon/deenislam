const express = require('express');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { createDraftReadMiddleware, savePending, draftData, owner } = require('./content-drafts');
// Default to approval for every admin data mutation, including future sections.
// Authentication, review decisions and upload/extraction preparation do not publish data.
const OPERATIONAL = new Set(['login','verify-login-code','forgot-password','verify-reset-code','reset-password','change-password','content-requests','deletion-requests','user-deletion-requests']);
const CONTENT = { has: root => !!root && !OPERATIONAL.has(root) };
function requiresApproval(method, path) {
  const clean = String(path).split('?')[0];
  return clean.startsWith('/api/admin/') && CONTENT.has(clean.split('/')[3]) &&
    ['POST','PUT','PATCH'].includes(method) &&
    !/\/(?:cover-upload|icon-upload|image-upload|extract-pdf|commentary-match)$/.test(clean) &&
    !/^\/api\/admin\/media(?:\/|$)/.test(clean);
}
function createContentApprovalRouter(getRequests, secret, port) {
  const router = express.Router();
  const actor = req => { try { const user = jwt.verify(String(req.get('authorization') || '').replace(/^Bearer\s+/i,''), secret); return user.role === 'admin' && (user.email || user.sub) ? user : null; } catch { return null; } };
  const superOnly = (req,res,next) => { if (actor(req)?.adminRole !== 'super_admin') return res.status(403).json({message:'Only Super Admin can review content changes.'}); next(); };
  router.get('/api/admin/content-requests/mine', async (req,res,next) => {
    const user=actor(req);if(!user)return res.status(401).json({message:'Sign in to view your pending work.'});
    try { const rows=await getRequests().find({requestedBy:owner(user),status:{$in:['pending','processing']}}).sort({updatedAt:-1,createdAt:-1}).toArray();res.json({data:rows.map(item=>({...item,id:String(item._id),draft:draftData(item)}))}); }catch(e){next(e);}
  });
  router.use(createDraftReadMiddleware(getRequests,actor,CONTENT));
  router.get('/api/admin/content-requests', superOnly, async (_req,res,next) => {
    try { const rows = await getRequests().find({status:{$in:['pending','processing']}}).sort({createdAt:-1}).limit(300).toArray(); res.json({data:rows.map(({_id,...row})=>({...row,id:String(_id)}))}); } catch(e) { next(e); }
  });
  router.patch('/api/admin/content-requests/:id', superOnly, async (req,res,next) => {
    let id;
    try {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({message:'Invalid request ID.'});
      id = new ObjectId(req.params.id);
      if (!['approve','reject'].includes(req.body.decision)) return res.status(400).json({message:'Choose approve or reject.'});
      const revisionFilter=req.body.revision == null ? {} : Number(req.body.revision)===1 ? { $or:[{revision:1},{revision:{$exists:false}}] } : {revision:Number(req.body.revision)};
      if (req.body.decision === 'reject') {
        const result = await getRequests().deleteOne({_id:id,status:'pending',...revisionFilter});
        return res.status(result.deletedCount ? 200 : 409).json({message:result.deletedCount ? 'Pending change removed. Live content is unchanged.' : 'Request is no longer pending.'});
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
        return res.status(409).json({message:result.message || 'Publishing failed. Live content was not approved.'});
      }
      await getRequests().deleteOne({_id:id,status:'processing'});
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
