# Android for Cars Parked Apps

## When to use it

- Use this skill when you adapt an existing Android video streaming app, game, or web browser to run as a parked app on Android Auto or Android Automotive OS.

- Use it to meet the Car App Quality guidelines for Google Play distribution in the parked categories.

- Do not use it for media audio apps, templated Car App Library navigation, points of interest, IoT, weather, or communication apps meant for use while driving.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add android-for-cars-parked-apps --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Start from an existing adaptive app in a supported parked category: video, games, or browsers. Parked apps run only while the vehicle is parked.

- Set the app category in `AndroidManifest.xml`: `android:appCategory="video"` for video apps, `android:appCategory="game"` for games, and the `APP_BROWSER` category in the MAIN intent filter for browsers.

- For Android Auto, add the `CAR_LAUNCHER` category to an intent filter. For Android Automotive OS, declare `android.hardware.type.automotive` with `android:required="false"` unless the app publishes only on the dedicated Automotive track.

- Declare unsupported hardware features with `android:required="false"`, set `android:configChanges` for screen size, orientation, screen layout, and density so display changes do not recreate the activity, and never add `distractionOptimized` metadata to a parked activity.

- Provide explicit in-app back and close controls on every non-root screen, since car displays may have no back button. Remove hardcoded `android:screenOrientation`, since vehicle displays have fixed orientations.

- Audit against the Tier 3 Car ready, Tier 2 Car optimized, and Tier 1 Car differentiated quality guidelines before submitting to Google Play.

## Limits on this VM

- No Android SDK, emulator, or car hardware exists on this VM, so no parked app can be built, run, or tested here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/cars/android-for-cars-parked-apps, upstream name `android-for-cars-parked-apps`, last updated 2026-12-01.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo. Ceyo is a personal AI bot platform web app, not a video app, game, or browser, and it is not a parked car app. It is general Android knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Parked apps skill](https://github.com/android/skills/tree/main/cars/android-for-cars-parked-apps) for the upstream source.

- [Android for Cars docs](https://developer.android.com/cars) for the car app quality guidelines and platform overview.

## Alternatives for better results

- If the goal is only to make a web app usable on a car display, improve its responsive web layout instead of building a parked app.
