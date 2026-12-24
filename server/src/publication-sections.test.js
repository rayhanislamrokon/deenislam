const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const jwt=require('jsonwebtoken');
const {memoryCollection}=require('../test-support/memory-collection');
const {createAdminAccess}=require('./admin-access');
const {createContentApprovalRouter}=require('./content-approval');
const {createAppAdminRouter}=require('./admin-panel');
const {createBooksRouter}=require('./books-admin');
const {createPrayerTimingSettingsRouter}=require('./prayer-timing-settings');
const secret='publication-sections-test';
test('prayer timing changes apply to the selected time zone only after approval', async () => {
  const settings = memoryCollection();
  const requests = memoryCollection();
  const admins = { findOne: async ({ email }) => ({
    email, active: true, role: email === 'super@test.local' ? 'super_admin' : 'admin',
    permissions: ['daily_prayer.manage'],
  }) };
  const app = express();
  let approval;
  app.use(express.json(), createAdminAccess(() => admins, secret, ''));
  app.use((req, res, next) => approval(req, res, next));
  app.use(createPrayerTimingSettingsRouter(() => settings));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const port = server.address().port;
  approval = createContentApprovalRouter(() => requests, secret, port);
  const call = (path, method = 'GET', body, email = 'editor@test.local') => fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt.sign({ role: 'admin', email }, secret)}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const path = '/api/admin/daily-prayer/timing-settings/Asia%2FDhaka';
  const publicPath = '/api/prayer-timing-settings?timeZone=';
  const offsets = { Fajr: -3, Sunrise: 0, Dhuhr: 2, Asr: 0, Maghrib: 1, Isha: 0 };
  try {
    const queued = await call(path, 'PUT', { offsets });
    assert.equal(queued.status, 202);
    assert.deepEqual((await (await call(publicPath + 'Asia%2FDhaka')).json()).data.offsets, {});
    const { data: { requestId } } = await queued.json();
    const approved = await call(`/api/admin/content-requests/${requestId}`, 'PATCH', { decision: 'approve', revision: 1 }, 'super@test.local');
    assert.equal(approved.status, 200, await approved.text());
    assert.deepEqual((await (await call(publicPath + 'Asia%2FDhaka')).json()).data.offsets, offsets);
    assert.deepEqual((await (await call(publicPath + 'Europe%2FLondon')).json()).data.offsets, {});
    const londonOffsets = { ...offsets, Fajr: 5 };
    const londonPath = '/api/admin/daily-prayer/timing-settings/Europe%2FLondon';
    const london = await call(londonPath, 'PUT', { offsets: londonOffsets, endOffsets: { Fajr: -4, Isha: 0 } }, 'super@test.local');
    assert.equal(london.status, 200);
    assert.deepEqual((await (await call(publicPath + 'Europe%2FLondon')).json()).data.offsets, londonOffsets);
    assert.deepEqual((await (await call(publicPath + 'Europe%2FLondon')).json()).data.endOffsets, { Fajr: -4, Isha: 0 });
    assert.equal((await call(londonPath, 'PUT', { offsets: londonOffsets }, 'super@test.local')).status, 200);
    assert.deepEqual((await (await call(publicPath + 'Europe%2FLondon')).json()).data.endOffsets, { Fajr: -4, Isha: 0 });
    assert.deepEqual((await (await call(publicPath + 'Asia%2FDhaka')).json()).data.offsets, offsets);
    assert.equal((await call(path, 'PUT', { offsets: { ...offsets, Fajr: 31 } }, 'super@test.local')).status, 400);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
const factories={masala:'createMasalaRouter',prophets:'createProphetsRouter','islamic-history':'createIslamicHistoryRouter','islamic-lifestyle':'createLifestyleRouter',blogs:'createBlogsRouter',duas:'createDuaRouter'};
factories.hadith='createHadithRouter';factories.tafsir='createTafsirRouter';
const modules={'islamic-lifestyle':'lifestyle',blogs:'blog',duas:'dua'};
const cases=[];
for(const category of ['Books','PDF Books','Amol','Sahaba','Male Sahaba','Female Sahabiyat'])cases.push({name:'Library '+category,root:'library-books',permission:category==='PDF Books'?'pdf_books.manage':category==='Amol'?'amol.manage':category.includes('Sahab')?'sahaba.manage':'books.manage',body:{category,title:'Publication '+category,language:'English',languageCode:'en',content:'A complete editorial layout sample for the publication regression test.',published:true},publicPath:'/api/books?language=bn'});
for(const category of ['Prayer','Fasting','Zakat','Hajj & Umrah','Marriage & Family','Halal & Haram'])cases.push({name:'Masala '+category,root:'masala',permission:'masala.manage',body:{title:'Publication '+category,categoryKey:category,language:'bn',published:true,topics:[{title:'Topic',parts:[{title:'Part',pages:[{markdown:'Publication reader content'}]}]}]},publicPath:'/api/masala'});
for(const root of ['prophets','islamic-history','islamic-lifestyle','blogs','duas'])cases.push({name:root,root,permission:({'islamic-history':'islamic_history.manage','islamic-lifestyle':'lifestyle.manage',blogs:'blogs.manage',duas:'duas.manage'})[root]||root+'.manage',body:{title:'Publication sample',titleEn:'Publication sample',name:'Publication sample',language:'en',published:true,kind:'category',section:'General Muslim Life',arabic:'الحمد لله',meaning:'Publication meaning',key:'publication-dua'},publicPath:'/api/'+(root==='duas'?'duas/admin-content':root)+'?language=bn'});
for(const root of ['about-content','privacy-content','terms-content','help-content'])cases.push({name:root,root,permission:root==='about-content'?'about.manage':'privacy.manage',method:'PUT',body:{title:'Publication sample',body:'Publication page body',published:true},publicPath:'/api/'+root,settings:true});
cases.push({name:'Home event',root:'home-events',permission:'notifications.manage',body:{title:'Publication event',eventDate:'2099-01-01',published:true},publicPath:'/api/home-events'});
cases.push({name:'Homepage popup without a title',root:'homepage-popup',method:'PUT',permission:'notifications.manage',body:{enabled:true,imageUrl:'https://example.test/Publication.webp',animation:'zoom'},publicPath:'/api/homepage-popup'});
cases.push({name:'Hadith collection',root:'hadith',path:'hadith/collections',permission:'hadith.manage',body:{collectionId:'publication',collectionName:'Publication collection',published:true},publicPath:'/api/hadith/collection-cards'});
cases.push({name:'Hadith text',root:'hadith',permission:'hadith.manage',body:{collectionId:'publication',collectionName:'Publication collection',hadithNumber:'1',language:'en',text:'Publication hadith text',published:true},publicPath:'/api/hadith/admin-content?language=bn'});
cases.push({name:'Tafsir source',root:'tafsir',path:'tafsir/sources',permission:'tafsir.manage',body:{sourceId:'publication',name:'Publication source',language:'en',published:true},publicPath:'/api/tafsir/sources?language=en'});
cases.push({name:'Daily prayer tasks',root:'daily-prayer',path:'daily-prayer/2099-01-01',method:'PUT',permission:'daily_prayer.manage',body:{published:true,tasks:[{title:'Publication task',type:'goodDeed'}]},publicPath:'/api/daily-prayer/today?date=2099-01-01'});
for(const scenario of cases)scenario.body=JSON.parse(JSON.stringify(scenario.body).replaceAll('Publication','PublishRegressionMarker'));
for(const scenario of cases)test((scenario.root==='homepage-popup'?'Super Admin manages ':'approval publishes ')+scenario.name+' through its real route',async()=>{
 const store=memoryCollection(),pending=memoryCollection(),settings=memoryCollection();
 const admins={findOne:async q=>({active:true,email:q.email,role:q.email==='super@test.local'?'super_admin':'admin',permissions:[scenario.permission]})};
 const app=express();app.use(express.json());app.use(createAdminAccess(()=>admins,secret,'',()=>store));let approval;
 app.use((req,res,next)=>approval(req,res,next));
 if(scenario.root==='library-books'){
  const empty=()=>memoryCollection();app.use(createAppAdminRouter(empty,empty,()=>store,()=>admins,empty,empty,empty,empty,empty,'',{jwtSecret:secret}));app.use(createBooksRouter(()=>store,''));
 }else if(scenario.settings){const name='create'+scenario.root.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join('')+'Router';app.use(require('./'+scenario.root+'-admin')[name](()=>settings,secret));}
 else if(scenario.root==='home-events')app.use(require('./home-events-admin').createHomeEventsRouter(()=>store,secret));
 else if(scenario.root==='homepage-popup')app.use(require('./homepage-popup').createHomepagePopupRouter(()=>settings));
 else if(scenario.root==='daily-prayer')app.use(require('./daily-prayer-admin').createDailyPrayerRouter(()=>store,secret));
 else app.use(require('./'+(modules[scenario.root]||scenario.root)+'-admin')[factories[scenario.root]](()=>store,'',secret));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const port=server.address().port;
 const originalFetch=global.fetch;
 if(scenario.root==='tafsir')global.fetch=(url,options)=>String(url).startsWith('http://127.0.0.1:')?originalFetch(url,options):Promise.resolve(Response.json({tafsirs:[]}));
 approval=createContentApprovalRouter(()=>pending,secret,port);
 const call=async(path,method='GET',body,superAdmin=false)=>{const response=await fetch(`http://127.0.0.1:${port}${path}`,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+jwt.sign({role:'admin',adminRole:superAdmin?'super_admin':'admin',email:superAdmin?'super@test.local':'editor@test.local',permissions:[scenario.permission]},secret)},...(body?{body:JSON.stringify(body)}:{})});return{status:response.status,body:await response.json()};};
 try{
  if(scenario.root==='homepage-popup'){
   const path='/api/admin/homepage-popup';
   assert.equal((await call(path,'PUT',scenario.body)).status,403);
   assert.equal((await call(path+'/logo-upload','POST',{})).status,403);
   assert.equal((await call(path,'DELETE')).status,403);
   assert.equal((await call(path,'PUT',scenario.body,true)).status,200);
   assert.equal((await call(scenario.publicPath)).body.data.animation,'zoom');
   assert.equal((await call(path,'DELETE',undefined,true)).status,200);
   assert.equal((await call(scenario.publicPath)).body.data,null);
   return;
  }
  const queued=await call('/api/admin/'+(scenario.path||scenario.root),scenario.method||'POST',scenario.body);assert.equal(queued.status,202,JSON.stringify(queued));
  assert.equal(JSON.stringify((await call(scenario.publicPath)).body).includes('PublishRegressionMarker'),false,'draft leaked');
  const approved=await call('/api/admin/content-requests/'+queued.body.data.requestId,'PATCH',{decision:'approve',revision:1},true);assert.equal(approved.status,200,JSON.stringify(approved));
  const published=await call(scenario.publicPath);assert.equal(published.status,200,JSON.stringify(published));assert.ok(JSON.stringify(published.body).includes('PublishRegressionMarker'),JSON.stringify(published));assert.equal(pending.rows.filter(row=>row.status==='approved').length,1); assert.equal(pending.rows.filter(row=>row.status==='pending' || row.status==='processing').length,0);
 }finally{global.fetch=originalFetch;await new Promise(r=>server.close(r));}
});

test('a page added to an existing book appears on all selected platforms only after approval', async () => {
  const books = memoryCollection();
  const requests = memoryCollection();
  const empty = () => memoryCollection();
  const getAdmins = () => ({
    findOne: async ({ email }) => ({
      active: true,
      email,
      role: email === 'super@test.local' ? 'super_admin' : 'admin',
      permissions: ['books.manage'],
    }),
  });
  const app = express();
  let approval;
  app.use(express.json(), createAdminAccess(getAdmins, secret, '', () => books));
  app.use((req, res, next) => approval(req, res, next));
  app.use(createAppAdminRouter(empty, empty, () => books, getAdmins, empty, empty, empty, empty, empty, '', { jwtSecret: secret }));
  app.use(createBooksRouter(() => books, ''));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const port = server.address().port;
  approval = createContentApprovalRouter(() => requests, secret, port);

  const save = (path, method, body, adminRole) => fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + jwt.sign({
        role: 'admin', adminRole,
        email: adminRole === 'super_admin' ? 'super@test.local' : 'editor@test.local',
        permissions: ['books.manage'],
      }, secret),
    },
    body: JSON.stringify(body),
  });
  const publicPage = async (slug, platform) => {
    const query = platform === 'mobile' ? '?client=mobile' : '';
    const headers = platform === 'desktop' ? { 'x-deen-client': 'desktop' } : {};
    const response = await fetch(`http://127.0.0.1:${port}/api/books/${slug}${query}`, { headers });
    assert.equal(response.status, 200, platform);
    return (await response.json()).data.pages[0].pages;
  };
  const targets = ['web', 'mobile', 'desktop'];
  const original = {
    title: 'Book review flow', category: 'Books', languageCode: 'en',
    content: '',
    published: true, publicationTargets: targets,
    pages: [{ title: 'Chapter 1', pages: [{ markdown: 'First page contains enough text for publication.' }] }],
  };
  const approve = requestId => save('/api/admin/content-requests/' + requestId, 'PATCH', {
    decision: 'approve', revision: 1,
  }, 'super_admin');
  try {
    const creation = await save('/api/admin/library-books', 'POST', original, 'admin');
    assert.equal(creation.status, 202);
    const created = await approve((await creation.json()).data.requestId);
    assert.equal(created.status, 200);
    const { slug } = (await created.json()).data;

    const edit = await save('/api/admin/library-books/' + slug, 'PUT', {
      ...original,
      pages: [{ title: 'Chapter 1', pages: [{ markdown: 'First page' }, { markdown: 'New page for review' }] }],
    }, 'admin');
    assert.equal(edit.status, 202);
    const { requestId } = (await edit.json()).data;
    for (const platform of targets) assert.equal((await publicPage(slug, platform)).length, 1, platform);
    const approved = await approve(requestId);
    assert.equal(approved.status, 200);
    for (const platform of targets) {
      const pages = await publicPage(slug, platform);
      assert.equal(pages.length, 2, platform);
      assert.match(JSON.stringify(pages[1]), /New page for review/, platform);
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
