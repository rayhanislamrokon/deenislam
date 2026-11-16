const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const code = ts.transpileModule(fs.readFileSync(require('node:path').join(__dirname, '../app/lib/masala-data.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const sandbox = { exports: {} }; vm.runInNewContext(code, sandbox);
const { masalaCategories, masalaParts, masalaMatches, masalaHtml } = sandbox.exports;
const category = { id: 'saved', title: 'Prayer rules', categoryKey: 'Prayer', language: 'en', published: true, customIcon: 'https://example.com/icon.png', topics: [{ id: 't1', title: 'Parts', parts: [{ id: 'p1', title: 'Wudu', reference: 'Source', pages: [{ number: 1, markdown: '<h2>First page</h2>' }, { number: 2, text: '<p>Second page</p>' }] }] }] };
test('admin card overrides default and pages retain their formatting', () => {
 const categories = masalaCategories([category], 'en-US');
 assert.equal(categories.filter(c => c.categoryKey === 'Prayer').length, 1);
 assert.equal(categories.find(c => c.id === 'saved').customIcon, category.customIcon);
 const parts = masalaParts(category); assert.equal(parts[0].pages.length, 2);
 assert.equal(parts[0].pages[1].markdown, '<p>Second page</p>');
 assert.equal(masalaMatches(category, parts[0], 'second page'), true);
});
test('hidden cards, drafts and other languages never leak into selected content', () => {
 const categories = masalaCategories([{ ...category, hidden: true }, { ...category, id: 'draft', categoryKey: 'custom', published: false }, { ...category, id: 'bengali', language: 'bn' }], 'en');
 assert.equal(categories.some(c => c.categoryKey === 'Prayer'), false);
 assert.equal(categories.some(c => ['draft', 'bengali'].includes(c.id)), false);
});
test('custom category and legacy single-page content work', () => {
 const custom = { ...category, id: 'custom', categoryKey: 'custom', title: 'Transactions', topics: [{ id: 't', parts: [{ id: 'p', title: 'Trading', content: 'Legacy text' }] }] };
 assert.equal(masalaCategories([custom], 'en').length, 7);
 assert.equal(masalaParts(custom)[0].pages[0].markdown, 'Legacy text');
});
test('rendering preserves formatting but removes executable markup', () => {
 const html = masalaHtml('<h2 style="color:green">Title</h2><script>alert(1)</script><img src="https://example.com/a.png" onerror="alert(1)">');
 assert.ok(html.includes('style="color:green"'));
 assert.ok(!html.includes('<script')); assert.ok(!html.includes('onerror'));
 assert.equal(masalaHtml('a < b'), '<p>a &lt; b</p>');
});
