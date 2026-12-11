# Android Mobile Performance

## When to use it

- Use this skill when an Android app starts slowly, drops frames, drains battery, uses too much memory, or gets ANRs.
- Use it before a Play Store submission, to check startup, battery, and stability budgets.
- Use it when a user reports the app feels slow or their phone gets hot while using it.

## Measure first

- Record a baseline with Perfetto / Android Profiler before changing anything: startup time, CPU, memory, battery, jank (dropped frames), and ANRs. See [Android Profiler](~/workspace/custom-skills/android_android_profiler/SKILL.md).
- Fix the measured bottleneck, then re-measure. A fix must improve the measured number, not just feel faster.
- Common budgets: cold start under 2 seconds where possible, no dropped frames during scrolling, zero ANRs, no wake locks held while the app is in the background.

## Startup

- Lazy-init everything that is not needed for the first frame. Heavy SDKs, databases, and sync initialize after first draw, not in `Application.onCreate`.
- Use baseline profiles and keep the first screen light. Splash screens hide slow startup; they do not fix it.
- For Ceyo's Capacitor shell, the web app's own boot time counts too — a black screen in the WebView is a startup problem, not a loading spinner. See [Web Performance](~/workspace/custom-skills/web_performance/SKILL.md).

## Battery

- Respect Doze and App Standby: the system will defer your background work, so design for it instead of fighting it.
- Deferrable work goes through WorkManager with constraints (charging, unmetered network) — never a foreground service or an alarm for work that can wait.
- No wake locks held while the app is in the background. Acquire late, release early, and never hold one across a network call.
- Batch network requests and syncs; a radio woken up ten times an hour costs far more battery than one batch.
- Respect Battery Saver: reduce animations, background sync, and location frequency when it is on.
- Location: request the lowest accuracy that works, stop updates when the screen is off or the app is backgrounded, and never poll location on a timer.
- In a WebView/Capacitor app, pause timers, animations, and media when the app goes to the background — a web page left running in a background WebView drains battery silently.

## Memory and jank

- Right-size images to the displayed size; never decode a 4000px photo into a 200px thumbnail.
- Avoid memory leaks: no static references to activities or contexts, unregister listeners and observers, cancel coroutines with the lifecycle.
- Compose: minimize recomposition — stable parameters, `remember` expensive work, and lazy lists for long content. See [Jetpack Compose Performance](~/workspace/custom-skills/android_jetpack_compose_performance/SKILL.md).
- ANRs: never block the main thread with disk, network, or heavy parsing. Audit ANRs with [ANR Audit and Fix](~/workspace/custom-skills/android_anr_audit_and_fix/SKILL.md).

## Network

- Cache aggressively, compress responses, and prefetch only what the user is likely to open next.
- Retry with backoff, never a tight retry loop on a failing connection — it burns battery and data.
- On metered connections, defer large downloads and show the user a choice.

## Verify before release

- Run the release build (not debug) on a mid-range device, not only a flagship. Budget phones show the problems flagships hide.
- Check: cold start time, scroll jank, battery use over 30 minutes of normal use, and zero ANRs in a full walk.
- See [Play Store Release](~/workspace/custom-skills/play_store_release/SKILL.md) for the submission gate and [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md) for the phone test walk.

## Sources and related skills

- Adapted from the Mercury skills collection "Mobile Performance" (app startup, memory management, battery efficiency, network optimization, profiling tools).
- [Android Profiler](~/workspace/custom-skills/android_android_profiler/SKILL.md) for Perfetto traces (CPU, memory, battery, jank, startup, ANRs).
- [Jetpack Compose Performance](~/workspace/custom-skills/android_jetpack_compose_performance/SKILL.md) for recomposition and dropped frames.
- [ANR Audit and Fix](~/workspace/custom-skills/android_anr_audit_and_fix/SKILL.md) for ANR diagnosis.
- [Capacitor Android](~/workspace/custom-skills/capacitor_android/SKILL.md) for Ceyo's Android shell.
- [Play Store Release](~/workspace/custom-skills/play_store_release/SKILL.md) for the release gate.
- If nothing here fits, look on the web for a maintained reference and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom skill.
