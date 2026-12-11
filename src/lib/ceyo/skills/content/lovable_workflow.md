# Lovable Workflow

## When to use it

- Use this skill when you build, change, fix, or publish the Ceyo Lovable project, or when you check whether a Lovable fix actually worked.

- Use it when you ask Lovable to change the app, when you sync code to GitHub, or when you decide whether a preview is safe to publish.

- Ceyo is Lovable project "Cosmic Momentum Guide", id 414bb3aa-9640-458d-bbb7-adad97dc23b9, preview https://id-preview--414bb3aa-9640-458d-bbb7-adad97dc23b9.lovable.app, repo elgiza2/cosmic-momentum-guide.

## Work in the project

- Find the project first with the Lovable connector, using `list_workspaces`, `list_projects`, or `get_project`, and keep the project and message IDs for later checks.

- Read the code before you ask for a change, with `list_files`, `read_file`, `get_diff`, and `list_edits`. Asking blind produces a fix for the wrong file.

- Ask Lovable for one change at a time with `send_message`. Name the screen, the exact behavior, and the expected result. Paste the error text and the steps to reproduce it when the task is a fix.

- Read the result with `get_message` or `list_messages`, and check the final state before you report that a change is done. A Lovable reply is not proof the app works.

## Preview, then publish

- Verify every fix in preview before you publish it. Open the preview, sign in, and walk the changed screen. Use the mobile_app_qa skill for phone checks.

- Publish only after the preview pass is clean, with `deploy_project`. A publish makes the change live, so a broken preview must never be published to fix it faster.

- If a publish fails or times out, check the project and deployment state before you try again, because the first attempt may have completed.

- Keep the published URL and the preview URL apart in every report. Say which one you tested, because a fix visible in preview is not yet visible to users.

## GitHub sync

- Lovable projects sync code to GitHub, GitLab, or Bitbucket. Ceyo syncs to repo elgiza2/cosmic-momentum-guide.

- Use GitHub sync when you need code review, a repeatable change, or a second pair of eyes on a Lovable edit. Read the synced code through the GitHub connector before you approve a change.

- Never edit the repo directly for a change Lovable owns, and never ask Lovable to redo a change that is already in GitHub, without first checking which side is newer. Pick one source of truth per change and say which one it is.

- File uploads are not available through the Lovable connector. Uploads happen on the Lovable website.

## Prompting Lovable for fixes

- Give Lovable the symptom, the screen, the steps, and the expected behavior, in that order. Vague prompts get vague fixes.

- When Lovable fixes the wrong thing, say what it changed, what still fails, and what the correct behavior is, and ask for the smaller fix. Do not ask it to rewrite the whole screen.

- When a project shows an error, ask Lovable in the project chat first. Lovable investigates the problem and can fix it, per the Lovable docs.

- If Lovable changes the database, check the database status with `get_database_status` and query it with `query_database` before you trust the change.

## Limits on this VM

- This VM has no Lovable session of its own. Lovable work goes through the Lovable connector, which needs the user connection and approval for each write, create, edit, or publish.

- The connector has no domain operation, so connecting a custom domain happens on the Lovable website.

- Do not modify the Ceyo repo or any app code as part of writing this skill. This skill describes the workflow, it does not change the app.

## Verified on this VM

- Lovable home opened Dec 7 2026 at https://lovable.dev/, and Lovable docs opened Dec 7 2026 at https://docs.lovable.dev/.

- The docs confirm a project holds its project chat, preview, code, and version history, code can be synced to GitHub, GitLab, or Bitbucket with Git sync, and the workflow is describe, review and iterate, publish, then sync to Git when you want the code in your own pipeline.

- The Lovable connector doc was read at /opt/hatch/connectors/lovable/CONNECTOR.md and the GitHub connector doc at /opt/hatch/connectors/github/CONNECTOR.md on Dec 7 2026.

- No Lovable project was opened, edited, or published on this VM while writing this skill.

## Available connectors

- [Lovable](/opt/hatch/connectors/lovable/CONNECTOR.md) for reading, creating, editing, and deploying the Ceyo project, and for its database tools.

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for reading the repo elgiza2/cosmic-momentum-guide and reviewing synced code.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Lovable](https://lovable.dev/) for opening the Ceyo project editor, preview, and publish.

- [Lovable docs](https://docs.lovable.dev/) for projects, workspaces, Git sync, publishing, and debugging.

## Alternatives for better results

- Ask for a small, testable change and verify it in preview, instead of asking for a large rewrite and discovering the breakage after publish.

- Use the mobile_app_qa skill after every Lovable fix, so a desktop fix that breaks the phone layout is caught before publish.
