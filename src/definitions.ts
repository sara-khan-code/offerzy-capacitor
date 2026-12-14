import type { PluginListenerHandle } from '@capacitor/core';

export interface ShowOptions {
  offerId?: string;
  sub1?: string;
  sub2?: string;
  sub3?: string;
  sub4?: string;
  sub5?: string;
}

export type OfferzyLogLevel = 'none' | 'error' | 'info' | 'debug';

export type OfferzyErrorCode =
  | 'NOT_CONFIGURED' | 'USER_NOT_SET' | 'INVALID_USER_ID' | 'INVALID_KEY'
  | 'OFFLINE' | 'LOAD_FAILED' | 'NO_ACTIVITY' | 'WEBVIEW_UNAVAILABLE'
  | 'NO_VIEW_CONTROLLER' | 'ALREADY_SHOWING' | 'INTERNAL';

export interface OfferzyError {
  code: OfferzyErrorCode;
  /** Developer diagnostic. Keep this out of user-facing messages. */
  message: string;
  retryable: boolean;
}

export interface OfferzyReward {
  amount: number;
  currency: string;
  offerName: string | null;
}

export interface OfferzyListeners {
  opened: () => void;
  closed: () => void;
  /** For display only. Credit balances from your server's signed postback. */
  reward: (reward: OfferzyReward) => void;
  error: (error: OfferzyError) => void;
}

export interface OfferzyPlugin {
  readonly version: string;
  /** An empty string means that the native plugin is missing. */
  nativeVersion(): Promise<string>;
  /**
   * Opens the wall for `userId` in one call: `configure`, `setUser`, then `show`. The same key works on
   * Android, iOS and the web. True when presentation starts; listen for errors while offers load.
   */
  open(options: { placementKey: string; userId: string } & ShowOptions): Promise<boolean>;
  configure(options: { placementKey: string }): Promise<void>;
  /** Set your signed-in user's ID. Pass null on logout to close the wall. */
  setUser(userId: string | null): Promise<void>;
  /** True when presentation starts. Listen for errors while offers load. */
  show(options?: ShowOptions): Promise<boolean>;
  close(): Promise<void>;
  isShowing(): Promise<boolean>;
  setLogLevel(level: OfferzyLogLevel): Promise<void>;
  addListener<K extends keyof OfferzyListeners>(event: K, callback: OfferzyListeners[K]): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}
