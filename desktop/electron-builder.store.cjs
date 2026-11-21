const { build } = require('./package.json');
const identity = require('./store-identity.json');

// Store packaging is isolated from the existing NSIS/portable targets.
module.exports = {
  ...build,
  directories: { ...build.directories, output: 'dist/store' },
  extraMetadata: { version: identity.version },
  toolsets: { winCodeSign: '1.1.0' },
  files: [...build.files, 'store-identity.json'],
  win: { ...build.win, target: [{ target: 'appx', arch: ['x64'] }] },
  appx: {
    identityName: identity.identityName,
    publisher: identity.publisher,
    publisherDisplayName: identity.publisherDisplayName,
    applicationId: identity.applicationId,
    displayName: identity.displayName,
    artifactName: 'Deen-Islam-Store-${version}-${arch}.${ext}',
    backgroundColor: '#064e3b',
    languages: ['en-US', 'bn-BD'],
    minVersion: '10.0.19041.0',
    maxVersionTested: '10.0.26100.0',
    capabilities: ['internetClient', 'location', 'runFullTrust'],
    setBuildNumber: false,
    addAutoLaunchExtension: false,
  },
};
