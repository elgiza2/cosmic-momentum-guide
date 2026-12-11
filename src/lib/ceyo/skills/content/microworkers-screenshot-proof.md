# Microworkers Screenshot Proof

## Capture a screenshot on this VM

- Use the Playwright cached headless shell at `$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell` for every local screenshot.

- Run `scripts/screenshot.sh <url-or-file> <output.png> [width] [height]` from the skill folder and let it check the output file for you.

- Save every proof screenshot under `~/workspace/microworkers-proof/` with a name that carries the job id, such as `mw-7536521f8cee-proof.png`.

- Treat a screenshot as good only when `muse.read` shows the page text, the proof code and the account name clearly and the image is 1280 pixels wide or wider.

- Remember the local Chromium cannot reach the internet. A live page fails with a tunnel error without a proxy and with an unsupported proxy error when you pass the authenticated proxy, so local screenshots cover local files and data URLs only.

- Capture a logged in Microworkers page inside `browser.browse` instead. The cloud browser holds the login session and its own screenshot, and this VM has no session cookies to reuse.

## Record the screen on this VM

- Run `scripts/record.sh <seconds> <output.mp4> [page]` from the skill folder to record the virtual display.

- Let the script start Xvfb on display 99, open the page in full Chromium in kiosk mode, record with ffmpeg x11grab at 15 frames per second, then stop both processes by PID.

- Never stop the recording with a pattern kill that can match your own shell command. Kill by PID only.

- Check the result with `ffprobe` and confirm the duration matches what you asked for, then pull one frame with ffmpeg and open it with `muse.read` to confirm the page is visible.

- Save every recording under `~/workspace/microworkers-proof/` with a name that carries the job id, such as `mw-7536521f8cee-proof.mp4`.

## Respect a ban and do not trigger one

- Check the account status before you start any Microworkers work and stop at once when the site shows a ban.

- Never work the account while a ban is active and never try to bypass a ban with another email or account.

- Never auto-refresh a Microworkers page and never run rapid repeated loads. The Dec 9 2026 ban on this account names Auto-refresh and Bot as the reason and unblocks on Dec 9 2026 at 21:05:56 EET.

- Work tasks one at a time at a human pace and close tabs you are not using.

## Verify the proof before you upload it

- Open the image or the extracted frame with `muse.read` and read the proof code yourself before you submit anything.

- Check the screenshot shows the exact page the task asked for, the proof code or username is legible, and nothing is cut off at the edges.

- Check the file is a PNG for screenshots or an MP4 for recordings and keep it under the upload size the task states.

- Never invent a proof code and never reuse a screenshot from another task. A screenshot that does not match the task gets the submission rejected.

## Upload the proof on Microworkers

- Finish the task inside `browser.browse` first, then take the screenshot in that same browser session so the proof matches the completed work.

- Use the file upload field on the Microworkers submit form, attach the PNG or MP4 you verified, add any text proof the task asks for, and submit.

- Record the job id, the pay, the file name you uploaded and the status the site shows after you submit.

- Retry a rejected upload once after you check the file size and format. Record the task as blocked when the second try fails and move to the next task.

## Available connectors

- [Microtask Income Precheck](~/workspace/custom-skills/microtask_income_precheck/SKILL.md) for screening a task by proof type, payout route and verification traps before you start it.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Microworkers](https://www.microworkers.com/jobs.php) for the jobs list and the submit form. Carry the account email `mrelgizas@gmail.com`, the Microworkers ID 41418532 and the job id into the browser task and verify the balance and the submitted count there.

## Alternatives for better results

- Prefer text proof tasks first and take screenshot proof tasks only when the proof is visible on screen and verifiable.

- Use a screen recording only when the task explicitly asks for video proof, since recordings take longer to make and upload than a screenshot.
