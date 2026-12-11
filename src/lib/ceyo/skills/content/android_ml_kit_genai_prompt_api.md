# ML Kit GenAI Prompt API

## When to use it

- Use this skill when you send natural language requests on-device to Gemini Nano in a native Android app with the ML Kit GenAI Prompt API.

- Use it for single-turn text generation, structured output, prefix caching, and prompt optimization.

- For autonomous multi-turn agents with tool calling, use the ML Kit Agent API skill instead.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add ml-kit-genai-prompt-api --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- The app needs API level 26 or higher, so raise `minSdk` to 26 when it is lower. If the `genai-schema-compiler` dependency is used with a KSP plugin below 2.3.6, update KSP to 2.3.6.

- Add `com.google.mlkit:genai-prompt` version 1.0.0-beta4 or later to the app-level `build.gradle` file.

- Tell the developer that the ML Kit GenAI API Additional Terms of Service apply, and that developers are solely responsible for the safety of their API client and app user experience.

- Check that the model `FeatureStatus` is `AVAILABLE` before the first inference, since the model must be fully downloaded first. Release ML Kit instances by calling `close()` when the Activity, Fragment, or ViewModel is destroyed.

- For prompts over 200 words, implement the prefix caching API. For structured output, first check `isStructuredOutputFeatureAvailable()`, then return a `@Generable` typed object from the function instead of a `String` or JSON string.

## Limits on this VM

- No Android SDK, device, or Gemini Nano runtime exists on this VM, so no Prompt API call can be built or run here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/device-ai/ml-kit-genai-prompt-api, upstream name `ml-kit-genai-prompt-api`, last updated 2026-12-02.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app and its AI runs in the cloud, not through Gemini Nano in native Kotlin code. It is general Android knowledge only, though the prompt optimization and structured output ideas transfer to any LLM feature.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [ML Kit GenAI Prompt API skill](https://github.com/android/skills/tree/main/device-ai/ml-kit-genai-prompt-api) for the upstream source.

- [ML Kit GenAI Prompt API docs](https://developer.android.com/ml-kit/genai/prompt-api) for the official guides.

## Alternatives for better results

- For a web app like Ceyo, call a cloud LLM API from the backend instead of on-device Gemini Nano.
