# Wear Compose Material 3

## When to use it

- Use it when you create, update, or migrate Wear OS Compose Material 3 watch apps, including migration from XML Views, Material 2.5, or Horologist.

- Do not use it for mobile, tablet, or TV Compose apps.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add wear-compose-m3 --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Resolve the installed androidx.wear.compose:compose-material3 version from libs.versions.toml, and check the Google Maven metadata for the latest stable version. Build screens with AppScaffold and ScreenScaffold, use TransformingLazyColumn for lists, handle one-handed gestures and ambient mode, and follow the upstream component guidance for each Material 3 component rather than guessing its API.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/wear/wear-compose-m3, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: wear/wear-compose-m3](https://github.com/android/skills/tree/main/wear/wear-compose-m3) for the upstream skill source.

- [Wear OS Compose developer docs](https://developer.android.com/training/wearables/compose) for the Wear Compose components and design guidance.


## Alternatives for better results

Ceyo has no Wear OS app, so this is reference knowledge unless a watch companion is planned.
