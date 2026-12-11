# Adaptive UI

## When to use it

- Use this skill when you make or update a native Android app UI so it adapts to phones, tablets, foldables, laptops, desktop, TV, Auto, and XR.

- Use it for window size handling, mouse and keyboard input with the Compose MediaQuery API, multi-pane layouts with Navigation 3 Scenes, adaptive navigation areas, and preserving UI, navigation, scroll, and media playback state across configuration changes.

- The app must use Compose for all screens and Jetpack Navigation 3. When it still uses Fragments or Views, migrate those screens first, and when it lacks Navigation 3, migrate navigation first.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add adaptive --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Work through the steps in order: verify the current UI with screenshot tests, make the navigation bar adaptive, add multi-pane layouts, make vertical lists adaptive by changing column counts, hide app bars when scrolling, preserve state across configuration changes, add desktop experiences, and support foldables.

- Create screenshot previews for every major form factor with a shared annotation covering phone, foldable, tablet, and desktop devices.

- Convert each navigation item to a `NavigationSuiteItem`, replace the container that held the navigation bar with `NavigationSuiteScaffold` from the Material 3 adaptive layouts library, and control visibility with `NavigationSuiteScaffoldState` through `show` and `hide` calls in a `LaunchedEffect`.

- For multi-pane layouts, use the Navigation 3 `SceneStrategy` approach with `ListDetailSceneStrategy` or `SupportingPaneSceneStrategy` passed to `NavDisplay`. Do not use `ListDetailPaneScaffold` or `SupportingPaneScaffold`.

- On larger screens, deactivate full-screen mode on detail screens and hide the back arrow when the detail shows in a list-detail layout.

## Limits on this VM

- No Android SDK, emulator, or foldable hardware exists on this VM, so no adaptive layout can be built, previewed, or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/jetpack-compose/adaptive, upstream name `adaptive`, last updated 2026-12-03.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly, since Ceyo UI is React in a WebView, not Jetpack Compose. The principles transfer: Ceyo should use responsive web layouts, flexible grids, and state preservation across rotation and resizing, but those are implemented with CSS and React, not with Compose MediaQuery or Navigation 3.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Adaptive skill](https://github.com/android/skills/tree/main/jetpack-compose/adaptive) for the upstream source.

- [Adaptive layouts developer docs](https://developer.android.com/develop/ui/compose/layouts/adaptive) for the official guides.

## Alternatives for better results

- For Ceyo, build responsive layouts with CSS media queries and flexible grids in the React web app instead of Compose adaptive layouts.
