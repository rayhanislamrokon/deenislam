const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { createContentApprovalRouter } = require('./content-approval');
test('staged content stays private until Super Admin approval; rejection removes payload', async () => {
  const rows = new Map(); let live = {title:'Original'}; let writes=0;
  const store = {
    insertOne:async row=>{const id=new ObjectId();rows.set(String(id),{...row,_id:id});return {insertedId:id};},
    findOneAndUpdate:async(q,u)=>{const row=rows.get(String(q._id));if(!row||row.status!==q.status)return null;Object.assign(row,u.$set);return row;},
    deleteOne:async q=>{const row=rows.get(String(q._id));const ok=row&&row.status===q.status; if(ok)rows.delete(String(q._id));return {deletedCount:ok?1:0};},
    updateOne:async(q,u)=>{Object.assign(rows.get(String(q._id))||{},u.$set);},
  };
  const app=express();app.use(express.json());let port;let router;
  app.use((req,res,next)=>router(req,res,next));
  app.put('/api/admin/masala/test',(req,res)=>{live=req.body;writes++;res.json({data:live});});
  const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));port=server.address().port;
  router=createContentApprovalRouter(()=>store,'test-secret',port);
  const call=async(path,role,body,method='PUT')=>{const r=await fetch(`http://127.0.0.1:${port}${path}`,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+jwt.sign({role:'admin',adminRole:role,email:role+'@test.local'},'test-secret')},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
  try {
    let request=await call('/api/admin/masala/test','admin',{title:'New'});
    assert.equal(request.status,202);assert.equal(live.title,'Original');assert.equal(writes,0);
    let review='/api/admin/content-requests/'+request.body.data.requestId;
    assert.equal((await call(review,'admin',{decision:'approve'},'PATCH')).status,403);
    assert.equal((await call(review,'super_admin',{decision:'reject'},'PATCH')).status,200);
    assert.equal(rows.size,0);assert.equal(live.title,'Original');
    request=await call('/api/admin/masala/test','moderator',{title:'Approved'});
    review='/api/admin/content-requests/'+request.body.data.requestId;
    assert.equal((await call(review,'super_admin',{decision:'approve'},'PATCH')).status,200);
    assert.equal(live.title,'Approved');assert.equal(writes,1);assert.equal(rows.size,0);
    assert.equal((await call(review,'super_admin',{decision:'approve'},'PATCH')).status,409);
    request=await call('/api/admin/blogs','admin',{title:'Pending article'},'POST');
    assert.equal(request.status,202);assert.equal(rows.size,1);assert.equal(writes,1);
    assert.equal(rows.get(request.body.data.requestId).action,'add');
    review='/api/admin/content-requests/'+request.body.data.requestId;
    assert.equal((await call(review,'super_admin',{decision:'reject'},'PATCH')).status,200);
    assert.equal(rows.size,0);
  } finally { server.close(); }
});
