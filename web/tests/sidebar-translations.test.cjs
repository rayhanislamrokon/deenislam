const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const packs = require('../app/data/uiTranslations.json');
const nativePacks = require('../../app/src/data/uiTranslations.json');
const keys = ['About Us','Features','Scholars','Blogs','Help Center','Contact','Privacy Policy','Terms & Conditions'];
const catalog = fs.readFileSync(path.join(root,'web/app/data/homeLanguages.ts'),'utf8');
const codes = [...catalog.matchAll(/code:\s*"([^"]+)"/g)].map(match=>match[1]);

test('every selectable language has the new sidebar labels on web and app',()=>{
  for(const code of codes)for(const table of [packs,nativePacks])for(const key of keys){
    assert.equal(typeof table[code]?.[key],'string',`${code}: ${key}`);
    assert.ok(table[code][key].trim(),`${code}: ${key} is empty`);
    assert.ok(!table[code][key].includes('\ufffd'),`${code}: corrupt text`);
  }
});

test('old API English placeholders cannot replace bundled sidebar translations',async()=>{
  const source=fs.readFileSync(path.join(root,'web/app/services/webTranslation.ts'),'utf8');
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  const exports={};
  vm.runInNewContext(code,{exports,Date,require:()=>({default:packs}),fetch:async()=>({ok:true,json:async()=>({data:{strings:{...Object.fromEntries(keys.map(key=>[key,key])),Home:null}}})})});
  for(const language of codes){
    const result=await exports.loadWebTranslationPack('',language);
    if(language==='en')continue;
    for(const key of keys)assert.ok(result[key],`${language}: ${key}`);
    if(packs[language]?.['About Us']!=='About Us')assert.notEqual(result['About Us'],'About Us',language);
  }
});
