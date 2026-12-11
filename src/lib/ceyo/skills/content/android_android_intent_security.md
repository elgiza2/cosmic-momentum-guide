# Android Intent Security

## When to use it

- Use it when you audit component configurations in AndroidManifest.xml (activities, services, receivers) or source code handling incoming Intents, to prevent Intent Redirection and unauthorized access.

- Do not use it for network security, TLS configuration, or general runtime permission request flows.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add android-intent-security --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Audit every exported component and every place the app reads an incoming Intent. Verify the caller before acting on a redirected Intent, or sanitize it with IntentSanitizer from AndroidX Core. Create PendingIntents as immutable unless mutability is truly required, protect ContentProviders with signature or knownSigner permissions where they hold sensitive data, and verify the caller signature in services instead of trusting a package name passed in an Intent extra.

## Relevance to Ceyo

- Partly relevant. Ceyo has no native Kotlin components of its own, but the Capacitor Android shell declares exported activities and intent filters in AndroidManifest.xml, and that manifest is exactly what this skill audits.

- Use the manifest and exported-component checks here when reviewing Ceyo's AndroidManifest.xml, and ignore the Kotlin remediation patterns unless a native plugin is involved.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/security/android-intent-security, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: security/android-intent-security](https://github.com/android/skills/tree/main/security/android-intent-security) for the upstream skill source.

- [Android app security best practices](https://developer.android.com/privacy-and-security/security-tips) for the official component guidance.


## Alternatives for better results

Audit the manifest first. Most Capacitor apps need only a small exported surface, so a narrow manifest is the cheapest fix.
