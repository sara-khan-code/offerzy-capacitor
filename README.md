# @offerzy/capacitor

Open Offerzy’s native offerwall in a Capacitor 8 or 9 app on Android and iOS.
It contains the Offerzy iOS SDK 0.2.0 and its privacy manifest; on Android it
uses `io.offerzy:offerwall` 0.2.0 from Offerzy's Maven repository. Install only
this plugin in your app, not the native SDKs as well.

Full guide: **https://documentation.offerzy.io/sdk/capacitor**

## Install

```sh
npm install @offerzy/capacitor
npx cap sync
```

Then rebuild and launch the app in Android Studio or Xcode. The sync output
should list `@offerzy/capacitor` for each platform. Android needs nothing more:
the plugin adds `https://cdn.offerzy.io/maven` to your project itself.

Create an **Offerwall** placement: one works on Android, iOS and the web. Copy
its **Integrations → Public key**. Keep private and API keys on your server.
The placement must be **Live** to load offers. During review you can send a
[test postback](https://documentation.offerzy.io/postbacks/testing) for a test
account under **Postback → Send a test postback**.

## Connect your app

One call opens the wall for the signed-in user. Listen for errors on the
screen that has the rewards button, and remove the listener when it goes.

```ts
import { Offerzy } from '@offerzy/capacitor';

// When the signed-in screen mounts; await the returned cleanup when it goes.
export async function listenForErrors() {
  const errors = await Offerzy.addListener('error', error => {
    console.warn(error.code, error.message);
  });
  return () => errors.remove();
}

export async function onRewardsTap(userId: string) {
  // Your server's ID for the user. True means presentation started; keep listening for loading errors.
  return Offerzy.open({ placementKey: 'YOUR_PUBLIC_KEY', userId });
}

export async function onLogout() {
  await Offerzy.setUser(null);
}
```

Signing out, or opening for another account, closes the previous user's open
offerwall. `configure`, `setUser` and `show` are there too, for setting the key
and the user at different times.

## Events and options

```ts
const closed = await Offerzy.addListener('closed', refreshBalance);
const reward = await Offerzy.addListener('reward', ({ amount, currency }) => {
  showToast('+' + amount + ' ' + currency);
});

// During screen teardown
await closed.remove();
await reward.remove();
```

**Credit the user on your server from a verified [postback](https://documentation.offerzy.io/postbacks/overview).**
The `reward` event is for display. It can arrive before your server receives
the postback and only while the offerwall is open.

| Method or event | Behavior |
| --- | --- |
| `open({ placementKey, userId, ...options })` | Opens the wall for that user in one call: `configure`, `setUser`, then `show`. Same options and result as `show`. |
| `configure({ placementKey })` | Sets the public key locally. The server checks placement status when the wall loads. |
| `setUser(userId)` | Set the ID your server credits, 1–100 characters. Pass `null` on sign-out. |
| `show({ offerId, sub1, sub2, sub3, sub4, sub5 })` | All arguments are optional. Open a particular offer or pass up to five tracking values of up to 255 characters each. Returns a promise of a boolean. |
| `isShowing()`, `close()` | Check or close the native offerwall. Await both calls. |
| `version`, `await nativeVersion()` | Plugin and native SDK versions. An empty native version means the bridge is unavailable. |
| `setLogLevel(level)` | Choose `none`, `error` (default), `info` or `debug`. |
| `opened` / `closed` | Native screen opened or closed. Refresh the balance on close. |
| `reward` | Includes numeric `amount`, `currency` and nullable `offerName`. |
| `error` | Includes `code`, a developer-facing `message` and `retryable`. |
| `await addListener(name, fn)` | Returns a handle. Await `handle.remove()` to remove it. `removeAllListeners()` removes every Offerzy subscription in the app. |

## Troubleshooting

| Symptom | Recovery |
| --- | --- |
| `INTERNAL` or empty native version | A browser preview cannot open a native screen. Run `npx cap sync`, check plugin discovery, then rebuild and relaunch on Android or iOS. |
| `INVALID_KEY` | Check for **Live** status and use the platform's public key. Replace sample values. |
| `NOT_CONFIGURED` / `USER_NOT_SET` | Await configure and setUser before enabling the button. |
| `INVALID_USER_ID` | Pass the signed-in account’s string ID, avoiding placeholders and empty values. |
| `NO_ACTIVITY` / `NO_VIEW_CONTROLLER` | Wait for the app to have a visible screen. |
| `ALREADY_SHOWING` | Wait for the current screen to close. |
| `OFFLINE` / `LOAD_FAILED` | Check connectivity, then retry from the error screen. |
| `WEBVIEW_UNAVAILABLE` | Check Android System WebView and the device browser. |

If Gradle uses settings-managed repositories (`PREFER_SETTINGS` or
`FAIL_ON_PROJECT_REPOS`) and cannot find `io.offerzy:offerwall`, add this inside
the existing `dependencyResolutionManagement.repositories` in
`android/settings.gradle`, next to Google and Maven Central:

```groovy
maven {
    url = uri("https://cdn.offerzy.io/maven")
    content { includeGroup("io.offerzy") }
}
```

## Run the sample from source

Use Node 24 or newer for the Capacitor 9 example. From the plugin checkout, run these commands.

```sh
npm ci
npm test
npm pack
cd example
npm ci
npm run build
npx cap add android
npx cap add ios
```

Add each platform once. For existing projects run `npm run sync` in the example.
Open with `npx cap open android` or `npx cap open ios`. The example installs a
copy of the local plugin so syncing can adjust its Swift package safely. After
editing the plugin, rebuild it and run `npm ci` and `npm run sync` in the example.

Tap **Test a missing user** first. Expect `USER_NOT_SET` without an offerwall
request. Then try your Live placement, a test account ID, and **Open offerwall**.
Check the opened and closed events and verify your server's response to a
test postback. There is no simulated offer or credit mode.

Maintainers can refresh the bundled artifacts with `npm run vendor` from the
plugin root after building the matching local Maven publication in the sibling
`offerzy-android` checkout and selecting the same version in `offerzy-ios`.

The example runs the plugin's own checks on a device or simulator when built
with `VITE_OFFERZY_SELFTEST=1 npm run build`: it opens the live offerwall with
a placement key that doesn't exist, and prints one `OFFERZY_SELFTEST` line with
the results to the console (Logcat or the Xcode console).

`npm run vendor` copies the iOS SDK from a sibling `offerzy-ios` checkout and,
for local builds only, the Android SDK from a sibling `offerzy-android` build
into `android/maven` (not published; the published package uses the CDN).
