# Mobile App QA

## When to use it

- Use this skill when you test the Ceyo Lovable web app as a phone app, before a publish or a Play Store submission.

- Use it after any Lovable fix, to verify the fix in preview before it is published, and after any change to navigation, pricing, chat, or the bottom nav.

- Use it when a bug report says something looks wrong on mobile but fine on desktop. Most of the known Ceyo bugs only show at phone width.

## The Lovable preview toggle

- In the Lovable editor, the preview device toggle is the monitor icon next to refresh. It cycles Desktop, then Tablet, then Mobile.

- Click it TWICE to reach Mobile. One click only reaches Tablet, so a single click does not test the phone layout.

- Every navigation through a link with a `?preview-path=` parameter resets the preview to Desktop. Re-click the toggle twice after every such navigation, or you will be testing the desktop layout by mistake.

- Do not claim other Lovable preview behaviors you have not verified. Only the toggle behavior in this section is verified for Ceyo.

## Sign in and walk the app

- Sign in to the Ceyo app inside the phone frame with the trial account, not outside it. Stay in Mobile preview for the whole walk.

- Walk every main screen in order: home, bots, chats, pricing, settings, and the bottom nav. Tap each bottom nav item and confirm it lands on the right screen.

- Tap the Wallet button and confirm it opens and shows the expected content.

- Use search, and check the search tabs for truncation and the results for relevance.

- Open the Group Chats tab and confirm it is not empty when groups exist, and that its layout fits the phone width.

## Known bugs to recheck

- Page attachment preview: an attached Page shows as an SVG preview bug instead of a proper preview. Recheck it on every pass.

- Slow loads: a black "One moment..." screen lasting about 8 seconds, and plan prices showing ".../mo" for about 10 seconds. Time each one and note the exact seconds, because a fix must shorten the measured time, not just feel faster.

- Truncated search tabs: tab labels cut off at phone width. Check every tab label is fully readable.

- Truncated tables: any table wider than the phone screen. Check it scrolls or wraps instead of cutting off content.

- Record each bug with the screen, the Mobile preview step that produced it, and a screenshot or exact text. A bug without steps is not a verified bug.

## Test on a real phone

- When a real phone is available, open the Ceyo preview or published URL in the phone browser and repeat the same walk: sign in, home, bots, chats, pricing, settings, bottom nav, Wallet, search, and Group Chats.

- On a real phone, also check touch targets, the on screen keyboard covering the chat input, scrolling, and load times on a mobile connection. The Lovable preview cannot prove any of those.

- If the phone and the preview disagree, trust the phone. Note the disagreement and retest the fix on the phone, not only in preview.

## Report the result

- Report pass or fail per screen, not one overall verdict. List each failing screen, the exact defect, and the steps to reproduce it.

- Separate phone layout bugs, slow loads, and missing features. A slow load is not the same fix as a truncated tab.

- Do not publish or submit a build with a known failing screen unless the user explicitly accepts that defect in writing.

## Limits on this VM

- This VM has no Android SDK, no emulator, and no paired phone, so phone testing here is limited to the Lovable preview in the browser.

- Real phone testing needs a phone and the parent agent to arrange the browser session. This skill describes the method and the checklist, it does not run the phone test itself.

## Verified on this VM

- The preview toggle behavior, the `?preview-path=` reset, the sign in flow, and every bug in the checklist above are taken from Ceyo testing done on Dec 7 2026, as given in the task context for this skill.

- Those facts were not re-verified against a live Lovable session on this VM. No other Lovable preview behavior is claimed here.

- Ceyo preview URL used in that testing: https://id-preview--414bb3aa-9640-458d-bbb7-adad97dc23b9.lovable.app

## Available connectors

- [Lovable](/opt/hatch/connectors/lovable/CONNECTOR.md) for reading the Ceyo project and its preview, and for asking Lovable to fix a bug found in QA.

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for reading the repo elgiza2/cosmic-momentum-guide when a bug needs a code level check.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Lovable docs](https://docs.lovable.dev/) for how projects, preview, and publishing work.

- [Lovable](https://lovable.dev/) for opening the Ceyo project editor and its preview.

## Alternatives for better results

- Test the fix in preview first, then on a real phone, and only then publish. A preview pass alone is not a phone pass.

- Keep a short written checklist per release, with the same screens in the same order, so a regression is caught by the checklist instead of by a user.
