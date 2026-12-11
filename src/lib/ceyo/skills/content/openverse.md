# Openverse

## When to use it

- Use Openverse when you need openly licensed music, sound effects, images, or audio for a video, and you must be able to use the result legally.

- Use it to search for a track or a sound effect, then check the exact license on the result before you publish.

- Use it in the image to video pipeline to add music and sound effects without paying for stock audio.

## Install on this VM

- Openverse is a web service and a monorepo, so there is nothing to install for searching, and you can search at https://openverse.org.

- Clone the monorepo only when you want to run or change the service itself, with `git clone https://github.com/WordPress/openverse`.

- Running the full service locally needs Docker and many services, and Docker is not installed on this VM, so use the hosted search instead.

## Minimal example

- Search for a term at https://openverse.org, open a result, and read its license and attribution line before downloading.

- Download the file, keep the attribution text with it, and credit the creator in the video description when the license asks for it.

- Filter by license type when you need commercial use, and filter by duration when you need a short sound effect.

## Limits on this VM

- The hosted search works from any browser and needs no install, but this VM has no browser to open it with, so search through the browser task instead.

- Always verify the license on each file, because openly licensed does not mean free of all conditions.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/WordPress/openverse with 984 stars and an MIT license.

- The hosted search was not opened here, and the monorepo was not cloned or run here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Openverse](https://openverse.org) for the hosted search of openly licensed media.

- [Openverse source](https://github.com/WordPress/openverse) for the monorepo and API docs.

## Alternatives for better results

- Use the `librosa` skill to check the beat of a track before you cut to it, and use the `ffmpeg` skill to trim and mix the audio into the final video.
