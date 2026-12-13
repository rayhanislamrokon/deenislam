const { ObjectId } = require('mongodb');
const { createHash } = require('node:crypto');
const owner = user => user.email || user.sub;
const pathname = path => String(path || '').split('?')[0];
function draftData(item, base = {}) {
  const payload = item.payload || {};
  const alias = 'pending-' + String(item._id);
  const data = { ...base, ...payload, _pendingRequestId: String(item._id), _pendingRevision: item.revision || 1, _pendingStatus: item.status, _pendingUpdatedAt: item.updatedAt || item.createdAt };
  if (!data.id && !data._id) data.id = item.method === 'POST' ? alias : decodeURIComponent(pathname(item.path).split('/').pop());
  if (item.resourceType === 'library-books') {
    if (!data.slug) data.slug = item.method === 'POST' ? alias : decodeURIComponent(pathname(item.path).split('/').pop());
    data.partCount = Array.isArray(data.pages) ? data.pages.length : 0;
    data.pageCount = (data.pages || []).reduce((n,p) => n + (p.pages?.length || 1), 0);
  }
  return data;
}
function sameTarget(item, path) {
  return pathname(item.path) === pathname(path) || pathname(path).endsWith('/pending-' + String(item._id));
}
function createDraftReadMiddleware(getRequests, actor, content) {
  return async (req,res,next) => {
    const user = actor(req), root = req.path.split('/')[3];
    if (req.method !== 'GET' || !req.path.startsWith('/api/admin/') || !content.has(root) || !user || user.adminRole === 'super_admin') return next();
    try {
      const rows = await getRequests().find({ requestedBy: owner(user), resourceType: root, status: { $in: ['pending','processing'] } }).sort({ updatedAt: -1, createdAt: -1 }).toArray();
      const language=req.query.language || req.query.lang;
      const exact = rows.find(row => sameTarget(row, req.originalUrl) && (!language || language==='all' || [row.payload?.language,row.payload?.languageCode].includes(language)));
      const virtual = req.path.match(/\/pending-([a-f0-9]{24})$/);
      if (virtual) {
        if (!exact) return res.status(404).json({message:'Pending content was approved, rejected, or is not yours. Refresh the content library.'});
        return res.json({data:draftData(exact),draft:true});
      }
      const json = res.json.bind(res);
      res.json = body => {
        // Downstream authorization must succeed before overlaying private edits.
        if (res.statusCode >= 400 || !body || !Object.prototype.hasOwnProperty.call(body,'data')) return json(body);
        if (Array.isArray(body.data)) {
          const used = new Set();
          const data = body.data.map(live => {
            const match = rows.find(row => {
              const key = decodeURIComponent(pathname(row.path).split('/').pop());
              if(pathname(row.path).slice(0,pathname(row.path).lastIndexOf('/')) !== req.path)return false;
              if(row.payload?.language && live.language && row.payload.language !== live.language)return false;
              return row.method !== 'POST' && [live.id,live._id,live.slug].some(id => id && String(id) === key);
            });
            if (!match) return live;
            used.add(String(match._id)); return draftData(match,live);
          });
          // Adds appear in their owner's library before publication, with stable private IDs.
          for (const row of [...rows].reverse()) {
            if (row.method === 'POST' && pathname(row.path) === req.path && !used.has(String(row._id))) {
              if (req.query.language && req.query.language!=='all' && row.payload.language !== req.query.language && row.payload.languageCode !== req.query.language) continue;
              if(['sourceId','surahNumber','ayahNumber','category','type'].some(key=>req.query[key] && row.payload[key]!=null && String(row.payload[key])!==String(req.query[key])))continue;
              data.unshift(draftData(row));
            }
          }
          return json({...body,data});
        }
        if(root==='quran' && Array.isArray(body.data?.ayahs)) {
          let data={...body.data,ayahs:body.data.ayahs.map(a=>({...a,translations:{...a.translations},pronunciations:{...a.pronunciations}})),localizedNames:{...body.data.localizedNames},translationMeta:{...body.data.translationMeta}};
          for(const row of [...rows].reverse()) {
            if(!pathname(row.path).startsWith(req.path+'/languages/'))continue;
            const lang=decodeURIComponent(pathname(row.path).split('/').pop());
            const payload=row.payload || {}, byNumber=new Map((payload.translations || []).map(a=>[Number(a.numberInSurah),a]));
            data.ayahs=data.ayahs.map(a=>{const draft=byNumber.get(Number(a.numberInSurah));return draft?{...a,translations:{...a.translations,[lang]:draft.text},pronunciations:{...a.pronunciations,[lang]:draft.pronunciation || ''}}:a;});
            data.localizedNames[lang]={pronunciation:payload.pronunciation,meaning:payload.meaning};
            data.translationMeta[lang]={source:payload.source,reviewedBy:payload.reviewedBy};
          }
          return json({...body,data});
        }
        if (exact && exact.method!=='POST' && body.data && typeof body.data === 'object') return json({...body,data:draftData(exact,body.data),draft:true});
        return json(body);
      };
      next();
    } catch(e) { next(e); }
  };
}
async function savePending(getRequests, user, req, root) {
  const store = getRequests(), requestedBy = owner(user);
  const payload = { ...(req.body || {}) };
  const draftId = payload._pendingRequestId || req.path.match(/\/pending-([a-f0-9]{24})$/)?.[1];
  const expected = payload._pendingRevision;
  for (const key of Object.keys(payload)) if (key.startsWith('_pending')) delete payload[key];
  let existing;
  if (draftId) {
    if (!ObjectId.isValid(draftId)) return {error:400,message:'Invalid pending change ID.'};
    existing = await store.findOne({_id:new ObjectId(draftId),requestedBy,resourceType:root});
    if (!existing) return {error:409,message:'This pending change was approved or rejected. Refresh and reopen the content before saving.'};
  } else if (req.method !== 'POST') {
    existing = await store.findOne({requestedBy,resourceType:root,path:req.originalUrl,method:req.method,status:{$in:['pending','processing']}});
  }
  if (existing) {
    if (existing.status !== 'pending') return {error:409,message:'Super Admin is publishing this change. Wait, then reopen the latest content.'};
    if (expected != null && Number(expected) !== (existing.revision || 1)) return {error:409,message:'A newer draft was saved in another tab. Reopen the latest draft before saving.'};
    if (existing.method === 'POST') for (const key of ['id','slug']) if (String(payload[key] || '').startsWith('pending-')) delete payload[key];
    const revision = (existing.revision || 1) + 1;
    const result = await store.updateOne({_id:existing._id,requestedBy,status:'pending',...(existing.revision ? {revision:existing.revision} : {revision:{$exists:false}})},{$set:{payload,revision,updatedAt:new Date(),lastError:''}});
    if (!result.matchedCount) return {error:409,message:'This request changed while saving. Refresh and reopen the latest draft.'};
    return {...existing,payload,revision,updatedAt:new Date()};
  }
  const item={path:req.originalUrl,method:req.method,resourceType:root,action:req.method==='POST'?'add':'edit',payload,requestedBy,requestedByRole:user.adminRole,status:'pending',revision:1,createdAt:new Date(),updatedAt:new Date()};
  if (item.action === 'edit') {
    item.openEditKey = createHash('sha256').update(JSON.stringify([requestedBy, req.method, req.originalUrl])).digest('hex');
  }
  try {
    const result=await store.insertOne(item);
    return {...item,_id:result.insertedId};
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.openEditKey) {
      return {error:409,message:'Another save created a pending draft for this content. Reopen the latest draft before saving.'};
    }
    throw error;
  }
}
module.exports={createDraftReadMiddleware,savePending,draftData,owner};
