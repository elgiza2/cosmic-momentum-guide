# Anatomy

## When to use it

- Use Anatomy when you explain a technical idea by building it as a real working object, such as a lock that shows how a cache works or a plotter that shows how a GPU serves canvases.

- Use it for interactive isometric SVG figures with many small precise parts, live readouts, and pointer or keyboard motion.

- Use the WebGL layer when the figure needs fire, water, glow, or caustics, and use the beta 3D mode when a part must turn in true 3D.

## Install on this VM

- Install it with `npx skills add wheresryan22/anatomy -g` for your user, or with `git clone https://github.com/wheresryan22/anatomy.git` into a skills folder.

- The `skills` CLI itself is verified working on this VM with `npx skills --help` on Dec 7 2026, but the Anatomy install was not run end to end here.

- Anatomy needs Node 20.10 or later and has no dependencies, and this VM has Node 24.22.1.

## Minimal example

```text
/anatomy explain how a token bucket rate limiter works, interactive
```

- Ask in the agent that holds the skill, then open the generated standalone HTML page to try the figure.

- Every number the figure shows comes from the same small model that moves its parts, so check the model first when a readout looks wrong.

## Limits on this VM

- The skill is text and scripts only, so it installs light, but capturing screenshots of a figure needs a browser and no Chrome is installed on this VM.

- This VM has 7.7 GB of RAM and 1.5 shared CPUs, so keep figures to tens of parts and avoid many WebGL layers on one page.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/wheresryan22/anatomy with 30659 stars and an MIT license.

- The install commands above come from the repo README and were not run end to end here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Anatomy](https://github.com/wheresryan22/anatomy) for the full skill, examples, and install options.

## Alternatives for better results

- Use the `anatomy_reveal` skill when the figure must become a reveal film, and use the `hairline` skill when you want a lighter pointer driven line figure.
