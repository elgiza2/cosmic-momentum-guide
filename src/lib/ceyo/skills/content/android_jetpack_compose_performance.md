# Jetpack Compose Performance

## When to use it

- Use this skill when you diagnose and optimize Jetpack Compose UI code in a native Android app.

- Use it to minimize recomposition overhead and prevent dropped frames and UI lag, covering state and stability, lazy layouts, graphics, memory, and state derivation.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add jetpack-compose-performance --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Before micro-optimizing, set the production flags: never profile or benchmark debuggable builds, keep R8 minification enabled, and generate baseline profiles for critical journeys such as cold start and key scrolling feeds.

- Audit by scanning the target code against all seven core categories and evaluating every `@Composable` function, modifier chain, and lazy-layout data model against all checklist rules, rather than stopping after the first issue found.

- Before flagging or fixing any issue, read the matching `references/*.md` file in the upstream skill for the approved fix pattern and full scope guards. Never rely on the summary bullets alone to write fixes.

- Wrap frequently changing state reads in lambdas such as `Modifier.offset` or `Modifier.graphicsLayer` so reads happen in the Layout or Draw phase rather than Composition.

- Never modify state in a later phase after it was already read in the same composition pass. That backwards write causes first-frame popping, jank, and infinite recomposition loops.

- On Compose 1.13 and higher, use `computedStateOf` for simple condition checks and filtered state from fast-changing inputs, and reserve `derivedStateOf` for heavy calculations that benefit from multi-read caching. On Compose below 1.13, use `remember { derivedStateOf { ... } }`.

- Do not treat `@Immutable`, `@Stable`, or `ImmutableList` as default solutions. Skipping a composable is not free, and strong skipping mode already skips composables with unstable parameters when instance equality matches. Never add `@Stable` or `@Immutable` to models containing collections, since an `O(N)` `.equals()` call on every recomposition is more expensive than recomposition itself for large collections.

## Limits on this VM

- No Android SDK, device, or profiler exists on this VM, so no Compose performance issue can be measured or verified here. Profiling needs a release build on a real device.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/jetpack-compose/jetpack-compose-performance, upstream name `jetpack-compose-performance`, last updated 2026-12-02.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo UI is React in a WebView, not Jetpack Compose, so there is no recomposition or slot table to optimize. The ideas transfer loosely to React performance, such as avoiding redundant re-renders and memoizing expensive derivations, but they are implemented with React tools, not Compose rules.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Jetpack Compose performance skill](https://github.com/android/skills/tree/main/jetpack-compose/jetpack-compose-performance) for the upstream source.

- [Compose performance developer docs](https://developer.android.com/develop/ui/compose/performance) for the official guides.

## Alternatives for better results

- For Ceyo, profile the React web app with browser DevTools and React DevTools instead of Compose profiling.
