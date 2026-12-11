# Responsive Web Design

## When to use it

- Use this skill when you build or revise any web page or layout, before it ships.
- Use it when a bug report says something looks wrong on mobile but fine on desktop. Most of the known Ceyo bugs only show at phone width.
- Use it for new landing, pricing, compare, or country pages, and for any component that must work from a 360px phone to a 1440px desktop.

## Mobile-first rules

- Design the phone layout first, then add wider layouts with `min-width` media queries. Never start from desktop and squeeze down.
- Breakpoints that cover Ceyo's traffic: 360px (small phone), 390px (common phone), 768px (tablet), 1024px (laptop), 1440px (desktop). Test at each one, not only at 390px and 1920px.
- Fluid type with `clamp()`, e.g. `font-size: clamp(1.75rem, 5vw, 3.5rem)` for hero headings. No fixed giant pixel sizes that overflow a phone.
- Use container queries for components that appear in different widths (cards, tables, pricing grids), so the component adapts to its container instead of the whole viewport.
- No fixed pixel widths on page containers. Use `max-width` with fluid padding (`padding-inline: clamp(16px, 4vw, 48px)`).

## Layout and overflow

- No horizontal overflow at any width. Check `document.documentElement.scrollWidth` against `window.innerWidth` — if they differ, something overflows. Fix the cause, never hide it with `overflow-x: hidden` on the body.
- Images and video: `max-width: 100%; height: auto`. Always set `width` and `height` attributes so the layout does not shift while they load (see [Web Performance](~/workspace/custom-skills/web_performance/SKILL.md)).
- Tables wider than the phone: wrap in a horizontal scroll container with a visible scroll hint, or stack rows into cards below 768px. Never let a table cut off content — this was a real Ceyo bug.
- Tab bars and filter rows: allow horizontal scroll with a fade hint, and never rely on a static mask that makes the last tab look cut off (fixed in PR #9).
- Tap targets at least 44×44px, with at least 8px between adjacent targets.

## Backgrounds and decoration

- A decorative background (video, canvas, gradient) must have a solid fallback color behind it. If the asset never loads, the section must still be readable.
- This was a real Ceyo bug: below 760px the footer background depended entirely on a video canvas, so when the video did not load the footer turned white with invisible white text. Fixed in PR #9 by giving the footer scene its own dark background. Never repeat that pattern.

## Verify on Ceyo

- Use the Lovable preview device toggle: click it TWICE to reach Mobile, and re-click twice after every `?preview-path=` navigation, which resets to Desktop. See [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md) for the full walk.
- On a real phone, also check the on-screen keyboard covering inputs, and load times on a mobile connection. The preview cannot prove those.
- Report pass or fail per screen and per width, with the exact defect and steps to reproduce. A bug without steps is not a verified bug.

## Limits on this VM

- This VM has no Android SDK, no emulator, and no paired phone, so phone testing here is limited to the Lovable preview in the browser.
- Real phone testing needs a phone and the parent agent to arrange the browser session.

## Sources and related skills

- Adapted from the Mercury skills collection "Responsive Design" (mobile-first, container queries, fluid typography, breakpoint strategies, cross-device testing) and WebDev Pro Skills "design-taste-frontend" (layout diversification, sans-first typography).
- [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md) for the Ceyo phone test walk.
- [Web UI/UX](~/workspace/custom-skills/web_ui_ux/SKILL.md) for visual craft and app UX.
- [Web Performance](~/workspace/custom-skills/web_performance/SKILL.md) for layout shift and load budgets.
- [Web Accessibility](~/workspace/custom-skills/web_accessibility/SKILL.md) for tap targets, focus, and contrast.
- If nothing here fits, look on the web for a maintained reference and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom skill.
