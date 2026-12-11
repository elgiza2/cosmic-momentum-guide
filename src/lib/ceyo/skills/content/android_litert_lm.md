# LiteRT-LM

## When to use it

- Use this skill when you build a native Android app that runs an open text LLM on-device with the LiteRT-LM Kotlin API, for chat, summarization, or extraction with a `.litertlm` model from Hugging Face litert-community, such as Gemma, Qwen, Llama, or Phi.

- Use it to fix a chat app that creates a new Engine and Conversation per message, which causes slow replies, growing memory, and forgotten earlier messages.

- Do not use it for `.tflite` vision, audio, or embedding models, for image or audio input, for tool calling, for NPU backends, or for converting models.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add litert-lm --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- Add the dependency in `app/build.gradle.kts`: `implementation("com.google.ai.edge.litertlm:litertlm-android:0.18.0")`. The AAR declares `minSdk` 24.

- For the GPU backend, add `uses-native-library` entries for `libvndksupport.so` and `libOpenCL.so` inside `<application>` in `AndroidManifest.xml`, and add the `INTERNET` permission when the app downloads the model.

- Keep the model file on the device file system, never in `assets/` or in the APK. Start with `litert-community/gemma-4-E2B-it-litert-lm` at 2.6 GB, or the 0.6 GB `litert-community/Qwen3-0.6B` for a smaller download.

- Initialize the engine off the main thread, since `Engine(config).initialize()` blocks for seconds while it loads weights. One single-thread executor owns the `Engine` and the `Conversation`, and creation, streaming, cancellation, and closing all run on it.

- `Engine` and `Conversation` are `AutoCloseable`, and a second `close` on either throws `IllegalStateException`, so store the engine only after `initialize` returns and close each exactly once.

## Limits on this VM

- No Android SDK, device, or GPU exists on this VM, and model files are hundreds of megabytes to a few gigabytes, so no on-device LLM can be built or run here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/device-ai/litert/litert-lm, upstream name `litert-lm`, last updated 2026-11-27.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app and its AI runs in the cloud through its own platform, not as an on-device LLM in native Kotlin code. It is general Android knowledge only, and could inform a future on-device feature if Ceyo ever went native.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [LiteRT-LM skill](https://github.com/android/skills/tree/main/device-ai/litert/litert-lm) for the upstream source.

- [LiteRT-LM Android guide](https://ai.google.dev/edge/litert-lm/android) for the API reference and model setup.

- [litert-community on Hugging Face](https://huggingface.co/litert-community) for `.litertlm` model files.

## Alternatives for better results

- For a web app like Ceyo, call a cloud LLM API from the backend instead of shipping a multi-gigabyte on-device model.
