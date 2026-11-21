const express = require('express');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const { detectClient, canonicalBrowser } = require('./client-detection');
const { trafficAttribution } = require('./traffic-attribution');
const { overviewReport, filterOverviewRows } = require('./overview-report');
function safeErrorMessage(value) {
  return String(value || '').replace(/https?:\/\/[^\s)]+/g, text=>text.split(/[?#]/)[0]).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[email]').replace(/((?:password|token|authorization|secret|api[_-]?key)\s*[:=]\s*)[^\s,;]+/gi,'$1[redacted]').replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,'[token]').slice(0,300);
}
const p75 = values => { const sorted=values.filter(Number.isFinite).sort((a,b)=>a-b);return sorted.length?sorted[Math.ceil(sorted.length*.75)-1]:null; };
function audienceReport(pages, exits = [], now = Date.now()) {
  const sessions=new Map();
  const metadataFields=['browser','os','device','country','region','city','geoSource'];
  for(const sourcePage of pages){
    const page = {...sourcePage, browser:canonicalBrowser(sourcePage.browser)};
    const session=sessions.get(page.sessionId);
    if(session){
      session.last=page;
      for(const field of metadataFields)if((!session.profile[field]||session.profile[field]==='Unknown')&&page[field]&&page[field]!=='Unknown')session.profile[field]=page[field];
      for(const field of ['browser','os','device'])if(page[field]&&page[field]!=='Unknown'&&page[field]!=='Other')session.profile[field]=page[field];
    }else sessions.set(page.sessionId,{first:page,last:page,profile:{...page}});
  }
  const group=(values)=>{const counts=new Map();for(const value of values)counts.set(value,(counts.get(value)||0)+1);return [...counts].map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label));};
  const first=[...sessions.values()].map(s=>s.first);
  const profiles=[...sessions.values()].map(s=>s.profile);
  const exited = new Map(exits.map(e=>[e.sessionId, new Date(e.createdAt).getTime()]));
  const exitPages=[...sessions.values()].filter(s=>{const last=new Date(s.last.createdAt || 0).getTime();return (exited.get(s.last.sessionId)||0)>=last || now-last>=1800000;}).map(s=>s.last.path);
  return {localNetwork:group(profiles.filter(p=>p.geoSource==='local-network').map(p=>p.country)),countries:group(profiles.map(p=>p.country||'Unknown')),states:group(profiles.map(p=>p.region||'Unknown')),cities:group(profiles.map(p=>p.city||'Unknown')),browsers:group(profiles.map(p=>p.browser||'Unknown')),devices:group(profiles.map(p=>p.device||'Unknown')),os:group(profiles.map(p=>p.os||'Unknown')),referrers:group(first.map(p=>p.referrer||'Direct')),sources:group(first.map(p=>p.source||'Direct')),campaigns:group(first.filter(p=>p.campaign).map(p=>p.campaign)),channels:group(first.map(p=>p.channel||'Direct')),top:group(pages.map(p=>p.path)),entry:group(first.map(p=>p.path)),exit:group(exitPages)};
}
function funnelCounts(events, steps) {
  const sessions=new Map();
  for(const event of events){const next=sessions.get(event.sessionId)||0;if(next<steps.length&&(event.path===steps[next]||event.path.startsWith(steps[next]==='/'?'//':steps[next]+'/')))sessions.set(event.sessionId,next+1);}
  return steps.map((path,index)=>({path,count:[...sessions.values()].filter(n=>n>index).length}));
}
function createWebInsightsRouter(getEvents,getSettings,secret,resolveCountry=async()=> ''){
  const router=express.Router();
  const admin=(req,res,next)=>{try{const actor=jwt.verify(String(req.get('authorization')||'').replace(/^Bearer\s+/i,''),secret);if(actor.role!=='admin'||!(actor.permissions?.includes('*')||actor.permissions?.includes('dashboard.view')))throw Error();req.insightAdmin=actor;next();}catch{return res.status(403).json({message:'Analytics access is required.'});}};
  router.post('/api/web-insights/events',async(req,res)=>{try{
    const {sessionId,eventId,type}=req.body;if(!/^[a-zA-Z0-9_-]{8,100}$/.test(sessionId||'')||!/^[a-zA-Z0-9_-]{8,100}$/.test(eventId||'')||!['page','vital','error','exit','engagement'].includes(type))return res.status(400).json({message:'Invalid event.'});
    let path=String(req.body.path||'/').split('?')[0].slice(0,240);if(!path.startsWith('/')||path.startsWith('//'))return res.status(400).json({message:'Invalid path.'});
    const item={sessionId,type,path,updatedAt:new Date()};
    if(type==='engagement') {
      for(const [field,max] of Object.entries({activeSeconds:86400,maxScroll:100,rageClicks:10000,quickBacks:10000})) {
        const value=Number(req.body[field]);
        if(!Number.isFinite(value)||value<0||value>max)return res.status(400).json({message:'Invalid engagement measurement.'});
        item[field]=value;
      }
      for(const field of ['deadClicks','excessiveScrolling']) {
        if(req.body[field] === undefined)continue;
        if(!Number.isInteger(req.body[field])||req.body[field]<0||req.body[field]>10000)return res.status(400).json({message:'Invalid interaction measurement.'});
        item[field]=req.body[field];
      }
    }
    if(type==='page'){
      if(/^[a-zA-Z0-9_-]{8,100}$/.test(req.body.visitorId||''))item.visitorId=req.body.visitorId;
      if(typeof req.body.isNewVisitor==='boolean')item.isNewVisitor=req.body.isNewVisitor;
      const clean=value=>String(value||'').replace(/[<>\r\n]/g,'').slice(0,120);
      for(const field of ['browser','device','os','country','region','city','campaign','source','channel'])item[field]=clean(req.body[field]);
      const detected=detectClient(req.get('user-agent'),req.body.clientHints || {});
      for(const field of ['browser','device','os'])if(detected[field]!=='Unknown')item[field]=detected[field];
      if(!item.country || !item.region || !item.city) {
        const country=await resolveCountry(req);
        if(!item.country) item.country=country;
        if(!item.region) item.region=clean(req.insightLocation?.region);
        if(!item.city) item.city=clean(req.insightLocation?.city);
      }
      if(req.localNetworkCountry) item.geoSource='local-network';
      try{item.referrer=new URL(req.body.referrer).hostname;}catch{item.referrer='';}
      Object.assign(item,trafficAttribution(req.body));
    }
    if(type==='vital'){if(!['LCP','CLS','INP'].includes(req.body.name)||!Number.isFinite(req.body.value)||req.body.value<0||req.body.value>3600000)return res.status(400).json({message:'Invalid metric.'});item.name=req.body.name;item.value=req.body.value;}
    if(type==='error'){item.errorName=String(req.body.errorName||'JavaScript error').replace(/[^a-zA-Z0-9 _.:-]/g,'').slice(0,80);item.clickRelated=!!req.body.clickRelated;item.line=Number(req.body.line)||0;item.column=Number(req.body.column)||0;item.message=safeErrorMessage(req.body.message);try{item.source=new URL(req.body.source).pathname.slice(0,200);}catch{item.source='';}}
    await getEvents().updateOne({_id:eventId},{$set:item,$setOnInsert:{createdAt:new Date()}},{upsert:true});res.status(202).json({message:'Recorded'});
  }catch(e){res.status(500).json({message:'Unable to record telemetry.'});}});
  router.get('/api/admin/web-insights',admin,async(req,res)=>{try{
    const days=Math.max(1,Math.min(90,Number(req.query.days)||7)),from=new Date(Date.now()+21600000);from.setUTCHours(0,0,0,0);from.setTime(from.getTime()-21600000-(days-1)*86400000);
    const allRows=(await getEvents().find({createdAt:{$gte:from}}).sort({createdAt:-1}).limit(50000).toArray()).sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
    const filters=Object.fromEntries(['country','device','browser','channel'].map(key=>[key,String(req.query[key]||'').slice(0,120)]));
    const rows=filterOverviewRows(allRows,filters);
    const overview=overviewReport(rows,days);
    const vitals=rows.filter(r=>r.type==='vital'),errors=rows.filter(r=>r.type==='error'),pages=rows.filter(r=>r.type==='page'),sessions=new Set(rows.map(r=>r.sessionId));
    const metrics=Object.fromEntries(['LCP','INP','CLS'].map(name=>{const samples=vitals.filter(v=>v.name===name);return[name,{p75:p75(samples.map(v=>v.value)),samples:samples.length}];}));
    const paths=[...new Set(vitals.map(v=>v.path))].map(path=>({path,...Object.fromEntries(['LCP','INP','CLS'].map(name=>[name,p75(vitals.filter(v=>v.path===path&&v.name===name).map(v=>v.value))]))}));
    const config=await getSettings().findOne({_id:'analytics_funnels'});
    const clickErrors=errors.filter(e=>e.clickRelated);
    res.set('Cache-Control','no-store').json({data:{days,metrics,paths,overview,generatedAt:new Date().toISOString(),availableFilters:audienceReport(allRows.filter(r=>r.type==='page')),audience:audienceReport(pages, rows.filter(r=>r.type==='exit')),errors:(req.query.clickOnly==='true'?clickErrors:errors).slice(-100).reverse(),errorCount:errors.length,clickErrorCount:clickErrors.length,sessionCount:sessions.size,errorSessions:new Set(errors.map(e=>e.sessionId)).size,clickErrorSessions:new Set(clickErrors.map(e=>e.sessionId)).size,pageviews:pages.length,limited:allRows.length===50000,funnels:(config?.items||[]).map(f=>({...f,steps:funnelCounts(pages,f.paths)}))}});
  }catch(e){res.status(500).json({message:'Unable to load web insights.'});}});
  router.post('/api/admin/web-insights/funnels',admin,async(req,res)=>{try{const name=String(req.body.name||'').trim().slice(0,80),paths=req.body.paths;if(!name||!Array.isArray(paths)||paths.length<2||paths.length>6||paths.some(p=>typeof p!=='string'||!p.startsWith('/')||p.startsWith('//')||p.includes('?')||p.length>180))return res.status(400).json({message:'Enter a name and 2–6 page paths starting with /.'});
    const item={id:randomUUID(),name,paths,createdAt:new Date()};await getSettings().updateOne({_id:'analytics_funnels'},{$push:{items:item}},{upsert:true});res.status(201).json({data:item});
  }catch(e){res.status(500).json({message:'Unable to create funnel.'});}});
  router.delete('/api/admin/web-insights/funnels/:id',admin,async(req,res)=>{try{await getSettings().updateOne({_id:'analytics_funnels'},{$pull:{items:{id:req.params.id}}});res.json({message:'Funnel removed.'});}catch{res.status(500).json({message:'Unable to remove funnel.'});}});
  return router;
}
module.exports={createWebInsightsRouter,p75,funnelCounts,audienceReport,safeErrorMessage};
