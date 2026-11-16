const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const jwt=require('jsonwebtoken');
const {allowed,createAdminAccess}=require('./admin-access');

test('section assignments do not inherit administrator-wide access',()=>{
 const user={adminRole:'admin',permissions:['books.manage']};
 for(const path of ['users','team','masala','quran','dashboard','deletion-requests']) assert.equal(allowed(user,'/api/admin/'+path,'GET'),false,path);
 assert.equal(allowed(user,'/api/admin/library-books','GET'),true);
 assert.equal(allowed(user,'/api/admin/library-books/example','PUT'),true);
 assert.equal(allowed(user,'/api/admin/masala','POST'),false);
 assert.equal(allowed(user,'/api/admin/content-requests','PATCH'),false);
 assert.equal(allowed(user,'/api/admin/content-requests/mine','GET'),true);
 assert.equal(allowed({adminRole:'moderator'},'/api/admin/quran','GET'),false);
 assert.equal(allowed({adminRole:'super_admin'},'/api/admin/team','GET'),true);
});
test('current database access gates drafts and writes before downstream handlers',async()=>{
 const secret='access-test';let account={active:true,role:'admin',permissions:['books.manage']};let reached=0;
 const app=express();app.use(createAdminAccess(()=>({findOne:async()=>account}),secret));
 app.use((req,res)=>{reached++;res.json({permissions:jwt.verify(req.headers.authorization.slice(7),secret).permissions})});
 const server=app.listen(0);await new Promise(resolve=>server.once('listening',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const headers={Authorization:'Bearer '+jwt.sign({role:'admin',adminRole:'super_admin',permissions:['*'],email:'staff@example.com'},secret)};
 try{
  assert.equal((await fetch(base+'/api/admin/team',{headers})).status,403);
  assert.equal((await fetch(base+'/api/admin/masala/pending-123',{headers})).status,403);
  assert.equal((await fetch(base+'/api/admin/masala',{method:'POST',headers})).status,403);
  const response=await fetch(base+'/api/admin/library-books',{headers});assert.equal(response.status,200);assert.deepEqual((await response.json()).permissions,['books.manage']);
  account.permissions=[];assert.equal((await fetch(base+'/api/admin/library-books',{headers})).status,403);
  account.active=false;assert.equal((await fetch(base+'/api/admin/library-books',{headers})).status,401);
  assert.equal(reached,1);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
