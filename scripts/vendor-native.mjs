// Prepare a local build from the same native patch on both platforms.
import { copyFileSync, cpSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const version = '0.1.3';
const artifact = 'io/offerzy/offerwall/' + version;
const repo = resolve('../offerzy-android/build/repo', artifact);
const ios = resolve('../offerzy-ios/Sources/Offerzy');
const swift = readFileSync(resolve(ios, 'Offerzy.swift'), 'utf8');
if (!swift.includes('let version = "' + version + '"')) {
  throw new Error('Check out offerzy-ios ' + version + ' before updating the bundled SDK.');
}
const dest = resolve('android/maven', artifact);
mkdirSync(dest, { recursive: true });
for (const suffix of ['aar', 'pom', 'module']) {
  const name = 'offerwall-' + version + '.' + suffix;
  copyFileSync(resolve(repo, name), resolve(dest, name));
}
cpSync(ios, 'ios/Sources/OfferzySDK', { recursive: true, filter: path => !path.endsWith('.DS_Store') });
