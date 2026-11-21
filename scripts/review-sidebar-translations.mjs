import fs from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const files=['web/app/data/uiTranslations.json','app/src/data/uiTranslations.json'];
const tables=await Promise.all(files.map(async file=>JSON.parse(await fs.readFile(new URL(file,root),'utf8'))));
const report=JSON.parse(await fs.readFile(new URL('.runtime/sidebar-translation-review.json',root),'utf8'));
// These back-translations changed the meaning (for example, "About Google",
// "Animal Services", "Private Police"). Retry with explicit UI context.
const repairs=[
 ['About Us','ban,kri,nr,ss,luo','Information about our organization'],
 ['Features','ay,bem,ny,eo,fj,luo,sm,sg','Functions of the application'],
 ['Scholars','lmo','Muslim religious scholars'],
 ['Blogs','om,rn,nr,nso,tn','Online blog articles'],
 ['Help Center','ak,yue','User support center'],
 ['Contact','ber','Contact our team'],
 ['Privacy Policy','crs','Policy for protecting personal data'],
 ['Terms & Conditions','gn,sg,ak','Terms of use of this website'],
];
async function translate(text,from,to){
 const url=new URL('https://translate.googleapis.com/translate_a/single');
 for(const [key,value]of Object.entries({client:'gtx',sl:from,tl:to,dt:'t',q:text}))url.searchParams.set(key,value);
 const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error(`HTTP ${response.status}`);
 return (await response.json())[0].map(part=>part[0]||'').join('').trim();
}
for(const [key,languages,source]of repairs)for(const language of languages.split(',')){
 const target=language==='ber'?'ber-Latn':language;
 const value=await translate(source,'en',target),back=await translate(value,target,'en');
 for(const table of tables)table[language][key]=value;
 const row=report.find(item=>item.language===language),index=row.keys.indexOf(key);
 row.values[index]=value;row.back[index]=back;
 (row.contextRepairs??=[]).push({key,source,value,back});
 console.log(language,key,'=>',back);
}
const corrections=JSON.parse(await fs.readFile(new URL('shared/sidebar-translation-corrections.json',root),'utf8'));
for(const table of tables)for(const [language,entries]of Object.entries(corrections))Object.assign(table[language]??={},entries);
for(let index=0;index<files.length;index++)await fs.writeFile(new URL(files[index],root),JSON.stringify(tables[index],null,2)+'\n');
await fs.writeFile(new URL('.runtime/sidebar-translation-review.json',root),JSON.stringify(report,null,2)+'\n');
await fs.writeFile(new URL('.runtime/sidebar-translation-cache.json',root),JSON.stringify(Object.fromEntries(report.filter(row=>!row.error).map(row=>[row.language,row])),null,2)+'\n');
