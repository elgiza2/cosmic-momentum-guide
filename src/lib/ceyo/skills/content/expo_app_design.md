# Expo App Design

## When to use it

- Use it when you design Expo screens that should feel native on iOS and Android, following Apple Human Interface Guidelines on iOS and Material Design 3 on Android.

- Use it before picking a UI component: check `@expo/ui` first for native BottomSheet, Button, Picker, Slider, Menu, Section, Switch, and SegmentedControl, rendered as real SwiftUI on iOS and Jetpack Compose on Android.

- Use it for styling decisions: semantic colors through the `Color` API from expo-router, flexbox layout, safe area handling with `contentInsetAdjustmentBehavior="automatic"`, continuous border curves, and CSS boxShadow instead of legacy shadow styles.

- Use it for behaviour: every screen that loads data has loading, error, empty, and content states, forms keep their primary action above the keyboard, and every enabled control performs its advertised action.

## Install on this VM

- Install nothing on this VM to read the skill: it is a read-only set of design rules, not a runtime dependency.

- The upstream skill is named `expo-native-ui` in the Expo skills repo, and the verified install command is `npx skills add expo/skills --skill expo-native-ui`.

- For Claude Code the verified plugin install is `claude plugin install expo@claude-plugins-official`. Neither command was run on this VM, so do not claim a local install exists.

## Minimal example

```bash
npx skills add expo/skills --skill expo-native-ui
```

- After installing, try Expo Go first before creating custom builds: run `npx --yes @expo/agent-cli@latest start` and test in Expo Go, and only create a custom build when local native modules, Apple targets, or third-party native modules require it.

- Keep one platform's design language on its own platform: no FAB or ripple on iOS layouts, and no hand-built iOS chrome on Android.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not an Expo app, so the Expo APIs in this skill (expo-router, `@expo/ui`, expo-image, expo-symbols) do not apply to Ceyo directly and should not be added to its code.

- What transfers well is the design thinking, which is the most transferable skill in this set: native-feeling mobile screens, semantic colors that adapt to light and dark mode, safe area handling, the four data-loading states, keyboard-aware forms, and keeping each platform's design language separate. Apply those ideas in Ceyo's React and Capacitor UI.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, and no emulator, so do not build, run, or test an Expo app here.

- The skill gives guidance only. It does not install Expo, run Expo Go, or verify that an Expo project builds.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing Expo App Design by Expo as A-rank with 4.3K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/expo-app-design, covering expo-router, `@expo/ui`, semantic colors, safe areas, keyboard behaviour, and the Expo Go first rule.

- Source repo verified Dec 7 2026 at https://github.com/expo/skills, whose README lists `expo-native-ui` for native-feeling screen styling and the install command `npx skills@latest add expo/skills --skill '*'`.

- The single-skill command `npx skills add expo/skills --skill expo-native-ui` was verified from Expo skill listings. No local install or Expo build was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Expo App Design](https://agenticskills.io/skills/expo-app-design) for the catalog entry and design rules.

- [expo/skills](https://github.com/expo/skills) for the source repo and install instructions.

- [Expo Skills docs](https://docs.expo.dev/skills/) for the official Expo skill list.

## Alternatives for better results

- For Ceyo's Capacitor app, translate the native-feeling patterns into web and Capacitor equivalents (safe area CSS, semantic color tokens, native-style sheets and menus) instead of importing Expo packages.

- For Expo animation work, pair this with the Expo animation skill rather than inventing motion rules here.
