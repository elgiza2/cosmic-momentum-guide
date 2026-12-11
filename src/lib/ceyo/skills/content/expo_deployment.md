# Expo Deployment

## When to use it

- Use it when you deploy an Expo or React Native app to production with EAS Build and submit it to the App Store or Google Play.

- Use it for the full release flow: check the signed-in Expo account, initialise EAS, build a production profile for iOS or Android, verify the build ID and app identifier, then submit with the matching submit profile to TestFlight or a Play track.

- Use it for version management: EAS manages versions remotely with `appVersionSource: "remote"`, and you check or set versions with `build:version:get` and `build:version:set`.

- Use it for native apps too: EAS is a delivery service, so existing native SwiftUI or UIKit apps can use it without adding Expo or React Native to their runtime.

## Install on this VM

- Install nothing on this VM to read the skill: it is a read-only set of deployment rules, not a runtime dependency.

- The upstream skill is named `eas-app-stores` in the Expo skills repo, and the verified install command is `npx skills add expo/skills --skill eas-app-stores`.

- For Claude Code the verified plugin install is `claude plugin install expo@claude-plugins-official`. Neither command was run on this VM, so do not claim a local install exists.

- EAS itself is a paid service with free-tier limits, and Apple Developer and Google Play memberships are separate. Do not start a build or submission without the user's explicit release authorisation for that target.

## Minimal example

```bash
npx --yes eas-cli@latest whoami
npx --yes eas-cli@latest init
npx --yes eas-cli@latest build -p android --profile production
npx --yes eas-cli@latest submit -p android --profile production --id BUILD_ID
```

- Run EAS commands with `npx --yes eas-cli@latest` so the current CLI is used without replacing a global install.

- Never automate Apple or Google password or MFA entry, download private keys, or change IAM roles as part of a build or submission. Keep credentials in managed EAS credentials or protected secret storage, outside chat, logs, and commits.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app, not an Expo app, so EAS Build and EAS Submit do not apply to Ceyo directly and should not replace Ceyo's Capacitor build.

- What transfers is the release discipline: verify the exact build ID, app identifier, and destination track before submitting, keep signing credentials managed and out of the repo, exclude secrets from the build upload with `.easignore` or its Capacitor equivalent, and never treat a queued submission as an accepted store release.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, and no emulator, so do not build or submit an app from here.

- The skill gives guidance only. It does not install EAS CLI, sign the user in, or verify that a build or submission succeeded.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing Expo Deployment by Expo as A-rank with 4.3K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/expo-deployment, covering EAS Build, submit profiles, eas.json configuration, version management, and the credential safety rules.

- Source repo verified Dec 7 2026 at https://github.com/expo/skills, whose README lists `eas-app-stores` for building and submitting iOS and Android apps.

- The single-skill command `npx skills add expo/skills --skill eas-app-stores` was verified from Expo skill listings. No local install, build, or submission was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Expo Deployment](https://agenticskills.io/skills/expo-deployment) for the catalog entry and deployment rules.

- [expo/skills](https://github.com/expo/skills) for the source repo and install instructions.

- [Expo pricing](https://expo.dev/pricing) for EAS plan limits before starting a cloud build.

## Alternatives for better results

- For Ceyo's Capacitor Android app, use its own Capacitor and Gradle build and the Play Console flow instead of EAS.

- For a real Expo app, use EAS Workflows for automated build, submit, and update pipelines rather than manual commands.
