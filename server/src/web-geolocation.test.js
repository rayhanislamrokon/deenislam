const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createWebGeolocation } = require('./web-geolocation');
test('public visitor lookup fills region/city and reuses cached results', async () => {
  let calls = 0;
  const lookup = createWebGeolocation(() => '8.8.8.8', async () => '', async url => {
    calls++; assert.ok(url.endsWith('/8.8.8.8'));
    return { ok: true, json: async () => ({ countryCode: 'BD', regionName: 'Dhaka Division', cityName: 'Gazipur' }) };
  });
  const req = { socket: { remoteAddress: '127.0.0.1' }, body: {} };
  assert.equal(await lookup(req), 'BD');
  assert.deepEqual(req.insightLocation, { region: 'Dhaka Division', city: 'Gazipur' });
  await lookup(req); assert.equal(calls, 1); assert.equal(req.localNetworkCountry, undefined);
});
test('lookup failures retain available country without inventing a city', async () => {
  const lookup = createWebGeolocation(() => '8.8.8.8', async () => 'BD', async () => { throw Error('offline'); });
  const req = { socket: {}, body: {} };
  assert.equal(await lookup(req), 'BD');
  assert.deepEqual(req.insightLocation, { region: '', city: '' });
});
test('private clients do not get the server location without development opt-in', async () => {
  let calls = 0;
  const lookup = createWebGeolocation(() => '', async () => '', async () => { calls++; });
  assert.equal(await lookup({ socket: { remoteAddress: '127.0.0.1' }, body: {} }), '');
  assert.equal(calls, 0);
});
