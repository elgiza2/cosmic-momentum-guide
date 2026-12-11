# Jetpack Navigation 3

## When to use it

- Use it when you install or migrate to Jetpack Navigation 3, or when you implement deep links, multiple back stacks, scenes such as dialogs, bottom sheets, list-detail, or two-pane layouts, conditional navigation such as logged-in versus anonymous flows, or returning results from a flow.

- Use it for Navigation 3 work in Jetpack Compose, including Hilt, ViewModel, and View interoperability.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add navigation-3 --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Migrate from Navigation 2 by updating dependencies, replacing string routes with type-safe destinations using NavKey, and swapping NavHost for NavDisplay with an entryProvider. Keep the back stack saveable when the user expects state to survive process death, and add a SceneDecorator when a destination needs a dialog, bottom sheet, or supporting pane around it.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/navigation/navigation-3, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: navigation/navigation-3](https://github.com/android/skills/tree/main/navigation/navigation-3) for the upstream skill source.

- [Navigation 3 developer docs](https://developer.android.com/guide/navigation/navigation-3) for the official guide and recipes.


## Alternatives for better results

In Ceyo, navigation lives in the React web app, so screen routing is a web concern. Use this only if Ceyo ever gains native Compose screens.
