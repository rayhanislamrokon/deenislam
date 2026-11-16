const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const exportsObject = {};
const source = fs.readFileSync(require('node:path').join(__dirname,'../app/lib/interactionInsights.ts'),'utf8');
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:exportsObject});
const { isUnresponsiveClick, createScrollInsight } = exportsObject;

test('dead-click heuristic excludes UI responses, navigation, scrolling, focus and hidden pages', () => {
  const state = { revision:3,url:'https://example.test/quran',scrollY:100,focus:{},visible:true };
  assert.equal(isUnresponsiveClick(state,{...state}),true);
  for(const change of [{revision:4},{url:'https://example.test/hadith'},{scrollY:140},{focus:{}},{visible:false}]) assert.equal(isUnresponsiveClick(state,{...state,...change}),false);
});
test('normal scrolling, small jitter and slow direction changes are not excessive scrolling', () => {
  const insight = createScrollInsight();
  for(let i=1;i<=20;i++) assert.equal(insight.record(i*100,i*100,800),false);
  insight.reset(0);
  for(let i=1;i<30;i++) assert.equal(insight.record(i%2,20000+i*100,800),false);
  insight.reset(0);
  for(let i=1;i<10;i++) assert.equal(insight.record(i%2?500:0,i*9000,800),false);
});
test('rapid long-distance reversals produce an episode with cooldown and route reset', () => {
  const insight = createScrollInsight();
  const detected=[];
  for(let i=1;i<=12;i++) if(insight.record(i%2?500:0,i*500,800))detected.push(i);
  assert.deepEqual(detected,[6]);
  insight.reset(0);
  for(let i=1;i<=5;i++) assert.equal(insight.record(i%2?500:0,10000+i*500,800),false);
  assert.equal(insight.record(0,13000,800),true);
});
