# WhisperX

## When to use it

- Use WhisperX when you transcribe speech and need word level timestamps for subtitles that land exactly on the spoken words.

- Use it for automatic subtitle timing in the image to video pipeline, and for speaker diarization when more than one person talks.

- Use it after the video audio is final, because re timing after an audio change wastes a full transcription run.

## Install on this VM

- Install it in a Python virtual environment, because the system Python blocks direct installs under PEP 668.

```bash
python3 -m venv ~/.venvs/whisperx
source ~/.venvs/whisperx/bin/activate
pip install whisperx
```

- WhisperX needs PyTorch, which is a multi gigabyte download, and it runs far faster on a GPU than on CPU.

- WhisperX was not installed here, so run the commands above and expect a long first install.

## Minimal example

```bash
whisperx audio.mp3 --model small --output_format srt --output_dir out/
```

- Run the command inside the virtual environment, then open `out/audio.srt` and check the first lines against the spoken audio.

- Use `--model tiny` for a fast test and a larger model for the final subtitles.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, and no GPU, so CPU transcription is slow and large models may run out of memory.

- Keep test clips under a minute and use the tiny or small model locally, and use a GPU machine for long videos.

- WhisperX needs ffmpeg to read audio, and ffmpeg 8.1.2 is already installed on this VM.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/m-bain/whisperX with 26558 stars and an MIT license.

- WhisperX was not installed on this VM, so no WhisperX command was verified here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [WhisperX](https://github.com/m-bain/whisperX) for the source, model options, and diarization setup.

## Alternatives for better results

- Use the `ffmpeg` skill to extract and trim the audio track first, and use the `remotion_skills` captions skill for styling the subtitles in the video.
