# CameraX

## When to use it

- Use this skill when you build camera features in a native Android app with CameraX, including preview, photo capture, video capture, and image analysis.

- Use it to migrate legacy Camera1 or Camera2 code to CameraX, to wire Camera2Interop for manual controls, and to integrate ML Kit or Media3 effects.

- Use it when you handle foldables, low-light capture, RAW capture, or Wear OS camera remote features.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add camerax --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- CameraX `VideoCapture` uses an immutable fluent pattern, so always reassign the result of each builder call. Chaining works, and so does reassigning to a `var`.

```kotlin
val pending = recorder.prepareRecording(context, opts)
    .withAudioEnabled()
val active = pending.start(executor, listener)
```

- Prefer high-level abstractions over manual wiring: use `MlKitAnalyzer` instead of a manual `ImageAnalysis.Analyzer`, `Media3Effect` for standard post-processing, and the `ConcurrentCamera` APIs for dual-stream setups.

- Check the `CAMERA` permission before use, and `RECORD_AUDIO` when video capture enables audio. Check `isRecording` before stopping or pausing, and handle `VideoRecordEvent.Start` for UI state.

- For tests, build fakes instead of mocking multi-step CameraX interfaces such as `ImageProxy`.

## Limits on this VM

- No Android SDK, emulator, or camera hardware exists on this VM, so no CameraX code can be built, run, or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/camera/camerax, upstream name `camerax`, last updated 2026-11-10.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app, so camera access in it goes through the browser or Capacitor camera plugin and web APIs, not native CameraX Kotlin code. It is general Android knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [CameraX skill](https://github.com/android/skills/tree/main/camera/camerax) for the upstream source.

- [CameraX developer docs](https://developer.android.com/media/camera/camerax) for the official guides and API reference.

## Alternatives for better results

- In a Capacitor or web app, use the Capacitor Camera plugin or the browser `getUserMedia` API instead of CameraX.
