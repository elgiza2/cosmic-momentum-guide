# Blender

## When to use it

- Use Blender when you model, rig, animate, or render 3D characters, products, and scenes for video.

- Use it for character animation, product turntables, camera moves, lighting, and final video renders from a 3D scene.

- Use it through the graphical interface for art direction and through its Python API for repeatable batch renders.

## Install on this VM

- Blender is not installed on this VM, and the apt package lists here are empty, so `apt-get install blender` reports the package as not found until the lists are refreshed.

- The usual Ubuntu install is `sudo apt-get update` followed by `sudo apt install blender`, which downloads several hundred megabytes and was not run here.

- You can also download a Linux build from https://www.blender.org/download/ and run it from its folder without installing.

## Minimal example

```bash
blender --background --python-expr "import bpy; print(bpy.app.version)"
```

- Run the command after install to print the Blender version and confirm the binary works headless.

- Render one frame headless with `blender --background scene.blend --render-output /tmp/frame_ --render-frame 1`.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, and no GPU, so use CPU rendering only and keep scenes small.

- Rendering video in Blender is slow here, so render short clips or single frames locally and render long work on a stronger machine or a render farm.

- Blender needs no KVM, but it does need a display or headless mode for renders without a screen.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/blender/blender, the official mirror, with 23178 stars.

- Blender was not installed on this VM, so no Blender command was verified here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Blender](https://github.com/blender/blender) for the source mirror and development docs.

- [Blender download](https://www.blender.org/download/) for Linux builds when apt has no package.

## Alternatives for better results

- Use the `three_js` skill when a web 3D scene is enough, and use the `anatomy_reveal` skill when you need a quick product reveal film without building a full 3D scene.
