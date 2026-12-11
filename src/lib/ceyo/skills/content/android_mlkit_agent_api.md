# ML Kit Agent API

## When to use it

- Use this skill when you build autonomous on-device agentic workflows in a native Android app with the ML Kit GenAI Agent API powered by Gemini Nano and AICore.

- Use it for conversational agents, multi-turn chat with `AgentSession` in a ViewModel, autonomous tool calling through Android AppFunctions, ephemeral single-turn execution, and `GenAiException` error resilience.

- Do not use it for cloud-based Gemini models or Vertex AI, for single-turn text generation without agent loops, or for non-Android platforms.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add mlkit-agent-api --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Add the dependencies: `com.google.mlkit:genai-agent:1.0.0-alpha1` and `androidx.appfunctions:appfunctions:1.0.0-alpha13`. This targets the AICore Developer Preview.

- Build the agent and runner, then keep the session in a ViewModel so history survives configuration changes:

```kotlin
val agent = Agent.builder()
    .setName("OnDeviceAssistant")
    .setInstructions("You are a helpful on-device assistant.")
    .build()
val runner = AgentRunner(agent)
val session = runner.getOrCreateSession("chat_session")
```

- `Agent.builder` defaults to `maxTurns = 10` to prevent infinite tool loops, and `AgentRunner` defaults to greedy decoding for deterministic tool selection.

- Build a `Content` object with `Content.builder().text(prompt).build()` for every call, collect streamed tokens with the `textTokens` extension, catch `GenAiException` so AI errors never crash the app, and call `session.close()` in `ViewModel.onCleared()` to free conversational RAM.

- When collecting `Flow<AgentEvent>` directly, match `AgentEvent.TextMessage`, `AgentEvent.FunctionCall`, and `AgentEvent.FunctionResponse`, and always include an `else -> {}` branch since the type is non-exhaustive for forward compatibility.

- All tools come from Android AppFunctions declared with `@AppFunctionDeclaration`, registered through `enableAppFunctions(true)`, `addAppFunctionIds(...)`, or `AppFunctionAgentTools.discover(...)`.

## Limits on this VM

- No Android SDK, device, or AICore runtime exists on this VM, so no on-device agent can be built or run here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/device-ai/mlkit-agent-api, upstream name `mlkit-agent-api`, last updated 2026-12-02.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app with no native Kotlin code, so it cannot run the ML Kit Agent API. The concept is close to Ceyo itself, since Ceyo is a platform for personal AI bots and bot teams, but Ceyo implements agents in its own web platform, not with on-device Gemini Nano.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [ML Kit Agent API skill](https://github.com/android/skills/tree/main/device-ai/mlkit-agent-api) for the upstream source.

- [ML Kit GenAI Agent API docs](https://developer.android.com/ml-kit/genai/agent-api) for the official guides.

## Alternatives for better results

- For a web app like Ceyo, build agents with a cloud LLM and tool calling in the backend instead of on-device Gemini Nano.
