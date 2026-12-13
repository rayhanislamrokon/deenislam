const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { memoryCollection } = require('../test-support/memory-collection');
const { createMasalaRouter } = require('./masala-admin');

test('Masala category and content saves only update their own fields', async () => {
  const store = memoryCollection();
  const app = express();
  app.use(express.json(), createMasalaRouter(() => store, 'masala-test-key'));
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const url = `http://127.0.0.1:${server.address().port}/api/admin/masala`;
    async function request(path, method, body) {
      const response = await fetch(url + path, {
        method,
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'masala-test-key' },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      assert.equal(response.status, 200, result.message);
      return result.data;
    }
    const category = { saveScope: 'category', title: 'Prayer', language: 'en', published: true };
    const created = await request('', 'POST', category);
    assert.deepEqual(created.topics, []);

    const editedContent = await request(`/${created.id}/content`, 'PUT', {
      title: 'Stale title', language: 'bn', published: false,
      topics: [{ title: 'Parts', parts: [{
        title: 'When should I pray?',
        description: 'Prayer times',
        reference: 'Source reference',
        pages: [{ markdown: '<p>First answer page.</p>' }, { markdown: '<img src="https://example.com/answer.webp" alt="Answer diagram">' }],
      }] }],
    });
    assert.equal(editedContent.title, 'Prayer');
    assert.equal(editedContent.language, 'en');
    const [savedCategory] = await request('', 'GET');
    assert.equal(savedCategory.published, true);
    const renamed = await request(`/${created.id}`, 'PUT', {
      ...category, title: 'Prayer guidance', topics: [],
    });
    assert.equal(renamed.title, 'Prayer guidance');
    assert.equal(renamed.language, 'en');
    assert.equal(renamed.published, true);
    assert.equal(renamed.topics[0].parts[0].pages[0].markdown, '<p>First answer page.</p>');

    const content = await request(`/${created.id}/content`, 'GET');
    assert.equal(content.title, 'Prayer guidance');
    assert.deepEqual(content.topics, renamed.topics);

    const publicResponse = await fetch(`http://127.0.0.1:${server.address().port}/api/masala`);
    assert.equal(publicResponse.status, 200);
    const { data: [publicCategory] } = await publicResponse.json();
    const [publicPart] = publicCategory.topics[0].parts;
    assert.equal(publicPart.title, 'When should I pray?');
    assert.equal(publicPart.description, 'Prayer times');
    assert.equal(publicPart.reference, 'Source reference');
    assert.deepEqual(publicPart.pages.map(page => page.number), [1, 2]);
    assert.match(publicPart.pages[1].markdown, /answer\.webp/);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
