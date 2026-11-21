const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { DEFAULT_API, getApiBase, resolveAsset, createAppHandler } = require('../local-app.cjs');

test('API configuration accepts HTTPS and local development only', () => {
  assert.equal(DEFAULT_API, 'https://api.deenislam.app');
  assert.equal(getApiBase(true), DEFAULT_API);
  assert.equal(getApiBase(false), 'http://localhost:6002');
  assert.equal(getApiBase(true, 'http://localhost:6002'), 'http://localhost:6002');
  assert.equal(getApiBase(false, 'http://localhost:6002'), 'http://localhost:6002');
  for (const url of ['http://example.com', 'https://user:password@example.com', 'file:///secret', 'https://example.com/api', 'https://example.com/?token=secret']) assert.throws(() => getApiBase(false, url));
});

test('local assets cannot escape their bundle directory', () => {
  const root = path.join(os.tmpdir(), 'deen-test');
  assert.equal(resolveAsset(root, '/assets/main.js'), path.join(root, 'assets/main.js'));
  for (const url of ['/../secret', '/%2e%2e%2fsecret', '/..%5csecret', '/C:/secret', '/%00', '/%bad']) assert.equal(resolveAsset(root, url), null);
});

test('UI and deep routes work offline; missing assets remain 404', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'deen-ui-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'index.html'), '<h1>Local Deen Islam</h1>');
  const handler = createAppHandler({ root, apiBase: DEFAULT_API, fetchApi: () => { throw new Error('offline'); } });
  for (const route of ['/', '/quran/1', '/hadith']) {
    const response = await handler(new Request('deen://app' + route));
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Local Deen Islam/);
    assert.match(response.headers.get('content-security-policy'), /object-src 'none'/);
  }
  assert.equal((await handler(new Request('deen://app/assets/missing.js'))).status, 404);
  assert.equal((await handler(new Request('deen://attacker/'))).status, 403);
  assert.equal((await handler(new Request('deen://app/api/quran/surahs'))).status, 503);
});

test('API proxy preserves authentication and body with a fixed backend', async () => {
  let captured;
  const handler = createAppHandler({ root: '', apiBase: 'https://api.example.com', fetchApi: async (url, options) => {
    captured = { url, ...options };
    return Response.json({ ok: true });
  } });
  const response = await handler(new Request('deen://app/api/login?language=bn', {
    method: 'POST', headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json', Origin: 'deen://app' },
    body: JSON.stringify({ email: 'test@example.com' }),
  }));
  assert.equal(captured.url, 'https://api.example.com/api/login?language=bn');
  assert.equal(captured.headers.get('authorization'), 'Bearer test-token');
  assert.equal(captured.headers.has('origin'), false);
  assert.equal(JSON.parse(captured.body.toString()).email, 'test@example.com');
  assert.equal(captured.redirect, 'error');
  assert.deepEqual(await response.json(), { ok: true });
});
test('website HTML cannot masquerade as content API JSON', async()=>{
 const handler=createAppHandler({root:'',apiBase:DEFAULT_API,fetchApi:async()=>new Response('<html>Not found</html>',{status:404,headers:{'Content-Type':'text/html'}})});
 const response=await handler(new Request('deen://app/api/quran/surahs'));
 assert.equal(response.status,502);
 assert.equal((await response.json()).message,'The content server is unavailable. Please try again later.');
});
