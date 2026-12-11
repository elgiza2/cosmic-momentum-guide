---
name: design-review
description: Review or audit a design/UI across 6 weighted dimensions with Nielsen's 10 heuristics and a prioritized findings table. Use when the user wants a design critique, quality score, heuristic evaluation, or audit of an existing screen, page, or product before/after build.
license: MIT
---

# Skill: Design Review

Run a structured, scored review.

## Steps
1. Use a review rubric and scoring guide with Nielsen's heuristics and a defined process.
2. Gather context: the screen(s)/flow, target users, platform, constraints.
3. Score the 6 dimensions (Visual Hierarchy 20%, Consistency 20%, Accessibility 20%, Usability 20%, Responsiveness 10%, Performance 10%); compute the weighted overall.
4. Run the accessibility lens with a WCAG checklist; use a contrast checker for any color-pair doubts.
5. Check against anti-slop tells (Banned Defaults checklist): generic/AI-default styling, timid type scale, uniform repetition, palette sprawl.
6. Apply Nielsen's 10 heuristics; flag violations by number.

## Output
- The 6-dimension scored table + overall score.
- A prioritized findings table: # · Severity (Critical → Major → Minor → Enhancement) · Finding · Recommendation.
- Concrete, token-referenced fixes.

## Import note (Muse)

- Source: https://github.com/plugin87/ux-ui-agent-skills — `.claude/skills/design-review/SKILL.md`
- Import date: 2026-12-10
- License: MIT
- Note: installed as SKILL.md only. The source skill is written for the full UX/UI Agent Skills kit (design-review workflow, WCAG checklist, contrast script, taste reference); those kit files were not bundled. The rubric, dimensions, and heuristics process above are the standalone-usable core.
