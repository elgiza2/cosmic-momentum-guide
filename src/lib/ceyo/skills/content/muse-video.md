# Muse Video — AI Film-Crew Pre-Production Engine

## When to use it

- Use this skill when the user asks to plan, design, or write a video: a brand ad, a product demo, a logo animation, a sci-fi short, a social clip — e.g. "plan a launch ad for Ceyo", "write the storyboard for a 30-second product video", "what is the art direction for this TVC".
- It produces a **Creative Package** (script + storyboard + art direction + model-ready prompts). It does **not** render video or generate images/video itself.
- Skip it when the user only wants an existing video edited, captioned, or given effects — route to a video tool instead. Skip it when the user asks for a single simple animation — `motion_design_skill` fits better. For code-rendered video, use `remotion_skills`.

## How it works

A 6-role virtual film crew works in sequence, coordinated by a Director who reviews every phase. All roles read from and write to one **Project State JSON** (`assets/schemas/project-state.json`) — the single source of truth. No role talks to another role directly.

| Role | File | Job |
|------|------|-----|
| Director | `references/roles/director.md` | Sets the vision, interviews the user, reviews every phase (approve / revise / reject) |
| Writer | `references/roles/writer.md` | Logline, synopsis, narrative structure, dialogue, character bible |
| DP (cinematographer) | `references/roles/dp.md` | Camera language, shot list, lens, movement, lighting |
| Art Director | `references/roles/art-director.md` | Palette (with hex + visual cause), style direction, scene composition, characters |
| VFX | `references/roles/vfx.md` | Materials, particles, transitions, compositing notes per panel |
| Sound Designer | `references/roles/sound-designer.md` | Music direction, SFX mapping, narration tone |

Model Compiler (Phase 7.5) turns the approved package into model-call instructions (six-part prompts, multimodal references, arkcli commands, cost estimate) — currently adapted to Seedance 2.0. See `references/model-compiler.md`.

## Routing

- **Scene type** (keyword match): `studio-ad` (ad / TVC / brand film), `logo-animation` (logo / intro / brand motion), `product-demo` (product / demo / unboxing), `sci-fi` (sci-fi / cyberpunk / future), `custom` (no match — generic flow). Templates live in `references/scenes/<type>.md`; add a type with `references/scenes/_TEMPLATE.md`.
- **Complexity**: 1–2 scenes, no characters, user in a hurry → fast-track pipeline. Multi-scene, characters, or deep planning → default pipeline.
- **Reference video supplied** (local file or downloadable URL) → Phase 1 deconstruction sub-flow: shot-by-shot breakdown table → user calibration → technique summary written into Project State.
- **User names a style or case** → load `references/cases/INDEX.md`, match the case, load `references/cases/<id>.md` before citing any of its techniques.

## Default pipeline (8 phases + 1 reserved)

Defined in `references/pipelines/default.md`. Gates enforced by `python scripts/validate_state.py --phase N` (rules in `metadata/phase_gates.yaml`).

1. **Brief** (Director) — aspect ratio, duration, genre, tone, platform, audience; ask when missing, never invent.
2. **Story** (Writer → Director) — logline, synopsis, structure, scenes, character bible.
3. **Visual development** (Art Director → Director) — palette, style direction, scene composition, characters.
3.5 **Style lock** (conditional, image-gen available) — moodboards + character concepts; user confirms the look before scripting.
4. **Script** (Writer → DP → Director) — dialogue, action, subtitles, shot list, camera notes.
5. **Sound** (Sound Designer → Director) — music style, SFX map, narration tone.
6. **Storyboard** (assembly + VFX → Director) — 1–3 panels per scene (description / camera / lighting / art / VFX / image prompt); ask the user whether to generate panel art.
7. **Assembly** (Director) — `scripts/prompt_assembler.py` builds the Creative Pack; HTML storyboard is the **only final confirmation gate** (confirm / edit text / regenerate a shot / full rollback; 30s of no action = confirm).
7.5 **Model compile** (Model Compiler) — six-part prompts, reference mapping, arkcli commands, quality marks (GOOD / DEGRADED / INSUFFICIENT), cost estimate; export the compilation preview HTML for a second user confirmation.
8. **Downstream guidance** (reserved) — tool choice + cost estimate only; never executes a tool. See `references/downstream-integration.md`.

**Loop rules:** max 2 revision rounds per phase (fast-track: 1); after that the Director must approve with conditions or restart the phase. Every phase ends with Director sign-off — no exceptions.

## Fast-track pipeline (3 stages)

Defined in `references/pipelines/fast-track.md`. Phase 1 → Stage A (Writer + Art Director + DP in parallel, one review) → Stage B (Sound + VFX + storyboard + assembly, one review). Auto-downgrades to the default pipeline if the Director finds 3+ fixes in Stage A, the user asks for a second revision, or new requirements appear mid-way.

## Case library — 38 cases

`references/cases/INDEX.md` is the master registry (technique × scene × style × role). **Never edit INDEX.md by hand** — it is generated by `scripts/build_index.py` from case frontmatter. Add a case with `references/cases/_TEMPLATE.md`.

- **Films (4):** WANDERING-E, BR2049, PACIFIC-RIM, WKW-ML
- **Commercials (25):** IPAD-AIR-M4, APPLE-EDUCATION, APPLE-EVENT-HIGHLIGHTS, APPLE-FLASH, IPHONE-AIR, IPHONE17PRO, LJZ-COFFEE, MACBOOK-NEO, BJIFF-SWIFT, LOUVRE-MAP, PUDONG-CAT, VOLCENGINE-FL, NIKE-YCS, APPLE-DB, APPLE-WH, JOHNLEWIS-PENGUIN, VOLVO-SPLIT, OLDSPICE-MAN, COCA-COLA-HAPPINESS-FACTORY, SONY-BALLS, CHANEL-NO5-FILM, HONDA-COG, IKEA-LAMP, GUINNESS-SURFER, APPLE-1984
- **Short films (2):** ACHROMA, COSMOS-L
- **Music video (1):** OKGO-TOM · **Animation (1):** PIPER · **Documentary (1):** KOYAANISQATSI · **Experimental (1):** MACHINE-HALLUCINATION
- **Logo animation (3):** NIO-10TH-LOGO, APPLE-EVENT-LOGO, PIXAR-LOGO

## Exports

- `scripts/export_html.py` — literary script HTML (Courier), storyboard gallery HTML, compilation preview HTML (`--literary` / `--storyboard` / `--compilation`).
- `scripts/export_xlsx.py` — technical breakdown Excel (shot / framing / movement / lighting / VFX).
- `scripts/prompt_assembler.py` — Project State → Creative Pack JSON. `scripts/storyboard_grid.py` — 2×3 / 3×3 panel grids. `scripts/format_script.py` — formatted shooting script. `scripts/inventory.py` — file registry. `scripts/moodboard_compare.py` — visual-direction comparison.

## Supporting references

- `references/media/` — image-gen guide, character consistency, tool matrix (ComfyUI vs Kling vs Runway vs HyperFrames), case-study workflow.
- `references/image-gen-routing.md` + `references/audio-gen-routing.md` — model selection and adapters (music / voice).
- `references/downstream-integration.md`, `references/volcano-engine-integration.md` — handing the package to HyperFrames / ComfyUI / Kling / Volcano Ark.
- `references/meta/verification-checklist.md` — Director's pre-delivery checklist. `references/cover-design-guide.md` — video cover specs.
- `CONSTITUTION.md` — the five design principles (high cohesion, low coupling, extensible, maintainable, lean) + data flow + forbidden patterns. Read it before extending the skill.

## Honest limits

- AI character consistency is ~70–80% at best — never promise 100%.
- This skill plans; it does not generate. In this workspace, generated visuals come from the media pipeline (image/video generation tools), and code-rendered video from `remotion_skills`.
- If the user has not specified aspect ratio, genre, or platform — ask. Phase 1 (the brief) is mandatory.

## Ceyo note

- Ceyo's existing ad is a 33-second video, "Fire Your Chatbot. Hire a Crew." (https://youtu.be/Y1Hfx2LY6Yo). New Ceyo video briefs should match its poster style: bold solid background (red/yellow), giant heavy condensed typography, subject in profile/close-up, small letter-spaced caption.
- All Ceyo marketing copy is in English and uses the free-tier wording: free 50,000 tokens/day, no card, 1 bot; Plus $20, Pro $60, Ultra $120/month. **Never mention a 3-day trial** — it was cancelled.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/LuoJiangYong/muse-video-skill, main branch, tag v0.36.7, MIT license, author Jiang Yong Luo. Cloned successfully with `git clone --depth 1` (a previous clone attempt on this VM had failed on a TLS error; the retry worked).
- Imported verbatim: `CONSTITUTION.md`, `LICENSE`, `references/` (roles, pipelines, scenes, cases incl. the 38-case INDEX, media, meta, routing guides), `scripts/`, `metadata/`, `assets/` (templates, schemas, 2 complete example projects). `docs/` (28 MB of preview images/video) was left out — see the repo for the gallery.
- SKILL.md above is an English adaptation of the upstream (Chinese) SKILL.md; the upstream file structure, phase numbers, gate rules, and role names are preserved.
- The scripts were copied, not run end to end here; run `python scripts/build_index.py --check --deps` once before relying on the index.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.
- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [muse-video-skill](https://github.com/LuoJiangYong/muse-video-skill) for the full skill, case library, and gallery.

## Alternatives for better results

- Pair it with `motion_design_skill` when a scene needs timing/easing choreography, with `remotion_skills` when the video is rendered in code, and with `ffmpeg` when you need to trim, convert, or probe the finished file.
