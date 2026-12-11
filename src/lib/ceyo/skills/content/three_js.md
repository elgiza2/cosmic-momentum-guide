# Three.js

## When to use it

- Use Three.js when you build an interactive 3D scene, product viewer, or camera move in a web page.

- Use it for 3D space, lighting, materials, camera paths, and real time rendering in the browser.

- Pair it with React Three Fiber when the scene lives in a React app, and with the `three_quarks` skill when you need particles.

## Install on this VM

- Install it with `npm install three` in a Node project.

- Three.js 0.187.0 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- Import it as an ES module in the browser or in a bundler, and avoid the old global script build for new work.

## Minimal example

```js
import * as THREE from "three"

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000)
const renderer = new THREE.WebGLRenderer()
renderer.setSize(640, 640)
document.body.appendChild(renderer.domElement)

const mesh = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshBasicMaterial({ color: 0x00ff00 })
)
scene.add(mesh)
camera.position.z = 5

function animate() {
  requestAnimationFrame(animate)
  mesh.rotation.x += 0.01
  mesh.rotation.y += 0.01
  renderer.render(scene, camera)
}
animate()
```

- Open the page in a browser to see the green cube spin, and check the console for WebGL errors first when nothing appears.

## Limits on this VM

- Three.js runs in the browser, not on the server, so this VM can build a scene but cannot preview WebGL output without a browser, and no Chrome is installed here.

- Keep scenes light for social clips, because the final audience watches on phones with far less power than a desktop.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/mrdoob/three.js with 120529 stars and an MIT license.

- `npm install three` ran clean in a scratch project and the installed version is 0.187.0.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Three.js](https://github.com/mrdoob/three.js) for the source, examples, and docs links.

## Alternatives for better results

- Use Blender when you need an offline rendered film, and use Remotion when the 3D scene must become a video file.
