# Credential Verifier

## When to use it

- Use this skill when you build a digital credential verifier app in a native Android project that requests and verifies credentials such as ISO mdoc mobile driver licenses and SD-JWT credentials from a holder wallet.

- Use it to construct OpenID4VP requests and Digital Credential Query Language (`dcql_query`) requests, call `CredentialManager.getCredential` with `GetDigitalCredentialOption`, request several credentials at once, or bridge WebView `navigator.credentials.get` requests with `WebViewCompat.WebMessageListener`.

- Do not use it for holder wallet registration, for issuing credentials over OpenID4VCI, for passkeys, or for carrier TS.43 phone number verification.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add credential-verifier --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Runtime support needs Android 9, API level 28, or higher. The WebView JavaScript bridge targets API level 23 or higher, and `androidx.credentials` compiles with `minSdk` 23 or higher.

- Add `androidx.credentials:credentials:1.7.0-alpha03` or `1.6.0` and later, plus `androidx.credentials:credentials-play-services-auth`, and add `androidx.webkit:webkit:1.18.0` when bridging WebView requests.

- Annotate classes or functions that reference `GetDigitalCredentialOption` or `DigitalCredential` with `@OptIn(androidx.credentials.ExperimentalDigitalCredentialApi::class)`.

- Build the request JSON with `"protocol": "openid4vp-v1-unsigned"`, `"response_type": "vp_token"`, `"response_mode": "dc_api"`, a `nonce`, and a `dcql_query` naming the formats, such as `mso_mdoc` with `doctype_value` or `dc+sd-jwt` with `vct_values`. Never wrap the Android `GetDigitalCredentialOption(requestJson)` payload in a browser-only `{"providers": [...]}` object.

- Extract `credential.credentialJson` from the `DigitalCredential` and send it with the session `nonce` to the app backend to verify the cryptographic signature and issuer trust chain. Never trust unverified claims directly on the client.

- For the WebView bridge, verify `isMainFrame` is true and `sourceOrigin.scheme` is `https` before calling `credentialManager.getCredential`, then return `credential.credentialJson` or a JSON error object through `replyProxy.postMessage(...)`.

## Limits on this VM

- No Android SDK, device, WebView, or wallet app exists on this VM, so no credential verification can be built or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/identity/digital-credentials/credential-verifier, upstream name `credential-verifier`, last updated 2026-12-03.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Partly relevant as a concept. Ceyo is a Capacitor app, so its UI runs in a WebView, and the verifier skill does cover a WebView bridge for `navigator.credentials.get`. But Ceyo has no native Kotlin verifier code, and its sign-in runs through Supabase Auth in the web app. Treat this as background knowledge for a future verified-identity feature, not as something to implement in the Capacitor shell today.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Credential verifier skill](https://github.com/android/skills/tree/main/identity/digital-credentials/credential-verifier) for the upstream source.

- [Digital credentials developer docs](https://developer.android.com/identity/digital-credentials) for the official guides.

## Alternatives for better results

- For Ceyo sign-in, use Supabase Auth in the web app instead of native digital credential verification.
