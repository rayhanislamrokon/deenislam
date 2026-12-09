const {ObjectId}=require('mongodb');
const get=(row,key)=>key.split('.').reduce((v,k)=>v?.[k],row);
const set=(row,key,value)=>{const keys=key.split('.'),last=keys.pop();let target=row;for(const k of keys)target=target[k]??={};target[last]=value;};
function matches(row,query){return Object.entries(query).every(([key,value])=>{
 if(key==='$or')return value.some(q=>matches(row,q));
 if(key==='$and')return value.every(q=>matches(row,q));
 const actual=get(row,key);
 const includesAny = values => Array.isArray(actual) ? actual.some(item => values.includes(item)) : values.includes(actual);
 if(value instanceof RegExp)return value.test(String(actual||''));
 if(value&&typeof value==='object'&&!(value instanceof ObjectId)&&!(value instanceof Date))return Object.entries(value).every(([op,v])=>op==='$in'?includesAny(v):op==='$nin'?!includesAny(v):op==='$ne'?actual!==v:op==='$exists'?(actual!==undefined)===v:op==='$lte'?actual<=v:op==='$gte'?actual>=v:op==='$lt'?actual<v:op==='$gt'?actual>v:false);
 return String(actual)===String(value);
});}
function memoryCollection(initial=[]){
 const rows=initial;
 const update=(q,u,options={})=>{let row=rows.find(r=>matches(r,q)),created=false;if(!row&&options.upsert){row={_id:new ObjectId(),...Object.fromEntries(Object.entries(q).filter(([k,v])=>!k.startsWith('$')&&(typeof v!=='object'||v instanceof ObjectId)))};rows.push(row);created=true;}if(!row)return null;
 if(created)for(const [k,v]of Object.entries(u.$setOnInsert||{}))set(row,k,v);
 for(const[k,v]of Object.entries(u.$set||{}))set(row,k,v);
 for(const[k,v]of Object.entries(u.$inc||{}))set(row,k,(get(row,k)||0)+v);return row;};
 return{rows,findOne:async(q)=>rows.find(r=>matches(r,q))||null,find(q={}){let limit=Infinity;return{sort(){return this;},limit(n){limit=n;return this;},toArray:async()=>rows.filter(r=>matches(r,q)).slice(0,limit)};},countDocuments:async(q={})=>rows.filter(r=>matches(r,q)).length,
 insertOne:async doc=>{const _id=doc._id||new ObjectId();rows.push({...doc,_id});return{insertedId:_id};},
 updateOne:async(q,u,o)=>({matchedCount:update(q,u,o)?1:0,modifiedCount:1}),findOneAndUpdate:async(q,u,o)=>update(q,u,o),
 bulkWrite:async operations=>{for(const item of operations){if(item.updateOne)update(item.updateOne.filter,item.updateOne.update,{upsert:item.updateOne.upsert});}return{acknowledged:true};},
 deleteOne:async q=>{const i=rows.findIndex(r=>matches(r,q));if(i>=0)rows.splice(i,1);return{deletedCount:i>=0?1:0};}};
}
module.exports={memoryCollection};
