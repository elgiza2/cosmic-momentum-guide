# Leanback to Compose TV Migration

## When to use it

- Use it when you migrate Android TV apps from Leanback, Android Views, or Support Fragments to Jetpack Compose for TV (androidx.tv), including browse, settings, authentication, login, and video playback screens.

- Do not use it for mobile, tablet, foldable, Wear OS, or XR apps on standard Material 3, or for non-Compose Leanback maintenance.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add leanback-to-compose-tv-migration --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Design for the 10-foot UI first: large readable text, high contrast, and uncluttered layouts for viewing from about 3 meters. Migrate in phases: foundation and design system, leaf and standalone screens, core browsing and discovery, then details and media playback. Replace BrowseSupportFragment and presenters with Compose TV lazy containers and Modifier.focusRestorer for row focus memory, handle D-pad focus routing to avoid focus traps, and use Media3 PlayerSurface for video playback.

## Relevance to Ceyo

- Does not apply directly. Ceyo's Android app is a Capacitor WebView wrapper around the Lovable React web app, not a native Kotlin or Jetpack Compose app, so the native APIs this skill covers do not exist in Ceyo's codebase.

- Keep it only as general Android knowledge in case Ceyo ever adds a native module.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/tv/leanback-to-compose-tv-migration, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: tv/leanback-to-compose-tv-migration](https://github.com/android/skills/tree/main/tv/leanback-to-compose-tv-migration) for the upstream skill source.

- [Compose for TV developer docs](https://developer.android.com/develop/ui/compose/tv) for the androidx.tv components and TV design guidance.


## Alternatives for better results

Ceyo is a phone-first product with no TV app, so this is reference knowledge only.
