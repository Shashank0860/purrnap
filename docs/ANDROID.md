# Android build guide

Purrnap uses the same React app in web and Android builds. The Android app loads a
local copy of the production web bundle from Capacitor; it does not need a server
or network access to start.

The current Android application ID is `com.purrnap.app` (keep it stable for
future in-place updates), its launcher label is `Purrnap`, and the current
version is `1.0` / version code `1`. The project uses min SDK 24, compile/target
SDK 36, Android Gradle Plugin 8.13.0, and the checked-in Gradle 8.14.3 wrapper.
The manifest requests Internet access for the local WebView, notification
permission, and exact-alarm access; notification restore/boot permissions are
contributed by the Capacitor Local Notifications plugin manifest.

## Required software

- Node.js and npm (use the versions recorded by the project/tooling).
- Android Studio 2025.2.1 or newer, including Android SDK Platform 36 and Build
  Tools.
- A Java 21 JDK. Android Studio's bundled JBR is suitable; Gradle uses the JDK
  configured in Android Studio or `JAVA_HOME`.
- Android SDK Platform Tools (`adb`) and an Android device or emulator for
  installation and device testing.

## Build and open Android Studio

From the project root:

```sh
npm ci
npm run cap:sync
npm run cap:open
```

`cap:sync` typechecks and builds with Capacitor's relative asset base, then copies
the web bundle and installed Capacitor plugins into `android/`. Open the Android
project in Android Studio and wait for Gradle sync. Select **Build > Build Bundle(s)
/ APK(s) > Build APK(s)** for a debug APK.

To build from the command line instead, install Android Studio's SDK and set
`ANDROID_HOME` or `ANDROID_SDK_ROOT` to its SDK directory, ensure `java` from
JDK 21 is available on `PATH`, then run:

```sh
npm run android:build:debug
```

The successful build prints and creates:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

The checked-in Gradle wrapper runs from the `android/` project directory. The
build script checks the SDK and Java first and prints the APK path after a
successful build.

Install on a connected device with USB debugging enabled:

```sh
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Do not commit this generated APK, local SDK paths or signing files. A release
APK requires a separately configured signing key; no key is stored here. The
release build reads credentials only from these environment variables:

```text
PURRNAP_KEYSTORE_PATH
PURRNAP_KEYSTORE_PASSWORD
PURRNAP_KEY_ALIAS
PURRNAP_KEY_PASSWORD
```

Keep the keystore and passwords in a private backup/password manager. Set the
variables in the current shell, then run `npm run android:build:release`. The
script refuses to build a release APK unless all four values are set and the
keystore file exists. A successful signed output is
`android/app/build/outputs/apk/release/app-release.apk`. Do not paste secrets
into the repository or commit them.

## Local data and platform behavior

The Android WebView uses the existing Dexie database in IndexedDB. It is not
cleared during startup, navigation or Capacitor sync; Android app restarts and
ordinary updates under the same package retain the app's local database. Clearing
app storage or uninstalling removes it. Browser and Android WebView storage have
different origins, so move data between them with **Settings > Local data > Export
JSON** and **Import JSON**.

Native reset reminders use Android local notifications and are reconciled from
active cooldowns when the app starts and resumes. Android 13+ asks for notification
permission. If precise alarm access is unavailable, Purrnap schedules inexact
reminders and Android may deliver them later. Android notification channels are
also user-controlled in system settings. Notifications and the app's bundled
assets work offline. Google Calendar is opened only when tapped; `.ics` export uses
the Android share sheet.

The Local Notifications plugin manifest declares its restore receiver for device
boot, locked boot and Quick Boot, together with the required boot-completed
permission. This configuration has been inspected but still needs a device test.
Quiet-hour suppression and the user's lead-time preference also apply to native
scheduled reminders.

The Capacitor build disables PWA service-worker registration; the installed
Android app loads its own bundled web files. Normal web production builds retain
the existing PWA and GitHub Pages base path.

## Release preparation status

Checked on 2026-12-03 at branch `release/final-preparation`, starting commit
`b15dc583a29c3ccb8b681f83d974c6817203aecf`. Build used Eclipse Temurin
21.0.13.1 at
`C:\Users\pc\AppData\Local\Programs\Eclipse Adoptium\jdk-21.0.13.10002-hotspot`,
with `JAVA_HOME`, `ANDROID_HOME` and `ANDROID_SDK_ROOT` set for the build process.
The SDK at `C:\Users\pc\AppData\Local\Android\Sdk` has Platform 36, Build
Tools 36.0.0 and Platform Tools 37.0.3.

The pinned Gradle 8.14.3 complete distribution was downloaded from the official
Gradle host and its SHA-256 verified as
`ed1a8d686605fd7c23bdf62c7fc7add1c5b23b2bbc3721e661934ef4a4911d7c`. It is in
the normal Gradle wrapper cache; the wrapper and Android Gradle Plugin 8.13.0
versions were not changed.

`npm run typecheck`, `npm run lint`, `npm test` (126 tests across 23 files),
`npm run build`, and `npm run cap:sync` passed. Capacitor synced all seven
plugins. `npm run android:build:debug` completed successfully with Gradle 8.14.3
and produced:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

The APK is 5,486,163 bytes (SHA-256
`2206d2f39f2f9a944ae9f1734357426602db0a348709b09ee74c997dddf06e16`). It is a
valid ZIP/APK with 505 entries; every entry was read successfully. The compiled
manifest reports package `com.purrnap.app`, version `1.0` (code 1), label
`Purrnap`, and compile SDK 36. Launcher and splash assets, the local production
web bundle, and all seven Capacitor plugin classes are present. `apksigner`
verified the APK's v2 signature; it is signed with the Android Debug
certificate, not a release key.

No ADB commands were run and no phone was accessed, installed to, or tested, as
requested. No release keystore or release-signing environment variables are
configured, so only the debug APK is available. Manually transfer the APK above
to the device and open it to install; Android may ask to allow installation from
the transfer app. Device behavior and notification delivery remain unverified.
