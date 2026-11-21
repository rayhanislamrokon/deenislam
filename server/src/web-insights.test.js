const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const jwt=require('jsonwebtoken');
const {createWebInsightsRouter,p75,funnelCounts,audienceReport,safeErrorMessage}=require('./web-insights');
test('legacy Edge and Microsoft Edge sessions are grouped together',()=>{
 const report=audienceReport([{sessionId:'old',path:'/',browser:'Edge'},{sessionId:'new',path:'/',browser:'Microsoft Edge'},{sessionId:'chrome',path:'/',browser:'Chrome'}]);
 assert.deepEqual(report.browsers.find(row=>row.label==='Microsoft Edge'),{label:'Microsoft Edge',count:2});
 assert.equal(report.browsers.some(row=>row.label==='Edge'),false);
 const {filterOverviewRows}=require('./overview-report');
 assert.equal(filterOverviewRows([{type:'page',sessionId:'old',browser:'Edge'},{type:'page',sessionId:'new',browser:'Microsoft Edge'}],{browser:'Microsoft Edge'}).length,2);
});
test('error summaries remove common sensitive values',()=>{
 const value=safeErrorMessage('Failed https://example.com/app.js?token=abc#x user@example.com password=hello');
 assert.equal(value,'Failed https://example.com/app.js [email] password=[redacted]');
});
test('audience counts real sessions, campaign attribution and entry/last pages separately',()=>{
 const report=audienceReport([
 {sessionId:'a',path:'/',source:'google',channel:'Organic search',browser:'Chrome',country:'BD',campaign:'reading'},
 {sessionId:'a',path:'/quran',source:'Direct'},
 {sessionId:'b',path:'/quran',browser:'Safari'}
 ]);
 assert.deepEqual(report.top,[{label:'/quran',count:2},{label:'/',count:1}]);
 assert.deepEqual(report.entry,[{label:'/',count:1},{label:'/quran',count:1}]);
 assert.deepEqual(report.exit,[{label:'/quran',count:2}]);
 assert.deepEqual(report.campaigns,[{label:'reading',count:1}]);
 assert.equal(report.sources.find(r=>r.label==='google').count,1);
 assert.equal(report.countries.find(r=>r.label==='Unknown').count,1);
});
test('percentiles use measured values and preserve missing data',()=>{assert.equal(p75([]),null);assert.equal(p75([100,400,200,300]),300);});
test('exit pages exclude ongoing sessions until close or inactivity',()=>{
 const now=Date.now(),pages=[{sessionId:'active',path:'/quran',createdAt:new Date(now-1000)},{sessionId:'closed',path:'/hadith',createdAt:new Date(now-2000)},{sessionId:'idle',path:'/masala',createdAt:new Date(now-1800001)}];
 const report=audienceReport(pages,[{sessionId:'closed',createdAt:new Date(now-500)}],now);
 assert.deepEqual(report.exit.map(row=>row.label).sort(),['/hadith','/masala']);
});
test('later metadata repairs an older session without changing entry attribution',()=>{
 const report=audienceReport([{sessionId:'old',path:'/',source:'google'},{sessionId:'old',path:'/quran',os:'Windows',browser:'Edge',device:'Desktop',source:'Direct'}]);
 assert.deepEqual(report.os,[{label:'Windows',count:1}]);
 assert.deepEqual(report.browsers,[{label:'Microsoft Edge',count:1}]);
 assert.deepEqual(report.sources,[{label:'google',count:1}]);
 assert.deepEqual(report.entry,[{label:'/',count:1}]);
});
test('funnels require ordered steps in the same session',()=>{
 const events=[{sessionId:'a',path:'/quran'},{sessionId:'a',path:'/'},{sessionId:'b',path:'/'},{sessionId:'a',path:'/quran/1'},{sessionId:'c',path:'/quran'}];
 assert.deepEqual(funnelCounts(events,['/','/quran']).map(s=>s.count),[2,1]);
});
test('telemetry validation, protected reports and funnel create/delete',async()=>{
 const rows=[];let config={items:[]};
 const events={updateOne:async(filter,update)=>{const existing=rows.find(r=>r._id===filter._id);if(existing)Object.assign(existing,update.$set);else rows.push({_id:filter._id,...update.$set,...update.$setOnInsert});},find:()=>({sort(){return this;},limit(){return this;},toArray:async()=>rows})};
 const settings={findOne:async()=>config,updateOne:async(filter,update)=>{if(update.$push)config.items.push(update.$push.items);if(update.$pull)config.items=config.items.filter(f=>f.id!==update.$pull.items.id);}};
 const app=express();app.use(express.json());app.use(createWebInsightsRouter(()=>events,()=>settings,'test-secret'));
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 const base=`http://127.0.0.1:${server.address().port}`;
 const headers={'Content-Type':'application/json',Authorization:'Bearer '+jwt.sign({role:'admin',permissions:['dashboard.view']},'test-secret')};
 try{
  assert.equal((await fetch(base+'/api/admin/web-insights')).status,403);
  assert.equal((await fetch(base+'/api/web-insights/events',{method:'POST',headers,body:JSON.stringify({})})).status,400);
  const event={eventId:'event-12345',sessionId:'session-12345',type:'vital',name:'LCP',value:1200,path:'/quran'};
  assert.equal((await fetch(base+'/api/web-insights/events',{method:'POST',headers,body:JSON.stringify(event)})).status,202);
  await fetch(base+'/api/web-insights/events',{method:'POST',headers,body:JSON.stringify({...event,value:1800})});assert.equal(rows.length,1);
  let response=await fetch(base+'/api/admin/web-insights/funnels',{method:'POST',headers,body:JSON.stringify({name:'Reading',paths:['/','/quran']})});assert.equal(response.status,201);const funnel=(await response.json()).data;
  response=await fetch(base+'/api/admin/web-insights?days=7',{headers});const report=(await response.json()).data;assert.equal(report.metrics.LCP.p75,1800);assert.equal(report.funnels.length,1);
  for(const [index,clickRelated] of [false,true].entries())await fetch(base+'/api/web-insights/events',{method:'POST',headers,body:JSON.stringify({type:'error',sessionId:'error-session-'+index,eventId:'error-event-'+index,path:'/quran',errorName:'TypeError',message:'Cannot read property',source:'https://example.com/app.js?token=abc',line:42,clickRelated})});
  response=await fetch(base+'/api/admin/web-insights?clickOnly=true',{headers});const filtered=(await response.json()).data;
  assert.equal(filtered.errorCount,2);assert.equal(filtered.clickErrorCount,1);assert.equal(filtered.clickErrorSessions,1);assert.equal(filtered.errorSessions,2);assert.equal(filtered.errors.length,1);assert.equal(filtered.errors[0].source,'/app.js');assert.equal(filtered.errors[0].line,42);
  assert.equal((await fetch(base+'/api/admin/web-insights/funnels/'+funnel.id,{method:'DELETE',headers})).status,200);assert.equal(config.items.length,0);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
