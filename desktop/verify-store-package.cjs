const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { createReadStream } = require('node:fs');
const assert = require('node:assert/strict');
const unzipper = require('unzipper');
const { DOMParser } = require('@xmldom/xmldom');
const identity = require('./store-identity.json');

(async () => {
  const file = process.argv[2] || path.join(__dirname, 'dist/store', `Deen-Islam-Store-${identity.version}-x64.appx`);
  const archive = await unzipper.Open.file(file);
  const entries = new Map(archive.files.map(entry => [decodeURIComponent(entry.path), entry]));
  const xml = (await entries.get('AppxManifest.xml').buffer()).toString('utf8');
  const document = new DOMParser().parseFromString(xml, 'text/xml');
  const tag = name => document.getElementsByTagName(name)[0];
  assert.equal(tag('Identity').getAttribute('Name'), identity.identityName);
  assert.equal(tag('Identity').getAttribute('Publisher'), identity.publisher);
  assert.equal(tag('PublisherDisplayName').textContent, identity.publisherDisplayName);
  assert.equal(tag('DisplayName').textContent, identity.displayName);
  assert.equal(tag('uap:VisualElements').getAttribute('DisplayName'), identity.displayName);
  assert.equal(tag('Identity').getAttribute('Version'), `${identity.version}.0`);
  assert.equal(tag('Identity').getAttribute('ProcessorArchitecture'), 'x64');
  assert.equal(tag('Application').getAttribute('Id'), identity.applicationId);
  for (const name of ['assets/StoreLogo.png','assets/Square44x44Logo.png','assets/Square150x150Logo.png','assets/Wide310x150Logo.png','app/Deen Islam.exe','app/resources/app.asar','AppxBlockMap.xml','[Content_Types].xml']) {
    assert.ok(entries.has(name), `Missing package entry: ${name}`);
  }
  await fs.writeFile(path.join(path.dirname(file), 'Verified-AppxManifest.xml'), xml);
  const hash = crypto.createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const sha256 = hash.digest('hex');
  await fs.writeFile(file + '.sha256', `${sha256}  ${path.basename(file)}\n`);
  console.log(JSON.stringify({package:file,version:`${identity.version}.0`,displayName:identity.displayName,identity:identity.identityName,publisher:identity.publisher,architecture:'x64',files:entries.size,bytes:(await fs.stat(file)).size,sha256}, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
