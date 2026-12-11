# Capacitor Android

## When to use it

- Use Capacitor Android when you build, sync, or debug the Android shell that wraps the Ceyo web app.

- Use it when a web change needs to reach the Android app, when you add a native plugin, or when you set a native permission.

- Use it when you prepare a release build for Google Play, together with the play_store_release skill.

## Install on this VM

- Node v24.22.1 and npm 10.9.4 are installed on this VM, so web builds work here.

- Java, Android Studio, the Android SDK, adb, and Gradle are NOT installed on this VM. `which java`, `which adb`, `which gradle`, and `which sdkmanager` all returned nothing on Dec 7 2026.

- The Capacitor CLI is not installed globally. `which cap` returned nothing. Install it per project with npm, not globally, so the version matches the repo.

- Install the Android platform in the repo with `npm install @capacitor/android` and then `npx cap add android`.

- A full Android build needs Android Studio and the Android SDK, which is heavy setup on this VM. Do that on a stronger machine or a cloud build service instead.

## Minimal example

```bash
npm run build
npx cap sync
npx cap open android
```

- `npm run build` produces the web bundle that Capacitor wraps.

- `npx cap sync` copies the built web bundle into the Android project and updates native dependencies. Set `webDir` in the Capacitor config if sync complains it cannot find the web assets directory.

- `npx cap open android` opens the `android/` directory in Android Studio, where you run, debug, and sign the app.

- Run a debug build on a connected device or emulator with `npx cap run android` and pick the target when prompted.

## Native plugins and permissions

- Add a plugin with npm, then run `npx cap sync` so the native side picks it up.

- Set Android permissions in the Android project config, following the Capacitor Android configuration guide, and test the permission prompt on a real device.

- Keep Capacitor core, Android, and CLI on the same version. Update them together with `npm i @capacitor/core @capacitor/android` and `npm i -D @capacitor/cli`.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker.

- You cannot build, run, or emulate an Android app on this VM as it stands. You can edit web code, run `npm run build`, and read the Capacitor config and the `android/` directory.

- Capacitor supports API 26 (Android 8) and later, and needs a WebView with Chrome 60 or later. Emulators need an API 26 or later system image.

## Verified on this VM

- Capacitor docs opened Dec 7 2026 at https://capacitorjs.com/docs, and the Android docs at https://capacitorjs.com/docs/android, and the workflow docs at https://capacitorjs.com/docs/basics/workflow.

- `node --version` printed v24.22.1 and `npm --version` printed 10.9.4 on this VM on Dec 7 2026.

- Java, adb, Gradle, sdkmanager, and the Capacitor CLI were all missing on this VM on Dec 7 2026. No Android build was run here.

## Available connectors

- [Lovable](/opt/hatch/connectors/lovable/CONNECTOR.md) for reading and editing the Ceyo web project that Capacitor wraps.

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for reading the repo elgiza2/cosmic-momentum-guide, including the Capacitor config and the `android/` directory.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Capacitor docs](https://capacitorjs.com/docs) for the install guide and the plugin API.

- [Capacitor Android docs](https://capacitorjs.com/docs/android) for adding Android, running on a device or emulator, and Android specific guides.

- [Capacitor development workflow](https://capacitorjs.com/docs/basics/workflow) for build, sync, run, and the `npx cap build android` release path.

## Alternatives for better results

- Use Android Studio on a real machine for native debugging, signing, and emulator testing, and keep this VM for web edits and code review.

- Use a cloud build service or CI when this VM cannot build Android, and keep the signed release step off this VM.
