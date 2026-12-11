# .NET MAUI

## When to use it

- Use it when you build, set up, or troubleshoot a .NET MAUI cross-platform mobile or desktop app in C# and XAML.

- Use the bundle's eight sub-skills for their own jobs: dotnet-maui-doctor diagnoses environment problems, maui-app-lifecycle covers app and window lifecycle, maui-collectionview covers scrollable lists and grids, maui-data-binding covers compiled bindings and MVVM, maui-dependency-injection covers service registration in MauiProgram.cs, maui-safe-area covers edge-to-edge layout and keyboard avoidance, maui-shell-navigation covers Shell routes and GoToAsync, and maui-theming covers light and dark mode.

- Use dotnet-maui-doctor first when a build fails with SDK, workload, JDK, Android SDK, or Xcode errors, since it discovers version requirements from NuGet rather than hardcoding them.

## Install on this VM

- Install nothing on this VM. .NET MAUI needs the .NET SDK, MAUI workloads, and for mobile targets an Android SDK or Xcode, none of which are installed here.

- The upstream install commands, verified on the catalog page and the dotnet/skills README, are run inside Claude Code or Copilot CLI:

```text
/plugin marketplace add dotnet/skills
/plugin install dotnet-maui@dotnet-agent-skills
```

- Those commands were not run on this VM, so do not claim a local install exists.

## Minimal example

```text
/plugin marketplace add dotnet/skills
/plugin install dotnet-maui@dotnet-agent-skills
```

- After installing, ask for the matching sub-skill by task, for example "use maui-shell-navigation to add a tabbed Shell with a details route" or "use dotnet-maui-doctor to check why the Android SDK is not found".

- Keep lifecycle, navigation, binding, and theming concerns in their own sub-skill instead of mixing them into one answer.

## Relevance to Ceyo

- Ceyo is a Lovable web app plus a Capacitor Android app in React and TypeScript, not a .NET MAUI app, so this skill does not apply to Ceyo directly and no C# or XAML code should be added to Ceyo on its basis.

- What transfers is only the general thinking: diagnose the toolchain before the app code, keep navigation routes explicit, separate state from views, and handle safe areas and keyboard avoidance on mobile screens.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, no Android SDK, no emulator, no Docker, and no macOS, so do not set up, build, or run a .NET MAUI app here.

- The skill is a guidance bundle only. It does not install .NET, MAUI workloads, Java, or Xcode, and it does not verify that a MAUI project builds.

## Verified on this VM

- Category page verified Dec 7 2026 at https://agenticskills.io/category/mobile, listing .NET MAUI by .NET Foundation as A-rank with 6.4K stars.

- Skill page verified Dec 7 2026 at https://agenticskills.io/skills/dotnet-maui, showing the two plugin install commands and the eight sub-skills listed above.

- Source repo verified Dec 7 2026 at https://github.com/dotnet/skills, whose README confirms the same marketplace and plugin install commands.

- No local install or MAUI build was run on this VM.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [.NET MAUI](https://agenticskills.io/skills/dotnet-maui) for the catalog entry, install commands, and sub-skill list.

- [dotnet/skills](https://github.com/dotnet/skills) for the source repo and plugin install instructions.

## Alternatives for better results

- For Ceyo's actual stack, use the Capacitor and web tooling already in the repo instead of starting a MAUI project.

- For a new cross-platform app from scratch in C#, MAUI is the intended choice, but that is a separate product decision, not a Ceyo task.
