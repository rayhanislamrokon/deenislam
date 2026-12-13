const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const jwt=require('jsonwebtoken');
const {allowed,createAdminAccess}=require('./admin-access');

test('Sahaba assignment can read shared biographies without exposing unrelated books or writes',async()=>{
 const secret='sahaba-access-test';
 const account={active:true,role:'admin',permissions:['sahaba.manage']};
 const app=express();app.use(createAdminAccess(()=>({findOne:async()=>account}),secret));
 const books=[{slug:'biography',category:'Male Sahaba'},{slug:'other',category:'Books'},{slug:'female',category:'Female Sahabiyat'}];
 app.get('/api/admin/library-books',(_req,res)=>res.json({data:books}));
 app.get('/api/admin/library-books/:slug',(req,res)=>res.json({data:books.find(b=>b.slug===req.params.slug)}));
 const server=app.listen(0);await new Promise(resolve=>server.once('listening',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const headers={Authorization:'Bearer '+jwt.sign({role:'admin',email:'sahaba@example.com'},secret)};
 try{
  const list=await (await fetch(base+'/api/admin/library-books',{headers})).json();
  assert.deepEqual(list.data.map(b=>b.slug),['biography','female']);
  assert.equal((await fetch(base+'/api/admin/library-books/biography',{headers})).status,200);
  assert.equal((await fetch(base+'/api/admin/library-books/other',{headers})).status,403);
  assert.equal((await fetch(base+'/api/admin/library-books/other',{headers,method:'PUT'})).status,403);
  account.permissions=['books.manage'];
  assert.equal((await (await fetch(base+'/api/admin/library-books',{headers})).json()).data.length,3);
 }finally{await new Promise(resolve=>server.close(resolve))}
});

test('section assignments do not inherit administrator-wide access',()=>{
 for (const [method, suffix] of [['GET',''], ['POST',''], ['PUT','/card'], ['POST','/logo-upload'], ['DELETE','/card']]) {
  const path = '/api/admin/supporting-foundations' + suffix;
  assert.equal(allowed({adminRole:'admin',permissions:['settings.manage','*']},path,method),false);
  assert.equal(allowed({adminRole:'super_admin'},path,method),true);
 }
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

test('each content assignment can read its own route without other section access',()=>{
 const routes={quran:'quran',tafsir:'tafsir/sources',hadith:'hadith/collections',duas:'duas',amol:'library-books',sahaba:'library-books',daily_prayer:'daily-prayer',lifestyle:'islamic-lifestyle',prophets:'prophets',islamic_history:'islamic-history',blogs:'blogs',masala:'masala',about:'about-content',privacy:'privacy-content',notifications:'notifications',pdf_books:'library-books'};
 for(const [section,route] of Object.entries(routes)){
  const user={adminRole:'admin',permissions:[section+'.manage']};
  assert.equal(allowed(user,'/api/admin/'+route,'GET'),true,section);
  assert.equal(allowed(user,'/api/admin/team','GET'),false,section);
  assert.equal(allowed(user,'/api/admin/users','GET'),false,section);
 }
 for(const permission of ['books.manage','pdf_books.manage','sahaba.manage','amol.manage','hadith.manage','tafsir.manage','lifestyle.manage','prophets.manage','islamic_history.manage','duas.manage','blogs.manage','daily_prayer.manage','notifications.manage'])assert.equal(allowed({permissions:[permission]},'/api/admin/books/cover-upload','POST'),true,permission);
 assert.equal(allowed({permissions:['dashboard.view']},'/api/admin/books/cover-upload','POST'),false);
});

test('Amol and combined category assignments see only their assigned library content',async()=>{
 const secret='category-test';let account={active:true,role:'admin',permissions:['amol.manage']};
 const app=express();app.use(createAdminAccess(()=>({findOne:async()=>account}),secret));
 app.get('/api/admin/library-books',(_req,res)=>res.json({data:[{category:'Amol'},{category:'Male Sahaba'},{category:'Books'}]}));
 const server=app.listen(0);await new Promise(resolve=>server.once('listening',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/api/admin/library-books';
 const headers={Authorization:'Bearer '+jwt.sign({role:'admin',email:'amol@example.com'},secret)};
 try{
  assert.deepEqual((await(await fetch(url,{headers})).json()).data,[{category:'Amol'}]);
  account.permissions=['amol.manage','sahaba.manage'];
  assert.equal((await(await fetch(url,{headers})).json()).data.length,2);
 }finally{await new Promise(resolve=>server.close(resolve))}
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
