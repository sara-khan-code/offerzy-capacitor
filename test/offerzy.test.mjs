import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WebPlugin } from '@capacitor/core';
import { Offerzy } from '../dist/index.js';
import { createOfferzy } from '../dist/offerzy.js';

class FakeNative extends WebPlugin {
  calls = [];
  opened = true;

  async configure(options) { this.calls.push(['configure', options]); }
  async setUser(options) { this.calls.push(['setUser', options]); }
  async show(options) {
    this.calls.push(['show', options]);
    return { opened: this.opened };
  }
  async isShowing() { return { showing: this.opened }; }
  async close() { this.opened = false; }
  async setLogLevel(options) { this.calls.push(['setLogLevel', options]); }
  async nativeVersion() { return { version: '0.1.3' }; }
}

test('browser preview reports one actionable error and respects cleanup', async () => {
  const errors = [];
  const listener = await Offerzy.addListener('error', error => errors.push(error));
  await Offerzy.configure({ placementKey: 'ofzy_live_example' });
  await Offerzy.setUser('123');
  assert.equal(await Offerzy.show(), false);
  assert.equal(await Offerzy.isShowing(), false);
  assert.equal(await Offerzy.nativeVersion(), '');
  assert.equal(errors.length, 1);
  assert.match(errors[0].message, /Android or iOS/);
  assert.equal(errors[0].retryable, false);
  await listener.remove();
  const other = await Offerzy.addListener('error', () => {});
  await Offerzy.show();
  await other.remove();
  assert.equal(errors.length, 1);
  assert.equal(Offerzy.version, JSON.parse(readFileSync('package.json')).version);
});

test('an unsynced native app gets rebuild instructions', async () => {
  const sdk = createOfferzy(null, 'ios');
  const errors = [];
  await sdk.addListener('error', error => errors.push(error));
  assert.equal(await sdk.show(), false);
  assert.equal(errors[0].code, 'INTERNAL');
  assert.match(errors[0].message, /npx cap sync.*rebuild/);
  await sdk.removeAllListeners();
});

test('only public values cross the bridge and bad input clears prior setup', async () => {
  const native = new FakeNative();
  const sdk = createOfferzy(native, 'android');
  await sdk.configure({ placementKey: ' an-older-key ' });
  assert.deepEqual(native.calls.pop(), ['configure', { placementKey: 'an-older-key' }]);
  for (const placementKey of ['ofzy_sk_example', ' OFZY_API_test ', 'ofzy_pb_example', undefined]) {
    await sdk.configure({ placementKey });
    assert.deepEqual(native.calls.pop(), ['configure', { placementKey: '' }]);
  }
  await sdk.setUser('123');
  await sdk.setUser({});
  await sdk.setUser(null);
  assert.deepEqual(native.calls, [
    ['setUser', { userId: '123' }],
    ['setUser', { userId: '' }],
    ['setUser', { userId: null }],
  ]);
});

test('forwards options, native results, events and listener removal', async () => {
  const native = new FakeNative();
  const sdk = createOfferzy(native, 'ios');
  const heard = [];
  const events = ['opened', 'reward', 'error', 'closed'];
  for (const name of events) await sdk.addListener(name, value => heard.push([name, value]));
  const reward = { amount: 2.5, currency: 'Coins', offerName: null };
  const error = { code: 'OFFLINE', message: 'Offline', retryable: true };
  await sdk.setLogLevel('debug');
  assert.equal(await sdk.nativeVersion(), '0.1.3');
  assert.equal(await sdk.show({ sub1: 'home', sub2: '', sub5: 'last', offerId: 'offer', extra: 123 }), true);
  assert.equal(await sdk.isShowing(), true);
  assert.deepEqual(native.calls, [
    ['setLogLevel', { level: 'debug' }],
    ['show', { sub1: 'home', sub5: 'last', offerId: 'offer' }],
  ]);
  native.notifyListeners('opened', {});
  native.notifyListeners('reward', reward);
  native.notifyListeners('error', error);
  await sdk.close();
  native.notifyListeners('closed', {});
  await sdk.removeAllListeners();
  native.notifyListeners('closed', {});
  assert.deepEqual(heard, [['opened', {}], ['reward', reward], ['error', error], ['closed', {}]]);
  assert.equal(await sdk.show(), false);
  await assert.rejects(sdk.addListener('typo', () => {}), TypeError);
});

test('open sets the key and the user, then shows, in one call (also unbound)', async () => {
  const native = new FakeNative();
  const { open } = createOfferzy(native, 'android');
  assert.equal(await open({ placementKey: ' ofzy_live_1 ', userId: 'user-1', offerId: '', sub1: 'home' }), true);
  assert.deepEqual(native.calls, [
    ['configure', { placementKey: 'ofzy_live_1' }],
    ['setUser', { userId: 'user-1' }],
    ['show', { sub1: 'home' }],
  ]);
});

test('open keeps secrets out of the bridge', async () => {
  const native = new FakeNative();
  await createOfferzy(native, 'ios').open({ placementKey: 'ofzy_sk_secret', userId: 'user-1' });
  assert.deepEqual(native.calls[0], ['configure', { placementKey: '' }]);
});
