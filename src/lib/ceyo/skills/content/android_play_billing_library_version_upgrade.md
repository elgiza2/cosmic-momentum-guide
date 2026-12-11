# Play Billing Library Version Upgrade

## When to use it

- Use it when you upgrade or migrate an Android project from any legacy Google Play Billing Library version to the latest stable version.

- Use it for both direct migrations and stepped migrations across several major versions.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add play-billing-library-version-upgrade --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Find the billing dependency in build.gradle.kts or libs.versions.toml, then try to sync and build. If the build fails, scan the source for deprecated APIs to find the effective version, for example SkuDetails means PBL v7 or earlier. If the effective version is within two major versions of the latest stable, plan a direct migration. If it is more than two behind, migrate two major versions at a time, for example v4 to v6 to v8, verifying the build after each step.

## Relevance to Ceyo

- Relevant. Ceyo's Android app is on Google Play, and its subscriptions ($20 to $120 per month) are sold through Play billing, so keeping the Billing Library current is a real maintenance task.

- Check which Billing Library version the Capacitor billing plugin in the Android project actually pins before planning the migration, and verify the purchase and subscription flows after the upgrade.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/play/play-billing-library-version-upgrade, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: play/play-billing-library-version-upgrade](https://github.com/android/skills/tree/main/play/play-billing-library-version-upgrade) for the upstream skill source.

- [Play Billing Library release notes](https://developer.android.com/google/play/billing/release-notes) for the latest stable version and the changes in each major version.


## Alternatives for better results

If the billing code lives in a Capacitor plugin rather than in Ceyo's own code, upgrade the plugin first and only touch the native billing code when the plugin cannot be updated.
