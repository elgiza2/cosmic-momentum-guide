# LiteRT Runtime

## When to use it

- Use this skill when you run a `.tflite` model for on-device inference in a native Android app with the LiteRT CompiledModel API, on CPU or GPU, for image classification, vision, audio, or embeddings.

- Use it for Gradle setup, TensorBuffer reuse, Bitmap preprocessing, GPU to CPU fallback, migration from the legacy `org.tensorflow.lite.Interpreter`, and latency benchmarking.

- Do not use it for text LLMs in `.litertlm` files, or for Python model conversion.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add litert-runtime --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- The project needs `minSdk` 24 or higher. Pick the runtime first: the Google Play services runtime `com.google.android.gms:play-services-litert` version 17.0.0 exactly is the default, or the bundled runtime `com.google.ai.edge.litert:litert:2.3.0` plus `com.google.ai.edge.litert:litert-gpu:2.3.0`. Never put both runtimes in the same build variant.

- Use the bundled runtime only when the app needs the NPU, custom operators, a Support library class the skill cannot replace, or devices without Google Play services.

- Isolate the `CompiledModel` and its `TensorBuffer` instances in a dedicated `AutoCloseable` helper class with no Android UI types. One single-thread executor owns the model, and creation, inference, and closing all run on that background thread, never on the main thread.

- Allocate `TensorBuffer` instances once with `createInputBuffers` and `createOutputBuffers`, reuse them across inferences, and close all buffers before closing the model.

- Run one warm-up inference in the helper constructor so first-run GPU shader compilation does not block the first user interaction.

- Place bundled models at `app/src/main/assets/model.tflite`. Deliver a model that exceeds the base APK size limit through Play for On-Device AI as an AI pack, or download it into `context.filesDir`.

## Limits on this VM

- No Android SDK, device, or GPU exists on this VM, so no `.tflite` model can be built, run, or benchmarked here.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/device-ai/litert/litert-runtime, upstream name `litert-runtime`, last updated 2026-11-27.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app and its AI runs in the cloud, not as a `.tflite` model in native Kotlin code. It is general Android knowledge only.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [LiteRT runtime skill](https://github.com/android/skills/tree/main/device-ai/litert/litert-runtime) for the upstream source.

- [LiteRT Android guide](https://ai.google.dev/edge/litert/android) for the CompiledModel API reference.

## Alternatives for better results

- For a web app like Ceyo, run inference in the cloud or with TensorFlow.js in the browser instead of a native `.tflite` model.
