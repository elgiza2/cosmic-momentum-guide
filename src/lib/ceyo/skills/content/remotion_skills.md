# Remotion Skills

## When to use it

- Use these agent skills when you work in a Remotion project and you want best practice guidance for creating, editing, previewing, and rendering videos with React.

- Use `/remotion-best-practices` when you are unsure which specific skill fits, and use `/remotion-create` to start a new project or composition.

- Use `/remotion-markup` for composition, animation, layout, typography, media, and audio questions, `/remotion-render` to render a video or still, and `/remotion-captions` for subtitles.

## Install on this VM

- Install the skills inside a Remotion project with `npx remotion skills add`.

- Install them without a Remotion project with `npx skills add remotion-dev/skills`.

- The `skills` CLI itself is verified working on this VM with `npx skills --help` on Dec 7 2026, but the Remotion skills install was not run end to end here.

- Start a new project with all skills using `npx create-video@latest --skills`.

## Minimal example

```bash
npx create-video@latest --skills
```

- Open the created project, run the Studio preview, then render one short composition to confirm the setup works before building a full video.

## Limits on this VM

- Rendering needs a headless browser and no Chrome or Chromium is installed on this VM, so expect a browser install step before the first render.

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, and no GPU, so render short clips at modest resolution locally and use Remotion Lambda for long or high resolution videos.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/remotion-dev/skills with 8906 stars and an MIT license.

- The install commands above come from the repo README and were not run end to end here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Remotion Agent Skills](https://github.com/remotion-dev/skills) for the full skill list and install options.

- [Remotion docs](https://www.remotion.dev/docs/agents/skills) for skill details and Lambda rendering.

## Alternatives for better results

- Pair it with the `remotion` skill for the video library itself and with the `ffmpeg` skill when you need to convert or trim the rendered file.
