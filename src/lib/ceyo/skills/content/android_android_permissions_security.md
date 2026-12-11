# Android Permissions Security

## When to use it

- Use it when you review AndroidManifest.xml, define custom permissions, secure Services, Receivers, and Providers, verify caller signatures and UID with Binder, or implement runtime permission flows.

- Use it for least-privilege audits, exported component protection, and zero-permission alternatives such as the Photo Picker.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add android-permissions-security --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Audit the manifest for over-broad permissions and exported components first. Define custom permissions with signature or knownSigner protection levels for partner apps, and grant granular access with UriPermission instead of broad provider access. Never trust a package name from an Intent extra: authenticate the caller cryptographically by UID and signing certificate with Binder.getCallingUid. In bound services, enforce permissions per method and never use CallingOrSelfPermission. Prefer the Photo Picker and other zero-permission APIs over requesting broad media or file access.

## Relevance to Ceyo

- Partly relevant. Ceyo's Capacitor app declares its permissions in AndroidManifest.xml through Capacitor and its plugins, so the manifest audit and least-privilege checks here transfer directly.

- The Kotlin remediation patterns (Binder caller verification, bound services) do not apply unless a native plugin is involved. Prefer the Photo Picker style zero-permission options in the web layer where they exist.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/security/android-permissions-security, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: security/android-permissions-security](https://github.com/android/skills/tree/main/security/android-permissions-security) for the upstream skill source.

- [Android permissions overview](https://developer.android.com/guide/topics/permissions/overview) for the permission model and the Photo Picker.


## Alternatives for better results

Audit the plugin permissions in the Capacitor project first, since a plugin can pull in permissions Ceyo never asked for.
