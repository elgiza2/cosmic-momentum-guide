# Migrate XML Views to Jetpack Compose

## When to use it

- Use this skill when you migrate an Android XML View to Jetpack Compose in a native Android project.

- Use it to convert the UI of a legacy XML View into modern, declarative Compose components while keeping visual parity and functional integrity, using a structured 10-step process.

- This skill migrates UI only, from XML to Jetpack Compose.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add migrate-xml-views-to-jetpack-compose --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Follow the 10 steps in order: identify the optimal XML candidate, analyze the project and layout, create a plan, capture the XML View UI, set up Compose dependencies and compiler, set up Compose theming, migrate the XML layout to Compose, validate the migration, replace usages, and remove the XML code.

- Present the plan to the user and ask for approval before proceeding when user interaction is supported.

- Capture a baseline screenshot of the XML UI first, either from a screenshot the user uploads or from an existing screenshot test, Espresso, or UI Automator test run on an emulator. Compare that baseline with the rendered Compose Preview and iterate until visual parity is achieved, ignoring string content and focusing on layout and styling.

- When setting up theming, implement only the minimum theming required for the specific XML candidate. Do not migrate the entire theme, and keep the original XML themes for interoperability.

- Include a Compose Preview for every newly created composable to support visual verification, and write a Compose UI test for it once verified.

- For interoperability, use Compose in Views to add Compose inside a View, and Views in Compose to add a View inside Compose.

- Delete the migrated XML file and its legacy tests only at the end, and only remove code and resources that no other part of the project references.

## Limits on this VM

- No Android SDK or emulator exists on this VM, so no XML layout can be migrated, previewed, or screenshot-tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/jetpack-compose/migration/migrate-xml-views-to-jetpack-compose, upstream name `migrate-xml-views-to-jetpack-compose`, last updated 2026-11-26.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo. Ceyo has no XML Views and no native Android UI at all, since its UI is React in a WebView. It is general Android knowledge only, useful if a native app is ever built alongside Ceyo.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Migrate XML Views skill](https://github.com/android/skills/tree/main/jetpack-compose/migration/migrate-xml-views-to-jetpack-compose) for the upstream source.

- [Compose migration developer docs](https://developer.android.com/develop/ui/compose/migrate) for the official guides.

## Alternatives for better results

- Migrate one small, self-contained screen at a time and keep the rest of the app in Views, rather than rewriting the whole UI at once.
