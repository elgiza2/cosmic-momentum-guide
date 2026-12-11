# Web Release Audit

## When to use it

- Use this skill before any publish, deploy, or Play Store submission. It is the last gate, not an optional extra.
- Use it after a fix round, to verify the fixes before they go live.
- Use it when the user asks "is it ready to ship?"

## The 8-point gate

Check each point and record pass or fail. Do not publish with a known failing point unless the user explicitly accepts that defect in writing.

### 1. Functionality
- Every link, button, and form on the changed pages works. Sign in, sign up, and the main flows complete end to end.
- No dead buttons (a button that does nothing is a fail — Ceyo's Time Zone button was one).
- No console errors on the changed pages.

### 2. UI craft
- Hierarchy is clear, spacing is consistent, no truncated text or cut-off tabs at 360px, 768px, and 1440px.
- Dark and light themes both checked. RTL checked where locales exist.
- See [Web UI/UX](~/workspace/custom-skills/web_ui_ux/SKILL.md) and [Responsive Web Design](~/workspace/custom-skills/responsive_web_design/SKILL.md).

### 3. Motion
- Animations are purposeful, under 300ms for interactions, hardware-accelerated (transform/opacity only), and respect `prefers-reduced-motion`.
- See [Motion Design](~/workspace/custom-skills/motion_design_skill/SKILL.md).

### 4. Testing
- Unit and integration tests pass (`npm test` green, except documented pre-existing environment failures).
- The changed flows were verified in the Lovable preview, and on a real phone for phone-facing changes. A preview pass alone is not a phone pass.
- See [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md).

### 5. SEO
- Unique titles and descriptions, canonical and hreflang correct, og:image present and fetchable, JSON-LD valid, robots.txt and sitemap in sync with the live domain.
- See [Web SEO](~/workspace/custom-skills/web_seo/SKILL.md).

### 6. Performance
- Core Web Vitals within budget: LCP < 2.5s, INP < 200ms, CLS < 0.1. No new render-blocking asset, no un-sized image.
- See [Web Performance](~/workspace/custom-skills/web_performance/SKILL.md).

### 7. Accessibility
- Keyboard-only pass completes the main flows. Focus visible everywhere. Contrast 4.5:1. No new axe-core critical or serious issues.
- See [Web Accessibility](~/workspace/custom-skills/web_accessibility/SKILL.md).

### 8. Security
- No secrets, keys, or passwords in code, logs, or client output. No raw internal errors shown to users.
- Auth and payment flows unchanged unless the release is about them — and then re-tested end to end.

## Report the result

- One line per point: pass or fail, with the evidence (numbers, screenshots, or steps).
- List every failing point with its fix or the user's written acceptance.
- Note what is still not live and why (for Ceyo: Lovable credits block the deploy, so merged PRs are not live until publish succeeds — never claim a fix is live before a production check passes).

## Sources and related skills

- Adapted from WebDev Pro Skills "final-web-audit" (pre-production 8-point release gate: functionality, UI craft, motion, testing, SEO, performance, accessibility, security).
- [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md) for the phone verification walk.
- [Lovable Workflow](~/workspace/custom-skills/lovable_workflow/SKILL.md) for how Ceyo publishes.
- [Play Store Release](~/workspace/custom-skills/play_store_release/SKILL.md) for the Android release gate.
- If nothing here fits, look on the web for a maintained reference and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom skill.
