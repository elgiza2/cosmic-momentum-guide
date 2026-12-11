# Three Quarks

## When to use it

- Use Three Quarks when a Three.js scene needs sparks, smoke, fire, dust, or any particle effect.

- Use it for explosions, magic trails, rain, confetti, and ambient floating dust in a web 3D scene.

- Use it with React Three Fiber through the `quarks.r3f` binding when the scene is in React.

## Install on this VM

- Install it with `npm install three.quarks` in a Three.js project.

- Version 0.18.0 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- For React, install `npm install quarks.r3f three.quarks` instead.

## Minimal example

```js
import * as THREE from "three"
import { ParticleSystem, BatchedRenderer } from "three.quarks"

const renderer = new THREE.WebGLRenderer()
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100)
camera.position.z = 10

const system = new ParticleSystem({
  duration: 2,
  looping: true,
  startLife: 1,
  startSpeed: 2,
  startSize: 0.2,
  emissionOverTime: 50,
  shape: new THREE.SphereGeometry(0.1, 8, 8),
  material: new THREE.MeshBasicMaterial({ color: 0xffaa00 })
})
scene.add(system.emitter)
const batch = new BatchedRenderer()
batch.addSystem(system)
scene.add(batch)

function animate() {
  requestAnimationFrame(animate)
  system.update(0.016)
  batch.update(0.016)
  renderer.render(scene, camera)
}
animate()
```

- Open the page in a browser to see orange particles burst in a loop, and lower `emissionOverTime` first when the frame rate drops.

## Limits on this VM

- Particles render on the GPU in the browser, so this VM can build the effect but cannot preview it without a browser, and no Chrome is installed here.

- Keep particle counts modest for phones, because thousands of live particles cost frame rate fast.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/Alchemist0823/three.quarks with 1427 stars and an MIT license.

- `npm install three.quarks` ran clean in a scratch project and the installed version is 0.18.0.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Three Quarks](https://github.com/Alchemist0823/three.quarks) for the source, examples, and the visual editor.

## Alternatives for better results

- Use the `anatomy` skill when the effect must be drawn as part of a still illustration, and use plain Three.js points when you only need a few dozen simple dots.
