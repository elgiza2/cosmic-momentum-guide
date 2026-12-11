# TanStack Start

## When to use it

- Use TanStack Start when you build or change the Ceyo app structure: routes, data loading, server functions, or server routes.

- Use it when a page needs data before it renders, when a URL needs a type safe param or search value, or when a client action needs a type safe server call.

- Use it when you add a new screen to Ceyo, such as a new bot, chat, pricing, or settings page, so the route, the loader, and the server boundary are set up the same way every time.

## Install on this VM

- TanStack Start is a project dependency, not a VM tool, so there is no install command on this VM. It is added to the repo through npm, and the repo decides the version.

- Node v24.22.1 and npm 10.9.4 are installed on this VM, so `npm run dev` and `npm run build` work here for a TanStack Start project.

- Start a new project with the TanStack CLI or the TanStack Builder, or clone an official example such as start-basic or start-supabase-basic. Do not start a Ceyo change from a fresh scaffold. Work in the existing repo.

- No TanStack Start project was scaffolded on this VM while writing this skill.

## File based routing

- Start is built on TanStack Router. Routes live in `src/routes`, and the route tree is generated into `src/routeTree.gen.ts` when you run the dev or start script. That generated file is a build artifact and can be ignored in git.

- Create a route by creating a file: `src/routes/index.tsx` for `/`, `src/routes/about.tsx` for `/about`, and `src/routes/posts/$postId.tsx` for `/posts/:postId`.

- Define a route with `createFileRoute`, for example `createFileRoute('/posts/$postId')`, and export it as `Route` with its component.

- The root route is `src/routes/__root.tsx`. It is always matched and always rendered, and it holds the document shell with `HeadContent`, `Outlet`, and `Scripts`. Put global layout and global logic there, not in a single page.

- Configure the router in `src/router.tsx` with a `getRouter` function that returns a new router instance each time, using `createRouter` with the generated `routeTree`.

## Server functions and data loading

- Use server functions for type safe calls from the app to the server. The server work is visible in the code that calls it, so keep the boundary explicit and do not hide server calls inside a client helper.

- Use server routes for outside callers, and composable middleware for authentication, context, logging, and policy.

- Load data in the route loader so the page has its data before it renders, and use pending states and boundaries for slow loads. A loader that fails must show an error state, not a blank screen.

- Start adds SSR, streaming, server functions, routes, and middleware around the same Router tree. Routes, params, search schemas, loaders, links, pending states, and boundaries stay TanStack Router, so learn Router first when a routing question is really a Router question.

- Start supports Vite and Rsbuild. Deployment config changes by host and runtime, but route authoring and server boundaries do not.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, and no GPU, so keep dev servers and builds modest and close them when you finish.

- This skill is read only on this VM. No Ceyo code was changed while writing it, and no TanStack Start app was scaffolded here.

- The TanStack Start server functions doc page at the guessed URL https://tanstack.com/start/latest/docs/framework/react/server-functions returned 404 on Dec 7 2026, so no detail is claimed from that page. Server function guidance here comes only from the verified TanStack Start landing page, which names server functions, server routes, and middleware.

## Verified on this VM

- TanStack Start landing page opened Dec 7 2026 at https://tanstack.com/start/latest. It describes Start as a full stack framework for React and Solid, with type safe routing, SSR, streaming, and server functions, powered by TanStack Router, supporting Vite and Rsbuild.

- Routing docs opened Dec 7 2026 at https://tanstack.com/start/latest/docs/framework/react/routing, covering `src/router.tsx`, file based routing in `src/routes`, the root route, route tree generation, nested routing, and `createFileRoute`.

- Quick start opened Dec 7 2026 at https://tanstack.com/start/latest/docs/framework/react/quick-start, covering the TanStack Builder, the CLI, and the official examples including start-basic and start-supabase-basic.

## Available connectors

- [Lovable](/opt/hatch/connectors/lovable/CONNECTOR.md) for reading and editing the Ceyo project where TanStack Start code lives.

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for reading the repo elgiza2/cosmic-momentum-guide, including the routes directory and the router setup.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [TanStack Start](https://tanstack.com/start/latest) for the framework overview, server functions, server routes, and middleware.

- [TanStack Start routing](https://tanstack.com/start/latest/docs/framework/react/routing) for file based routing, the root route, and route tree generation.

- [TanStack Start quick start](https://tanstack.com/start/latest/docs/framework/react/quick-start) for the Builder, the CLI, and the official examples.

## Alternatives for better results

- Keep each route small, with its loader next to its component, so a broken page is easy to find and fix.

- Use a server function for app calls and a server route for outside callers, instead of mixing the two, so auth and logging apply in the right place.
