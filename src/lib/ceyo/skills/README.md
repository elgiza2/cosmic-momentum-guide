# Ceyo skill library

The Ceyo agent's built-in skill playbooks: **353** of the **358** playbooks found
in Muse's skill library (301 custom + 52 system). The 5 not imported are listed
in `SKIPPED.md` — all five only work inside Muse itself.

## How the agent uses them

The agent does **not** get all 353 playbooks in its prompt — that would be
~2.6 MB of text on every turn. Instead it works on demand, exactly like the
existing `find_tools` catalogue:

1. The system prompt (`src/lib/ceyo/prompt.ts`) tells the agent it has a
   353-playbook library and to search it when a task matches a specialised
   workflow.
2. `find_skills` (in `src/lib/ceyo/agentLoop.server.ts`) searches the catalogue
   in `index.ts` — id, name, when-to-use description, keywords — and returns
   the best 5 matches.
3. `load_skill` loads the one matching playbook's full text from
   `content/<id>.md` (lazy `?raw` import, one chunk per skill) and the agent
   follows its steps using its own Ceyo tools.

This is separate from the per-bot custom skills in the `bot_skills` database
table (taught by the owner in BotBrain, appended to the prompt, capped at 30
per chat). The library needs no bot, no database row and no owner setup: every
bot — primary, specialist, group member and delegated bot — gets it through
`runAgentLoop`.

## Files

- `index.ts` — GENERATED catalogue (metadata only). Regenerate, don't edit.
- `content/<id>.md` — verbatim copy of each skill's `SKILL.md`.
- `loader.ts` — lazy loader for one playbook's full text.
- `skills.test.ts` — catalogue + loader tests.
- `SKIPPED.md` — the 5 skipped skills and why.

## Regenerating

```sh
python3 ~/workspace/ceyo-skills-package/generate.py
```

Sources are read-only (`~/workspace/custom-skills`, `/opt/muse/skills`).
Regeneration rewrites `index.ts`, `content/` and `SKIPPED.md`; `loader.ts`,
`README.md` and `skills.test.ts` are hand-written and kept.

## Adaptation note

These playbooks were written for Muse. Where one names a Muse-only tool, the
agent must use the Ceyo equivalent and never claim the Muse tool exists:

| Playbook says | Ceyo equivalent |
|---|---|
| `muse.skill_search` / `muse.connector_search` | `find_skills` / `find_integration_tools`, `list_connected_accounts` |
| `browser.browse` / `browser.search` / `browser.open` | `browser` tool, `web_search`, `read_url` |
| `muse.db`, `muse.memory_search` | `run_code`, `list_memories`, `remember` / `forget` |
| `subscription-status` / `muse-feedback` commands | not available — those 5 skills are skipped, see `SKIPPED.md` |
| running a command on the Muse VM | `run_code` on the agent's own cloud computer |

Supporting files some playbooks reference (scripts, reference docs) were not
copied — only the `SKILL.md` playbook itself. If a playbook tells the agent to
read a `references/` file that isn't in `content/`, the agent follows the
playbook's steps with its own tools instead of failing.
