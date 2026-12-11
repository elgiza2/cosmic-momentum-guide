---
name: design-qa
description: Set up or run design QA gates for token + hardcoded-value lint, automated a11y (axe), contrast, visual regression across variants/states/themes/RTL, and the manual a11y checklist. Use when the user wants CI quality gates, to prevent design regressions, or to QA a component/screen before shipping.
license: MIT
---

# Skill: Design QA

Stand up the automated + manual gates that stop quality from regressing.

## Steps
1. Use the QA pyramid: token/lint gates → automated a11y → visual regression → manual a11y.
2. Wire the **fast gates** first (every commit/PR): token validation (JSON validity + alias resolution), batch WCAG contrast over the token pairs, and a hardcoded-value lint (no raw hex/px/timing in component code). The repo's CI runs these.
3. Add **automated a11y** (axe-core / Pa11y) over each component's states (error/loading/disabled/expanded/selected), zero serious/critical to merge. Run a **real-render contrast gate** (open the page in headless Chromium, disable transitions, measure the true computed-style + alpha-composited contrast of every text element, in light and dark mode) — it catches what static token checks miss.
4. Add **visual regression** snapshots across variants × sizes × states × light/dark + key breakpoints + RTL; freeze animations + deterministic data.
5. Sign off the **manual a11y** checklist per release (keyboard, screen reader, 400% reflow, 200% text-spacing, reduced-motion, forced-colors).

## Verification (definition of done)
- An unreviewed PR cannot introduce an unresolved token alias, a contrast failure, a raw hex/px, or an axe violation: a gate blocks each.
- Snapshots cover dark mode + RTL + the semantic-changing states, not just the happy path.
- Manual a11y checklist signed off for the release.

## Import note (Muse)

- Source: https://github.com/plugin87/ux-ui-agent-skills — `.claude/skills/design-qa/SKILL.md`
- Import date: 2026-12-10
- License: MIT
- Note: installed as SKILL.md only. The source skill is written for the full UX/UI Agent Skills kit (design-qa workflow, token/contrast/hardcode gate scripts, a11y checklists); those kit files were not bundled — wire the gates with the project's own CI and tooling (axe-core, Pa11y, visual-regression snapshots).
