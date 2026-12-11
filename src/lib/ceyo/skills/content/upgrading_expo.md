# Upgrading Expo

## When to use it

- Use it when you upgrade an Expo app to a newer SDK version and need migration guidance and breaking change resolution.

- Use it in this order: upgrade Expo and dependencies with the agent CLI, run diagnostics, clear caches and reinstall, handle breaking changes, prebuild only when native changes require it, then verify.

- Use it for the deprecated package migrations it documents: expo-av to expo-audio and expo-video, expo-permissions to individual package permission APIs, `@expo/vector-icons` to expo-symbols for SF Symbols, AsyncStorage to expo-sqlite local storage, and expo-app-loading to expo-splash-screen.

- Use it for the SDK specific rules it documents: React 19 changes from SDK 54, New Architecture from SDK 53, React Compiler from SDK 54, native tabs from SDK 55, and the react-navigation to expo-router migration from SDK 56.

## Install on this VM

- Install nothing on this VM to read the skill: it is a read-only set of upgrade rules, not a runtime dependency.

- The upstream skill is named `expo-upgrade` in the Expo skills repo, and the verified install command is `npx skills add expo/skills --skill expo-upgrade`.

- For Claude Code the verified plugin install is `claude plugin install expo@claude-plugins-official`. Neither command was run on this VM, so do not claim a local install exists.

## Minimal example

```bash
npx skills add expo/skills --skill expo-upgrade
npx --yes @expo/agent-cli@latest install expo@latest
npx --yes @expo/agent-cli@latest install --fix
npx --yes @expo/agent-cli@latest doctor
```

- If upgrading from SDK 55 or earlier, skip SDK 56 and upgrade directly to SDK 57, using expo 57.0.9 or later, because earlier releases carry a Hermes V1 memory regression with react-native-worklets and react-native-reanimated.

- Check first whether `ios/` and `android/` directories exist: if neither exists the project uses Continuous Native Generation and native projects regenerate at build time, so skip the prebuild and bare workflow cache steps.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not an Expo app, so this skill does not apply to Ceyo directly. There is no Expo SDK version in Ceyo to upgrade.

- What transfers is only the upgrade discipline: upgrade in order, run diagnostics after each dependency change, clear caches when the upgrade stalls, review deprecated packages one by one, and check the release notes for the target version. Apply that discipline when upgrading Ceyo's Expo-free dependencies instead.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, and no emulator, so do not upgrade, build, or run an Expo app here.

- The skill gives guidance only. It does not install Expo, run the agent CLI, or verify that an upgraded project builds.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing Upgrading Expo by Expo as A-rank with 4.3K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/upgrading-expo, covering the step by step upgrade process, breaking changes checklist, deprecated packages, and the SDK 57 Hermes warning.

- Source repo verified Dec 7 2026 at https://github.com/expo/skills, whose README lists `expo-upgrade` for Expo SDK upgrades, dependency conflicts, deprecated packages, and cache cleanup.

- The single-skill command `npx skills add expo/skills --skill expo-upgrade` was verified from Expo skill listings. No local install or upgrade was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Upgrading Expo](https://agenticskills.io/skills/upgrading-expo) for the catalog entry and upgrade process.

- [expo/skills](https://github.com/expo/skills) for the source repo and install instructions.

- [Expo changelog](https://expo.dev/changelog) for release notes for the target SDK version.

## Alternatives for better results

- For React Native version upgrades underneath Expo, use the Upgrading React Native skill alongside this one.

- For Ceyo, upgrade one dependency at a time in the Lovable app and verify the web build after each step.
