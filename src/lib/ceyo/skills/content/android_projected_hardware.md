# Projected Hardware for Android XR

## When to use it

- Use it when you build experiences for intelligent eyewear and need to access device hardware such as the camera and microphone, handle glasses-specific runtime permissions, or manage connection lifecycles with projected context.

- The project must use compileSdk 36 or higher.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add projected-hardware --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Treat eyewear hardware as available only while the glasses are connected to the host phone. Monitor connection state and manage resource lifecycles with ProjectedContext. Declare camera and microphone permissions in the manifest, request them at runtime for the projected context, and access hardware through CameraX or the audio APIs only after the connection and permissions are confirmed.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/xr/projected-hardware, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: xr/projected-hardware](https://github.com/android/skills/tree/main/xr/projected-hardware) for the upstream skill source.

- [Android XR developer docs](https://developer.android.com/develop/xr) for projected activities, projected contexts, and hardware permission requests.


## Alternatives for better results

Ceyo has no XR or glasses experience, so this is reference knowledge unless one is planned.
