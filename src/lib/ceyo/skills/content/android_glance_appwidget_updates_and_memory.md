# Glance AppWidget Updates and Memory

## When to use it

- Use it when you configure Android 17 (API 37) widget receivers, refresh frozen or stale Glance widget UI after DataStore updates, downsample images within the WindowMetrics memory limit, share content URIs with FileProvider, or fix ActionCallback and WorkManager widget crashes.

- Do not use it for Glance layout templates (use the glance-canonical-layouts skill) or for in-app Compose screens.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add glance-appwidget-updates-and-memory --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Set compileSdk and targetSdk to 37 and declare the widget receiver in the manifest. Estimate the widget memory cap from WindowMetrics and downsample bitmaps to fit it, deduplicate bitmaps across sizes, and pre-decode LazyColumn images with stable itemIds. Push state updates with updateAppWidgetState from a CoroutineWorker after DataStore changes, and use WorkManager for background syncs instead of foreground services that trigger ForegroundServiceStartNotAllowedException.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/system/glance-appwidget-updates-and-memory, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: system/glance-appwidget-updates-and-memory](https://github.com/android/skills/tree/main/system/glance-appwidget-updates-and-memory) for the upstream skill source.

- [Glance developer docs](https://developer.android.com/develop/ui/compose/glance) for the Glance API and widget sizing rules.


## Alternatives for better results

Ceyo has no home screen widget. If one is ever planned, start from the canonical layouts skill and use this one for updates and memory.
