# Edge to Edge

## When to use it

- Use it when you migrate a Jetpack Compose app to adaptive edge-to-edge support, fix UI components obscured by or overlapping the navigation bar or status bar, fix IME insets, or fix system bar legibility.

- The project must use Jetpack Compose and target SDK 35 or later.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add edge-to-edge --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Call enableEdgeToEdge before setContent in each Activity's onCreate, and set android:windowSoftInputMode to adjustResize in AndroidManifest.xml for Activities that use a soft keyboard. Apply system insets so critical UI stays tappable, choosing exactly one method (insets padding or ruler alignment) to avoid double padding. Check lists, FABs, dialogs, and text fields individually, verify the IME never hides the input field, and check navigation bar contrast and system bar icon legibility.

## Relevance to Ceyo

- Partly relevant. Ceyo is not a Compose app, so enableEdgeToEdge does not exist in its codebase, but Capacitor apps do suffer the same symptom: content hidden behind the status bar, navigation bar, or keyboard.

- Fix it in Ceyo's layer: the Capacitor edge-to-edge settings, the viewport and safe-area CSS in the web app, and the keyboard behavior, not with the Compose APIs in this skill.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/system/edge-to-edge, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: system/edge-to-edge](https://github.com/android/skills/tree/main/system/edge-to-edge) for the upstream skill source.

- [Edge-to-edge developer docs](https://developer.android.com/develop/ui/views/layout/edge-to-edge) for the official guidance and inset APIs.


## Alternatives for better results

Check the web app's safe-area insets first, since that is where Ceyo's layout actually lives.
