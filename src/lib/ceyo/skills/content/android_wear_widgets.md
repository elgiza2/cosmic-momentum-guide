# Wear OS Widgets

## When to use it

- Use it when you implement GlanceWearWidget and GlanceWearWidgetService, build Remote Compose layouts, manage widget state, or migrate legacy ProtoLayout TileService tiles to Wear OS widgets.

- Do not use it for mobile home screen widgets, watch face complications, or full-screen Wear OS activities.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add wear-widgets --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Resolve the latest versions of androidx.glance.wear, androidx.compose.remote, and androidx.wear.compose.remote from Google Maven metadata, since stable releases may not exist yet. Configure the manifest and provider XML containers (SMALL and LARGE), implement the widget service, build the layout with Remote Compose primitives such as RemoteColumn, RemoteRow, and RemoteText, handle clicks with pendingIntentAction, and add WearWidgetPreview functions with picker preview PNGs.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/wear/wear-widgets, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: wear/wear-widgets](https://github.com/android/skills/tree/main/wear/wear-widgets) for the upstream skill source.

- [Wear OS widgets developer docs](https://developer.android.com/training/wearables/widgets) for the Glance Wear and Remote Compose APIs.


## Alternatives for better results

Ceyo has no Wear OS app or widget, so this is reference knowledge unless a watch widget is planned.
