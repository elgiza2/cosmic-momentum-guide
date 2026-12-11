# Upgrading React Native

## When to use it

- Use it when you move a React Native app to a newer version and need the full upgrade workflow: template diffs, dependency updates, native config migration, and post-upgrade verification.

- Use it in this order: choose the upgrade path, fetch the canonical template diff, assess and update third-party packages, align the React version, apply the Expo SDK layer if the app uses Expo, then verify.

- Use the Upgrade Helper diff from rn-diff-purge to see exactly which template files changed between the old and new versions, and apply the native iOS and Android changes it shows, including CocoaPods and Gradle changes.

- Use it to handle breaking API updates and to validate that both platforms build successfully after the upgrade.

## Install on this VM

- Install nothing on this VM to read the skill: it is a read-only set of upgrade rules, not a runtime dependency.

- The upstream install command, verified from Callstack skill listings, is `npx skills add callstackincubator/agent-skills --skill upgrading-react-native`.

- That command needs Node.js and copies the skill into the agent's skills folder. It was not run on this VM, so do not claim a local install exists.

## Minimal example

```bash
npx skills add callstackincubator/agent-skills --skill upgrading-react-native
npm pkg get dependencies.react-native
npm view react-native dist-tags.latest
curl -L -f -o /tmp/rn-diff.diff "https://raw.githubusercontent.com/react-native-community/rn-diff-purge/diffs/diffs/0.76.9..0.78.2.diff"
grep -n "^diff --git" /tmp/rn-diff.diff
```

- Replace the two version numbers in the diff URL with the real old and new versions for the app being upgraded.

- After applying the diff and updating package.json, install dependencies, run `pod install` in the iOS folder, and confirm both platforms build before calling the upgrade done.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not a React Native app, so this skill does not apply to Ceyo directly. There is no React Native version in Ceyo to upgrade and no rn-diff-purge diff to apply.

- What transfers is only the upgrade discipline: read the changelog and breaking changes first, update dependencies in a planned order, verify the build on every target, and keep a rollback path. Apply that discipline when upgrading Ceyo's React, Capacitor, or Supabase dependencies instead.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, and no macOS, so do not upgrade, build, or run a React Native app here.

- The skill gives guidance only. It does not install React Native, CocoaPods, or Gradle, and it does not verify that an upgraded project builds.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing Upgrading React Native by Callstack as A-rank with 1.7K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/upgrading-react-native, covering the upgrade sequence, the Upgrade Helper diff workflow, dependency checks, and post-upgrade verification.

- Source repo verified Dec 7 2026 at https://github.com/callstackincubator/agent-skills, with the install command above confirmed in Callstack skill listings.

- No local install or upgrade was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Upgrading React Native](https://agenticskills.io/skills/upgrading-react-native) for the catalog entry and upgrade sequence.

- [callstackincubator/agent-skills](https://github.com/callstackincubator/agent-skills) for the source repo and install instructions.

## Alternatives for better results

- For Expo SDK upgrades specifically, use the Upgrading Expo skill instead, since it covers the Expo layer this skill only touches briefly.

- For Ceyo, upgrade one dependency at a time in the Lovable app and verify the web build after each step.
