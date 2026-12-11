# AppFunctions

## When to use it

- Use this skill when you expose user workflows in a native Android app as AppFunctions, such as creating a note, playing media, or sending a message, so AI agents, voice commands, and system shortcuts can run them without opening the app UI.

- Use it to discover candidate functions in a codebase, implement them with the androidx.appfunctions library, refine their KDoc so agents call them correctly, and test them with ADB.

- Do not use it for building agents that call AppFunctions, or for remote MCP servers.

## Install on this VM

- This is a read-only knowledge skill, so install nothing on this VM.

- The upstream install command is `android skills add appfunctions --project=.`, which needs the Android CLI. The Android CLI is not installed on this VM, so that command is UNVERIFIED here.

- `which android java adb sdkmanager` found none of those tools on this VM on Dec 7 2026.

## Minimal example

- The app must target SDK 36 or newer and use compile SDK 37 or newer. AppFunctions are part of the Android 16 platform API, so always use the Jetpack library for backward compatibility.

- Add `androidx.appfunctions:appfunctions` and the KSP compiler `androidx.appfunctions:appfunctions-compiler`, version 1.0.0-rc01 or later.

- Follow the four steps in order: discover candidate workflows in the codebase, implement them with `@AppFunctionDeclaration` and `@AppFunctionSerializable` types plus an `AppFunctionServiceEntryPoint`, refine the KDoc and app description right after generating the code, then test with `adb shell cmd app_function`.

- Expose only safe, non-destructive tasks the app UI already offers. Never give agents wide access to user data or system resources, and never require or return passwords, financial details, or private keys.

- Describe what each function does in its KDoc, never how an agent must behave. Put call order across functions in the app description, not in function KDoc.

## Limits on this VM

- No Android SDK, device, or ADB exists on this VM, so no AppFunction can be built, registered, or tested here. Testing needs a real Android 16 device or emulator.

## Verified on this VM

- Source verified Dec 7 2026 at https://github.com/android/skills/tree/main/device-ai/appfunctions, upstream name `appfunctions`, last updated 2026-11-17.

- Only the SKILL.md text was read and summarized. No build was run and no install command was executed.

## Relevance to Ceyo

- Does not apply to Ceyo directly. Ceyo is a Capacitor web app with no native Kotlin code, so it cannot expose Android AppFunctions. The idea is still useful as a product concept: Ceyo bots already expose workflows to AI agents, but through its own web platform, not through Android AppFunctions.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [AppFunctions skill](https://github.com/android/skills/tree/main/device-ai/appfunctions) for the upstream source.

- [AppFunctions developer docs](https://developer.android.com/develop/background-work/appfunctions) for the official guides.

## Alternatives for better results

- For a web app like Ceyo, expose bot workflows through its own API or an MCP server instead of Android AppFunctions.
