const { test } = require('node:test');
const assert = require('node:assert/strict');
const { detectClient } = require('./client-detection');
const android = 'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
for (const [name, ua, hints, expected] of [
  ['Windows Chrome', windows, {}, { browser: 'Chrome', os: 'Windows', device: 'Desktop' }],
  ['Windows Edge', windows + ' Edg/130.0', {}, { browser: 'Microsoft Edge' }],
  ['Opera', windows + ' OPR/110.0', {}, { browser: 'Opera' }],
  ['Samsung Internet', android + ' SamsungBrowser/24.0', {}, { browser: 'Samsung Internet', os: 'Android', device: 'Mobile' }],
  ['UC browser', android + ' UCBrowser/13.0', {}, { browser: 'UC Browser' }],
  ['iPhone Safari', iphone, {}, { browser: 'Safari', os: 'iOS', device: 'Mobile' }],
  ['Chrome iOS', iphone + ' CriOS/120.0', {}, { browser: 'Chrome', os: 'iOS' }],
  ['Firefox iOS', iphone + ' FxiOS/120.0', {}, { browser: 'Firefox' }],
  ['Edge iOS', iphone + ' EdgiOS/120.0', {}, { browser: 'Microsoft Edge' }],
  ['iPad desktop mode', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15', { maxTouchPoints: 5 }, { device: 'Tablet', os: 'iOS' }],
  ['Android tablet', android.replace(' Mobile', ''), {}, { device: 'Tablet' }],
  ['Android webview', android.replace('Android 13;', 'Android 13; wv;'), {}, { browser: 'Android WebView' }],
  ['Facebook app', android + ' [FBAN/FB4A;FBAV/420.0;]', {}, { browser: 'Facebook in-app' }],
  ['Instagram app', iphone + ' Instagram 300.0', {}, { browser: 'Instagram in-app' }],
  ['WeChat', android + ' MicroMessenger/8.0', {}, { browser: 'WeChat' }],
  ['TV', 'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 SamsungBrowser/4.0 TV Safari/537.36', {}, { device: 'TV' }],
  ['Console', 'Mozilla/5.0 (PlayStation 4 3.11) AppleWebKit/537.73', {}, { device: 'Console' }],
  ['Chrome OS', windows.replace('Windows NT 10.0; Win64; x64', 'X11; CrOS x86_64 14541.0.0'), {}, { os: 'Chrome OS', device: 'Desktop' }],
  ['Linux Firefox', 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0', {}, { browser: 'Firefox', os: 'Linux', device: 'Desktop' }],
  ['Brave hints', windows, { brands: [{ brand: 'Chromium' }, { brand: 'Brave' }] }, { browser: 'Brave' }],
  ['unknown', 'private-client', {}, { browser: 'Unknown', os: 'Unknown', device: 'Unknown' }],
]) test(name, () => { const result = detectClient(ua, hints); for (const key of Object.keys(expected)) assert.equal(result[key], expected[key], key); });
