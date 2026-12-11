# ANR Audit and Fix

## When to use it

- Use it when you scan Android code for ANR risks or triage ANR stack dumps.

- Do not use it for non-ANR crashes, dropped frames, general CPU profiling, or Perfetto system traces.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add anr-audit-and-fix --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Pick one of two paths. For a static audit, list candidate thread-blocking calls, prove the executing thread by tracing callers, prove the call actually blocks, then grade only the candidates that pass both checks and list the dismissed ones with a one-line reason. Treat off-main-thread mutations of attached Views as Sync Barrier Leak ANR risks. For a trace, diagnose from the stack dump with the upstream trace guide, and propose app fixes only for APP_DEFECT or APP_RESOURCE_OVERLOAD, never for EXTERNAL_BOTTLENECK.

## Relevance to Ceyo

- Partly relevant. Ceyo's Android app is a Capacitor WebView wrapper, so there is no native Kotlin code to audit with this method, but a frozen WebView or a blocked main thread still produces ANRs in a Capacitor app.

- Use the symptom reasoning here (main thread blocked, ANR trace in Play Console) to triage Ceyo ANRs, and fix the cause in the web layer or the Capacitor plugin layer rather than in native code.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/performance/anr-audit-and-fix, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: performance/anr-audit-and-fix](https://github.com/android/skills/tree/main/performance/anr-audit-and-fix) for the upstream skill source.

- [ANR developer docs](https://developer.android.com/topic/performance/vitals/anr) for what counts as an ANR and the Play Console thresholds.


## Alternatives for better results

For Ceyo, check Play Console ANR reports and the WebView's long tasks first, since the web layer is where Ceyo's main-thread work happens.
