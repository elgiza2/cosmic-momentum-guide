# React Postprocessing

## When to use it

- Use React Postprocessing when a Three.js scene needs a film look, such as bloom, depth of field, vignette, noise, or color grading.

- Use it for glow around bright objects, soft focus, and cinematic finishing passes on a React Three Fiber scene.

- Use it after the scene renders correctly without effects, because effects hide lighting and material mistakes.

## Install on this VM

- Install it with `npm install @react-three/postprocessing` in a React Three Fiber project.

- Version 3.2.2 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- Install React Three Fiber too with `npm install @react-three/fiber three` when the project does not have it yet.

## Minimal example

```jsx
import { Canvas } from "@react-three/fiber"
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing"

export function Scene() {
  return (
    <Canvas>
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="hotpink" emissive="hotpink" emissiveIntensity={2} />
      </mesh>
      <EffectComposer>
        <Bloom intensity={1.2} />
        <Vignette darkness={0.7} />
      </EffectComposer>
    </Canvas>
  )
}
```

- Open the page in a browser to see the pink box glow with darkened edges, and remove effects one by one when the frame rate drops.

## Limits on this VM

- Effects run on the GPU in the browser, so this VM can build the scene but cannot preview it without a browser, and no Chrome is installed here.

- Keep the effect chain short on phones, because bloom and depth of field are the most expensive passes.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/pmndrs/react-postprocessing with 1920 stars and an MIT license.

- `npm install @react-three/postprocessing` ran clean in a scratch project and the installed version is 3.2.2.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [React Postprocessing](https://github.com/pmndrs/react-postprocessing) for the source and the effect list.

## Alternatives for better results

- Use plain Three.js materials and lighting first, and add postprocessing only for the final polish pass.
