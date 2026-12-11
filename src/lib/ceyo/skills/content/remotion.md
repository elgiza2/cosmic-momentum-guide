# Remotion

## When to use it

- Use Remotion when you make a video with code, in React, instead of editing on a timeline.

- Use it for social clips, product demos, explainers, and any video that must change with data, such as prices, names, or dates.

- Use it for the whole image to video pipeline, from animated scenes to the final MP4.

## Install on this VM

- Start a new project with `npx create-video@latest` and follow the prompts.

- Install it in an existing project with `npm install remotion @remotion/cli`.

- Remotion 4.0.548 is the latest version on npm as checked Dec 7 2026, and the CLI version was verified on this VM with `npx -p @remotion/cli remotion --version`, which printed `@remotion/cli 4.0.548`.

- Add the Remotion agent skills with `npx remotion skills add` and read the `remotion_skills` skill for the full list.

## Minimal example

```jsx
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion"

export const TitleCard = () => {
  const frame = useCurrentFrame()
  const opacity = interpolate(frame, [0, 30], [0, 1])
  return (
    <AbsoluteFill style={{ opacity, backgroundColor: "#111", color: "#fff", justifyContent: "center", alignItems: "center" }}>
      <h1 style={{ fontSize: 90 }}>Hello Ceyo</h1>
    </AbsoluteFill>
  )
}
```

- Preview the composition in Remotion Studio, then render a short test before building the full video.

## Render

- Render from the Studio interface or with `npx remotion render src/index.ts TitleCard out/video.mp4`.

- Rendering needs a headless browser and no Chrome or Chromium is installed on this VM, so expect a browser install step before the first render.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, and no GPU, so render short clips at modest resolution locally.

- Use Remotion Lambda for long videos or high resolution, because local renders will be slow here.

- Remotion needs no KVM, but its browser step will fail until a headless Chrome is installed.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/remotion-dev/remotion with 78074 stars and an MIT license.

- The CLI executes through npx on this VM, but a full project create and render were not run here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Remotion](https://github.com/remotion-dev/remotion) for the source and docs links.

- [Remotion CLI docs](https://www.remotion.dev/docs/cli) for render and Studio commands.

## Alternatives for better results

- Use FFmpeg to convert or trim the rendered file, and use Blender when the video needs a true 3D rendered scene.
