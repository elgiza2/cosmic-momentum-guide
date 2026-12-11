# Navigation Event and Predictive Back

## When to use it

- Use it when you intercept back gestures or run Predictive Back animations with the NavigationEvent library (androidx.navigationevent) in a Compose Android app.

- Use it for Activity dispatcher setup, parent-child dispatcher scoping in ViewPagers or tabs, Compose NavigationBackHandler, and migration from the legacy BackHandler on SDK 36 and later.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add navigation-event --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Set compileSdk to 36 or higher, then use the built-in navigationEventDispatcher from ComponentActivity without creating your own dispatcher owner. Scope a child dispatcher with rememberNavigationEventDispatcherOwner for ViewPagers or tabbed containers, and bind each NavigationEventState to exactly one NavigationBackHandler, since one state bound to two handlers throws IllegalArgumentException.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/navigation/navigation-event, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: navigation/navigation-event](https://github.com/android/skills/tree/main/navigation/navigation-event) for the upstream skill source.

- [Navigation Event developer docs](https://developer.android.com/guide/navigation/navigation-event) for the library overview and lifecycle.


## Alternatives for better results

In a Capacitor app, back-gesture behavior is handled by the WebView and Capacitor, so fix back navigation in the web layer first.
