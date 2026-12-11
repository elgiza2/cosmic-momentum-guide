# Media3 Cast Integration

## When to use it

- Use this skill when you add Google Cast support to a native Android app with Jetpack Media3, or migrate from the legacy Cast SDK to Media3 Cast.

- Use it to add build dependencies, update the manifest, configure the `OptionsProvider`, and manage `CastPlayer` or `RemoteCastPlayer` for playback in Compose and View-based UIs.

- The legacy Google Cast SDK is in maintenance mode, so use Jetpack Media3 Cast for new setups unless the legacy SDK is explicitly requested.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add media3-cast-integration --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Jetpack Media3 version must be 1.9.0 or higher, since Cast is not available in lower versions. Add `androidx.media3:media3-cast:1.11.1` and keep the same version across all Media3 dependencies, including `media3-exoplayer`, `media3-session`, `media3-ui-compose`, and `media3-ui-compose-material3`. Add `media3-ui` when the app uses legacy Views.

- Inside the manifest `<application>` tag, declare the Cast options provider, using `DefaultCastOptionsProvider` by default, and make sure the `INTERNET` permission is present. Do not add unnecessary permissions.

- In the `MediaSessionService` or `MediaLibraryService` `onCreate()` method, initialize `ExoPlayer` and `CastPlayer`, and pass the `CastPlayer` directly to `MediaSession.Builder`. Use `CastPlayer` by default unless `RemoteCastPlayer` is explicitly requested.

- When migrating from the legacy Cast SDK, add the Media3 Cast dependencies first and keep the existing legacy dependencies untouched at this stage to prevent compilation errors. Replace all legacy forwarding player wrappers, but do not delete legacy class files yet.

- For Compose UI, use the `MediaRouteButton` composable from `androidx.media3.cast`, placed next to the playback controls, and use the Material3 `Player` composable for custom player UI. Do not use `AndroidView` in the Compose hierarchy or `PlayerSurface` for custom player UI.

- Force recomposition on playback location shifts with a `key(deviceInfo)` constraint so the UI stays in sync when playback moves between local and remote devices.

## Limits on this VM

- No Android SDK, device, or Cast receiver exists on this VM, so no Cast integration can be built or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/media/media3-cast-integration, upstream name `media3-cast-integration`, last updated 2026-12-03.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app with no native Media3 player or Cast integration, so casting would use browser or web Cast APIs instead of native Media3 Cast. It is general Android knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Media3 Cast integration skill](https://github.com/android/skills/tree/main/media/media3-cast-integration) for the upstream source.

- [Media3 Cast developer docs](https://developer.android.com/media/media3/cast) for the official guides.

## Alternatives for better results

- For Ceyo, use the web Google Cast sender API in the browser instead of native Media3 Cast.
