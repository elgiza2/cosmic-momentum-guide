# AGP 9 Upgrade

## When to use it

- Use this skill when you migrate a native Android Gradle project to Android Gradle Plugin (AGP) version 9.

- Use it to move to the new AGP DSL, to migrate to built-in Kotlin, to migrate kapt to KSP or legacy-kapt, and to fix custom BuildConfig fields after the upgrade.

- Do not use it for Kotlin Multiplatform (KMP) projects, which the upstream skill does not support.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add agp-9-upgrade --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- First check the AGP version in the project. If it is below 9, run the AGP Upgrade Assistant in Android Studio to reach the latest stable AGP version, then confirm it before continuing.

- If AGP is already at 9 or higher, work through the steps in order: update dependencies, migrate to built-in Kotlin, migrate to the new AGP DSL, migrate kapt to KSP or legacy-kapt, fix BuildConfig fields, then clean up gradle.properties.

- Update KSP to 2.3.6 or higher when the project uses it, and Hilt to 2.59.2 or higher when the project uses it.

- Remove these flags from gradle.properties after migration: `android.builtInKotlin`, `android.newDsl`, `android.uniquePackageNames`, and `android.enableAppCompileTimeRClass`.

- Verify with a Gradle IDE sync, `./gradlew help`, and `./gradlew build --dry-run`. Do not run the `clean` task to verify.

## Limits on this VM

- No Android SDK, Gradle, Java, or emulator exists on this VM, so no part of an AGP migration can be built or verified here.

- AGP 9 migration needs Android Studio and a full Android SDK on a stronger machine.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/build-system/agp/agp-9-upgrade, upstream name `agp-9-upgrade`, last updated 2026-11-28.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Lovable web app plus a Capacitor Android shell, so it has no native Gradle project or AGP version to migrate. It is general Android knowledge for a future native app only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [AGP 9 upgrade skill](https://github.com/android/skills/tree/main/build-system/agp/agp-9-upgrade) for the upstream source.

- [AGP 9 release notes](https://developer.android.com/build/releases/past-releases/agp-9-0-0-release-notes) for the breaking changes and compatibility tables.

## Alternatives for better results

- Let Android Studio's AGP Upgrade Assistant do the version bump first, then use this skill for the manual DSL and kapt migrations it leaves behind.
