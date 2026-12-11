# Glance Canonical Layouts

## When to use it

- Use it when you create home screen widgets using Jetpack Glance Canonical Layouts, or when you implement standard widget layout patterns such as Check List, Image Grid, Snap Scrolling, or Standard Toolbar.

- The project must use Jetpack Glance.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add glance-canonical-layouts --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Pick the layout from the upstream canonical layout reference files, copy its files into the app module in one step, and set sizeMode to SizeMode.Exact in the widget provider class. Update the sample package declarations, imports, and class names to match the project, remove unused widget code, and register the widget receiver in AndroidManifest.xml with android:resource matching the copied widget info XML, or the widget will not appear in the picker.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/system/glance-canonical-layouts, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: system/glance-canonical-layouts](https://github.com/android/skills/tree/main/system/glance-canonical-layouts) for the upstream skill source.

- [Glance developer docs](https://developer.android.com/develop/ui/compose/glance) for the Glance API, and the Android Platform Samples project for the layout sources.


## Alternatives for better results

Ceyo has no home screen widget, so this is reference knowledge unless a widget is planned.
