---
name: token-build
description: Set up or run the token build pipeline. Transform the DTCG tokens/*.json (source of truth) into platform artifacts (CSS variables, Tailwind @theme, JS/TS, iOS Asset Catalog, Android, Compose) with Style Dictionary / Tokens Studio / W3C DTCG export. Use when the user wants to generate platform theme files from tokens, wire token CI, or multi-platform token output.
---

# Skill: Token Build

## Standalone mode

This skill was written for the full UX/UI Agent Skills kit (token JSON library, token/contrast validation scripts). The kit is not installed here, so this skill runs in **guidance-only mode**: no gate runs, so it gives no verdict. Work from this file and general practice, under three rules. Do not guess or cite the contents of a kit file you could not open. State no measured number (no contrast ratio, no N/N, no "passes WCAG"): write "not verified" where one would go. Where the body below names a kit validation script, validate with the project's own tooling or a contrast checker instead. Use the installed `design-tokens` skill for the DTCG token format.

Turn the DTCG token source of truth into platform-ready outputs. Tokens are authored once; every platform output is generated.

## Steps
1. Read the project's token-build guidance (architecture, tool options, resolution rules, output targets, CI). If the project has none, define it from the rules below.
2. Pick the tool: **Style Dictionary** (multi-platform, the default), **Tokens Studio** (Figma-owned tokens), W3C DTCG export, or a small custom script.
3. Honor the resolution rules: resolve aliases to final values per platform; expose semantic + component tokens (primitives stay internal); emit base + dark/brand/density overrides as deltas only; format by `$type`.
4. Generate the requested target(s): CSS `:root` vars, Tailwind v4 `@theme`, typed JS/TS, iOS Asset Catalog + `Color.DS`/`Spacing`, Android `colors.xml`/Compose theme.
5. Wire CI: on token JSON change, validate the tokens (valid JSON, all aliases resolve), regenerate, fail if committed artifacts are stale; gate colors with a contrast check.

## Verification (definition of done)
- Token validation passes (no unresolved aliases).
- Regenerating produces no diff vs. committed artifacts.
- Dark/brand/density outputs contain only deltas, not full duplicates.

## Import note (Muse)

- Source: https://github.com/plugin87/ux-ui-agent-skills — `.claude/skills/token-build/SKILL.md`
- Import date: 2026-12-10
- License: MIT
- Note: installed as SKILL.md only. The source skill is written for the full UX/UI Agent Skills kit; kit validation-script paths were generalized to the project's own tooling and the installed `design-tokens` skill. The pipeline steps, resolution rules, and verification criteria are verbatim.
