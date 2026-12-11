# Android Profiler

## When to use it

- Use it when you record system traces, CPU call stacks, or Java and native heap profiles, analyze Perfetto traces for UI jank, frame drops, ANRs, or slow startup, or investigate CPU bottlenecks, Binder storms, memory pressure, leaks, and battery use.

- Do not use it for non-Android systems, backend profiling, aggregate production telemetry, or non-Perfetto SQL.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add android-profiler --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Read the upstream env_setup reference first and set $SKILL_ROOT, the anchor every other path in the skill uses. Pick the matching workflow: perfetto-trace-recording to capture a trace from a device with USB debugging enabled, or perfetto-trace-analysis to pull slices, threads, counters, and memory from an existing trace with PerfettoSQL. Compare two traces with the same analysis workflow when you need a before and after.

## Relevance to Ceyo

- Mostly not applicable directly. Ceyo's UI runs in a WebView, so its jank and startup problems are web performance problems, diagnosed with browser profiling, not Perfetto traces.

- Keep it for the native side: if a Ceyo ANR or startup report points at the Capacitor shell or a plugin rather than the web layer, a Perfetto trace from a real device is the right tool, and it needs a development machine with adb and a connected device.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/profilers/android-profiler, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: profilers/android-profiler](https://github.com/android/skills/tree/main/profilers/android-profiler) for the upstream skill source.

- [Perfetto docs](https://perfetto.dev/) for trace recording and PerfettoSQL, and the Android Studio profiler docs for the graphical workflow.


## Alternatives for better results

Profile the web app in the browser first. Reach for Perfetto only when the evidence points below the WebView.
