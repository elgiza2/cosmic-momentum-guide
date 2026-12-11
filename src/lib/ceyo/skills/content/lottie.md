# Lottie

## When to use it

- Use Lottie when you play a lightweight After Effects animation on the web, Android, iOS, or React Native without a video file.

- Use it for icons, loading states, empty states, and small looping animations in apps and pages.

- Use it when the animation must stay small, crisp at any size, and interactive through playback control.

## Install on this VM

- Install the web player with `npm install lottie-web` in a Node project.

- Lottie-web 5.13.0 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- Load an animation from a Lottie JSON file, a dotLottie file, or a URL, and keep the JSON file beside your code or on a CDN.

## Minimal example

```js
import lottie from "lottie-web"

const animation = lottie.loadAnimation({
  container: document.getElementById("lottie"),
  renderer: "svg",
  loop: true,
  autoplay: true,
  path: "animation.json"
})
animation.setSpeed(1.5)
animation.goToAndPlay(0)
```

- Put an empty div with id `lottie` in the page, point `path` at your JSON file, and check the network tab first when nothing plays.

## Limits on this VM

- Lottie-web is a small library and runs fine here, but previewing an animation needs a browser page, and no Chrome is installed on this VM.

- Keep animation JSON files small for social and app use, because large files defeat the point of Lottie.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/airbnb/lottie-web with 32834 stars and an Apache 2.0 license.

- `npm install lottie-web` ran clean in a scratch project and the installed version is 5.13.0.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Lottie web](https://github.com/airbnb/lottie-web) for the source and player docs.

- [LottieFiles](https://lottiefiles.com) for free animations and the dotLottie format.

## Alternatives for better results

- Use GSAP when the animation is built in code and not exported from After Effects, and use Remotion when the animation must become a video file.
