const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { createContentApprovalRouter, requiresApproval } = require('./content-approval');

test('every admin data mutation requires review, with explicit operational exceptions', () => {
  for (const root of ['blogs','masala','quran','tafsir','library-books','books','app-config','users/123/ban','users/123/premium','premium-plans','notifications','web-insights/funnels','future-section']) {
    for (const method of ['POST','PUT','PATCH']) assert.equal(requiresApproval(method,'/api/admin/'+root),true,method+' '+root);
  }
  for (const path of ['login','forgot-password','verify-reset-code','reset-password','change-password','content-requests/123','deletion-requests/123','user-deletion-requests/123','books/cover-upload','books/extract-pdf','masala/icon-upload','hadith/commentary-match']) {
    assert.equal(requiresApproval('POST','/api/admin/'+path),false,path);
  }
  assert.equal(requiresApproval('GET','/api/admin/blogs'),false);
  assert.equal(requiresApproval('DELETE','/api/admin/blogs/123'),false);
  assert.equal(requiresApproval('POST','/api/auth/register'),false);
});
test('staged content stays private until Super Admin approval; rejection removes payload', async () => {
  const rows = new Map(); let live = {title:'Original'}; let writes=0;
  const matches=(row,q)=>Object.entries(q).every(([key,value])=>key==='$or'?value.some(branch=>matches(row,branch)):value&&typeof value==='object'&&!(value instanceof ObjectId)?('$gte'in value?row[key]>=value.$gte:'$in'in value?value.$in.includes(row[key]):'$exists'in value?(row[key]!==undefined)===value.$exists:false):String(row[key])===String(value));
  const store = {
    insertOne:async row=>{const id=new ObjectId();rows.set(String(id),{...row,_id:id});return {insertedId:id};},
    countDocuments:async q=>[...rows.values()].filter(row=>matches(row,q)).length,
    findOne:async q=>[...rows.values()].find(row=>matches(row,q))||null,
    find:q=>({sort(){return this;},limit(){return this;},toArray:async()=>[...rows.values()].filter(row=>matches(row,q))}),
    findOneAndUpdate:async(q,u)=>{const row=[...rows.values()].find(row=>matches(row,q));if(!row)return null;Object.assign(row,u.$set);return row;},
    deleteOne:async q=>{const row=[...rows.values()].find(row=>matches(row,q));if(row)rows.delete(String(row._id));return {deletedCount:row?1:0};},
    updateOne:async(q,u)=>{const row=[...rows.values()].find(row=>matches(row,q));if(row){Object.assign(row,u.$set);for(const key of Object.keys(u.$unset || {}))delete row[key];}return {matchedCount:row?1:0};},
  };
  const app=express();app.use(express.json());let port;let router;
  app.use((req,res,next)=>router(req,res,next));
  app.put('/api/admin/masala/test',(req,res)=>{live=req.body;writes++;res.json({data:live});});
  const books=new Map([['original',{id:'existing',slug:'original',title:'Original book',pages:[]}]]);
  app.get('/api/admin/library-books',(_req,res)=>res.json({data:[...books.values()]}));
  app.get('/api/admin/library-books/:slug',(req,res)=>books.has(req.params.slug)?res.json({data:books.get(req.params.slug)}):res.status(404).json({message:'Book missing'}));
  app.post('/api/admin/library-books',(req,res)=>{const book={...req.body,slug:'published-new',id:'new-book'};books.set(book.slug,book);res.json({data:book});});
  app.put('/api/admin/library-books/:slug',(req,res)=>{const book={...books.get(req.params.slug),...req.body};books.set(req.params.slug,book);res.json({data:book});});
  app.get('/api/library-books',(_req,res)=>res.json({data:[...books.values()]}));
  const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));port=server.address().port;
  router=createContentApprovalRouter(()=>store,'test-secret',port);
  const call=async(path,role,body,method='PUT')=>{const r=await fetch(`http://127.0.0.1:${port}${path}`,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+jwt.sign({role:'admin',adminRole:role,email:role+'@test.local'},'test-secret')},body:method==='GET'?undefined:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
  try {
    const countUrl = '/api/admin/content-requests/count';
    assert.equal((await call(countUrl,'admin',undefined,'GET')).status,403);
    assert.deepEqual((await call(countUrl,'super_admin',undefined,'GET')).body,{count:0});
    const foundationPath = '/api/admin/supporting-foundations';
    assert.equal(requiresApproval('POST', foundationPath + '/logo-upload'), false);
    const foundationIds = [];
    for (const [path, method, name] of [
      [foundationPath, 'POST', 'First foundation'],
      [foundationPath, 'POST', 'Second foundation'],
      [foundationPath + '/existing-one', 'PUT', 'First edit'],
      [foundationPath + '/existing-two', 'PUT', 'Second edit'],
    ]) {
      const queued = await call(path, 'admin', { name }, method);
      assert.equal(queued.status, 202);
      foundationIds.push(queued.body.data.requestId);
    }
    assert.equal(new Set(foundationIds).size, 4);
    const foundationDetail = await call('/api/admin/content-requests/' + foundationIds[0], 'super_admin', undefined, 'GET');
    assert.equal(foundationDetail.body.data.payload.name, 'First foundation');
    assert.equal((await call('/api/admin/content-requests/' + foundationIds[0], 'admin', undefined, 'GET')).status, 403);
    const reviewList = await call('/api/admin/content-requests', 'super_admin', undefined, 'GET');
    assert.deepEqual(new Set(reviewList.body.data.map(item => item.id)), new Set(foundationIds));
    for (const id of foundationIds) {
      assert.equal((await call('/api/admin/content-requests/' + id, 'super_admin', { decision: 'reject' }, 'PATCH')).status, 200);
    }
    // Non-content sections follow the same staging and review flow.
    for (const path of ['/api/admin/app-config','/api/admin/users/123/ban','/api/admin/notifications','/api/admin/web-insights/funnels']) {
      const queued=await call(path,'admin',{title:'Pending data'});
      assert.equal(queued.status,202,path);
      assert.equal(writes,0);
      assert.equal((await call('/api/admin/content-requests/'+queued.body.data.requestId,'super_admin',{decision:'reject'},'PATCH')).status,200);
    }
    let request=await call('/api/admin/masala/test','admin',{title:'New'});
    assert.equal(request.status,202);assert.equal(live.title,'Original');assert.equal(writes,0);
    assert.deepEqual((await call(countUrl,'super_admin',undefined,'GET')).body,{count:1});
    let review='/api/admin/content-requests/'+request.body.data.requestId;
    assert.equal((await call(review,'admin',{decision:'approve'},'PATCH')).status,403);
    assert.equal((await call(review,'super_admin',{decision:'reject'},'PATCH')).status,200);
    const historyUrl='/api/admin/content-requests/history';
    const history=(await call(historyUrl,'admin',undefined,'GET')).body.data;
    const rejected=history.find(row=>row.id===request.body.data.requestId);
    assert.equal(rejected.status,'rejected');
    assert.equal(rejected.contentTitle,'New');
    assert.equal('payload' in rejected,false);
    assert.equal(rows.get(rejected.id).payload,undefined);
    const superQueue = (await call('/api/admin/content-requests','super_admin',undefined,'GET')).body;
    assert.equal(superQueue.data.length,0);
    assert.equal(superQueue.reviewed.find(row=>row.id===rejected.id)?.status,'rejected');
    assert.deepEqual((await call(historyUrl,'moderator',undefined,'GET')).body.data,[]);
    assert.equal([...rows.values()].filter(row=>['pending','processing'].includes(row.status)).length,0);assert.equal(live.title,'Original');
    assert.deepEqual((await call(countUrl,'super_admin',undefined,'GET')).body,{count:0});
    request=await call('/api/admin/masala/test','moderator',{title:'Approved'});
    const originalId=request.body.data.requestId;
    const latest=await call('/api/admin/masala/test','moderator',{...request.body.data.draft,title:'Latest revision'});
    assert.equal(latest.status,202);assert.equal(latest.body.data.requestId,originalId);assert.equal([...rows.values()].filter(row=>['pending','processing'].includes(row.status)).length,1);
    const staleReview=await call('/api/admin/content-requests/'+originalId,'super_admin',{decision:'approve',revision:1},'PATCH');assert.equal(staleReview.status,409);
    const stale=await call('/api/admin/masala/test','moderator',{...request.body.data.draft,title:'Stale'});
    assert.equal(stale.status,409);
    const own=await call('/api/admin/content-requests/mine','moderator',undefined,'GET');
    assert.equal(own.body.data[0].draft.title,'Latest revision');
    const other=await call('/api/admin/content-requests/mine','admin',undefined,'GET');assert.equal(other.body.data.length,0);
    review='/api/admin/content-requests/'+request.body.data.requestId;
    assert.equal((await call(review,'super_admin',{decision:'approve'},'PATCH')).status,200);
    assert.equal(live.title,'Latest revision');assert.equal(writes,1);assert.equal([...rows.values()].filter(row=>['pending','processing'].includes(row.status)).length,0);
    assert.equal((await call(review,'super_admin',{decision:'approve'},'PATCH')).status,409);
    request=await call('/api/admin/blogs','admin',{title:'Pending article'},'POST');
    assert.equal(request.status,202);assert.equal([...rows.values()].filter(row=>['pending','processing'].includes(row.status)).length,1);assert.equal(writes,1);
    assert.equal(rows.get(request.body.data.requestId).action,'add');
    review='/api/admin/content-requests/'+request.body.data.requestId;
    assert.equal((await call(review,'super_admin',{decision:'reject'},'PATCH')).status,200);
    assert.equal([...rows.values()].filter(row=>['pending','processing'].includes(row.status)).length,0);

    const edit=await call('/api/admin/library-books/original','admin',{title:'My latest book',slug:'original',pages:[{title:'Part one',pages:[{markdown:'Page one'},{markdown:'Page two'}]}]});
    const ownBooks=await call('/api/admin/library-books','admin',undefined,'GET');
    assert.equal(ownBooks.body.data[0].title,'My latest book');
    assert.equal(ownBooks.body.data[0]._pendingRequestId,edit.body.data.requestId);
    const publicBooks=await call('/api/library-books','admin',undefined,'GET');assert.equal(publicBooks.body.data[0].title,'Original book');
    const otherBooks=await call('/api/admin/library-books','moderator',undefined,'GET');assert.equal(otherBooks.body.data[0].title,'Original book');
    const superBooks=await call('/api/admin/library-books','super_admin',undefined,'GET');assert.equal(superBooks.body.data[0].title,'Original book');
    const detail=await call('/api/admin/library-books/original','admin',undefined,'GET');assert.equal(detail.body.data.pages[0].pages[1].markdown,'Page two');
    const second=await call('/api/admin/library-books/original','admin',{...detail.body.data,title:'Continued editing'});
    assert.equal(second.body.data.requestId,edit.body.data.requestId);
    const addition=await call('/api/admin/library-books','admin',{title:'New draft',pages:[]},'POST');
    const alias=addition.body.data.draft.slug;
    const newDetail=await call('/api/admin/library-books/'+alias,'admin',undefined,'GET');assert.equal(newDetail.body.data.title,'New draft');
    const denied=await call('/api/admin/library-books/'+alias,'moderator',undefined,'GET');assert.equal(denied.status,404);
    const continued=await call('/api/admin/library-books/'+alias,'admin',{...newDetail.body.data,title:'Finished new draft'});
    assert.equal(continued.status,202);assert.equal(continued.body.data.requestId,addition.body.data.requestId);
    assert.equal([...rows.values()].filter(row=>['pending','processing'].includes(row.status)).length,2);assert.equal(books.size,1);
    await call('/api/admin/content-requests/'+addition.body.data.requestId,'super_admin',{decision:'approve'},'PATCH');
    assert.equal(books.get('published-new').title,'Finished new draft');assert.equal(books.get('published-new')._pendingRequestId,undefined);
    const staleAdd=await call('/api/admin/library-books/'+alias,'admin',{...continued.body.data.draft,title:'stale after approval'});assert.equal(staleAdd.status,409);
    const pending=rows.get(edit.body.data.requestId);pending.status='processing';
    assert.equal((await call('/api/admin/library-books/original','admin',{...second.body.data.draft,title:'racing reviewer'})).status,409);
    pending.status='pending';
    await call('/api/admin/content-requests/'+edit.body.data.requestId,'super_admin',{decision:'reject'},'PATCH');
    assert.equal([...rows.values()].filter(row=>['pending','processing'].includes(row.status)).length,0);assert.equal(books.get('original').title,'Original book');
    const parallel = await Promise.all([
      call('/api/admin/masala/test','admin',{title:'Admin draft'}),
      call('/api/admin/masala/test','moderator',{title:'Moderator draft'}),
    ]);
    assert.ok(parallel.every(result => result.status === 202));
    assert.notEqual(parallel[0].body.data.requestId, parallel[1].body.data.requestId);
    for (const {body} of parallel) {
      assert.equal((await call('/api/admin/content-requests/' + body.data.requestId,'super_admin',{decision:'reject'},'PATCH')).status,200);
    }
  } finally { server.close(); }
});
