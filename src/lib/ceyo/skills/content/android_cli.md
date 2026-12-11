# Android CLI

## When to use it

- Use this skill when you install and use the `android` command-line tool for Android development.

- Use it to create new Android projects, install APKs on devices and emulators, manage Android virtual devices, manage SDK components, inspect built artifacts such as APK, AAB, JAR, and AAR files, render Compose previews, look up official Android documentation, and discover and install official Android skills.

## Install on this VM

- The Android CLI is NOT installed on this VM. `which android java adb sdkmanager` found none of those tools on Dec 7 2026.

- The upstream install command for Linux x86-64 is `curl -fsSL https://dl.google.com/android/cli/latest/linux_x86_64/install.sh | bash`. This command was NOT run on this VM, because the task forbids installing heavy Android tooling here, so it is UNVERIFIED.

- Once installed, the upstream command to add an Android skill is `android skills add <name> --project=.`.

## Minimal example

- Manage SDK packages with `android sdk install <package>[@<version>]`, `android sdk update [<pkg-name>]`, `android sdk remove <pkg-name>`, and `android sdk list --all`.

- Create a project with `android create empty-activity --name="My App" --output=./my-app`.

- Inspect a running app UI with `android layout` for a JSON dump of on-screen elements, and `android screen capture -o <file path>` for a PNG screenshot. Always visually examine the PNG before doing anything else.

- Tap an element with `adb shell input tap <x> <y>` using the `center` coordinates from the layout dump, and enter text with `adb shell input text "<text>"`, replacing spaces with `%s`.

- Evaluate a journey test by working through its `<action>` elements in order. The journey XML is the source of truth, so if the app disagrees with the journey, the app has failed.

## Limits on this VM

- The Android CLI, Android SDK, Java, ADB, emulator, and KVM are all absent on this VM, so no CLI command in this skill can run here. Installing the SDK and emulator also needs far more disk and CPU than this VM offers.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/devtools/android-cli, upstream name `android-cli`, last updated 2026-11-14.

- Only the SKILL.md text was read and summarized. The install command was NOT executed, so it is unverified on this VM.

## Relevance to Ceyo

- Partly relevant as tooling knowledge. The Android CLI is how the upstream Android skills get installed and how a native Android app gets built and tested, but Ceyo is a Capacitor web app, so its Android shell is built with Capacitor tooling, not the Android CLI. Do not install the CLI on this VM to work on Ceyo.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Android CLI skill](https://github.com/android/skills/tree/main/devtools/android-cli) for the upstream source.

- [Android Studio download](https://developer.android.com/studio) for the full SDK and emulator on a stronger machine.

## Alternatives for better results

- For Ceyo, build the Capacitor Android shell with `npx cap sync android` and Android Studio on a machine that has the SDK, instead of the Android CLI on this VM.
