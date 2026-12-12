import { Capacitor, registerPlugin } from '@capacitor/core';
import { createOfferzy, type NativeBridge } from './offerzy.js';

export type * from './definitions.js';

const native = registerPlugin<NativeBridge>('Offerzy');
export const Offerzy = createOfferzy(
  Capacitor.isPluginAvailable('Offerzy') ? native : null,
  Capacitor.getPlatform(),
);

export default Offerzy;
