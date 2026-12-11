# Supabase Backend

## When to use it

- Use Supabase when you work on the Ceyo backend: the Postgres database, auth, storage, Realtime, or edge functions.

- Use it when you check usage, quotas, or rate limits, when a login or signup fails, or when a file upload fails.

- Use it when you add a database table or column, a storage bucket, or a server side function, and when you generate TypeScript types from the schema.

## Install on this VM

- The Supabase CLI is NOT installed on this VM. `which supabase` returned nothing on Dec 7 2026.

- Docker is NOT installed on this VM. `which docker` returned nothing on Dec 7 2026. The Supabase docs say local development needs the CLI plus a container runtime, so a local Supabase stack cannot start here without heavy setup.

- Do not install the CLI or Docker just to read the backend. Use the Supabase dashboard in the browser, or the Lovable connector database tools, for read only checks.

- When a machine with the CLI is available, the docs flow is install the CLI, run `supabase init` in the repo, then `supabase start` to run the local stack, with the local dashboard at http://localhost:54323.

## Minimal example

- Read the schema and the auth setup first. Check the tables, the row level security policies, and the auth providers before you change anything.

- For a new server side function, create it in the repo under the Supabase functions directory, deploy it from a machine with the CLI, and test it with a real call before you wire the app to it.

- For a storage change, check the bucket, its public or private setting, and its row level security policies. A private bucket needs a signed URL, and a public bucket must never hold private user files.

- For a database change, write it as a migration, not as a one off edit in the dashboard, so the change is repeatable and reviewable in GitHub.

## Auth, storage, and edge functions

- Auth covers email and password, passwordless, OAuth, and mobile logins. Check the configured providers and the redirect URLs when sign in breaks.

- Storage holds large files, integrated with Postgres row level security. Check the bucket policies before you blame the upload code.

- Edge functions are globally distributed server side functions. Check the function logs in the dashboard when a call returns an error, and check the function size and secrets limits before you deploy a large function.

- Realtime listens to database changes and syncs state across clients. Check the Realtime settings when live updates stop arriving.

## Usage and quotas

- Check usage in the Supabase dashboard under Reports and the project settings, not by guessing from the app. Quotas differ by plan, and the free plan pauses after a week of inactivity.

- Edge function limits verified from the official docs on Dec 7 2026 include 256 MB maximum memory, 2 seconds maximum CPU time per request, and 100 functions per project on the free plan. Check the current limits page before you quote a number, because plan limits change.

- When you hit a rate limit, read the exact error and the dashboard usage first. Do not retry in a tight loop, and do not raise a limit by changing code until you know which surface hit its limit.

## Limits on this VM

- This VM has 7.7 GB of RAM, 1.5 shared CPUs, no GPU, and no Docker, so it cannot run a local Supabase stack.

- Never put a Supabase service key, database password, or secret into a skill, a file, or chat. Use the dashboard or the secure connector flow for credentials.

- This skill is read only on this VM. Database writes, function deploys, and secret changes need the CLI or the dashboard on an authorized machine.

## Verified on this VM

- Supabase docs opened Dec 7 2026 at https://supabase.com/docs, which lists Database, Auth, Storage, Realtime, and Edge Functions.

- Supabase CLI docs opened Dec 7 2026 at https://supabase.com/docs/guides/cli, which says local development needs the CLI and a container runtime.

- Edge function limits read Dec 7 2026 at https://supabase.com/docs/guides/functions/limits.

- `which supabase` and `which docker` both returned nothing on this VM on Dec 7 2026. No local Supabase stack was started here.

## Available connectors

- [Lovable](/opt/hatch/connectors/lovable/CONNECTOR.md) for the Ceyo project database status, enabling the database, and querying it through the Lovable connector tools.

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for reading the repo elgiza2/cosmic-momentum-guide, including migrations and edge function code.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Supabase docs](https://supabase.com/docs) for Database, Auth, Storage, Realtime, and Edge Functions.

- [Supabase CLI and local development](https://supabase.com/docs/guides/cli) for installing the CLI and running the local stack.

- [Edge Functions limits](https://supabase.com/docs/guides/functions/limits) for memory, duration, CPU, function size, and per project limits.

## Alternatives for better results

- Use the Supabase dashboard for usage, logs, and quick read only checks, and use the CLI and migrations for changes that must be repeatable.

- Use the Lovable connector database tools when you only need to read Ceyo data, and keep direct database access for changes that need a migration.
