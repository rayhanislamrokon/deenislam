const { test } = require('node:test');
const assert = require('node:assert/strict');
const { HOME_URL, getStartUrl, isInternal, isExternal } = require('../navigation.cjs');

test('development and packaged apps load local UI, never a website override', () => {
  assert.equal(HOME_URL, 'deen://app/');
  assert.equal(getStartUrl(true, 'https://deenislam.app'), HOME_URL);
  assert.equal(getStartUrl(false, 'http://localhost:6080'), HOME_URL);
});
test('custom scheme navigation only trusts the exact app origin', () => {
  assert.equal(isInternal('deen://app/quran/1', HOME_URL), true);
  for (const url of ['deen://attacker/quran', 'file:///test', 'https://deenislam.app', 'deen://app.attacker/', 'deen://user@app/', 'other://app/', 'invalid']) {
    assert.equal(isInternal(url, HOME_URL), false);
  }
});
test('external links cannot launch arbitrary protocols', () => {
  for (const url of ['https://example.com', 'mailto:help@example.com', 'tel:+123']) assert.equal(isExternal(url), true);
  for (const url of ['file:///secret', 'javascript:alert(1)', 'powershell:test', 'http://example.com']) assert.equal(isExternal(url), false);
});
