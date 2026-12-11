# Verified Email

## When to use it

- Use this skill when you add OTP-less verified email retrieval to a native Android app with the Credential Manager Digital Credential API.

- Use it for account creation and sign-up, account recovery, and re-authentication for high-risk actions, using cryptographically verified credentials from trusted providers like Google.

- This skill covers only the Android client side. Server-side validation of the returned credential is required for security and must be implemented in the backend.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add verified-email --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- The flow needs minimum SDK 28, Android 9, and Google Play services version 25.49.x or higher.

- Add `androidx.credentials:credentials:1.7.0-alpha03` and `androidx.credentials:credentials-play-services-auth:1.7.0-alpha03` to the app build file.

- Create a `CredentialManager` from the app or activity context, then build a `GetCredentialRequest` containing a `GetDigitalCredentialOption` whose `requestJson` is an OpenID4VP request.

- The OpenID4VP request uses protocol `openid4vp-v1-unsigned`, a `dcql_query` with format `dc+sd-jwt` and `vct_values` of `UserInfoCredential`, and claims for `email`, `name`, `given_name`, `family_name`, `picture`, `hd`, and `email_verified`.

- Check that the result credential is a `DigitalCredential`, read its `credentialJson`, parse the SD-JWT, store the name and email in a `VerifiedUserInfo` data class, and leave a TODO for the developer to handle server-side validation and parsing.

- Offer a passkey creation option when one is not already present, then send the user to the home screen after success.

- Note the limits: Google does not issue verifiable credentials for Google Workspace accounts, and for non-@gmail.com addresses there is no freshness claim, so add another challenge like an OTP when freshness matters.

## Limits on this VM

- No Android SDK, device, or Google account provider exists on this VM, so no verified email flow can be built or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/identity/verified-email, upstream name `verified-email`, last updated 2026-12-03.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Partly relevant as a concept. Ceyo sign-up runs through Supabase Auth in the web app, not through native verified email credentials, so this skill does not apply to the Capacitor shell directly. The idea transfers, though: skipping manual email verification would reduce sign-up friction for Ceyo, and Supabase Auth already offers email verification options in the web flow.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Verified email skill](https://github.com/android/skills/tree/main/identity/verified-email) for the upstream source.

- [Digital Credentials Demo](https://digital-credentials.dev/) for example requests and cross-platform testing.

## Alternatives for better results

- For Ceyo, use Supabase Auth email verification or OAuth sign-in in the web app instead of native verified email credentials.
