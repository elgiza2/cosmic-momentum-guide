# Manim

## When to use it

- Use Manim when you animate math, shapes, equations, and diagrams with code, in the style of 3Blue1Brown videos.

- Use it for explainers about numbers, geometry, and systems, where every frame must match the math exactly.

- Use it for social clips that teach a concept, and keep each scene short and focused on one idea.

## Install on this VM

- Install it in a Python virtual environment, because the system Python blocks direct installs under PEP 668.

```bash
python3 -m venv ~/.venvs/manim
source ~/.venvs/manim/bin/activate
pip install manim
```

- Manim also needs system libraries for Cairo and Pango plus ffmpeg, and ffmpeg 8.1.2 is already installed on this VM.

- Manim was not installed here, so run the commands above and fix any missing system library error before the first render.

## Minimal example

```python
from manim import *

class SquareToCircle(Scene):
    def construct(self):
        square = Square()
        circle = Circle()
        self.play(Create(square))
        self.play(Transform(square, circle))
        self.wait(1)
```

- Save it as `scene.py` and render it with `manim render -qm scene.py SquareToCircle`.

- The `-qm` flag renders medium quality, which is fast enough for a test on this VM.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, and no GPU, so render at medium quality and keep scenes short.

- Manim renders with ffmpeg and LaTeX for text, so install LaTeX too when your scenes need equations, which adds a large download.

- The Docker image `manimcommunity/manim` is an alternative when system libraries are missing, but Docker is not installed on this VM.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/ManimCommunity/manim with 43636 stars and an MIT license.

- Manim was not installed on this VM, so no Manim command was verified here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Manim](https://github.com/ManimCommunity/manim) for the source and install docs.

- [Manim docs](https://docs.manim.community/en/stable/installation.html) for system library requirements and Docker use.

## Alternatives for better results

- Use the `anatomy` skill when the explanation needs a physical object instead of math, and use Remotion when the video needs React components and real footage.
