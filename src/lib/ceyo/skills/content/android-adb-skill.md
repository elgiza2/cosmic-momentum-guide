---
name: android-adb-skill
description: Android device automation through the local android-adb command layer (UI dump/find, input, scroll, screenshots, app lifecycle, logs, debug) instead of raw adb or an MCP server. Use for multi-step Android tasks with JSON output and evidence-backed verification.
allowed-tools: Bash(android-adb:*), Bash(adb:*), Glob
argument-hint: what you want to do on the Android device
---

Use `android-adb` as the default execution layer. Run `android-adb guide contract` for the full command surface, or `android-adb <group> --help` for one command group.

Workflow:

1. Start with `android-adb device list --json`.
2. If multiple devices are attached and the user did not choose one, stop and ask.
3. Break the request into steps and route each step to the right command family:
   - screenshots: `screenshot`
   - UI inspection: `ui dump`, `ui find`
   - interaction: `input ...`
   - waits: `wait element`
   - scrolling: `scroll find`
   - app lifecycle: `app ...`
   - logs: `debug ...`
4. Prefer `--json` and reason from structured output.
5. After every interaction, verify with `ui dump`, `wait element`, or `screenshot`.

Fallback to raw `adb` only if the command layer cannot do the required operation.

## Command families (from the repo's sub-skills)

The repo ships one thin workflow per command family; they are consolidated here so this skill stays a single entry. Each family uses the shared `android-adb` command layer (`tools/android`, entry point `bin/android-adb`).

### android-ui

Inspect the Android UI hierarchy through android-adb ui dump and ui find.

Use:

- `android-adb ui dump --json` for an overview
- `android-adb ui find --by ... --value ... --json` for a specific element

Guidelines:

1. Prefer `resource-id`, then `text`, then `content-desc`.
2. Report the best match plus any ambiguity if there are multiple matches. Use `--exact` to match the whole text instead of a substring.
3. Include bounds, center coordinates, clickable/enabled state, and class when relevant.
4. If the element is missing, suggest `android-scroll` or a different screen.

### android-test

Execute a multi-step Android test flow using android-adb and report evidence-backed pass/fail results.

Testing workflow:

1. If the flow needs a clean start, reset the app with `android-adb app clear-data --package <package> --json`. Clear logs with `android-adb debug clear-logs --json`.
2. Capture the starting state with `android-adb screenshot --out /tmp/android-test-start.png --json`.
3. Break the flow into explicit steps.
4. Execute each step through the command layer and verify after each action.
5. Save evidence screenshots at meaningful checkpoints.
6. Collect logs with `android-adb debug logs --json`.
7. Report pass/fail with concrete evidence from command output, screenshots, and logs.

Do not claim success from intent alone. Every step needs observable confirmation.

### android-tap

Tap Android elements or coordinates through android-adb input commands.

Default to semantic tapping:

1. If the target is described by text, resource-id, or content description, run `android-adb input tap-element ... --json`. Add `--exact` when the label is short or a prefix of other labels ("Log" vs "Logout").
2. If the user gave coordinates, run `android-adb input tap --x ... --y ... --json`.
3. After tapping, verify the result with `android-adb ui dump --json` or `android-adb wait element ... --json`.

If the target is not visible, switch to `android-scroll` before falling back to raw coordinates.

### android-scroll

Scroll until an Android element is visible by using android-adb scroll find.

Use `android-adb scroll find --by ... --value ... --json`.

Options:

- `--direction down|up|left|right` sets which way to reveal content (default `down`). Use `left`/`right` for carousels and tabs.
- `--container-by ... --container-value ...` scrolls inside one element (a list, a carousel) instead of the whole screen. Find the container's `resource-id` with `ui dump` first; scrollable elements have `"scrollable": true`.
- `--exact` requires the whole text to match, so "Log" does not find "Logout".

Guidelines:

1. Choose the selector that best matches the request.
2. Report how many scrolls were needed and what element was found.
3. If the element is still missing, say so explicitly and summarize what you observed instead.
4. If the user likely wants to interact with the found element, follow with `input tap-element`.

### android-screenshot

Capture an Android screenshot through android-adb and analyze the result.

Preferred flow:

1. Run `android-adb screenshot --json`.
2. If the user asked for visual analysis, inspect the saved image with the agent's local image-view capability if available.
3. If you need precise element data, also run `android-adb ui dump --json`.
4. Report what is visible and answer the user's question.

If the command layer fails for screenshot capture, fall back to raw `adb` only as a last resort.

### android-navigate

Navigate to a target Android screen by chaining android-adb UI, input, wait, and screenshot commands.

Navigation workflow:

1. Establish current state with `android-adb ui dump --json` and optionally `android-adb screenshot --json`.
2. Break the destination into discrete steps.
3. For each step:
   - find the target with `ui find`
   - interact with `input tap-element` or another `input` command
   - verify with `wait element` or `ui dump`
4. If a target is off-screen, use `scroll find`.
5. Finish with a final verification screenshot or UI dump and report where you landed.

### android-install

Install and launch an Android APK through android-adb app commands.

Install flow:

1. Resolve the APK path with `Glob` if needed.
2. Run `android-adb app install --apk <path> --json`.
3. If the command returns a package name, launch it with `android-adb app launch --package <package> --json`.
4. If the package name is unknown, stop and ask for it instead of guessing.
5. Verify launch with `android-adb app current --json` and `android-adb screenshot --json`.

Do not infer the package from unrelated shell output such as a recent package list.

To reset state between runs, use `android-adb app stop --package <package> --json` (force-stop) or `android-adb app clear-data --package <package> --json` (also wipes data). Remove the app with `android-adb app uninstall --package <package> --json`.

### android-gesture

Perform Android gestures through android-adb input commands.

Map requests to command-layer actions:

- tap: `input tap`
- double tap: `input double-tap` (one command, so the taps land close enough together)
- long press: `input swipe` from a point to itself with a long duration, for example `--duration 800`
- swipe / drag: `input swipe`

If the user names an element instead of coordinates, resolve it first with `ui find` or `input tap-element`.

After the gesture, verify with `ui dump` or `screenshot`.

### android-device

Manage Android devices and emulators through android-adb device commands.

Use:

- `android-adb device list --json`
- `android-adb device info --json`
- `android-adb device avds --json`
- `android-adb device start-emulator --avd-name ... --json`

Guidelines:

1. Report connected devices first when the request is ambiguous.
2. Use explicit device IDs when multiple devices are attached.
3. After starting an emulator, wait for boot completion before handing control back.

### android-debug

Debug Android issues using android-adb device, screenshot, app, and debug commands.

Debugging workflow:

1. Collect context with `android-adb device info --json`, `android-adb app current --json`, and `android-adb screenshot --json`.
2. If reproducing a bug, clear logs first with `android-adb debug clear-logs --json`.
3. Collect logs with `android-adb debug logs --json`, adding `--package` and `--level` when relevant. `--package` only works while the app is running; after a crash, omit it and use `--level E` to find the `AndroidRuntime` stack trace.
4. Correlate the logs with the current screen and the user's report.
5. Report:
   - what happened
   - the strongest evidence
   - likely root cause
   - the next debugging step

Use raw `adb` only for diagnostics not yet covered by the command layer.

## Import note (Muse)

- **Source:** https://github.com/amit-nayar/android-adb-skill
- **Imported:** 2026-12-10
- **License:** MIT
- **Notes:** Consolidated from the repo's 11 thin sub-skills (android, android-ui, android-test, android-tap, android-scroll, android-screenshot, android-navigate, android-install, android-gesture, android-device, android-debug) into one skill entry with the shared command layer in tools/android and the entry point in bin/android-adb. The command layer (tools/android) was vetted by pattern scan + spot reads: stdlib-only Python, invokes adb/emulator via subprocess list args (no shell), no network access, no credentials; its only file write is the screenshot output file. The 11 sub-skill bodies are reproduced verbatim under 'Command families'. `allowed-tools` frontmatter is Claude-Code-specific; kept verbatim.
