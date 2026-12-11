---
name: android-qa
description: Runs QA on Android apps on a real phone. Covers exploratory testing with a checklist, accessibility, placeholder-text and tap-target audits, crash and ANR checks, bug reports with severity, and YAML/JSON test flows that replay with zero model tokens and produce HTML, Markdown and JSON reports. Builds on the android-adb-toolkit skill, which must be installed next to it. Use when the user wants to test, QA, audit, smoke-test or regression-check an Android app on a device, or turn manual steps into a repeatable flow, for example "QA aplikasi di HP saya", "cek aksesibilitas app", "buat test flow yang bisa diulang", "laporan bug dari HP", even if they do not say "QA". Not for writing Espresso, Compose or Appium test code in a source repository.
---

# android-qa

Testing on a real phone, done with text instead of screenshots. Device control comes from the **android-adb-toolkit** skill (read its SKILL.md for the read-act-diff loop and safety rules); this skill adds the testing method, the audit and the flow runner.

Run the scripts; do not read their source. Same exit codes as android-adb-toolkit (`0` ok, `1` failed check, `2` adb/usage, `3` blocked for safety).

```bash
S=<android-adb-toolkit directory>/scripts
Q=<this skill's directory>/scripts
```

## Choose the mode

| The user wants | Do |
|---|---|
| "Check this screen/feature" once | **Explore** |
| The same check again later, in CI, or by someone else | **Flow** (often after one Explore pass) |
| A list of problems | Explore + `audit.py` on each screen, then a report |

## Explore

For each new screen:

1. `python $S/screen.py read --text`: read it as a user would (wording, raw keys like `%s` or `TODO`, wrong language).
2. `python $Q/audit.py`: unlabeled buttons, placeholder text, tiny targets, truncation. Exit `1` means at least one warning.
3. Act with `python $S/input.py ... --ui`, probe edge cases from `references/qa-checklist.md` (empty, error, long text, back, double tap, rotate).
4. After risky navigation: `python $S/logs.py crashes <package>`.

Record the exact commands you ran; they become the reproduction steps and, later, the flow.

## Flow

A flow is a YAML list of steps (`launch`, `tap`, `type`, `wait`, `assert`, `scroll_until`, `audit`, `logcat_check`, ...). The runner executes it with no model in the loop.

```bash
python $Q/flow.py validate my-flow.yaml             # no phone needed; fix errors first
python $Q/flow.py run my-flow.yaml --out qa-report/  # report.html, report.md, report.json
```

Start from `assets/example-flow.yaml`. Writing rules that keep flows stable:
- Mark popups, permission dialogs and promo sheets `optional: true`.
- Use `expect:` on an action instead of a separate `wait` step.
- Assert on what the user would notice, with regex for changing content (`text_re: "^Rp\\d"`), not on today's promo copy.
- Never put `confirm: true` in a flow unless the user reviewed that exact step.

Schema and every option: `references/flow-schema.md`. Exit `3` from `run` means a step needs a human (lock screen or a risky tap), not that the app is broken.

## Report

Lead with the verdict, then findings, each with severity (Critical, Major, Minor, Info), screen, element and the exact text from the dump. Include reproduction commands, the logcat excerpt for crashes, and a short "not tested" list. Format and severity rubric: `references/qa-checklist.md`.

Reports mask phone numbers and emails; screenshots cannot be masked and are taken only for failed steps by default. Do not commit reports from a personal phone to a public repository.

## References

| File | Read when |
|---|---|
| `references/qa-checklist.md` | Exploring, grading severity, writing a bug report |
| `references/flow-schema.md` | Writing or debugging a flow |
| `references/commands.md` | Flags of `audit.py` and `flow.py` |

## Import note (Muse)

- **Source:** https://github.com/egistr/android-agent-skills
- **Imported:** 2026-12-10
- **License:** MIT
- **Notes:** Pair skill to `android-adb-toolkit`; body cross-references updated from `android-adb` to `android-adb-toolkit`. Scripts/ (audit.py, flow.py), references/ (qa-checklist.md, flow-schema.md, commands.md) and assets/example-flow.yaml are fetched separately.
- **Supporting files fetched:** 2026-12-11 via the GitHub API (read-only, no code run) — scripts/ (audit.py, flow.py, _bridge.py) + references/ (qa-checklist.md, flow-schema.md, commands.md) + assets/ (example-flow.yaml, report_template.html).
