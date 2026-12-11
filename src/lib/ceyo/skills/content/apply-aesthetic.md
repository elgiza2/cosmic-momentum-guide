---
name: apply-aesthetic
description: Apply a visual direction, an archetype (high-end agency, editorial minimal, brutalist, soft-SaaS, dark-tech) or one of 2,144 named design systems (apple, linear-app, stripe, vercel, notion, material, shadcn, spotify, tesla…), by resolving it into the token system. Use when the user wants a specific look/vibe/brand feel, or asks to make a design feel premium/expensive/non-generic.
---

# Skill: Apply Aesthetic

## Standalone mode

This skill was written for the full UX/UI Agent Skills kit (token JSON library, gate scripts, design-system library of 2,144 named systems). The kit is not installed here, so this skill runs in **guidance-only mode**: no gate runs, so it gives no verdict. Work from this file and general practice, under three rules. Do not guess or cite the contents of a kit file you could not open. State no measured number (no contrast ratio, no N/N, no "passes WCAG"): write "not verified" where one would go. Where the body below names a kit library lookup or reference file, substitute a published design system's public spec (fetched and verified, never written from memory) or a general archetype; use the installed `design-tokens` / `design-component` / `a11y-audit` skills for the token and accessibility work.

Choose and apply a design direction without breaking accessibility.

## Steps
1. **Brief Inference first (mandatory).** Before any tokens, name it: industry/domain, audience & tone, the one mood adjective the result must earn, motion depth, and the layout-family sequence. Generating before deciding = slop.
2. Pick a direction:
   - An **archetype** (recipe mapped to the project's tokens), or
   - A **named library system**: use a published design system's public spec (e.g. Apple, Linear, Stripe, Vercel, Notion, Material, shadcn, Spotify, Tesla) — fetch its tokens/guidelines from a public source and verify them; if the spec cannot be fetched, say so and pick from an archetype instead; never write a spec from memory.
3. Apply the **Library Contract**: re-point the semantic tokens to the chosen system's color roles; map typography/spacing/radius/shadow/motion to the project's token files.
4. **Verify contrast** of every mapped color pair with a contrast checker (or the installed `a11y-audit` skill). A brand value that fails must be adjusted. Taste never overrides accessibility.
5. Add motion per the project's motion guidance; run a pre-flight aesthetic check (vary the layout sequence, check density, check that the result does not read as generic).

## Output
Updated/overridden semantic tokens + notes on type/space/motion, then render via the `design-code` skill. Confirm the result passes both the aesthetic check and accessibility.

## Import note (Muse)

- Source: https://github.com/plugin87/ux-ui-agent-skills — `.claude/skills/apply-aesthetic/SKILL.md`
- Import date: 2026-12-10
- License: MIT
- Note: installed as SKILL.md only. The source skill is written for the full UX/UI Agent Skills kit; the kit's 2,144-system library lookup and gate scripts were not bundled — named-system specs must be fetched from a public source and verified, or an archetype used instead. The brief-inference, Library Contract, and contrast-verification steps are verbatim.
