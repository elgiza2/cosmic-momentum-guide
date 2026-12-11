---
name: brandkit
description: Generate a complete, accessible brand design system from a brief, as primitive → semantic → component DTCG tokens (color, type, spacing, radius, shadow, motion), light + dark, plus a single theme.css, verified for WCAG. Use when the user wants a from-scratch brand/design foundation, a new palette + type system, or a themeable token kit for a product.
---

# Skill: Brand Kit

## Standalone mode

This skill was written for the full UX/UI Agent Skills kit (token JSON library, token/contrast validation scripts). The kit is not installed here, so this skill runs in **guidance-only mode**: no gate runs, so it gives no verdict. Work from this file and general practice, under three rules. Do not guess or cite the contents of a kit file you could not open. State no measured number (no contrast ratio, no N/N, no "passes WCAG"): write "not verified" where one would go. Where the body below names a kit validation script, validate with the project's own tooling or a contrast checker instead. Use the installed `design-tokens` skill for the DTCG token format.

Stand up the *foundation* (one token system everything renders from) before any screen. Get this right and every page stays consistent and themeable from one place.

## Steps
1. **Brief Inference (mandatory)**: name the industry, audience, the one mood adjective, and motion depth. Pick an anchoring archetype (high-end agency, editorial minimal, brutalist, soft-SaaS, dark-tech, or similar).
2. **Primitives**: generate the brand color ramp in **OKLCH** (11 shades, consistent chroma) + a neutral ramp; verify the 500 shade ≥ 4.5:1 on white (text) and 600 ≥ 3:1 (UI) for WCAG.
3. **Semantic layer**: map roles to primitives (`action.primary`/`-hover`/`destructive`, `text.{primary,secondary,on-action,link}`, `surface.{page,card,raised}`, `border.{default,strong}`, `feedback.{success,warning,error,info}`), and the **dark** overrides (designed, not inverted).
4. **Scales**: Major Third type scale + composite text styles, 4px spacing scale, radius tiers, elevation, and motion durations/easings.
5. **Emit** the DTCG token JSON (3-tier) + a single `theme.css` (the one shared source, `[data-theme="dark"]` overrides). Optionally feed the token-build pipeline (see the `token-build` skill) for other platforms.

## Verification (definition of done)
- Token JSON is valid, all aliases resolve.
- Required text/action/border pairs pass WCAG AA in **light AND dark**; `border.strong` ≥ 3:1 (verify with a contrast checker; state "not verified" for anything not actually measured).
- Every component `var(--…)` resolves to the theme.
- One theme, no per-page palettes; destructive = danger token (not primary); zero hardcoded values.

> Output is a verified token foundation: the measurable part is provable. Brand "feel" still benefits from a human review against the project's design guidance.

## Import note (Muse)

- Source: https://github.com/plugin87/ux-ui-agent-skills — `.claude/skills/brandkit/SKILL.md`
- Import date: 2026-12-10
- License: MIT
- Note: installed as SKILL.md only. The source skill is written for the full UX/UI Agent Skills kit; kit validation-script paths were generalized to the project's own tooling and the installed `design-tokens` skill. The brand-generation steps and verification criteria are verbatim. See also `design-tokens` for the token format and `theme-factory` for theme architecture.
