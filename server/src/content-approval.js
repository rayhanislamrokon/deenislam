const express = require('express');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const CONTENT = new Set(['about-content','blogs','books','daily-featured-content','daily-prayer','duas','hadith','help-content','home-events','islamic-history','islamic-lifestyle','library-books','masala','privacy-content','prophets','quran','tafsir','terms-content']);
function createContentApprovalRouter(getRequests, secret, port) {
  const router = express.Router();
  const actor = req => { try { const user = jwt.verify(String(req.get('authorization') || '').replace(/^Bearer\s+/i,''), secret); return user.role === 'admin' ? user : null; } catch { return null; } };
  const superOnly = (req,res,next) => { if (actor(req)?.adminRole !== 'super_admin') return res.status(403).json({message:'Only Super Admin can review content changes.'}); next(); };
  router.get('/api/admin/content-requests', superOnly, async (_req,res,next) => {
    try { const rows = await getRequests().find({status:{$in:['pending','processing']}}).sort({createdAt:-1}).limit(300).toArray(); res.json({data:rows.map(({_id,...row})=>({...row,id:String(_id)}))}); } catch(e) { next(e); }
  });
  router.patch('/api/admin/content-requests/:id', superOnly, async (req,res,next) => {
    let id;
    try {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({message:'Invalid request ID.'});
      id = new ObjectId(req.params.id);
      if (!['approve','reject'].includes(req.body.decision)) return res.status(400).json({message:'Choose approve or reject.'});
      if (req.body.decision === 'reject') {
        const result = await getRequests().deleteOne({_id:id,status:'pending'});
        return res.status(result.deletedCount ? 200 : 409).json({message:result.deletedCount ? 'Pending change removed. Live content is unchanged.' : 'Request is no longer pending.'});
      }
      const item = await getRequests().findOneAndUpdate({_id:id,status:'pending'},{$set:{status:'processing'}},{returnDocument:'after'});
      if (!item) return res.status(409).json({message:'Request is no longer pending.'});
      const root = item.path.split('?')[0].split('/')[3];
      if (!CONTENT.has(root) || !['POST','PUT','PATCH'].includes(item.method)) throw Error('Invalid stored operation.');
      const response = await fetch(`http://127.0.0.1:${port}${item.path}`, {
        method:item.method, headers:{'Content-Type':'application/json',Authorization:req.get('authorization')}, body:JSON.stringify(item.payload),
      });
      const result = await response.json().catch(()=>({}));
      if (!response.ok || response.status === 202) {
        await getRequests().updateOne({_id:id},{$set:{status:'pending',lastError:result.message || 'Publishing failed.'}});
        return res.status(409).json({message:result.message || 'Publishing failed. Live content was not approved.'});
      }
      await getRequests().deleteOne({_id:id,status:'processing'});
      res.json({message:'Change approved and published.',data:result.data});
    } catch(e) { if(id) await getRequests().updateOne({_id:id,status:'processing'},{$set:{status:'pending',lastError:e.message}}).catch(()=>{}); next(e); }
  });
  router.use(async (req,res,next) => {
    const root = req.path.split('/')[3];
    if (!req.path.startsWith('/api/admin/') || !CONTENT.has(root) || !['POST','PUT','PATCH'].includes(req.method)) return next();
    // Image upload preparation does not publish content; the final save is staged.
    if (/\/(?:cover-upload|icon-upload|image-upload)$/.test(req.path)) return next();
    const user = actor(req);
    if (!user || user.adminRole === 'super_admin') return next();
    if (!req.is('application/json')) return res.status(415).json({message:'Submit content as JSON for Super Admin approval.'});
    try {
      const result = await getRequests().insertOne({path:req.originalUrl,method:req.method,resourceType:root,action:req.method==='POST'?'add':'edit',payload:req.body || {},requestedBy:user.email || user.sub,requestedByRole:user.adminRole,status:'pending',createdAt:new Date()});
      res.status(202).json({message:'Change submitted to Super Admin for approval. Live content is unchanged.',data:{requestId:String(result.insertedId),status:'pending'}});
    } catch(e) { next(e); }
  });
  return router;
}
module.exports = { createContentApprovalRouter };
