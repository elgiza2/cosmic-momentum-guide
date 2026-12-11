# R8 Analyzer

## When to use it

- Use it when you want to optimize an Android app's size, remove redundant or overly broad R8 keep rules, or troubleshoot ProGuard configuration.

- Do not use it for general Gradle build errors, Compose UI performance, or runtime CPU profiling.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add r8-analyzer --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Check build.gradle.kts, gradle.properties, and libs.versions.toml for the AGP and R8 versions. On AGP 9.3 or later, run the standalone Configuration Analyzer task, which needs Python and protobuf 6.33.4 or later. On older AGP, run a release R8 build and analyze the outputs quantitatively. Report rules that are redundant, package-wide, or already covered by a library's consumer keep rules, and remove them one at a time with a rebuild after each change.

## Relevance to Ceyo

- Partly relevant. Ceyo's Capacitor Android app does have a Gradle build with R8 minification, so keep-rule hygiene and app size apply to it.

- The analysis runs against the Capacitor Android project, not the Lovable web code, and it needs a development machine with the Android SDK. The web bundle size is a separate concern handled in the React app.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/performance/r8-analyzer, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: performance/r8-analyzer](https://github.com/android/skills/tree/main/performance/r8-analyzer) for the upstream skill source.

- [Shrink, obfuscate, and optimize your app](https://developer.android.com/build/shrink-code) for the official R8 guide.


## Alternatives for better results

Check the web bundle size and Capacitor asset size first, since those dominate a Capacitor app's download size more than native keep rules do.
