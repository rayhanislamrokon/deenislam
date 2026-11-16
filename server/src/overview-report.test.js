const { test } = require('node:test');
const assert = require('node:assert/strict');
const { overviewReport, filterOverviewRows, localDay } = require('./overview-report');
const now = Date.parse('2026-11-16T12:00:00Z');
const page = (sessionId, path, seconds, extra = {}) => ({ type:'page',sessionId,path,createdAt:new Date(now-seconds*1000),...extra });
test('measured KPIs use sessions, pageviews, persistent visitors and cumulative engagement', () => {
  const rows = [page('one','/',100,{visitorId:'visitor1',isNewVisitor:true,country:'BD',device:'Desktop',channel:'Direct'}),page('one','/quran',80),page('two','/',50,{visitorId:'visitor1',isNewVisitor:false}), {type:'engagement',sessionId:'one',createdAt:new Date(now-20e3),updatedAt:new Date(now-1e3),activeSeconds:40,maxScroll:80,rageClicks:1,quickBacks:0}];
  const report = overviewReport(rows,3,now);
  assert.equal(report.sessions,2); assert.equal(report.uniqueUsers,1); assert.equal(report.pagesPerSession,1.5);
  assert.equal(report.scrollDepth,80); assert.equal(report.activeTime,40); assert.equal(report.liveUsers,1);
  assert.equal(report.newSessions,1); assert.equal(report.returningSessions,1); assert.equal(report.users[0].sessions,2);
  assert.equal(report.daily.reduce((sum,row)=>sum+row.total,0),2); assert.equal(report.insights.rageClicks.count,1);
  assert.equal(report.insights.deadClicks,null); assert.equal(report.intent.engaged,1);
});
test('empty periods preserve zero and distinguish uncollected measurements', () => {
  const report = overviewReport([],7,now);
  assert.equal(report.sessions,0); assert.equal(report.pagesPerSession,0); assert.equal(report.activeTime,null); assert.equal(report.scrollDepth,null);
  assert.equal(report.daily.length,7); assert.equal(report.daily[6].date,'2026-11-16');
  assert.equal(localDay('2026-11-15T18:00:00Z'),'2026-11-16');
});
test('filters keep all events of matched sessions and exclude nonmatching sessions', () => {
  const rows=[page('one','/',20,{country:'BD',device:'Desktop'}),page('one','/quran',10),page('two','/',5,{country:'US',device:'Mobile'}),{type:'vital',sessionId:'one',name:'LCP',value:2000}];
  const selected=filterOverviewRows(rows,{country:'BD',device:'Desktop'});
  assert.equal(selected.length,3); assert.ok(selected.every(row=>row.sessionId==='one'));
  assert.deepEqual(filterOverviewRows(rows,{browser:'Safari'}),[]);
  assert.equal(filterOverviewRows(rows,{}).length,4);
});
test('closed sessions do not appear as live and legacy identities are disclosed', () => {
  const rows=[page('closed','/',30),{type:'exit',sessionId:'closed',createdAt:new Date(now-1000)}];
  const report=overviewReport(rows,1,now);
  assert.equal(report.liveUsers,0); assert.equal(report.legacyIdentity,true); assert.equal(report.unidentifiedSessions,1);
});

test('insight coverage distinguishes legacy snapshots from new zero measurements and groups affected pages', () => {
  const rows=[page('old','/',100),page('new','/quran',50),
    {type:'engagement',sessionId:'old',path:'/',createdAt:new Date(now-5000),rageClicks:0,quickBacks:0},
    {type:'engagement',sessionId:'new',path:'/quran',createdAt:new Date(now-1000),deadClicks:2,excessiveScrolling:0}];
  const report=overviewReport(rows,7,now);
  assert.equal(report.insights.deadClicks.count,1);
  assert.equal(report.insights.deadClicks.measuredSessions,1);
  assert.equal(report.insights.deadClicks.occurrences,2);
  assert.deepEqual(report.insights.deadClicks.pages,[{path:'/quran',occurrences:2,sessions:1}]);
  assert.equal(report.insights.excessiveScrolling.count,0);
  assert.equal(report.insights.excessiveScrolling.measuredSessions,1);
});

test('overview API validates measurements, upserts snapshots, filters and enforces access', async t => {
  const express = require('express');
  const jwt = require('jsonwebtoken');
  const { createWebInsightsRouter } = require('./web-insights');
  const rows=[];
  const events={ updateOne: async (filter, update) => {
    const previous=rows.find(row=>row._id===filter._id);
    if(previous) Object.assign(previous,update.$set);
    else rows.push({_id:filter._id,...update.$set,...update.$setOnInsert});
  },find:()=>({sort(){return this;},limit(){return this;},toArray:async()=>rows}) };
  const app=express(); app.use(express.json()); app.use(createWebInsightsRouter(()=>events,()=>({findOne:async()=>null}),'test-secret'));
  const server=app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base=`http://127.0.0.1:${server.address().port}`;
  const send=body=>fetch(base+'/api/web-insights/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  await send({eventId:'page-event-0001',sessionId:'session-one',type:'page',path:'/',country:'BD',device:'Desktop',visitorId:'visitor-one',isNewVisitor:true,source:'google',medium:'organic'});
  const snapshot={eventId:'engagement-0001',sessionId:'session-one',type:'engagement',path:'/',maxScroll:65,activeSeconds:10,rageClicks:0,quickBacks:0};
  assert.equal((await send(snapshot)).status,202);
  assert.equal((await send({...snapshot,activeSeconds:25})).status,202);
  assert.equal((await send({...snapshot,maxScroll:101})).status,400);
  assert.equal((await send({...snapshot,activeSeconds:-1})).status,400);
  assert.equal((await send({...snapshot,deadClicks:-1})).status,400);
  assert.equal((await send({...snapshot,excessiveScrolling:1.5})).status,400);
  assert.equal((await send({...snapshot,activeSeconds:25,deadClicks:1,excessiveScrolling:0})).status,202);
  const token=jwt.sign({role:'admin',permissions:['dashboard.view']},'test-secret');
  const headers={Authorization:'Bearer '+token};
  assert.equal((await fetch(base+'/api/admin/web-insights')).status,403);
  const full=(await (await fetch(base+'/api/admin/web-insights?days=1',{headers})).json()).data;
  assert.equal(full.overview.sessions,1); assert.equal(full.overview.activeTime,25); assert.equal(full.overview.scrollDepth,65);
  assert.equal(full.overview.sourceMedium[0].label,'google / organic');
  assert.equal(full.overview.insights.deadClicks.count,1);
  const filtered=(await (await fetch(base+'/api/admin/web-insights?days=1&country=US',{headers})).json()).data;
  assert.equal(filtered.overview.sessions,0); assert.equal(filtered.sessionCount,0); assert.equal(filtered.audience.top.length,0);
  assert.equal(filtered.availableFilters.countries[0].label,'BD');
});
