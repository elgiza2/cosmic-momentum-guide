# GSAP

## When to use it

- Use GSAP when you need exact timeline control over web animation, such as staggered entrances, scrubbed scroll animation, or a multi step sequence.

- Use it for DOM, SVG, canvas, and WebGL animation, and for morphing, dragging, and scroll triggered motion through its free plugins.

- Use the `motion_design_skill` skill first to decide timing and easing, then build the timeline in GSAP.

## Install on this VM

- Install it with `npm install gsap` in a Node project.

- GSAP 3.15.1 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- All GSAP plugins are free, including ScrollTrigger, Draggable, and MotionPath, so import them from the same package.

## Minimal example

```js
import gsap from "gsap"

gsap.to(".card", {
  y: 0,
  opacity: 1,
  duration: 0.6,
  ease: "power3.out",
  stagger: 0.1
})
```

- Set the starting state in CSS or with `gsap.set` first, then run the tween and watch the cards rise in sequence.

## Minimal timeline example

```js
import gsap from "gsap"

const tl = gsap.timeline({ defaults: { duration: 0.5, ease: "power2.out" } })
tl.from(".hero-title", { y: 40, opacity: 0 })
  .from(".hero-sub", { y: 20, opacity: 0 }, "-=0.25")
  .from(".hero-cta", { scale: 0.9, opacity: 0 }, "-=0.2")
```

- Build the sequence in order and overlap steps with position offsets such as `-=0.25` to keep the pace tight.

## Limits on this VM

- GSAP is a small library and runs fine here, but previewing an animation needs a browser page, and no Chrome is installed on this VM.

- This VM has 7.7 GB of RAM and 1.5 shared CPUs, so keep test pages small and avoid long scroll animations in local previews.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/greensock/GSAP with 31937 stars and an MIT license.

- `npm install gsap` ran clean in a scratch project and the installed version is 3.15.1.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [GSAP](https://github.com/greensock/GSAP) for the source and docs links.

## Alternatives for better results

- Use Motion when you want React native animation with less timeline code, and use Remotion when the animation must become a video file.
