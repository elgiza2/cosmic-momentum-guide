# Sentry Error Tracking

## When to use it

- Use Sentry when a Ceyo user reports a crash or a broken screen, when you need to know how often an error happens, or when you check whether a release made errors better or worse.

- Use it when you triage a new issue, read a stack trace, watch a session replay, or set up an alert for a critical error.

- Use it after a Lovable publish, to confirm the new release did not introduce a new error spike.

## Install on this VM

- The Sentry SDK is a project dependency, not a VM tool. Install it in the repo with `npm install @sentry/react --save`.

- The Sentry CLI is NOT installed on this VM. `which sentry-cli` returned nothing on Dec 7 2026. The docs install it with `curl https://cli.sentry.dev/install -fsS | bash`, but do not install it here without a reason, because source map uploads need a Sentry auth token and a project decision.

- Node v24.22.1 and npm 10.9.4 are installed on this VM, so `npm install @sentry/react` works here if the repo needs it.

- Reading Sentry issues, releases, and alerts happens in the Sentry dashboard in the browser, with a Sentry account and project. This skill does not log in to Sentry by itself.

## Minimal example

- Add the SDK, create an init file in the project root, import it before every other import in the app entry point, and call `Sentry.init` with the project DSN.

```javascript
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "___PUBLIC_DSN___",
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration(),
  ],
  tracesSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});
```

- Import the init file first in the entry point, for example `import "./instrument";` before `import App from "./App";`.

- For React 19, wire `reactErrorHandler` into `createRoot` with `onUncaughtError`, `onCaughtError`, and `onRecoverableError`. For React 18 or below, wrap the app in `Sentry.ErrorBoundary` with a fallback UI.

- Never put a real DSN, auth token, or secret into a skill, a file, or chat. Use the placeholder above in examples and the real DSN only in the app config through the secure flow.

## Read issues and releases

- Open the Issues page in the Sentry dashboard, pick an error from the list, and read the full details, the stack trace, the affected users, and the first and last seen times.

- Open the Traces page to follow a slow or failing request across spans, and the Replays page to watch what the user saw before, during, and after the problem.

- Open the Logs page and filter by service, environment, or keyword, and the Application Metrics page to watch custom metrics over time.

- Check the release that introduced an issue before you blame the code. If the error started with a release, the release diff is the first place to look.

- Upload source maps for production builds, for example with `npx @sentry/wizard@latest -i sourcemaps`. Without source maps, stack traces point to minified code and are hard to use.

## Alerts and triage

- Triage by impact first: how many users, how often, and whether it blocks sign in, chat, or payment. A rare error on an old screen is not the same priority as a frequent error on sign in.

- Set an alert for a new issue type or a spike in a critical error, and name the person or channel that acts on it. An alert nobody reads is worse than no alert, because it hides the real signal.

- Log with `Sentry.logger.info`, `Sentry.logger.warn`, or `Sentry.logger.error`, and send metrics with `Sentry.metrics.count`, `Sentry.metrics.gauge`, or `Sentry.metrics.distribution`, so later searches can filter by the attributes you set.

- Test the setup with a test button that throws `new Error("Sentry Test Error")`, then confirm the error appears in the Sentry project. Errors thrown from the browser developer console are sandboxed and will not trigger Sentry, so test from the app itself.

## Limits on this VM

- This VM has no Sentry account session and no Sentry CLI, so it cannot read live Ceyo issues or upload source maps by itself.

- Sentry data is in the Sentry dashboard, not in the repo. Report the exact issue, release, and alert to check, and let the parent agent arrange the browser or connector step.

## Verified on this VM

- Sentry React docs opened Dec 7 2026 at https://docs.sentry.io/platforms/javascript/guides/react/, last updated Dec 3 2026 on that page. It covers `npm install @sentry/react`, `Sentry.init`, tracing, Session Replay, the Feedback widget, React 19 error hooks, `ErrorBoundary`, source maps, routing integrations including TanStack Router, logs, metrics, and the test error button.

- `which sentry-cli` returned nothing on this VM on Dec 7 2026. No Sentry project was opened and no live Ceyo issue was read here.

## Available connectors

- [Lovable](/opt/hatch/connectors/lovable/CONNECTOR.md) for reading and editing the Ceyo project where the Sentry SDK is wired in.

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for reading the repo elgiza2/cosmic-momentum-guide, including the Sentry init file and the release history.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Sentry for React](https://docs.sentry.io/platforms/javascript/guides/react/) for setup, `Sentry.init`, tracing, replay, logs, metrics, and testing.

- [Sentry](https://sentry.io/) for the dashboard, Issues, Traces, Replays, Logs, and Application Metrics. Sign in is needed.

## Alternatives for better results

- Keep tracing and replay sample rates low in production, and raise them only while you debug a specific problem, so you do not drown in data.

- Fix the top issue by affected users first, and recheck the same issue after the next release instead of assuming the fix worked.
