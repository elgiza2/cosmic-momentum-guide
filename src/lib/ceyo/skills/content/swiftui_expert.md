# SwiftUI Expert Skill

## When to use it

- Use it when you write, review, or refactor SwiftUI code for iOS or macOS, including state and `@Observable` data flow, view composition, layouts, safe areas, lists, animations, accessibility, and API migration.

- Use its operating rules: treat each View as an invalidation boundary and give it only the data it reads, prefer native SwiftUI APIs over UIKit or AppKit bridging, keep `@State` properties private, use stable identity in ForEach, and gate version-specific APIs with `#available` plus a fallback.

- Use its topic router: pick only the reference file for the topic at hand, such as state management, view structure, performance, list patterns, layout, navigation, animations, accessibility, charts, or Liquid Glass on iOS 26 and later.

- Use it for Instruments traces: record a trace with the bundled `record_trace.py` script and analyse a `.trace` file with `analyze_trace.py`, then turn the hot views and invalidation causes into a prioritised fix plan.

## Install on this VM

- Install nothing on this VM. SwiftUI needs Xcode and macOS, neither of which exists here, and the trace scripts need a Mac or a real iOS device.

- The upstream install command, verified from the AvdLee README, is `npx skills@latest add https://github.com/avdlee/swiftui-agent-skill --skill swiftui-expert-skill`.

- For Claude Code the README also gives `/plugin marketplace add AvdLee/SwiftUI-Agent-Skill` followed by `/plugin install swiftui-expert@swiftui-expert-skill`. Neither command was run on this VM, so do not claim a local install exists.

## Minimal example

```bash
npx skills@latest add https://github.com/avdlee/swiftui-agent-skill --skill swiftui-expert-skill
```

- After installing, review a SwiftUI file against the correctness checklist first, then open only the topic reference that matches the problem, for example the state management reference for an invalidation bug.

- Adopt Liquid Glass only when the user explicitly asks for it.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not a SwiftUI or iOS app, so this skill does not apply to Ceyo directly and no Swift code should be added to Ceyo on its basis.

- What transfers is only the general thinking: keep frequently changing state close to the smallest affected view, split large views into small subviews, use stable list identity, and measure before optimising. Apply those ideas in Ceyo's React components, not the SwiftUI APIs.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no Docker, and no macOS, so do not build, run, or profile a SwiftUI app here.

- The skill is guidance plus Mac-only scripts. It does not install Xcode, Swift, or Instruments, and it does not verify that SwiftUI code compiles.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing SwiftUI Expert Skill by AvdLee as B-rank with 3.9K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/swiftui-expert-skill, covering operating rules, task workflow, topic router, trace recording and analysis, and the correctness checklist.

- Source repo verified Dec 7 2026 at https://github.com/AvdLee/SwiftUI-Agent-Skill, whose README confirms the skills CLI install command above and the Claude Code plugin commands.

- No local install or SwiftUI build was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [SwiftUI Expert Skill](https://agenticskills.io/skills/swiftui-expert-skill) for the catalog entry and skill summary.

- [AvdLee/SwiftUI-Agent-Skill](https://github.com/AvdLee/SwiftUI-Agent-Skill) for the source repo, install instructions, and reference files.

## Alternatives for better results

- For Ceyo's mobile UI, use the Expo App Design skill's transferable patterns instead, since Ceyo has no iOS native code.

- For a real iOS app, run this skill on a Mac with Xcode; this VM cannot do that work.
