# iOS Simulator Skill

## When to use it

- Use it when you build, test, and automate an iOS app on a Mac, using Xcode and the iOS Simulator.

- Use it to build and test with `build_and_test.py`, which wraps xcodebuild, streams results, and parses errors from xcresult bundles, and to watch logs with `log_monitor.py`.

- Use it to drive the app by accessibility, not by pixel coordinates: map the screen with `screen_mapper.py`, then tap, type, swipe, and scroll with `navigator.py` and `gesture.py` by element text, type, or accessibility ID.

- Use it to control simulator state: appearance and Dynamic Type, GPS location, photo library, permissions, push, and app launch, install, and termination with `app_launcher.py`.

## Install on this VM

- Install nothing on this VM. This skill needs macOS, Xcode, Python 3.12 or later, and idb, none of which are available here.

- The upstream install commands, verified from the conorluddy README, are run inside Claude Code:

```text
/plugin marketplace add conorluddy/ios-simulator-skill
/plugin install ios-simulator-skill@conorluddy
```

- The skills CLI form is `npx skills add conorluddy/ios-simulator-skill`. Neither command was run on this VM, so do not claim a local install exists.

## Minimal example

```bash
bash scripts/sim_health_check.sh
python3 scripts/app_launcher.py --launch com.example.app
python3 scripts/screen_mapper.py
python3 scripts/navigator.py --find-text "Login" --tap
```

- Run scripts by absolute path from the project directory, since script paths are relative to the skill directory, not the project.

- Prefer the accessibility tree over screenshots for navigation: it costs far fewer tokens and is more reliable than image analysis.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not an iOS app, so this skill does not apply to Ceyo directly. Ceyo has no Xcode project, no iOS Simulator target, and no iOS bundle ID to launch.

- What transfers is only the testing idea: drive the UI by accessible labels rather than screen coordinates, and check the screen state before and after each interaction. Apply that idea with web and Android testing tools, not with simctl or idb.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no Docker, and no macOS, so do not build, run, or test an iOS app here.

- The skill is Mac-only. It does not install Xcode, simctl, or idb, and it does not verify that an iOS project builds.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing iOS Simulator Skill by conorluddy as B-rank with 1.3K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/ios-simulator-skill, covering the quick start, navigation strategy, and 31 production scripts.

- Source repo verified Dec 7 2026 at https://github.com/conorluddy/ios-simulator-skill, whose README confirms the plugin marketplace install commands and the macOS, Xcode, and idb prerequisites.

- No local install, health check, or simulator run was done on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [iOS Simulator Skill](https://agenticskills.io/skills/ios-simulator-skill) for the catalog entry and script reference.

- [conorluddy/ios-simulator-skill](https://github.com/conorluddy/ios-simulator-skill) for the source repo and install instructions.

## Alternatives for better results

- For Ceyo's Android app, use Android emulator or device testing on a machine with the Android SDK instead of this Mac-only skill.

- For Ceyo's web app, use browser testing instead of simulator testing.
