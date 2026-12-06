const { nextVersion, parseSemver, readAndroid, readIos } = require('./version');

const current = { version: '1.4.2', build: 17 };

test.each([
  ['major', '2.0.0'],
  ['minor', '1.5.0'],
  ['patch', '1.4.3'],
  ['build', '1.4.2'],
])('a %s bump gives %s and the next build number', (kind, version) => {
  expect(nextVersion(current, kind)).toEqual({ version, build: 18 });
});

test('reads a two-part version as PATCH 0', () => {
  expect(parseSemver('1.0')).toEqual({ major: 1, minor: 0, patch: 0 });
});

test('rejects an unknown bump and a malformed version', () => {
  expect(() => nextVersion(current, 'huge')).toThrow('Unknown bump');
  expect(() => parseSemver('one.two')).toThrow('MAJOR.MINOR.PATCH');
});

test('reads the Android version from build.gradle', () => {
  const gradle = 'versionCode 7\n        versionName "2.1.0"';
  expect(readAndroid(gradle)).toEqual({ version: '2.1.0', build: 7 });
});

test('reads the iOS version and refuses configurations that disagree', () => {
  const debug = 'CURRENT_PROJECT_VERSION = 7;\nMARKETING_VERSION = 2.1.0;';
  const release = 'CURRENT_PROJECT_VERSION = 8;\nMARKETING_VERSION = 2.1.0;';
  expect(readIos(`${debug}\n${debug}`)).toEqual({ version: '2.1.0', build: 7 });
  expect(() => readIos(`${debug}\n${release}`)).toThrow('disagree');
});
