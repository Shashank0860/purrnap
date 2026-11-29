# Android build guide

Purrnap uses the same React app in web and Android builds. The Android app loads a
local copy of the production web bundle from Capacitor; it does not need a server
or network access to start.

## Required software

- Node.js and npm (use the versions recorded by the project/tooling).
- Android Studio 2025.2.1 or newer, including Android SDK Platform 36 and Build
  Tools.
- A Java 21 JDK. Android Studio's bundled JBR is suitable; Gradle uses the JDK
  configured in Android Studio or `JAVA_HOME`.
- An Android device or emulator for installation and device testing.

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
`ANDROID_HOME` or `ANDROID_SDK_ROOT` to its SDK directory, then run:

```sh
npm run android:build:debug
```

The successful build prints and creates:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Install on a connected device with USB debugging enabled:

```sh
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Do not commit this generated APK, local SDK paths or signing files. A release
APK/AAB requires a separately configured signing key; no key is stored here.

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

The Capacitor build disables PWA service-worker registration; the installed
Android app loads its own bundled web files. Normal web production builds retain
the existing PWA and GitHub Pages base path.
