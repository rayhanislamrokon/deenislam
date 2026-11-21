import fs from 'node:fs/promises';

// Only public UI labels are sent. Existing content and unrelated translations
// are preserved, and an unsupported language is never replaced by another one.
const root = new URL('../', import.meta.url);
const read = async path => JSON.parse(await fs.readFile(new URL(path, root), 'utf8'));
const files = ['web/app/data/uiTranslations.json', 'app/src/data/uiTranslations.json'];
const tables = await Promise.all(files.map(read));
const catalog = await fs.readFile(new URL('web/app/data/homeLanguages.ts', root), 'utf8');
const languages = [...catalog.matchAll(/code:\s*"([^"]+)"/g)].map(match => match[1]);
const phrases = {
  'About Us': 'About Us', Features: 'App features', Scholars: 'Islamic scholars',
  Blogs: 'Blogs', 'Help Center': 'Help Center', Contact: 'Contact Us',
  'Privacy Policy': 'Privacy Policy', 'Terms & Conditions': 'Terms and Conditions',
};
const base = ['Home','Qibla Direction','Nearby Mosques','Ramadan','Islamic Calendar','Knowledge','Community','Downloads','Bookmarks','Settings'];
const aliases = { ber: 'ber-Latn' };
const translate = async (text, from, to) => {
  const url = new URL('https://translate.googleapis.com/translate_a/single');
  for (const [key, value] of Object.entries({client:'gtx',sl:from,tl:to,dt:'t',q:text})) url.searchParams.set(key,value);
  const response = await fetch(url, {signal:AbortSignal.timeout(20000)});
  if (!response.ok) throw Error(`Translation HTTP ${response.status}`);
  const body = await response.json();
  if (!Array.isArray(body[0])) throw Error('Invalid translation response');
  return body[0].map(part=>part[0] || '').join('').trim().split(/\r?\n/).map(line=>line.trim());
};
const report = [];
const cachePath = new URL('.runtime/sidebar-translation-cache.json',root);
let cache = {}; try {cache = JSON.parse(await fs.readFile(cachePath,'utf8'));} catch {}
await fs.mkdir(new URL('.runtime/',root),{recursive:true});
let cursor = 0;
await Promise.all(Array.from({length:3},async()=>{
  while(cursor<languages.length){
    const language=languages[cursor++];
    const entries={...phrases};
    if(!tables[0][language]) for(const key of base)entries[key]=key;
    const keys=Object.keys(entries), source=Object.values(entries);
    try {
      let row=cache[language];
      if(!row || row.keys.join('|')!==keys.join('|')){
        const values=language==='en'?keys:await translate(source.join('\n'),'en',aliases[language]||language);
        if(values.length!==keys.length || values.some(value=>!value || value.includes('\ufffd')))throw Error('Missing, corrupted or misaligned labels');
        const back=language==='en'?source:await translate(values.join('\n'),aliases[language]||language,'en');
        if(back.length!==keys.length)throw Error('Back-translation alignment failed');
        row={language,keys,values,back,review:'Machine translated; back-translation recorded; native-speaker review outstanding'};
        cache[language]=row;
      }
      for(const table of tables){
        table[language]??={};
        keys.forEach((key,index)=>{if(!table[language][key])table[language][key]=row.values[index];});
      }
      report.push(row);
      console.log(language,'OK');
    }catch(error){report.push({language,error:error.message});console.log(language,error.message);}
  }
}));
await fs.writeFile(cachePath,JSON.stringify(cache,null,2)+'\n');
const corrections=await read('shared/sidebar-translation-corrections.json');
for(const table of tables)for(const [language,entries]of Object.entries(corrections))Object.assign(table[language]??={},entries);
for(let index=0;index<files.length;index++)await fs.writeFile(new URL(files[index],root),JSON.stringify(tables[index],null,2)+'\n');
await fs.writeFile(new URL('.runtime/sidebar-translation-review.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({languages:languages.length,translated:report.filter(row=>!row.error).length,failures:report.filter(row=>row.error)}));
