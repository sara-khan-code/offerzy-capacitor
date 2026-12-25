// Prepare a local build from the native SDKs next to this folder. The two have versions of their own.
import { copyFileSync, cpSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const androidVersion = '0.2.0';
const iosVersion = '0.2.1';
const artifact = 'io/offerzy/offerwall/' + androidVersion;
const repo = resolve('../offerzy-android/build/repo', artifact);
const ios = resolve('../offerzy-ios/Sources/Offerzy');
const swift = readFileSync(resolve(ios, 'Offerzy.swift'), 'utf8');
if (!swift.includes('let version = "' + iosVersion + '"')) {
  throw new Error('Check out offerzy-ios ' + iosVersion + ' before updating the bundled SDK.');
}
const dest = resolve('android/maven', artifact);
mkdirSync(dest, { recursive: true });
for (const suffix of ['aar', 'pom', 'module']) {
  const name = 'offerwall-' + androidVersion + '.' + suffix;
  copyFileSync(resolve(repo, name), resolve(dest, name));
}
cpSync(ios, 'ios/Sources/OfferzySDK', { recursive: true, filter: path => !path.endsWith('.DS_Store') });
