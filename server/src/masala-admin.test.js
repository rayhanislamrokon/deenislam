const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { createMasalaRouter } = require('./masala-admin');
test('admin save/update publishes ordered parts and rich-text pages to the public API', async () => {
 const docs = [];
 const collection = {
  find(query) { return { sort() { return this; }, toArray: async () => docs.filter(doc => !query.published || doc.published) }; },
  insertOne: async doc => { const _id = new ObjectId(); docs.push({ ...doc, _id }); return { insertedId: _id }; },
  updateOne: async (query, update) => { const doc = docs.find(d => String(d._id) === String(query._id)); if(doc)Object.assign(doc,update.$set); return { matchedCount: doc ? 1 : 0 }; },
 };
 const app = express(); app.use(express.json()); app.use(createMasalaRouter(() => collection, '', 'test-secret'));
 const server = app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
 const base = `http://127.0.0.1:${server.address().port}`;
 const headers = { 'Content-Type':'application/json', Authorization:'Bearer '+jwt.sign({role:'super_admin'},'test-secret') };
 const body = { title:'Prayer',categoryKey:'Prayer',language:'en',published:true,icon:'Landmark',topics:[{id:'topic',title:'Parts',parts:[{id:'part',title:'Preparation',pages:[{markdown:'<h2>Page one</h2>'},{markdown:'<p style="color:green">Page two</p>'}]}]}] };
 try {
  let response=await fetch(base+'/api/admin/masala',{method:'POST',headers,body:JSON.stringify(body)}); assert.equal(response.status,200); const saved=(await response.json()).data;
  response=await fetch(base+'/api/masala');let rows=(await response.json()).data;assert.equal(rows.length,1);assert.equal(rows[0].topics[0].parts[0].pages[1].markdown,body.topics[0].parts[0].pages[1].markdown);
  await fetch(base+'/api/admin/masala/'+saved.id,{method:'PUT',headers,body:JSON.stringify({...body,title:'Updated prayer',customIcon:'https://example.com/icon.png'})});
  response=await fetch(base+'/api/masala');rows=(await response.json()).data;assert.equal(rows[0].title,'Updated prayer');assert.equal(rows[0].customIcon,'https://example.com/icon.png');
  await fetch(base+'/api/admin/masala/'+saved.id,{method:'PUT',headers,body:JSON.stringify({...body,published:false})});
  response=await fetch(base+'/api/masala');assert.equal((await response.json()).data.length,0);
 } finally { await new Promise(resolve=>server.close(resolve)); }
});
