# Restore Credentials

## When to use it

- Use this skill when you implement Android Restore Credentials with the `androidx.credentials` library, so users are silently signed back in on a new device after a restore.

- Use it to create, sign in with, and delete restore keys, covering version compatibility, dependencies, server-side prerequisites, and the complete client-side implementation.

- This skill covers only the Android client side. It does not implement the server-side cryptographic validation logic.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add restore-credentials --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Restore Credentials works on Android 9, API level 28, and higher, with Google Play services core version 242200000 (v24.22) or higher, and `androidx.credentials` 1.5.0 or higher.

- Add `androidx.credentials:credentials:1.7.0-alpha03` and `androidx.credentials:credentials-play-services-auth:1.7.0-alpha03` to the app module build file.

- Retrieve credentials through a two-tier architecture. Tier 1 runs in the background during device setup using the app `BackupAgent.onRestoreFinished()` callback, and tier 2 runs in the foreground in the launcher `Activity.onCreate()` to catch failovers. When `allowBackup` is true, implement both, and do not change the value of `allowBackup`.

- When creating a credential, first try with `isCloudBackupEnabled` set to true. When an `E2eeUnavailableException` is thrown, catch it and retry with `isCloudBackupEnabled` set to false.

- Call `clearCredentialState()` with a `ClearCredentialStateRequest` of type `TYPE_CLEAR_RESTORE_CREDENTIAL` when the user signs out. This is a mandatory security measure, since Credential Manager never deletes a restore key automatically on sign-out.

- Never chain `GetRestoreCredentialOption` with any other `CredentialOption` in one `GetCredentialRequest`, and never assume the returned credential is a `PublicKeyCredential`. It has type `RestoreCredential`.

- On devices without Google Play services or with a lower GMS version, catch `CreateCredentialProviderConfigurationException` and `GetCredentialProviderConfigurationException` so the app falls back gracefully to standard sign-in.

- After the client work, remind the developer that the backend still needs a WebAuthn relying party server for restore key verification.

## Limits on this VM

- No Android SDK, device, or backup and restore environment exists on this VM, so no restore flow can be built or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/identity/restore-credentials, upstream name `restore-credentials`, last updated 2026-12-02.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app, so silent sign-in after a device restore would come from its web session and Supabase Auth, not from native Android restore keys. It is general Android identity knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Restore credentials skill](https://github.com/android/skills/tree/main/identity/restore-credentials) for the upstream source.

- [Restore Credentials developer docs](https://developer.android.com/identity/sign-in/credential-manager/restore-credentials) for the official guides.

## Alternatives for better results

- For Ceyo, rely on Supabase Auth session persistence in the web app for sign-in across devices instead of native restore keys.
