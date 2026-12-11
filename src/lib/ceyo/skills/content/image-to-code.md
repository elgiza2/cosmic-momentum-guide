---
name: image-to-code
description: Turn a reference image, screenshot, or mockup into token-driven, accessible code. Infer the design system from the reference (palette, type scale, spacing, radius, layout archetype), map it to the 3-tier tokens, rebuild it, then verify with the kit's gates. Use when the user provides a design/screenshot and wants matching UI code.
---

# Skill: Image to Code

## Standalone mode

This skill was written for the full UX/UI Agent Skills kit (token JSON library, gate scripts, design-system library). The kit is not installed here, so this skill runs in **guidance-only mode**: no gate runs, so it gives no verdict. Work from this file and general practice, under three rules. Do not guess or cite the contents of a kit file you could not open. State no measured number (no contrast ratio, no N/N, no "passes WCAG"): write "not verified" where one would go. Where the body below names a kit gate script or reference file, verify that check manually instead (render, screenshot, compare, and use the installed `a11y-audit` skill where it applies) and use the installed `design-tokens` / `design-component` skills for the token work.

Reconstruct a design from a visual reference as a real design system, not a one-off copy. Match the *system* (color/type/spacing language), never lift copyrighted imagery or brand assets.

## Steps
1. **Read the reference like a designer.** Infer and write down:
   - **Palette**: 1 dominant surface family, text colors, 1 primary action + at most 1 accent (sample the hues; don't guess random hex).
   - **Type**: family feel (geometric/grotesk/serif), the scale jumps, display vs. body contrast, weights.
   - **Spacing & density**: base unit, section rhythm, card padding; airy vs. compact.
   - **Radius & depth**: radius language (sharp/soft/pill), shadow vs. hairline separation.
   - **Layout archetype + sequence**: bounded hero / asymmetric split / dense bento / editorial stack. Vary the sequence; do not ship the same layout every time.
2. **Anchor to a known system** if it's close: browse a published design system's tokens/guidelines (e.g. a well-known product system whose spec is public) and adopt that recipe to stabilize decisions. Never write a spec from memory — if the spec cannot be fetched or verified, pick from a general archetype instead.
3. **Build the token theme** from the inferred values → 3-tier DTCG tokens (see the `design-tokens` skill); generate a single `theme.css`. Verify every color pair for WCAG AA (light + dark) with a contrast checker. A sampled brand color that fails AA gets adjusted; taste never overrides accessibility.
4. **Rebuild layout + components** token-driven (see the `design-component` skill): one shared primitive layer, all 8 states, a11y wired, no emoji (lucide icons), single theme. Apply taste so it doesn't regress to generic.
5. **Verify against the reference**: render and screenshot it, compare side-by-side to the reference; check measured contrast, hardcoded values, and real-render accessibility.

## Verification (definition of done)
- Tokens resolve, contrast AA light+dark, no hardcodes/emoji, real-render WCAG checks pass (verified manually or with the installed `a11y-audit` skill — state "not verified" for anything not actually measured).
- The rebuilt UI uses ONE inferred token theme; no per-section palettes.
- A screenshot of the result visibly matches the reference's design language.

> Honest limit: this matches the design **system**, not a pixel-perfect copy. Do not reproduce the reference's photographs, logos, or copyrighted copy. Substitute your own or generic placeholders.

## Import note (Muse)

- Source: https://github.com/plugin87/ux-ui-agent-skills — `.claude/skills/image-to-code/SKILL.md`
- Import date: 2026-12-10
- License: MIT
- Note: installed as SKILL.md only. The source skill is written for the full UX/UI Agent Skills kit (token JSON library, gate scripts, design-system library); kit paths and gate-script references were generalized to the project's own tooling and the installed `design-tokens` / `design-component` / `a11y-audit` skills. The inference steps and verification criteria are verbatim.
