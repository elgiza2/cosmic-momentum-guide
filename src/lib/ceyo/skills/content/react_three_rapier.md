# React Three Rapier

## When to use it

- Use React Three Rapier when objects in a Three.js scene must collide, fall, stack, or roll with real physics.

- Use it for product drops, bouncing balls, dominoes, ragdolls, and any scene where gravity and contact matter.

- Use it inside React Three Fiber, because it is a React binding for the Rapier physics engine and not a standalone renderer.

## Install on this VM

- Install it with `npm install @react-three/rapier` in a React Three Fiber project.

- Version 2.2.0 installed and version checked on this VM on Dec 7 2026 with Node 24.22.1 and npm 10.9.4.

- Install React Three Fiber too with `npm install @react-three/fiber three` when the project does not have it yet.

## Minimal example

```jsx
import { Canvas } from "@react-three/fiber"
import { Physics, RigidBody } from "@react-three/rapier"

export function Scene() {
  return (
    <Canvas>
      <Physics>
        <RigidBody>
          <mesh position={[0, 3, 0]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="orange" />
          </mesh>
        </RigidBody>
        <RigidBody type="fixed">
          <mesh position={[0, -1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[10, 10]} />
            <meshStandardMaterial color="gray" />
          </mesh>
        </RigidBody>
      </Physics>
    </Canvas>
  )
}
```

- Open the page in a browser to watch the box fall and land on the floor, and check the console first when the scene stays empty.

## Limits on this VM

- Physics runs in the browser, so this VM can build the scene but cannot preview it without a browser, and no Chrome is installed here.

- Keep collider counts low on this VM, because each extra body costs CPU in the physics step.

## Verified on this VM

- Repo verified Dec 7 2026 at https://github.com/pmndrs/react-three-rapier with 2107 stars and an MIT license.

- The repo README lives at `packages/react-three-rapier/readme.md` in the monorepo, and the npm package `@react-three/rapier` version 2.2.0 was installed and checked here.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [React Three Rapier](https://github.com/pmndrs/react-three-rapier) for the source and docs links.

## Alternatives for better results

- Use plain Three.js animation when the motion is scripted and needs no collision, and use GSAP when you want exact control over timing instead of simulated physics.
