const { test } = require('node:test');
const assert = require('node:assert/strict');
const { trafficAttribution } = require('./traffic-attribution');
for(const [name,input,channel] of [
 ['direct',{},'Direct'],
 ['search',{referrer:'https://www.google.com/search?q=test'},'Organic search'],
 ['paid search',{source:'google',medium:'cpc',campaign:'ramadan'},'Paid search'],
 ['paid social',{source:'facebook',medium:'cpc'},'Paid social'],
 ['email',{source:'newsletter',medium:'email'},'Email'],
 ['social',{referrer:'https://m.facebook.com/post/1'},'Social'],
 ['referral',{referrer:'https://example.org/article'},'Referral'],
 ['custom campaign',{source:'partner',campaign:'eid'},'Other campaigns'],
 ['display',{source:'adnetwork',medium:'banner'},'Display'],
]) test(name,()=>assert.equal(trafficAttribution(input).channel,channel));
test('only hostname is retained from referrer and UTM campaign is preserved',()=>{
 const value=trafficAttribution({referrer:'https://example.org/private?token=secret',campaign:'eid',source:'newsletter',medium:'email'});
 assert.equal(value.referrer,'example.org');assert.equal(value.campaign,'eid');assert.equal(value.source,'newsletter');
});
