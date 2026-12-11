# Credential Holder

## When to use it

- Use this skill when you build a digital wallet or holder app in a native Android project that registers, presents, and receives digital credentials with the Jetpack Credential Manager Registry API.

- Use it to register SD-JWT or mdoc credential metadata with `RegistryManager` and `OpenId4VpRegistry`, to configure inline issuance entries, to register OpenID4VCI creation options, and to handle `GET_CREDENTIAL` and `CREATE_CREDENTIAL` intents with `PendingIntentHandler`.

- Do not use it for requesting credentials as a verifier, for issuing credentials from an issuer app, for passkeys, or for carrier TS.43 phone number verification.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add credential-holder --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- The Holder API works on Android 6, API level 23, and higher. Ask for user confirmation before modifying `settings.gradle.kts`, the root `build.gradle.kts`, or `gradle/libs.versions.toml`.

- Add the Credential Manager and Registry artifacts to `app/build.gradle.kts`, including `androidx.credentials:credentials:1.7.0-alpha03` or `1.6.0` and later, plus the registry artifacts for mdoc, OpenID, and SD-JWT, and `registry-provider` with the Play services provider.

- Annotate classes or functions that reference `GetDigitalCredentialOption`, `DigitalCredential`, `CreateDigitalCredentialRequest`, or `CreateDigitalCredentialResponse` with `@OptIn(androidx.credentials.ExperimentalDigitalCredentialApi::class)`.

- Use the exact package names: `OpenId4VpRegistry` lives in `androidx.credentials.registry.digitalcredentials.openid4vp`, `SdJwtEntry` in `.sdjwt`, and `MdocEntry` in `.mdoc`.

- Before editing, run `./gradlew assembleDebug` to confirm the project compiles, and check the manifest for existing exported holder activities.

## Limits on this VM

- No Android SDK, device, or wallet app exists on this VM, so no holder registration or credential presentation can be built or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/identity/digital-credentials/credential-holder, upstream name `credential-holder`, last updated 2026-12-02.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app, not a native digital wallet, and it has no native Kotlin holder code. It is general Android identity knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Credential holder skill](https://github.com/android/skills/tree/main/identity/digital-credentials/credential-holder) for the upstream source.

- [Digital credentials developer docs](https://developer.android.com/identity/digital-credentials) for the official guides.

## Alternatives for better results

- For Ceyo sign-in, use Supabase Auth in the web app instead of a native digital wallet.
