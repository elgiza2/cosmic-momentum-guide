# Anatomy Reveal

## When to use it

- Use Anatomy Reveal when you turn any physical object into an interactive dissection page and a short reveal film for social media.

- Use it from a photo of the object or from just its name, for products such as headphones, sneakers, watches, kettles, and espresso machines.

- Use it for a 9 to 16 vertical film, a 1 to 1 square film, or a 16 to 9 wide film, from 3 to 60 seconds long.

## Install on this VM

- Install it with `git clone https://github.com/annnguyentt/anatomy-reveal-skill ~/.claude/skills/anatomy-reveal`.

- The repo name is `anatomy-reveal-skill`, not `anatomy-reveal`, and the clone above uses the full verified name.

- The skill needs Node 20 or later, Chrome or Chromium, ffmpeg, and ImageMagick 7.

- This VM has Node 24.22.1 and ffmpeg 8.1.2, but no Chrome and no ImageMagick, so install those before the first render.

## Minimal example

```bash
node scripts/new-project.mjs my-object
cd my-object
node object/test-page.mjs --light
node object/build.mjs && node object/build.mjs --light
node motion/build.mjs --duration 10 --ratio 1:1
npm run check
npm run render
npm run encode
```

- `npm run render` writes frames with adaptive motion blur and `npm run encode` writes `out/film.mp4`.

- Edit `object/geometry.mjs`, `object/film.mjs`, and `motion/timeline.mjs` to build your own object.

## Limits on this VM

- Rendering needs Chrome and ImageMagick, and neither is installed here, so a render will fail until both are added.

- The apt package lists on this VM are empty, so `apt-get install` cannot find Chromium or ImageMagick until the lists are refreshed, which was not attempted here.

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, and no GPU, so render short films at modest resolution locally.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/annnguyentt/anatomy-reveal-skill with 198 stars and an MIT license.

- The clone and render commands above come from the repo README and were not run end to end here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Anatomy Reveal](https://github.com/annnguyentt/anatomy-reveal-skill) for the full skill, the worked espresso machine example, and the render scripts.

## Alternatives for better results

- Use the `anatomy` skill when you only need a still interactive figure, and use the `remotion` skill when you want to code the film in React instead.
