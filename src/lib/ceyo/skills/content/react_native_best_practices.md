# React Native Best Practices by Callstack

## When to use it

- Use it when a React Native app is slow, janky, leaky, slow to start, or too large, and you need Callstack's performance method based on the Ultimate Guide to React Native Optimization.

- Use it in the measure first cycle: measure a baseline, optimise one thing, re-measure with the same measurement, then validate the improvement before trying the next fix.

- Use its priority order: FPS and re-renders first, then bundle size, then time to interactive, then native performance, then memory, then animations.

- Use its reference files by problem: `js-*` for lists, profiling, FPS, memory leaks, atomic state, concurrent React, React Compiler, and animations; `native-*` for Turbo Modules, threading, profiling, and memory; `bundle-*` for barrel imports, bundle analysis, tree shaking, app size, R8, and Hermes.

## Install on this VM

- Install nothing on this VM to read the skill: it is a read-only set of performance rules, not a runtime dependency.

- The upstream install command, verified from Callstack skill listings, is `npx skills add callstackincubator/agent-skills --skill react-native-best-practices`.

- That command needs Node.js and copies the skill into the agent's skills folder. It was not run on this VM, so do not claim a local install exists.

## Minimal example

```bash
npx skills add callstackincubator/agent-skills --skill react-native-best-practices
```

- After installing, profile before fixing: use React DevTools or the `agent-device react-devtools profile` flow to find slow components and re-renders, then apply only the fix that matches the measured problem.

- For bundle size, bundle with `npx react-native bundle` and inspect the output with source-map-explorer, record the size before and after, and only then claim an improvement.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not React Native, so the React Native specific fixes in this skill (FlashList, Hermes, Turbo Modules, R8, native profiling) do not apply to Ceyo directly.

- What transfers well is the method and the React ideas: measure before optimising, fix one thing at a time and re-measure, virtualize long lists, avoid barrel imports, reduce bundle size, cut unnecessary re-renders with atomic state or the React Compiler, and use `useDeferredValue` for expensive work. Apply those in Ceyo's React web code and measure with web tooling, not React Native DevTools.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, and no emulator, so do not build, profile, or run a React Native app here.

- The skill gives guidance only. It does not install React Native, agent-device, or profiling tools, and it does not verify that a React Native project builds.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing React Native Best Practices by Callstack as S-rank with 1.7K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/react-native-best-practices, covering the measure first workflow, priority-ordered guidelines, and the js, native, and bundle reference files.

- Source repo verified Dec 7 2026 at https://github.com/callstackincubator/agent-skills, with the install command above confirmed in Callstack skill listings.

- No local install, profiling run, or React Native build was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [React Native Best Practices](https://agenticskills.io/skills/react-native-best-practices) for the catalog entry and quick reference.

- [callstackincubator/agent-skills](https://github.com/callstackincubator/agent-skills) for the source repo and install instructions.

## Alternatives for better results

- For general React Native rules rather than performance triage, use the Vercel React Native Skills skill instead.

- For Ceyo, measure web performance with browser tooling and bundle analysis for the Lovable app, not React Native profilers.
