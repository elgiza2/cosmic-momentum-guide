# React Native Brownfield Migration

## When to use it

- Use it only after the decision to adopt brownfield migration has already been made, to add React Native or Expo incrementally to an existing native iOS or Android app.

- Use it when the user is still choosing between brownfield, greenfield, deferring, or not migrating: stop and assess first with the assess-react-native-migration skill instead of starting this one.

- Use its strategy in order: assess the app state and select the Expo or bare path, set up with `@callstack/react-native-brownfield`, package React Native artifacts as XCFramework for iOS or AAR for Android, integrate one React Native surface into the host app and validate startup and runtime, then repeat by feature or screen.

- Use one track per task, Expo or bare, and do not mix their steps. Write stable project settings once into `brownfield.config.*` instead of repeating flags.

## Install on this VM

- Install nothing on this VM to read the skill: it is a read-only migration workflow, not a runtime dependency.

- The upstream install command, verified from Callstack skill listings, is `npx skills add callstackincubator/agent-skills --skill react-native-brownfield-migration`.

- That command needs Node.js and copies the skill into the agent's skills folder. It was not run on this VM, so do not claim a local install exists.

- Before relying on any CLI flag in the skill's references, run `npx brownfield <command> --help`, since the help output wins over the reference tables.

## Minimal example

```bash
npx skills add callstackincubator/agent-skills --skill react-native-brownfield-migration
npx brownfield --help
```

- After installing, run the path selection gate first: if no React Native app exists yet, scaffold one with the Expo creation path; if one exists, inspect package.json and app.json to choose Expo or bare.

- Keep host apps isolated from direct React Native APIs when possible, using a facade, and verify each packaging command before moving to host integration.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not a native iOS or Android host app, so this skill does not apply to Ceyo directly. There is no native host to embed React Native into and no XCFramework or AAR to package.

- What transfers is almost nothing beyond the phased rollout idea: integrate one surface at a time, validate startup and runtime after each step, and keep the host isolated from the embedded framework behind a facade. Even that would only matter if Ceyo ever adopted a second native runtime, which it has not.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, and no macOS, so do not package, build, or integrate a brownfield app here.

- The skill gives guidance only. It does not install React Native, Expo, Xcode, or Gradle, and it does not verify that a packaged artifact or host integration works.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing React Native Brownfield Migration by Callstack as A-rank with 1.7K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/react-native-brownfield-migration, covering the migration strategy, path selection gate, CLI guardrails, and the Expo and bare reference files.

- Source repo verified Dec 7 2026 at https://github.com/callstackincubator/agent-skills, with the install command above confirmed in Callstack skill listings.

- No local install, packaging run, or migration was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [React Native Brownfield Migration](https://agenticskills.io/skills/react-native-brownfield-migration) for the catalog entry and migration strategy.

- [callstackincubator/agent-skills](https://github.com/callstackincubator/agent-skills) for the source repo and install instructions.

- [Brownfield docs](https://oss.callstack.com/react-native-brownfield/) for the canonical quick start, Expo and native integration guides, CLI, and configuration.

## Alternatives for better results

- For a new app rather than an existing native one, build greenfield in React Native or Expo instead of brownfield.

- For Ceyo, do not migrate: keep the Lovable web app and Capacitor shell as they are.
