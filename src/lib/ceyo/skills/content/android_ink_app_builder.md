# Ink App Builder

## When to use it

- Use this skill when you add inking and freehand drawing to a native Android app with Jetpack Ink (`androidx.ink`) and Compose.

- Use it for stylus or touch drawing surfaces, wet and dry ink stroke rendering, stock brushes such as pressure pen, marker, and highlighter, geometry-based erasing, linear undo and redo history, and stroke persistence with Room.

- Do not use it for View-based XML inking or for programmatic custom `BrushFamily` creation. For custom brushes, use the ink custom brush builder skill instead.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add ink-app-builder --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- The Ink API needs `minSdk = 26`, Android 8.0, and all `androidx.ink` modules must share an identical version in `gradle/libs.versions.toml`. Ask user permission before modifying project build files.

- Use version `1.0.0` stable for production apps that rely on `StockBrushes` or pre-serialized `.brush` assets. Use `1.1.0-alpha03` and higher when the app constructs programmatic custom brushes in Kotlin code.

- Add the core Ink modules `ink-authoring`, `ink-brush`, `ink-geometry`, `ink-nativeloader`, `ink-rendering`, `ink-strokes`, and `ink-storage`, plus the Compose integration modules, `androidx.input:input-motionprediction` for low-latency stylus tracking, and Room with KSP for persistence.

- Ink uses a wet ink and dry ink two-phase model. Wet ink is real-time, ultra-low-latency rendering while the user draws, handled by the `InProgressStrokes` composable. Dry ink is finalized, immutable `Stroke` objects rendered by the app with `CanvasStrokeRenderer`.

- Stack two layers inside a `Box` for the drawing surface: a Compose `Canvas` that renders finalized dry strokes, and an `InProgressStrokes` composable on top for wet ink capture. Hold newly finished strokes in a synchronous `pendingStrokes` snapshot state buffer so the dry canvas invalidates in the same UI thread run loop and avoids a one-frame wet-to-dry flicker.

- Create a default pressure-sensitive pen with `Brush.createWithComposeColor`, using `StockBrushes.pressurePen()`, a color, a size, and an epsilon such as `0.1f` for general drawing or `0.01f` for fine precision.

## Limits on this VM

- No Android SDK, device, or stylus hardware exists on this VM, so no inking surface can be built or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/jetpack-compose/ink/ink-app-builder, upstream name `ink-app-builder`, last updated 2026-12-02.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app with no native Compose drawing surface, so stylus inking would be built with a web canvas library in the React app, not with Jetpack Ink. It is general Android knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Ink app builder skill](https://github.com/android/skills/tree/main/jetpack-compose/ink/ink-app-builder) for the upstream source.

- [Jetpack Ink developer docs](https://developer.android.com/jetpack/androidx/releases/ink) for the release notes and API reference.

## Alternatives for better results

- For Ceyo, use a web canvas drawing library in the React app instead of Jetpack Ink.
