// The plugin's own checks on a device or simulator, in builds made with VITE_OFFERZY_SELFTEST=1 only.
// It uses the live offerwall with a placement key that doesn't exist: the wall only answers that it's
// not available, and nothing is recorded. Results go to the page and to the console as one line.
import { Offerzy } from '@offerzy/capacitor';

export async function selfTest(show) {
  const seen = [];
  const waiters = [];
  const note = event => {
    seen.push(event);
    for (const wake of waiters.splice(0)) wake();
  };
  // Event-driven waits: Android pauses the app's screen while the wall's is on top.
  const until = (count, ms = 30000) =>
    new Promise(resolve => {
      const check = () => (seen.length >= count ? resolve() : waiters.push(check));
      setTimeout(resolve, ms);
      check();
    });
  const since = from => seen.slice(from);
  // Until `name` has been seen since `from`: closing takes the screen's slide-out, and the live wall's own
  // report of the unknown key can come before or after other events.
  const untilEvent = (name, from, ms = 30000) =>
    new Promise(resolve => {
      const check = () => (since(from).includes(name) ? resolve() : waiters.push(check));
      setTimeout(resolve, ms);
      check();
    });
  const withoutWall = list => list.filter(event => event !== 'error INVALID_KEY');
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok, detail });
  const handles = [
    await Offerzy.addListener('opened', () => note('opened')),
    await Offerzy.addListener('closed', () => note('closed')),
    await Offerzy.addListener('error', e => note('error ' + e.code)),
  ];
  const unknownKey = 'ofzy_live_00000000000000000000000000000000';

  const native = await Offerzy.nativeVersion();
  check('native SDK present', /^\d+\.\d+\.\d+$/.test(native), native);

  let from = seen.length;
  await Offerzy.configure({ placementKey: unknownKey });
  await Offerzy.setUser(null);
  check('no user refused', (await Offerzy.show()) === false && (await until(from + 1, 5000), since(from).join() === 'error USER_NOT_SET'), since(from));

  from = seen.length;
  await Offerzy.setUser('{USER_ID}');
  check('placeholder user refused', (await Offerzy.show()) === false && (await until(from + 1, 5000), since(from).join() === 'error INVALID_USER_ID'), since(from));

  from = seen.length;
  await Offerzy.configure({ placementKey: 'ofzy_sk_0123456789abcdef' });
  await Offerzy.setUser('capacitor-test-1');
  check('secret key never used', (await Offerzy.show()) === false && (await until(from + 1, 5000), since(from).join() === 'error INVALID_KEY'), since(from));

  // The wall opens, the live wall says the key is unknown, the app closes it.
  from = seen.length;
  await Offerzy.configure({ placementKey: unknownKey });
  // Closed on any error, so a network blip can't leave the wall up for the steps after.
  const closer = await Offerzy.addListener('error', () => Offerzy.close());
  const opened = await Offerzy.show({ sub1: 'capacitor-self-test' });
  await untilEvent('closed', from, 45000);
  await closer.remove();
  check('wall opens, reports the unknown key, closes', opened === true && since(from).join() === 'opened,error INVALID_KEY,closed', since(from));
  check('isShowing after close', (await Offerzy.isShowing()) === false, null);

  // A second show while one is up is refused.
  from = seen.length;
  let second = null;
  const twice = await Offerzy.addListener('opened', async () => {
    second = await Offerzy.show();
    await Offerzy.close();
  });
  await Offerzy.show();
  await untilEvent('closed', from);
  await twice.remove();
  check('second show refused', second === false && withoutWall(since(from)).join() === 'opened,error ALREADY_SHOWING,closed', { second, events: since(from) });

  // Signing out while it's up closes it.
  from = seen.length;
  const signOut = await Offerzy.addListener('opened', () => Offerzy.setUser(null));
  await Offerzy.show();
  await untilEvent('closed', from);
  await signOut.remove();
  check('sign out closes it', withoutWall(since(from)).join() === 'opened,closed', since(from));

  for (const handle of handles) await handle.remove();
  const passed = results.filter(r => r.ok).length;
  show(`Self-test ${passed}/${results.length}\n` + results.map(r => (r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.ok ? '' : ' ' + JSON.stringify(r.detail))).join('\n'));
  console.log('OFFERZY_SELFTEST ' + JSON.stringify({ native, passed, total: results.length, results }));
}
