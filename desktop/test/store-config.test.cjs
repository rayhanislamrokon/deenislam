const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../electron-builder.store.cjs');
const identity = require('../store-identity.json');

test('Store manifest configuration preserves the supplied Partner Center identity', () => {
  assert.equal(config.appx.identityName, 'DIGITALNEXGEN.21795EE0CCB5C');
  assert.equal(config.appx.publisher, 'CN=5F3C989B-3D1F-4D13-A7C0-043FDB602525');
  assert.equal(config.appx.publisherDisplayName, 'DIGITAL NEXGEN');
  assert.equal(config.appx.displayName, 'Deen Islam - Quran, Hadith, Prayer Times & Islamic App');
  assert.equal(identity.packageFamilyName, identity.identityName + '_wvb124md8hm06');
  assert.equal(identity.storeId, '9NDQ1TL405RW');
  assert.match(config.appx.applicationId, /^[A-Za-z][A-Za-z0-9.]*$/);
  assert.ok(Number(config.extraMetadata.version.split('.')[0]) > 0);
  assert.equal(config.appx.setBuildNumber, false);
  assert.ok(config.files.includes('store-identity.json'));
  assert.notEqual(config.directories.output, require('../package.json').build.directories.output);
});

test('Store tiles use the application artwork rather than sample builder assets', () => {
  for (const [name, width, height] of [
    ['StoreLogo.png',50,50], ['Square44x44Logo.png',44,44],
    ['Square150x150Logo.png',150,150], ['Wide310x150Logo.png',310,150],
  ]) {
    const image = fs.readFileSync(path.join(__dirname, '../build/appx', name));
    assert.equal(image.readUInt32BE(16), width, name);
    assert.equal(image.readUInt32BE(20), height, name);
  }
});
