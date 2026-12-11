# Play Policy Insights

## When to use it

- Use it when you audit an Android app against Google Play policy before submission, checking data safety disclosures, demo login credentials, and restricted permissions.

- Use it to cross-reference static code analysis with the Play Store declarations and produce a deterministic compliance report.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add play-policy-insights --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Run the two-phase protocol. Phase 1 gathers facts: read the manifest, the declared permissions, the data safety form, and the code that collects or transmits data. Phase 2 audits three domains: Permissions and APIs Hygiene, User Account and Identity, and Data Safety and Privacy. Report undeclared data collection, architectural risks, and missing disclosures, and keep all scratch work inside the skill's .scratch directory.

## Relevance to Ceyo

- Relevant. Ceyo's Android app is on Google Play, and a Dec 4 Play Store rejection for missing in-app reporting of offensive AI-generated content is an open issue.

- Be precise about the scope: this skill audits data safety, demo login credentials, and restricted permissions. It does not audit user-generated-content reporting flows, so it helps with general Play policy hygiene and the next submission, but it does not directly cover the Dec 4 rejection. Fix the in-app reporting flow itself in the Ceyo web app and the Play Console declarations.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/play/play-policy-insights, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: play/play-policy-insights](https://github.com/android/skills/tree/main/play/play-policy-insights) for the upstream skill source.

- [Google Play policy center](https://play.google.com/about/developer-content-policy/) for the current policy text, and the Play Console data safety form for the declarations this audit checks against.


## Alternatives for better results

Run this audit before every Play submission, and pair it with a manual check of the in-app reporting flow that caused the Dec 4 rejection.
