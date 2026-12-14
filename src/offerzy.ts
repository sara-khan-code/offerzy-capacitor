import { WebPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import type { OfferzyError, OfferzyListeners, OfferzyLogLevel, OfferzyPlugin, ShowOptions } from './definitions.js';

export interface NativeBridge {
  configure(options: { placementKey: string }): Promise<void>;
  setUser(options: { userId: string | null }): Promise<void>;
  show(options: ShowOptions): Promise<{ opened: boolean }>;
  close(): Promise<void>;
  isShowing(): Promise<{ showing: boolean }>;
  setLogLevel(options: { level: OfferzyLogLevel }): Promise<void>;
  nativeVersion(): Promise<{ version: string }>;
  addListener<K extends keyof OfferzyListeners>(event: K, listener: OfferzyListeners[K]): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}

// Keep web previews and stale native builds usable, even if the app configures at startup.
class MissingBridge extends WebPlugin implements NativeBridge {
  private readonly message: string;
  constructor(platform: string) {
    super();
    this.message = platform === 'web'
      ? 'Offerzy needs an Android or iOS app. Run npx cap sync and launch a native build on a device or simulator.'
      : 'Offerzy is missing from this native build. Run npx cap sync, then rebuild and relaunch the app.';
  }
  async configure() {}
  async setUser() {}
  async setLogLevel() {}
  async close() {}
  async isShowing() { return { showing: false }; }
  async nativeVersion() { return { version: '' }; }
  async show() {
    const error: OfferzyError = { code: 'INTERNAL', message: this.message, retryable: false };
    if (!this.hasListeners('error')) console.error('[Offerzy]', error.message);
    this.notifyListeners('error', error);
    return { opened: false };
  }
}

export function createOfferzy(native: NativeBridge | null, platform: string): OfferzyPlugin {
  const bridge: NativeBridge = native ?? new MissingBridge(platform);
  const configure: OfferzyPlugin['configure'] = options => {
    const value = options?.placementKey;
    const key = typeof value === 'string' ? value.trim() : '';
    // Keep secrets out of Capacitor's bridge logs. An empty key also invalidates a previous configuration.
    return bridge.configure({ placementKey: /^ofzy_(sk|api|pb)_/i.test(key) ? '' : key });
  };
  const setUser: OfferzyPlugin['setUser'] = userId =>
    // Clear a stale identity even when an untyped caller passes an invalid value.
    bridge.setUser({ userId: userId === null || typeof userId === 'string' ? userId : '' });
  const show: OfferzyPlugin['show'] = async (options = {}) => {
    const clean: ShowOptions = {};
    for (const field of ['offerId', 'sub1', 'sub2', 'sub3', 'sub4', 'sub5'] as const) {
      const value = options?.[field];
      if (typeof value === 'string' && value.length > 0) clean[field] = value;
    }
    return (await bridge.show(clean)).opened;
  };
  return {
    version: '0.2.0',
    async nativeVersion() { return (await bridge.nativeVersion()).version; },
    // One call: the key, the user, then the wall. Unbound use (`const { open } = Offerzy`) works too.
    async open(options) {
      const { placementKey, userId, ...rest } = options ?? ({} as Parameters<OfferzyPlugin['open']>[0]);
      await configure({ placementKey });
      await setUser(userId);
      return show(rest);
    },
    configure,
    setUser,
    show,
    close: () => bridge.close(),
    async isShowing() { return (await bridge.isShowing()).showing; },
    setLogLevel: level => bridge.setLogLevel({ level }),
    async addListener(event, callback) {
      if (!['opened', 'closed', 'reward', 'error'].includes(event) || typeof callback !== 'function') {
        throw new TypeError('Pass opened, closed, reward or error and a listener function.');
      }
      return bridge.addListener(event, callback);
    },
    removeAllListeners: () => bridge.removeAllListeners(),
  };
}
