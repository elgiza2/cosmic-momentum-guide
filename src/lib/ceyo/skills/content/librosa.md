# Librosa

## When to use it

- Use Librosa when you analyze audio and music in Python, such as finding the tempo, the beats, the key, or the onsets in a track.

- Use it in the image to video pipeline to sync cuts and motion to the beat of the music.

- Use it to load audio, plot a waveform or spectrogram, and measure rhythm before you edit.

## Install on this VM

- Install it in a Python virtual environment, because the system Python blocks direct installs under PEP 668.

```bash
python3 -m venv ~/.venvs/librosa
source ~/.venvs/librosa/bin/activate
pip install librosa
```

- A dry run of the install was verified on this VM on Dec 7 2026 and resolves cleanly to librosa 1.0.1 with numpy, scipy, numba, and scikit-learn, but nothing was installed.

- The full install downloads over 100 MB of numeric packages, so allow time for it on first install.

## Minimal example

```python
import librosa

y, sr = librosa.load("track.mp3")
tempo, beats = librosa.beat.beat_track(y=y, sr=sr)
print("Tempo:", tempo)
print("Beat frames:", beats[:10])
```

- Run the script inside the virtual environment, then check that the tempo looks right for the track before you cut to it.

- Get beat times in seconds with `librosa.frames_to_time(beats, sr=sr)`.

## Limits on this VM

- Librosa runs on CPU only here, and beat tracking on a long track takes noticeable time on 1.5 shared CPUs, so analyze short clips first.

- Librosa needs ffmpeg or audioread to load MP3 files, and ffmpeg 8.1.2 is already installed on this VM.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/librosa/librosa with 9708 stars and an ISC license.

- `pip install --dry-run librosa` in a fresh venv resolved cleanly to librosa 1.0.1, but the package was not installed.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Librosa](https://github.com/librosa/librosa) for the source and docs links.

## Alternatives for better results

- Use the `openverse` skill to find the music first, and use the `ffmpeg` skill to trim the track to the clip length before analysis.
