# Motion Design Skill

## When to use it

- Use this skill when you plan motion for a UI, a video scene, or a social clip and you want timing, easing, and choreography decided before any code is written.

- Use it for entrance and exit animation, loading and success states, hover feedback, scroll motion, and multi-element sequences.

- Skip it when you only need one simple fade or slide and the defaults of your animation library already look right.

## Install on this VM

- Install it with `npx skills add LottieFiles/motion-design-skill` from any project folder.

- The `skills` CLI itself is verified working on this VM with `npx skills --help` on Dec 7 2026.

- This skill is text and guidance only, so it adds no runtime dependency and needs no GPU, no KVM, and no Chrome.

- For MP4, GIF, WebM, dotLottie, or Lottie JSON exports, the upstream README points to Creator MCP at https://creator.mcp.lottiefiles.com/mcp, which is a separate LottieFiles service and was not verified here.

## How to use it

- Pick the motion personality first, then the duration and easing from the skill reference tables, then the properties to animate.

- Animate transform and opacity only for smooth motion and leave layout properties alone unless the layout change is the point.

- Keep durations short for feedback, longer for entrances, and stagger groups instead of moving everything at once.

- Respect reduced motion by offering a still alternative when the user asks for it.

## Pipeline fit

- Use this skill at the start of the image to video pipeline to set timing and easing for every animated scene before you build it in Remotion, GSAP, Motion, or Lottie.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/lottiefiles/motion-design-skill with 4234 stars and an MIT license.

- The install command was not run end to end here, so run it once in a real project before relying on it.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Motion Design Skill](https://github.com/lottiefiles/motion-design-skill) for the full skill text, pattern recipes, and timing tables.

## Alternatives for better results

- Pair it with the `remotion` skill when the motion becomes a rendered video and with the `gsap` skill when the motion stays in a web page.
