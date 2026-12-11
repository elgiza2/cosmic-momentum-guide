# Ink Custom Brush Builder

## When to use it

- Use this skill when you create custom `BrushFamily` definitions for a native Android app with Jetpack Ink, `androidx.ink` 1.1.0-alpha03 and higher.

- Use it for custom `BrushTip` shapes, pressure, tilt, speed, or noise sensitivity with `BrushBehavior` node graphs, multi-coat layered brushes, tiling or particle stamping textures, `SlidingWindowModel` input smoothing, and brush serialization.

- Do not use it for View-based XML inking, Compose drawing surface setup, or stock brush selection. For those, use the ink app builder skill instead.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add ink-custom-brush-builder --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Custom brushes need `androidx.ink` 1.1.0-alpha03 or higher. In 1.0.0 stable and 1.1.0-alpha01 to alpha02, the programmatic brush constructors were restricted, and custom brushes could only load from binary proto streams with `BrushFamily.decode`.

- No `@OptIn` is required in 1.1.0-alpha03 and higher. All public custom brush classes and the `ink-storage` serialization APIs are unannotated there.

- A custom brush follows the `BrushFamily` hierarchy: an `InputModel` such as `SlidingWindowModel` or the passthrough model, plus one or more `BrushCoat` layers. Each coat holds a `BrushTip` with geometry such as scale, corner rounding, rotation, slant, and pinch, `BrushBehavior` node trees for dynamic response, and a `BrushPaint` with overlap rules, texture layers, and color functions.

- Build a `Brush` by combining the custom family with a Compose color, size, and epsilon:

```kotlin
val brush = Brush.createWithComposeColor(
    family = myCustomFamily,
    color = Color.Black,
    size = 10f,
    epsilon = 0.1f,
)
```

- Never use raw `ink.proto.*` builders to construct brushes. Always use the public Kotlin constructors. Never scale stroke width manually in a touch listener for pressure or tilt sensitivity. Use `BrushBehavior` mapping `SourceNode.Source.NORMALIZED_PRESSURE` or `TILT_IN_RADIANS` to `TargetNode.Target.SIZE_MULTIPLIER` or `WIDTH_MULTIPLIER`.

- Never serialize a `BrushFamily` as JSON, Gson, Moshi, or `Parcelable`. Always use `BrushFamily.encode` and `decode` or `AndroidBrushFamilySerialization` from `androidx.ink.storage`.

- Never use `BlendMode.SRC_OVER` on the final or only `TextureLayer`. Use `BlendMode.MODULATE`, `DST_IN`, `DST_OUT`, `SRC_ATOP`, or `SRC_IN` so edge anti-aliasing and opacity multiplier behaviors are not overridden.

## Limits on this VM

- No Android SDK, device, or stylus hardware exists on this VM, so no custom brush can be built or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/jetpack-compose/ink/ink-custom-brush-builder, upstream name `ink-custom-brush-builder`, last updated 2026-10-28.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app with no native Jetpack Ink code, so custom brushes would be built with a web canvas library in the React app, not with `BrushFamily`. It is general Android knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Ink custom brush builder skill](https://github.com/android/skills/tree/main/jetpack-compose/ink/ink-custom-brush-builder) for the upstream source.

- [Jetpack Ink developer docs](https://developer.android.com/jetpack/androidx/releases/ink) for the release notes and API reference.

## Alternatives for better results

- For Ceyo, implement custom drawing tools with a web canvas library in the React app instead of Jetpack Ink brushes.
