const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const { createContentEngagementAdminRouter, allowedSections, SECTION_PERMISSION } = require('./content-engagement-admin');
const { createAdminAccess } = require('./admin-access');

test('each content permission exposes exactly its own analytics scope', () => {
  for (const [section,permission] of Object.entries(SECTION_PERMISSION)) {
    for(const adminRole of ['admin','moderator']) assert.deepEqual(allowedSections({adminRole,permissions:[permission]}),[section]);
  }
  assert.deepEqual(allowedSections({adminRole:'admin',permissions:['dashboard.view']}),[]);
  assert.deepEqual(allowedSections({adminRole:'super_admin'}),Object.keys(SECTION_PERMISSION));
});
test('reports enforce current assignments on aggregates, filters and content details', async () => {
  const secret='engagement-test';const account={active:true,role:'admin',permissions:['books.manage']};
  const queries=[],pipelines=[];
  let dailyRows=[];
  const analytics={aggregate:pipeline=>{queries.push(pipeline[0].$match);pipelines.push(pipeline);return{toArray:async()=>pipeline.some(stage=>stage.$group?._id?.date) ? dailyRows : []};}};
  const app=express();
  app.use(createAdminAccess(()=>({findOne:async()=>account}),secret));
  app.use(createContentEngagementAdminRouter(()=>analytics,secret));
  const server=app.listen(0);await new Promise(resolve=>server.once('listening',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/api/admin/content-engagement';
  const headers={Authorization:'Bearer '+jwt.sign({role:'admin',adminRole:'super_admin',permissions:['*'],email:'staff@example.com'},secret)};
  try {
    let response=await fetch(url,{headers});let body=await response.json();
    assert.equal(response.status,200);assert.deepEqual(body.data.scope,['books']);assert.equal(body.data.superAdmin,false);
    assert.equal(queries.length,4);queries.splice(0).forEach(q=>assert.deepEqual(q.section,{$in:['books']}));
    assert.equal((await fetch(url+'?section=masala',{headers})).status,403);assert.equal(queries.length,0);
    assert.equal((await fetch(url+'?contentId=book-1',{headers})).status,400);
    response=await fetch(url+'?section=books&contentId=book-1&days=7',{headers});assert.equal(response.status,200);
    queries.splice(0).forEach(q=>{assert.equal(q.section,'books');assert.equal(q.contentId,'book-1');});
    for (const [metric,key] of [['readers','readerCount'],['staySeconds','staySeconds'],['invalid','views']]) {
      pipelines.length=0;
      response=await fetch(url+'?section=books&metric='+metric,{headers});assert.equal(response.status,200);
      const ranking=pipelines.find(p=>p.some(stage=>stage.$limit===20));
      const sortIndex=ranking.findIndex(stage=>stage.$sort);
      assert.equal(Object.keys(ranking[sortIndex].$sort)[0],key);
      assert.ok(sortIndex<ranking.findIndex(stage=>stage.$limit));
      const catalogIndex=ranking.findIndex(stage=>stage.$lookup?.from==='books');
      assert.ok(catalogIndex>sortIndex && catalogIndex<ranking.findIndex(stage=>stage.$limit));
      assert.deepEqual(ranking[catalogIndex].$lookup.pipeline[0].$match.category.$nin,['Sahaba','Male Sahaba','Female Sahabiyat','Amol']);
      assert.deepEqual(ranking[catalogIndex].$lookup.pipeline[0].$match.published, {$ne:false});
      assert.ok(ranking.some(stage=>stage.$set?.readerCount?.$size));
      queries.splice(0).forEach(q=>assert.equal(q.section,'books'));
    }
    account.permissions=['masala.manage','blogs.manage'];response=await fetch(url,{headers});body=await response.json();
    assert.deepEqual(body.data.scope,['blogs','masala']);queries.splice(0).forEach(q=>assert.deepEqual(q.section,{$in:['blogs','masala']}));
    dailyRows=[
      {_id:{date:'2026-11-24',section:'blogs',type:'content_view'},count:2,readers:['shared','blog-reader'],staySeconds:0},
      {_id:{date:'2026-11-24',section:'masala',type:'content_view'},count:1,readers:['shared'],staySeconds:0},
      {_id:{date:'2026-11-24',section:'blogs',type:'content_heartbeat'},count:1,readers:['shared'],staySeconds:45},
    ];
    response=await fetch(url,{headers});body=await response.json();
    assert.deepEqual(body.data.dailyBySection.blogs,[{date:'2026-11-24',views:2,readers:2,staySeconds:45,completions:0}]);
    assert.deepEqual(body.data.dailyBySection.masala,[{date:'2026-11-24',views:1,readers:1,staySeconds:0,completions:0}]);
    assert.equal(body.data.daily[0].readers,2);
    account.permissions=[];assert.equal((await fetch(url,{headers})).status,403);
    account.role='super_admin';response=await fetch(url,{headers});body=await response.json();assert.equal(body.data.superAdmin,true);assert.equal(body.data.scope.length,Object.keys(SECTION_PERMISSION).length);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});
