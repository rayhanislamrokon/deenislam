const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const jwt=require('jsonwebtoken');
const {ObjectId}=require('mongodb');
const {createContentApprovalRouter}=require('./content-approval');
const {createAppAdminRouter}=require('./admin-panel');
const {createBooksRouter}=require('./books-admin');
function collection(initial=[]) {
 const rows=initial;
 const matches=(r,q)=>Object.entries(q).every(([k,v])=>k==='$or'?v.some(x=>matches(r,x)):v&&typeof v==='object'&&!(v instanceof ObjectId)?('$in'in v?v.$in.includes(r[k]):'$exists'in v?(r[k]!==undefined)===v.$exists:false):String(r[k])===String(v));
 return {rows,find:q=>({sort(){return this;},limit(){return this;},toArray:async()=>rows.filter(r=>matches(r,q))}),findOne:async q=>rows.find(r=>matches(r,q))||null,
 insertOne:async r=>{const _id=new ObjectId();rows.push({...r,_id});return{insertedId:_id};},
 updateOne:async(q,u)=>{const r=rows.find(r=>matches(r,q));if(r)Object.assign(r,u.$set);return{matchedCount:r?1:0};},
 findOneAndUpdate:async(q,u)=>{const r=rows.find(r=>matches(r,q));if(r)Object.assign(r,u.$set);return r||null;},
 deleteOne:async q=>{const i=rows.findIndex(r=>matches(r,q));if(i>=0)rows.splice(i,1);return{deletedCount:i>=0?1:0};}};
}
test('approved Sahaba is written by the real admin route and appears in Web/App public APIs',async()=>{
 const secret='sahaba-publication-test',pending=collection(),books=collection([{_id:new ObjectId(),slug:'bn-general',title:'Bangla general book',category:'Books',languageCode:'bn',published:true}]);
 const app=express();app.use(express.json());let approval;
 app.use((req,res,next)=>approval(req,res,next));
 const empty=()=>collection();
 app.use(createAppAdminRouter(empty,empty,()=>books,empty,empty,empty,empty,empty,empty,'',{jwtSecret:secret}));
 app.use(createBooksRouter(()=>books,''));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const port=server.address().port;
 approval=createContentApprovalRouter(()=>pending,secret,port);
 const call=async(path,method='GET',body,role='admin')=>{const response=await fetch(`http://127.0.0.1:${port}${path}`,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+jwt.sign({role:'admin',adminRole:role,email:role+'@test.local',permissions:['books.manage','sahaba.manage']},secret)},...(body?{body:JSON.stringify(body)}:{})});return{status:response.status,body:await response.json()};};
 try{
  const draft=await call('/api/admin/library-books','POST',{title:'Approved Sahaba Test',category:'Male Sahaba',language:'English',languageCode:'en',published:true,content:'An editorial biography with sufficient reading content.',pages:[{title:'Life',text:'An editorial biography with sufficient reading content.'}]});
  assert.equal(draft.status,202);
  assert.equal((await call('/api/books?section=sahaba&language=bn')).body.data.length,0,'draft must stay private');
  const approved=await call('/api/admin/content-requests/'+draft.body.data.requestId,'PATCH',{decision:'approve',revision:1},'super_admin');
  assert.equal(approved.status,200);assert.equal(approved.body.data.published,true);
  const slug=approved.body.data.slug;
  for(const language of ['en','bn','bn-BD']){
   const result=await call('/api/books?section=sahaba&language='+language);
   assert.equal(result.body.data.length,1,'Sahaba fallback must not be blocked by a Bangla general book');
   assert.equal(result.body.data[0].slug,slug);assert.equal(result.body.data[0].published,true);
  }
  const detail=await call('/api/books/'+slug);assert.equal(detail.status,200);assert.equal(detail.body.data.pages[0].title,'Life');
  assert.equal(pending.rows.filter(row=>row.status==='approved').length,1); assert.equal(pending.rows.filter(row=>row.status==='pending' || row.status==='processing').length,0);
 }finally{await new Promise(r=>server.close(r));}
});
