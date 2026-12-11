# Android JNI Security

## When to use it

- Use it when you review, audit, harden, or secure Android JNI boundaries, Kotlin external or Java native methods, and C and C++ shared libraries against buffer overflow, memory pinning, TOCTOU file path races, hardcoded native cryptographic keys, cross-thread JNI reference lifecycles, or unhandled pending JVM exceptions.

- Do not use it for pure managed Kotlin or Java code without native JNI bindings, or for reverse-engineering stripped binaries.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add android-jni-security --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Validate every input on the Kotlin side before it crosses into native code, copy arrays with bounds-checked region calls instead of pinning them, and release every pinned buffer. Open files by descriptor with ParcelFileDescriptor instead of by path to avoid TOCTOU races. Keep cryptographic keys in AndroidKeyStore, never hardcoded in C++, and zero native buffers after use. Never share a JNIEnv pointer across threads, use NewGlobalRef for callbacks that outlive the call, and check for pending JVM exceptions after every JNI call.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/security/android-jni-security, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: security/android-jni-security](https://github.com/android/skills/tree/main/security/android-jni-security) for the upstream skill source.

- [Android NDK docs](https://developer.android.com/ndk) for the JNI reference and NDK security guidance.


## Alternatives for better results

Ceyo ships no native libraries, so this is reference knowledge only unless a Capacitor plugin adds native code.
