# iOS to Android Migration

## When to use it

- Use it when you port or implement Android functionality from an iOS or Swift codebase, including a single feature such as BLE scanning, GPS tracking, billing, Health Connect, background work, or a database, not only full-app migrations.

- Do not use it for Android-only work with no iOS source, for converting Android XML Views to Compose, or for building or changing iOS apps.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add ios-to-android --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

The upstream method runs a 10-step plan: audit the iOS source and write a migration brief, decompose subsystems, approve a phased plan, set up Gradle and dependency injection, migrate resources and localization, migrate persistence (CoreData to Room, UserDefaults to DataStore), port architecture and concurrency (Swift async to Coroutines and Flow), port UI to Jetpack Compose, port hardware and background services (CoreBluetooth to BLE, BGTaskScheduler to WorkManager, StoreKit to Play Billing), then verify the build and port the tests.

- Map Info.plist permissions to AndroidManifest.xml entries, including Android 14 and later runtime permissions and foreground service types, before writing any code.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/migration/ios-to-android, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: migration/ios-to-android](https://github.com/android/skills/tree/main/migration/ios-to-android) for the upstream skill source.

- [Migrate to Android developer docs](https://developer.android.com/) for the official platform guides behind each subsystem mapping.


## Alternatives for better results

For a Capacitor app, port the iOS feature to the shared web codebase or a Capacitor plugin first, and only reach for a native Android port when the web layer cannot do the job.
