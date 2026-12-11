# Web Accessibility

## When to use it

- Use this skill when you audit a page or component for accessibility, before a release or after a UI change.
- Use it when building forms, dialogs, navigation, tables, or anything with keyboard interaction.
- Use it when a user reports they cannot use a screen with a keyboard or a screen reader.

## Target: WCAG 2.2 AA

- Text contrast at least 4.5:1 against its background; large text (18pt+ or 14pt bold+) at least 3:1.
- Non-text contrast (icons, form borders, focus indicators) at least 3:1.
- Tap and click targets at least 44×44px on touch layouts (24×24px minimum on desktop pointer layouts, with no overlapping targets).

## Semantic HTML first

- Use the native element before reaching for ARIA: `<button>` for actions, `<a>` for navigation, `<input>` with `<label>`, `<nav>`, `<main>`, `<header>`, `<footer>`, `<table>` for tabular data.
- Every image has `alt` text that says what the image means, or empty `alt=""` when it is purely decorative. Never use the file name as alt text.
- Every form field has a visible `<label>`, not placeholder text alone. Placeholders disappear; labels do not.
- Headings in order (`h1` once per page, then `h2`, `h3`), never skipping levels for styling. Style with CSS, structure with headings.

## Keyboard and focus

- Every interactive element is reachable and usable by keyboard alone: Tab to reach, Enter/Space to activate, Escape to close.
- A visible focus ring of at least 2px on every focusable element. Never remove the outline without replacing it with an equally visible indicator.
- Dialogs trap focus while open and return focus to the element that opened them when closed.
- No keyboard traps: the user can always Tab away from any component.
- Skip link at the top of every page ("Skip to main content") for keyboard and screen reader users.

## ARIA discipline

- ARIA only when a native element cannot express the pattern. Wrong ARIA is worse than no ARIA.
- `aria-label` only when there is no visible text to label the control. Never put `aria-label` on a `<div>`.
- Live regions (`aria-live="polite"`) for status changes the user must hear, such as a sent message or a completed task. Do not mark decorative updates as live.
- State in words as well as color: a toggle shows On/Off text, an error shows text, not only a red border.

## Motion and timing

- Respect `prefers-reduced-motion`: disable or shorten non-essential animation for users who ask for it.
- No content that flashes more than three times per second.
- No time limit that cannot be extended or turned off.

## How to audit

- Keyboard-only pass: Tab through the whole page, open every dialog and menu, submit every form, and note anything unreachable, untrapped, or invisible.
- Automated pass: axe-core or Lighthouse accessibility audit; fix every critical and serious issue, and triage the rest in writing.
- Screen reader spot-check on the main flows (sign in, chat, pricing, settings) — automated tools cannot hear a confusing label.
- Report each violation with the WCAG criterion, the screen, and the exact steps to reproduce. A finding without steps is not a verified finding.

## Sources and related skills

- Adapted from WebDev Pro Skills "web-accessibility" (WCAG 2.2 AA, semantic HTML first, 2px focus rings, focus trapping, ARIA discipline, 4.5:1 contrast, 44px targets) and the Mercury skills collection "Accessibility" (WCAG compliance, inclusive design, ARIA).
- [Responsive Web Design](~/workspace/custom-skills/responsive_web_design/SKILL.md) for layouts and touch targets.
- [Web UI/UX](~/workspace/custom-skills/web_ui_ux/SKILL.md) for state shown in words, not color alone.
- [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md) for verifying the result on a phone.
- If nothing here fits, look on the web for a maintained reference and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom skill.
