---
name: design-tokens
description: Generate, extend, or audit design tokens in DTCG format with the 3-tier architecture (primitive → semantic → component). Use when the user wants a color palette, type scale, spacing/shadow/radius/motion tokens, multi-brand theming, or wants to validate token files. Covers colors, typography, spacing, shadows, borders, breakpoints, motion, gradients, opacity, blur, sizing, states, theming.
license: MIT
---

# Skill: Design Tokens

Produce and maintain DTCG (`$type`/`$value`) tokens following the project's 3-tier system.

## Steps
1. Know the token rules: 4px base, Major Third type scale, OKLCH palette generation, dark-mode-at-semantic-layer.
2. Match the structure of the project's existing token files: `colors.json`, `typography.json`, `spacing.json`, `shadows.json`, `borders.json`, `breakpoints.json`, `motion.json`, `gradients.json`, `opacity.json`, `blur.json`, `sizing.json`, `states.json`, `theming.json`.
3. Generate/extend tokens:
   - Primitives = raw values (never used directly). Semantic = purpose aliases. Component = component-scoped.
   - New palettes: generate 11 OKLCH shades; verify 500 ≥ 4.5:1 on white (text), 600 ≥ 3:1 (UI) using the `a11y-audit` skill / a contrast checker.
   - Multi-brand/density → `theming.json`.
4. **Validate**: check JSON validity + alias resolution (no dangling or circular aliases).

## Output
DTCG JSON. Preserve `$description` on every token. Reference, never hardcode.

## Import note (Muse)

- Source: https://github.com/plugin87/ux-ui-agent-skills — `.claude/skills/design-tokens/SKILL.md`
- Import date: 2026-12-10
- License: MIT
- Note: installed as SKILL.md only. The source skill is written for the full UX/UI Agent Skills kit (token JSON library, token/contrast validation scripts); those kit files were not bundled — validate token JSON and contrast with the project's own tooling. This skill covers the token format and generation rules; see also `design-system-patterns` for token architecture.
