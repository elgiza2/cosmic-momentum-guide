# Tweakpane

## When to use it

- Use Tweakpane when you tune animation values live, such as speed, size, color, or camera position, and you want sliders and inputs instead of editing code and reloading.

- Use it for demos, scene tuning, and motion previews where the right value is found by feel.

- Remove the pane before shipping, or hide it behind a debug flag, because it is a development tool.

## Install on this VM

- Install it with `npm install tweakpane` in a Node project.

- Tweakpane 4.0.5 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- Install `@tweakpane/core` too when you develop with TypeScript, as the upstream docs advise.

## Minimal example

```js
import { Pane } from "tweakpane"

const params = { speed: 1, size: 50, color: "#ff8800" }
const pane = new Pane()
pane.addBinding(params, "speed", { min: 0, max: 3, step: 0.1 })
pane.addBinding(params, "size", { min: 10, max: 200 })
pane.addBinding(params, "color")
pane.on("change", () => {
  console.log(params)
})
```

- Open the page in a browser to see the pane in the corner, and read `params` inside your animation loop to apply the tuned values.

## Limits on this VM

- Tweakpane is a small dependency free library and runs fine here, but tuning needs a browser page to open, and no Chrome is installed on this VM.

- Keep panes out of production builds, because they add UI the audience should not see.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/cocopon/tweakpane with 4849 stars and an MIT license.

- `npm install tweakpane` ran clean in a scratch project and the installed version is 4.0.5.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Tweakpane](https://github.com/cocopon/tweakpane) for the source and the docs link.

- [Tweakpane docs](https://tweakpane.github.io/docs/getting-started/) for bindings, folders, tabs, and monitoring.

## Alternatives for better results

- Use console logging or a simple range input when you only tune one number, and use the `gsap` skill when the tuned values drive a timeline.
