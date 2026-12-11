---
name: a11y-audit
description: Audit a UI or design against WCAG 2.2 AA/AAA and ARIA patterns, returning criterion-referenced findings with severity and specific fixes. Use when the user wants an accessibility check, contrast verification, keyboard/screen-reader review, or wants to confirm a component meets POUR.
license: MIT
---

# Skill: Accessibility Audit

Evaluate against WCAG 2.2 and the project's ARIA patterns.

## Steps
1. Use a POUR-organized WCAG checklist (P0/P1/P2 severities) and the project's ARIA patterns.
2. Check the mandatory P0 set per component: keyboard navigable, focus visible (≥3:1), screen-reader name/role/state, contrast (4.5:1 text / 3:1 UI), target size ≥24×24, no color-only signaling.
3. Verify WCAG 2.2 additions: Focus Not Obscured (2.4.11), Target Size (2.5.8), Accessible Authentication (3.3.8).
4. **Contrast: measure, don't eyeball.** For rendered HTML, measure the real rendered contrast of every text element (light and dark mode) AND every interactive element in default/hover/focus states (catches hover-state failures). For loose color pairs, compute the ratio directly. Never state a ratio you did not measure.
5. Check reduced-motion handling.

## Output
A findings table: WCAG criterion (e.g. 1.4.3) · severity (P0/P1/P2) · what fails · specific fix. Confirm passes explicitly. Accessibility may never be traded for aesthetics.

## Import note (Muse)

- Source: https://github.com/plugin87/ux-ui-agent-skills — `.claude/skills/a11y-audit/SKILL.md`
- Import date: 2026-12-10
- License: MIT
- Note: installed as SKILL.md only. The source skill is written for the full UX/UI Agent Skills kit (WCAG checklist, ARIA patterns, contrast/render gate scripts, motion reference); those kit files were not bundled — measure contrast with real rendered output or a contrast tool, and never state a ratio that was not measured. This skill is a criterion-referenced WCAG audit workflow, distinct from the existing `web_accessibility` skill and from `screen-reader-testing`.
