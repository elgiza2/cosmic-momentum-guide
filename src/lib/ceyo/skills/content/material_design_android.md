# Material Design Android

## When to use it

- Use this skill when you build or revise a native Android screen with Jetpack Compose or XML layouts.
- Use it when choosing colors, typography, navigation, or components for an Android app, and when reviewing a screen against Google's design guidance.
- Use it for Play Store deliverables: a screen must look designed, not like stock template code.

## Material 3 and Material 3 Expressive

- Material 3 Expressive is Material 3 plus opt-in expressive APIs, components, and motion — not a separate design language.
- Spend emphasis deliberately: rank the screen's one primary task, spend size, color, contrast, shape, type, and motion on it, less on the next goal, almost none on the rest. Stock Material code gives every element equal weight, which is why it looks like a template.

## Material You and theming

- Dynamic color derived from the user's wallpaper is the default on Android 12+. Use it as the primary theming strategy.
- Always provide a static fallback color scheme for devices below Android 12.
- Use color roles semantically, not decoratively: `primary` for key actions and active states, `secondary`/`tertiary` for less emphasis, `surface`/`surfaceVariant` for backgrounds, `error` only for errors, with the matching `on*` role for text and icons on each.
- Dark theme is a first-class theme, not an inverted light theme: check every screen in both.
- Typography uses the Material type scale (display, headline, title, body, label). Do not invent one-off text sizes.

## Navigation

- Phones: bottom navigation bar for 3–5 top-level destinations.
- Tablets and foldables: navigation rail.
- Deeper hierarchies: navigation drawer.
- Never mix two primary navigation patterns on the same screen.
- Edge-to-edge display: content goes behind system bars with proper insets — never hide content behind the status bar, navigation bar, or keyboard (see [Android Edge to Edge](~/workspace/custom-skills/android_edge_to_edge/SKILL.md)).
- Predictive back: support the back gesture with a preview of where it leads.

## Components and motion

- Use Material 3 components (buttons, cards, sheets, dialogs, FABs) before building custom ones. Custom components must still meet the same touch, contrast, and state rules.
- Touch targets at least 48×48dp.
- Motion follows Material motion: spring physics for expressive transitions, short durations for simple state changes, and reduced motion respected.
- Shape, elevation, and state layers communicate hierarchy — a card is not a button with a shadow.

## Accessibility

- TalkBack labels on every interactive element; content descriptions that say what the element does, not what it looks like.
- Contrast 4.5:1 for text, 3:1 for icons and large text.
- All flows completable without precise gestures; provide alternatives for drag and swipe actions.

## Ceyo note

- Ceyo's Android app is a Capacitor shell wrapping the web app (see [Capacitor Android](~/workspace/custom-skills/capacitor_android/SKILL.md)). Material 3 applies to native screens and plugins, and to the shared design tokens (colors, type, spacing) the web UI should echo. Web UI inside the shell follows [Web UI/UX](~/workspace/custom-skills/web_ui_ux/SKILL.md) and [Responsive Web Design](~/workspace/custom-skills/responsive_web_design/SKILL.md), not this skill.
- For Wear OS screens use [Android Wear Compose M3](~/workspace/custom-skills/android_wear_compose_m3/SKILL.md), which wins where it differs.

## Sources and related skills

- Adapted from the platform-design-skills collection "android-design-guidelines" (MIT: Material Design 3, Material You, dynamic color, color roles, navigation by window size, Compose and XML) and the android-design skill (Material 3 Expressive, track-first design, adaptive navigation, motion, accessibility).
- [Android Adaptive](~/workspace/custom-skills/android_adaptive/SKILL.md) for phones, tablets, foldables, and desktop layouts.
- [Android Edge to Edge](~/workspace/custom-skills/android_edge_to_edge/SKILL.md) for insets and system bars.
- [Jetpack Compose Performance](~/workspace/custom-skills/android_jetpack_compose_performance/SKILL.md) for keeping Compose screens smooth.
- [Capacitor Android](~/workspace/custom-skills/capacitor_android/SKILL.md) for Ceyo's Android shell.
- If nothing here fits, look on the web for a maintained reference and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom skill.
