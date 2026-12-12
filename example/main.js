import { Capacitor } from '@capacitor/core';
import { Offerzy } from '@offerzy/capacitor';

const form = document.querySelector('form');
const check = document.querySelector('#check');
const version = document.querySelector('#version');
const events = document.querySelector('ol');

function log(message) {
  const item = document.createElement('li');
  item.textContent = message;
  events.prepend(item);
}

async function start() {
  // These listeners belong to the whole single-page demo.
  await Offerzy.addListener('error', error => log(error.code + ' · ' + error.message));
  await Offerzy.addListener('opened', () => log('Opened'));
  await Offerzy.addListener('closed', () => log('Closed'));
  await Offerzy.addListener('reward', reward => log('Reward · ' + reward.amount + ' ' + reward.currency));
  const native = await Offerzy.nativeVersion();
  version.textContent = Capacitor.getPlatform() + ' · Plugin ' + Offerzy.version +
    (native ? ' · Native SDK ' + native : ' · Native SDK unavailable');
  for (const button of document.querySelectorAll('button')) button.disabled = false;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(form);
  try {
    await Offerzy.configure({ placementKey: data.get('key') });
    await Offerzy.setUser(data.get('user'));
    await Offerzy.show({ offerId: data.get('offer'), sub1: 'capacitor_sample' });
  } catch (error) {
    log(error.message);
  }
});

check.addEventListener('click', async () => {
  try {
    // With no user the SDK refuses locally before making a network request.
    await Offerzy.configure({ placementKey: 'ofzy_live_example' });
    await Offerzy.setUser(null);
    await Offerzy.show();
  } catch (error) {
    log(error.message);
  }
});

start()
  .then(async () => {
    // The plugin's own checks, only in builds made for them (VITE_OFFERZY_SELFTEST=1).
    if (import.meta.env.VITE_OFFERZY_SELFTEST !== '1') return;
    const { selfTest } = await import('./selftest.js');
    await selfTest(text => log(text));
  })
  .catch(error => log(error.message));
