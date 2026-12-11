# FFmpeg

## When to use it

- Use FFmpeg when you convert, trim, resize, or export video and audio, and when you join clips, add audio, or burn subtitles into a video.

- Use it as the last step of the image to video pipeline to produce the final MP4 for social media.

- Use it to extract audio for WhisperX, to cut a track for Librosa, and to check the format of any media file.

## Install on this VM

- FFmpeg is already installed on this VM, so install nothing.

- Version 8.1.2 was verified with `ffmpeg -version` on Dec 7 2026.

- Check the version again any time with `ffmpeg -version` and check the available encoders with `ffmpeg -encoders`.

## Minimal example

```bash
ffmpeg -i in.mp4 -ss 00:00:02 -t 10 -c:v libx264 -pix_fmt yuv420p -c:a aac out.mp4
```

- The command trims 10 seconds starting at 2 seconds, encodes video as H.264, and keeps audio as AAC for wide playback.

- Check the result with `ffprobe out.mp4` and play the first seconds before you publish.

## Common conversions

- Convert to a social ready MP4 with `ffmpeg -i in.mov -c:v libx264 -pix_fmt yuv420p -c:a aac out.mp4`.

- Extract audio with `ffmpeg -i in.mp4 -vn -c:a libmp3lame out.mp3`.

- Burn subtitles with `ffmpeg -i in.mp4 -vf subtitles=subs.srt -c:a copy out.mp4`.

- Make a GIF preview with `ffmpeg -i in.mp4 -vf fps=10,scale=480:-1 -t 3 out.gif`.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, and no GPU, so encode at modest resolution and use the `veryfast` preset for tests.

- Encoding long videos is slow here, so keep local encodes short and use a stronger machine for final high resolution exports.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/FFmpeg/FFmpeg, the official mirror, with 69043 stars.

- `ffmpeg -version` printed 8.1.2 on this VM on Dec 7 2026.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [FFmpeg](https://github.com/FFmpeg/FFmpeg) for the source mirror.

- [FFmpeg docs](https://ffmpeg.org/documentation.html) for filters, encoders, and format options.

## Alternatives for better results

- Use Remotion to render the video and FFmpeg only for the final conversion, and use WhisperX to generate the subtitle file before burning it in.
