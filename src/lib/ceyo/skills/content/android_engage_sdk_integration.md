# Play Engage SDK Integration

## When to use it

- Use it when you add Play Engage SDK support, generate publishing code, map data classes to Engage entities, or fix SDK-related errors.

- Use it for a specific vertical and cluster type, such as media, food, or social, on mobile or TV.

## Install on this VM

- No Android toolchain exists on this VM. `which android java adb sdkmanager` returns nothing (checked Dec 7 2026).

- The upstream install command is `android skills add engage-sdk-integration --project=.`, which needs the Android CLI. The Android CLI is not installed here, so that command is UNVERIFIED on this VM.

- This skill is read-only guidance. You can use its method without installing anything. Any Android-side work it describes needs Android Studio and the Android SDK on a real development machine.


## Minimal example

Pick the app's vertical from the upstream schemas, read the matching {VERTICAL}.md file to find the Engage entities and client class, for example AppEngageFoodClient, and pick the cluster type to publish. Build the request from the upstream requests and clusters references, fill its fields from real app data, and generate the boilerplate in a dedicated Engage directory that follows the codebase naming convention.

## Relevance to Ceyo

- Not relevant now. The Engage SDK publishes content for specific verticals such as media, food, and social, and Ceyo is a personal AI bot platform with no matching vertical or publishable content feed.

- Revisit only if Ceyo later ships a content feed that fits an Engage vertical.


## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no KVM, and no Docker, so no Android build, device test, or profiling run is possible here.

- Do not install the Android SDK, an emulator, or Docker to work around this. Do the Android-side steps on a development machine.


## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/play/engage-sdk-integration, Apache-2.0, Google LLC.

- No Android build or device run was done here. Nothing about the Android-side steps is verified on this VM.


## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.


## Websites

- [android/skills: play/engage-sdk-integration](https://github.com/android/skills/tree/main/play/engage-sdk-integration) for the upstream skill source.

- [Engage SDK developer docs](https://developer.android.com/develop/engage) for the verticals, entities, and integration requirements.


## Alternatives for better results

If Ceyo ever wants Play home-screen presence, check whether an Engage vertical fits before writing any integration code.
