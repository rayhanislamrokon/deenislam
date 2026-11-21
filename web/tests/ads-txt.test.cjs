const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
test('ads.txt route and public asset contain the same inline plain text', async () => {
  const root = path.join(__dirname,'..');
  const exports = {};
  const source = fs.readFileSync(path.join(root,'app/ads.txt/route.ts'),'utf8');
  const code = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(code,{exports,Response});
  for(const response of [exports.GET(),exports.HEAD()]) {
    assert.equal(response.status,200);
    assert.equal(response.headers.get('content-type'),'text/plain; charset=utf-8');
    assert.equal(response.headers.get('content-disposition'),'inline');
  }
  assert.match(await exports.GET().text(),/^google\.com, pub-8168876753473960, DIRECT, f08c47fec0942fa0\n$/);
  assert.equal(fs.readFileSync(path.join(root,'public/ads.txt'),'utf8').trim(),(await exports.GET().text()).trim());
  assert.equal(await exports.HEAD().text(),'');
});
