# React Native Skills by Vercel Labs

## When to use it

- Use it when you build or review a React Native or Expo app and want Vercel's best practice rules for lists, animations, navigation, UI patterns, state, rendering, monorepos, and configuration.

- Use it first for list performance: virtualize large lists with FlashList, memoize list items, stabilize callbacks, and keep expensive work out of list items.

- Use it for animations: animate only transform and opacity on the GPU, use useDerivedValue for computed animation values, and prefer Gesture.Tap over Pressable for tap gestures.

- Use it for navigation and UI: prefer native stack and native tab navigators, use expo-image for images, Pressable over TouchableOpacity, native context menus and modals, and handle safe areas in ScrollViews.

## Install on this VM

- Install nothing on this VM to read the skill: it is a read-only set of rules, not a runtime dependency.

- The upstream install command, verified from the Vercel repo README and skill listings, is `npx skills add vercel-labs/agent-skills --skill vercel-react-native-skills`.

- That command needs Node.js and copies the skill into the agent's skills folder. It was not run on this VM, so do not claim a local install exists.

## Minimal example

```bash
npx skills add vercel-labs/agent-skills --skill vercel-react-native-skills
```

- After installing, ask the agent to apply the rules to a React Native screen, for example to virtualize a long feed with FlashList and memoize its items.

- The upstream skill organises its rules in files such as `rules/list-performance-virtualize.md` and `rules/animation-gpu-properties.md`, with a wrong example and a correct example in each.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not React Native or Expo, so these rules do not apply to Ceyo directly and no React Native code should be added to Ceyo on their basis.

- What transfers is the performance thinking: virtualize long lists, memoize expensive list items, stabilize callbacks, avoid inline style objects in hot renders, and animate only transform and opacity. Apply those ideas in Ceyo's React web code where they fit, not the React Native APIs.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, and no emulator, so do not build, run, or test a React Native app here.

- The skill gives guidance only. It does not install React Native, Expo, FlashList, or Reanimated, and it does not verify that a React Native project builds.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing React Native Skills by Vercel Labs as A-rank with 35.2K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/react-native-skills, with rule categories for list performance, animation, navigation, UI patterns, state, rendering, monorepo, and configuration.

- Source repo verified Dec 7 2026 at https://github.com/vercel-labs/agent-skills, whose README lists the `react-native-guidelines` skill and the install command `npx skills add vercel-labs/agent-skills`.

- No local install or React Native build was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [React Native Skills](https://agenticskills.io/skills/react-native-skills) for the catalog entry and rule summary.

- [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) for the source repo and install instructions.

## Alternatives for better results

- For React Native performance problems specifically, use the Callstack React Native Best Practices skill instead, since it is organized around measuring FPS, bundle size, and startup time.

- For Ceyo itself, prefer web performance work in the Lovable React app and Capacitor shell, not a React Native rewrite.
