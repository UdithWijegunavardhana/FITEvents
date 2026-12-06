const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const GRADLE_FILE = path.join(ROOT, 'android', 'app', 'build.gradle');
const PBXPROJ_FILE = path.join(
  ROOT,
  'ios',
  'FITEvents.xcodeproj',
  'project.pbxproj',
);
const PACKAGE_FILE = path.join(ROOT, 'package.json');

const KINDS = ['major', 'minor', 'patch', 'build'];

function parseSemver(version) {
  const parts = version.split('.').map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some(Number.isNaN)) {
    throw new Error(`"${version}" is not a MAJOR.MINOR.PATCH version`);
  }
  const [major, minor, patch = 0] = parts;
  return { major, minor, patch };
}

function nextVersion({ version, build }, kind) {
  const { major, minor, patch } = parseSemver(version);
  const nextBuild = build + 1;
  switch (kind) {
    case 'major':
      return { version: `${major + 1}.0.0`, build: nextBuild };
    case 'minor':
      return { version: `${major}.${minor + 1}.0`, build: nextBuild };
    case 'patch':
      return { version: `${major}.${minor}.${patch + 1}`, build: nextBuild };
    case 'build':
      return { version: `${major}.${minor}.${patch}`, build: nextBuild };
    default:
      throw new Error(
        `Unknown bump "${kind}". Use one of: ${KINDS.join(', ')}`,
      );
  }
}

function readAndroid(gradle) {
  const code = gradle.match(/versionCode (\d+)/);
  const name = gradle.match(/versionName "([^"]+)"/);
  if (!code || !name) {
    throw new Error('versionCode or versionName not found in build.gradle');
  }
  return { version: name[1], build: Number(code[1]) };
}

function readIos(pbxproj) {
  const versions = [...pbxproj.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map(
    match => match[1],
  );
  const builds = [
    ...pbxproj.matchAll(/CURRENT_PROJECT_VERSION = ([^;]+);/g),
  ].map(match => Number(match[1]));
  if (versions.length === 0 || builds.length === 0) {
    throw new Error('MARKETING_VERSION or CURRENT_PROJECT_VERSION not found');
  }
  if (new Set(versions).size > 1 || new Set(builds).size > 1) {
    throw new Error(
      'The Xcode build configurations disagree on MARKETING_VERSION or CURRENT_PROJECT_VERSION',
    );
  }
  return { version: versions[0], build: builds[0] };
}

function sameVersion(a, b) {
  const left = parseSemver(a.version);
  const right = parseSemver(b.version);
  return (
    left.major === right.major &&
    left.minor === right.minor &&
    left.patch === right.patch &&
    a.build === b.build
  );
}

function writeVersion(next) {
  const gradle = fs
    .readFileSync(GRADLE_FILE, 'utf8')
    .replace(/versionCode \d+/, `versionCode ${next.build}`)
    .replace(/versionName "[^"]+"/, `versionName "${next.version}"`);
  fs.writeFileSync(GRADLE_FILE, gradle);

  const pbxproj = fs
    .readFileSync(PBXPROJ_FILE, 'utf8')
    .replace(
      /MARKETING_VERSION = [^;]+;/g,
      `MARKETING_VERSION = ${next.version};`,
    )
    .replace(
      /CURRENT_PROJECT_VERSION = [^;]+;/g,
      `CURRENT_PROJECT_VERSION = ${next.build};`,
    );
  fs.writeFileSync(PBXPROJ_FILE, pbxproj);

  const pkg = JSON.parse(fs.readFileSync(PACKAGE_FILE, 'utf8'));
  pkg.version = next.version;
  fs.writeFileSync(PACKAGE_FILE, `${JSON.stringify(pkg, null, 2)}\n`);
}

function main() {
  const kind = process.argv[2];
  const android = readAndroid(fs.readFileSync(GRADLE_FILE, 'utf8'));
  const ios = readIos(fs.readFileSync(PBXPROJ_FILE, 'utf8'));

  if (!sameVersion(android, ios)) {
    console.error(
      `Android (${android.version} build ${android.build}) and iOS (${ios.version} build ${ios.build}) disagree. Fix them by hand first.`,
    );
    process.exit(1);
  }

  if (!kind) {
    console.log(`Current: ${android.version} (build ${android.build})`);
    console.log(`Usage: yarn version:bump <${KINDS.join('|')}>`);
    return;
  }

  const next = nextVersion(android, kind);
  writeVersion(next);
  console.log(
    `${android.version} (build ${android.build}) -> ${next.version} (build ${next.build})`,
  );
  console.log(
    'Updated android/app/build.gradle, ios/FITEvents.xcodeproj/project.pbxproj and package.json',
  );
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { nextVersion, parseSemver, readAndroid, readIos };
