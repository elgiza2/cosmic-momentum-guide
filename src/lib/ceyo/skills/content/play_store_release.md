# Play Store Release

## When to use it

- Use this skill when you prepare, submit, or fix a Google Play release for the Ceyo Android app.

- Use it when Play rejects a build, when you plan a staged rollout, or when you check a policy before you ship a feature that shows user or AI generated content.

- Use it for the open Dec 4 Play Store rejection: missing in-app reporting of offensive AI generated content. That rejection is still unresolved, so do not resubmit until the reporting feature is built, tested in the app, and visible without leaving the app.

## Prepare a release build

- Build a signed release Android App Bundle (AAB), not a debug APK, for Play. Use the Capacitor build path or Android Studio to produce it, and keep the signing key safe and backed up.

- Set the release variant to not debuggable, set the version name and version code, and remove or disable debug logging before you build.

- Test the exact release build on at least one real phone before you upload it. A debug build passing is not proof the release build works.

- Prepare the store listing first: icon, screenshots, description, content rating answers, privacy policy link, and the countries and price you want.

## Submit in Play Console

- Upload the signed AAB as a draft in Play Console, fill in the release notes, and pick a track: internal testing, closed testing, open testing, or production.

- Start with a small staged rollout to production, watch crashes and reviews, then raise the percentage. Halt the rollout if a serious bug appears instead of pushing a second rushed release on top of it.

- After a failed or timed out upload, check the release state in Play Console before you upload again, because the first upload may have completed.

- Never claim a release is live until Play Console shows it as live and the review has passed.

## Policy: user generated content

- Google Play treats content users contribute, and that at least some other users can see, as user generated content (UGC). That includes apps that are only a client or wrapper for a UGC platform, which covers the Ceyo Android shell.

- Apps with UGC must require users to accept the terms of use or user policy before they can create or upload UGC, define objectionable content and prohibit it in those terms, moderate UGC in a way that fits the type of content, and provide an in-app system for reporting and blocking objectionable UGC and users, and act on reports where appropriate.

- Apps with one to one interaction, such as direct messaging, tagging, or mentions, must provide in-app user blocking. Apps with publicly accessible UGC must provide in-app reporting of users and content, plus blocking.

- Keep safeguards so in-app monetization does not encourage objectionable behavior. Apps whose primary purpose is objectionable UGC are removed, and apps that continually fail to address user complaints about objectionable content are a named violation.

## Policy: AI generated content

- Ceyo is an AI chatbot app, so the AI generated content policy applies directly. Google Play defines AI generated content as content created by generative AI models based on user prompts, and names text to text conversational chatbots as an example.

- Apps that generate content using AI must contain in-app user reporting or flagging features that allow users to report or flag offensive content to developers without needing to exit the app. Developers should use user reports to inform content filtering and moderation.

- That is the Dec 4 rejection in one sentence. The fix needs a visible report or flag control on AI generated messages, inside the app, that sends the report to the developers. A link out to a web form or an email address is not enough.

- Also prohibit and prevent the generation of restricted content, such as content that facilitates the exploitation or abuse of children and content that enables deceptive behavior, following the full Developer Program Policies.

## Limits on this VM

- This VM has no Android SDK, no Android Studio, no Java, and no emulator, so you cannot build a signed AAB or test a release build here.

- Play Console submission needs a signed in Play Console session in the browser. This skill does not submit anything by itself. Report the exact build, track, and policy fix needed, and let the parent agent arrange the browser and approval steps.

- Policy pages are summaries in places and the full policy takes precedence when they conflict. Always re-read the linked policy pages before a resubmission after a rejection.

## Verified on this VM

- Android publish docs opened Dec 7 2026 at https://developer.android.com/studio/publish, covering preparing a release, building and signing, testing the release version, and releasing through Google Play.

- User Generated Content policy opened Dec 7 2026 at https://support.google.com/googleplay/android-developer/answer/9876937.

- AI-Generated Content policy opened Dec 7 2026 at https://support.google.com/googleplay/android-developer/answer/13985936, which states the in-app reporting requirement quoted above.

- The Dec 4 Play Store rejection for missing in-app reporting of offensive AI generated content is taken from the task context for Ceyo. It was not re-verified against a Play Console account on this VM.

## Available connectors

- [Lovable](/opt/hatch/connectors/lovable/CONNECTOR.md) for reading and editing the Ceyo web project, including adding the in-app report control.

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for reading the repo elgiza2/cosmic-momentum-guide and reviewing the reporting feature code.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Publish your app](https://developer.android.com/studio/publish) for preparing a release, signing, testing, and releasing through Google Play.

- [User Generated Content policy](https://support.google.com/googleplay/android-developer/answer/9876937) for the full UGC moderation, reporting, and blocking requirements.

- [AI-Generated Content policy](https://support.google.com/googleplay/android-developer/answer/13985936) for the in-app reporting requirement for AI generated content.

- [Play Console](https://play.google.com/console) for the actual submission, tracks, staged rollouts, and review status. Sign in is needed, and no submission happens from this skill alone.

## Alternatives for better results

- Ship the reporting feature to internal testing first, test it on a real phone, then move the same build to production with a staged rollout.

- Fix the policy gap in the web app once, through Lovable, so both the web app and the Capacitor Android shell get the same in-app reporting control.
