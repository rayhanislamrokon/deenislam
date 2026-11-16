const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

test('collector retries outages, handles missing randomUUID, tracks routes and survives remounts', async () => {
  const source = fs.readFileSync(require('node:path').join(__dirname, '../app/components/WebInsights.tsx'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const interactions = {};
  const helper = fs.readFileSync(require('node:path').join(__dirname, '../app/lib/interactionInsights.ts'), 'utf8');
  vm.runInNewContext(ts.transpileModule(helper, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { exports: interactions });
  const calls = [], metrics = [], intervals = [], effects = [], listeners = {}, documentListeners = {};
  let healthy = false;
  const window = { innerHeight: 800, scrollY: 0, addEventListener: (name, fn) => { listeners[name] = fn; }, setInterval: fn => intervals.push(fn) };
  const location = { pathname: '/', href: 'http://example.test/' };
  const sandbox = {
    exports: {}, require: name => name.includes('interactionInsights') ? interactions : name === 'react' ? { useEffect: fn => effects.push(fn) } : { onCLS: fn => metrics.push(fn), onLCP: fn => metrics.push(fn), onINP: fn => metrics.push(fn) },
    window, document: { documentElement: { scrollHeight: 1600 }, addEventListener(name, fn) { documentListeners[name] = fn; }, visibilityState: 'visible', referrer: '' }, location, navigator: { userAgent: 'Mozilla/5.0 Windows Chrome/130.0' },
    sessionStorage: { getItem: () => null, setItem() {} }, performance: { now: () => 100 }, URL, Blob,
    fetch: async (url, options) => { calls.push({ url, event: JSON.parse(options.body) }); if (!healthy) throw Error('offline'); return { ok: true, status: 202 }; },
  };
  vm.runInNewContext(code, sandbox);
  sandbox.exports.default(); effects.shift()();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls[0].url, '/api/web-insights');
  assert.match(calls[0].event.sessionId, /^web-/);
  healthy = true; intervals[1](); await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls[0].event.eventId, calls[1].event.eventId);
  metrics[0]({ name: 'LCP', value: 1200, id: 'metric-123456' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.at(-1).event.value, 1200);
  location.pathname = '/quran'; intervals[1](); await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.at(-1).event.path, '/quran');
  sandbox.exports.default(); effects.shift()(); assert.equal(intervals.length, 2);
  listeners.pageshow({ persisted: true }); await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.at(-1).event.type, 'page');
  documentListeners.click({ target: {} });
  listeners.error({ message: 'Cannot read value', error: { name: 'TypeError' }, filename: 'https://example.test/app.js', lineno: 17, colno: 3 });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.at(-1).event.errorName, 'TypeError');
  assert.equal(calls.at(-1).event.clickRelated, true);
  assert.equal(calls.at(-1).event.line, 17);
  listeners.unhandledrejection({ reason: new Error('Request failed') });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.at(-1).event.message, 'Request failed');
  intervals[0](); await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.at(-1).event.type, 'engagement');
  assert.equal(calls.at(-1).event.maxScroll, 50);
  const engagementId = calls.at(-1).event.eventId;
  const target = {};
  for(let i=0;i<3;i++) documentListeners.click({target});
  window.scrollY = 800; documentListeners.scroll();
  intervals[0](); await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.at(-1).event.eventId, engagementId);
  assert.equal(calls.at(-1).event.maxScroll, 100);
  assert.equal(calls.at(-1).event.rageClicks, 1);
  listeners.pagehide();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.at(-1).event.type, 'exit');
  assert.equal(calls.at(-1).event.path, '/quran');
});
