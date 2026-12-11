# Hairline

## When to use it

- Use Hairline when you want an isometric line figure that answers the pointer, for a hero section, a diagram, or a product visual on a web page.

- Use it to turn an SVG icon or logo into an interactive figure with `hairline-adopt`, or to invent a new figure from an idea with `hairline-create`.

- Pick from 33 built in figures such as Terrain, Exploded, Phone, Laptop, Terminal, and Turntable.

## Install on this VM

- Install the package with `npm install @lucasmarkes/hairline` in a Node project.

- Hairline 0.5.1 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- Install the agent skills with `npx skills add lucasmarkes/hairline`, which gives the `/hairline-create` and `/hairline-adopt` commands.

## Minimal example

```tsx
import { Terrain } from "@lucasmarkes/hairline/react"

export function Hero() {
  return <Terrain />
}
```

- The figure fills its parent width at a 5 to 4 aspect ratio, so give the parent a set width before you render it.

- Change the response strength with the `intensity` option from 0 for subtle to 1 for strong.

## Minimal example without React

```ts
import { terrain } from "@lucasmarkes/hairline"

const figure = terrain(document.getElementById("figure"), { play: true })
figure.update({ intensity: 0.8 })
figure.destroy()
```

- Call the function in an effect or after the element exists, because it needs a DOM.

## Limits on this VM

- Hairline has no dependencies and runs fine here, but checking a new figure in a browser needs a browser, and no Chrome is installed on this VM.

- Figures respect `prefers-reduced-motion`, so a figure given `play` rests when the user prefers reduced motion.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/lucasmarkes/hairline with 4599 stars and an MIT license.

- `npm install @lucasmarkes/hairline` ran clean in a scratch project and the installed version is 0.5.1.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Hairline](https://github.com/lucasmarkes/hairline) for the source, the full figure list, and theme options.

- [Hairline live](https://hairline.lucasmarkes.com) to try every figure with an intensity slider.

## Alternatives for better results

- Use the `anatomy` skill when you need a detailed machine illustration with labels and readouts, and use the `lottie` skill when you need a lightweight looping animation instead of a pointer driven figure.
