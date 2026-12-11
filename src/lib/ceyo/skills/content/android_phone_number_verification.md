# Phone Number Verification

## When to use it

- Use this skill when you verify user phone numbers without SMS in a native Android app, using the Credential Manager DigitalCredential API, OpenID4VP, and carrier-issued TS.43 tokens.

- Use it for the `TelephonyManager.getSimCarrierId` carrier precheck, for requesting a TS.43 Digital Credential, and for the backend OpenID4VP and DCQL request construction and token exchange.

- Do not use it for SMS OTP, for `TelephonyManager.getLine1Number` reads, for digital wallet holder registration, or for issuing credentials to wallets.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add phone-number-verification --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Runtime support needs Android 10, API level 29, or higher, while `androidx.credentials` compiles with `minSdk` 23 or higher. This flow also needs an account with a mobile carrier or cellular aggregator endpoint that supplies DCQL parameters and exchanges TS.43 tokens.

- Declare `<uses-permission android:name="android.permission.READ_PHONE_STATE" />` in `AndroidManifest.xml` to query `TelephonyManager.getSimCarrierId()` before invoking Credential Manager.

- Add `androidx.credentials:credentials:1.7.0-alpha03` or `1.6.0` and later, plus `androidx.credentials:credentials-play-services-auth`, to `app/build.gradle.kts`.

- Annotate classes or functions that reference `GetDigitalCredentialOption` and `DigitalCredential` with `@OptIn(androidx.credentials.ExperimentalDigitalCredentialApi::class)`.

- In each credential entry inside `requests[0].data.dcql_query.credentials`, set `"protocol": "openid4vp-v1-unsigned"`, `"response_type": "vp_token"`, `"response_mode": "dc_api"`, and a `nonce` matching the aggregator DCQL request. Set `"format": "dc-authorization+sd-jwt"` and include `meta.credential_authorization_jwt` from the aggregator.

- Set `meta.vct_values` to `["number-verification/device-phone-number/ts43"]` to retrieve the device phone number, or `["number-verification/verify/ts43"]` with a `phone_number_hint` claim to verify an existing user-entered phone number.

- If the carrier is unsupported, the device runs below API level 29, or the call throws `GetCredentialUnsupportedException` or `GetCredentialCancellationException`, fall back to another verification flow such as SMS.

## Limits on this VM

- No Android SDK, device, SIM, or carrier aggregator account exists on this VM, so no TS.43 verification can be built or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/identity/digital-credentials/phone-number-verification, upstream name `phone-number-verification`, last updated 2026-12-02.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app with no native Kotlin code, and its phone verification would run through Supabase Auth or an SMS provider in the web app, not through carrier TS.43 tokens. It is general Android identity knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Phone number verification skill](https://github.com/android/skills/tree/main/identity/digital-credentials/phone-number-verification) for the upstream source.

- [Digital credentials developer docs](https://developer.android.com/identity/digital-credentials) for the official guides.

## Alternatives for better results

- For Ceyo, verify phone numbers with Supabase Auth phone sign-in or an SMS OTP provider in the web app instead of native TS.43 verification.
