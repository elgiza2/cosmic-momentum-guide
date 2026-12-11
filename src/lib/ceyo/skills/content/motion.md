# Motion

## When to use it

- Use Motion when you animate React components or plain JavaScript and you want smooth transitions between screens, layouts, and states with little boilerplate.

- Use it for page transitions, layout animation, gestures, scroll linked motion, and spring physics in a web app.

- Use the `motion_design_skill` skill first when you need to decide timing and easing, then implement the result with Motion.

## Install on this VM

- Install it with `npm install motion` in a Node project.

- Motion 15.0.1 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- Motion also ships an agent skill and MCP servers through `npx motion-ai`, which was not run here.

## Minimal example

```jsx
import { motion } from "motion/react"

export function Card() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      Hello
    </motion.div>
  )
}
```

- Run the example inside a React project, then check the card fades and rises once on mount.

## Limits on this VM

- Motion itself is a small JavaScript library and runs fine here, but rendering its output to video needs Remotion or a headless browser, and no Chrome is installed on this VM.

- This VM has 7.7 GB of RAM and 1.5 shared CPUs, so keep preview builds small and avoid rendering long videos locally.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/motiondivision/motion with 36154 stars and an MIT license.

- `npm install motion` ran clean in a scratch project and the installed version is 15.0.1.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Motion](https://github.com/motiondivision/motion) for the library source, docs links, and the `motion-ai` agent skill.

## Alternatives for better results

- Use GSAP when you need timeline control across many elements and use Remotion when the animation must become a video file.
