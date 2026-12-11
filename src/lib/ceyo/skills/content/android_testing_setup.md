# Android Testing Setup

## When to use it

- Use it when you analyze or create a testing strategy for an Android app, install testing libraries, set up test infrastructure, or create harnesses for unit tests, UI tests, screenshot tests, and end-to-end tests.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add testing-setup --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

First analyze the current setup: the dependency injection framework, the unit framework (JUnit 4 or 5), the mocking framework (Mockito or Mockk), whether Robolectric is used, whether the app is Compose, Views, or hybrid, and what UI, screenshot, and end-to-end tests exist. Then install the missing frameworks, refactor for testability with fakes, add unit tests, Compose or Espresso UI tests, screenshot tests with Roborazzi or Paparazzi, navigation tests, and JaCoCo coverage.

## Relevance to Ceyo

- Partly relevant. The testing method transfers, but the frameworks do not: Ceyo's testable code is the React web app, tested with web tooling, not JUnit, Espresso, or Compose tests.

- Use the strategy thinking here (separate unit, UI, screenshot, and end-to-end layers, fakes for platform dependencies) and apply it to Ceyo's web tests. Native instrumented tests only make sense for the Capacitor shell if it ever gains custom native code.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/testing/testing-setup, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: testing/testing-setup](https://github.com/android/skills/tree/main/testing/testing-setup) for the upstream skill source.

- [Test your app developer docs](https://developer.android.com/training/testing) for the official Android testing guidance.


## Alternatives for better results

Keep Ceyo's web tests in the Lovable project and do not add an Android test harness for code that lives in the web layer.
