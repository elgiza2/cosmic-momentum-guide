# Credential Issuer

## When to use it

- Use this skill when you build an Android issuer app that provisions digital credentials into a user holder wallet over OpenID4VCI, using Jetpack Credential Manager and hardware-backed Android Keystore attestation.

- Use it to construct OpenID4VCI credential offer JSON payloads, call `CredentialManager.createCredential` with `CreateDigitalCredentialRequest`, and configure and validate `android_keystore_attestation` certificate chains and `c_nonce` challenges.

- Do not use it for holder wallet registration, for requesting credentials as a verifier, for passkeys, or for carrier TS.43 phone number verification.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add credential-issuer --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- The issuer flow works with `androidx.credentials:credentials` 1.6.0 and higher, with `minSdk` 23 or higher. Add `androidx.credentials:credentials` and `androidx.credentials:credentials-play-services-auth` to `app/build.gradle.kts`.

- Annotate classes or functions that reference `CreateDigitalCredentialRequest` or `CreateDigitalCredentialResponse` with `@OptIn(androidx.credentials.ExperimentalDigitalCredentialApi::class)`.

- Wrap the OpenID4VCI request JSON in root braces as `{ "requests": [...] }` with `"protocol": "openid4vci-v1"` and a `"data"` object holding `credential_issuer`, `credential_configuration_ids`, and `grants` such as `urn:ietf:params:oauth:grant-type:pre-authorized_code`.

- Always pass `origin = null` in `CreateDigitalCredentialRequest` for standard Android issuer apps. Only privileged browsers holding `android.permission.CREDENTIAL_MANAGER_SET_ORIGIN` pass a non-null origin, and passing one from a standard app throws a `SecurityException`.

- Cast the returned response to `CreateDigitalCredentialResponse` and inspect `response.responseJson`, noting that actual provisioning can complete asynchronously after the holder accepts the offer. Catch all `CreateCredentialException` subtypes.

- This skill covers only the Android client side. The issuer backend still needs its `.well-known` attestation metadata and server-side verification, so remind the developer of that after the client code is done.

## Limits on this VM

- No Android SDK, device, or wallet app exists on this VM, so no credential issuance can be built or tested here. The backend attestation work also needs a real issuer server.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/identity/digital-credentials/credential-issuer, upstream name `credential-issuer`, last updated 2026-12-02.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app and does not issue digital credentials from a native Android issuer app. It is general Android identity knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Credential issuer skill](https://github.com/android/skills/tree/main/identity/digital-credentials/credential-issuer) for the upstream source.

- [Digital credentials developer docs](https://developer.android.com/identity/digital-credentials) for the official guides.

## Alternatives for better results

- For Ceyo sign-in and identity, use Supabase Auth in the web app instead of issuing native digital credentials.
