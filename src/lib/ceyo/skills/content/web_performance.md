# Web Performance

## When to use it

- Use this skill when a page loads slowly, when Core Web Vitals regress, or before a release that adds images, fonts, or JavaScript.
- Use it when a user reports a black screen, a long spinner, or prices/content that take seconds to appear.
- Use it when optimizing a bundle, a route, or a media-heavy page.

## Budgets (Core Web Vitals)

- Largest Contentful Paint (LCP) under 2.5 seconds.
- Interaction to Next Paint (INP) under 200 milliseconds.
- Cumulative Layout Shift (CLS) under 0.1.
- Set these as budgets in the build or CI where possible. A regression that crosses a budget is a failing change, not a minor note.

## Measure first

- Measure with Lighthouse (lab) and, when available, real-user data (field). Never optimize from a feeling.
- Record the numbers before and after a fix: LCP, INP, CLS, total JS, and time to interactive. A fix must shorten the measured time.
- Ceyo's known slow spots (Dec 7, 2026): black boot screens of 10–15 seconds on first load, settings, and auth; plan prices showing ".../mo" for about 10 seconds; bot chats opening in 20–60 seconds before PR #4 fixed the root cause (now ~2–3 seconds). Time each one and note the exact seconds.

## Images and media

- Every image has `width` and `height` attributes so the layout never shifts while it loads (zero-CLS assets).
- Lazy-load below-the-fold images (`loading="lazy"`); never lazy-load the hero image.
- Serve modern formats (WebP/AVIF) at the displayed size, never a 2000px image in a 400px slot.
- Video: no autoplay with sound, poster frame set, and a solid background color behind the player in case it never loads (see [Responsive Web Design](~/workspace/custom-skills/responsive_web_design/SKILL.md)).

## JavaScript and rendering

- Split bundles by route; a page loads only the code it needs. Check the built bundle size after every dependency addition.
- Avoid blocking renders: no synchronous third-party script in `<head>` unless it is essential.
- Keep the main thread free: break long tasks, defer non-critical work, and avoid re-rendering whole lists on every keystroke (memoize, virtualize long lists).
- Fonts: `font-display: swap`, self-host where possible, subset to the languages actually used (Ceyo serves 10 locales — do not ship all 10 font subsets on every page).

## Caching and network

- Static assets (JS, CSS, images, fonts) get long cache headers with content hashes in the file name.
- HTML is not cached long — a deploy must reach users immediately.
- Compress text responses (Brotli or gzip). Prefetch only the next likely route, never the whole site.

## Sources and related skills

- Adapted from WebDev Pro Skills "frontend-performance" (Core Web Vitals LCP < 2.5s, INP < 200ms, CLS < 0.1, bundle splitting, React re-render optimization, zero-CLS assets) and the Mercury skills collection "Web Performance" (Core Web Vitals, lazy loading, code splitting, caching, image optimization, performance budgets).
- [Responsive Web Design](~/workspace/custom-skills/responsive_web_design/SKILL.md) for layout stability and fallbacks.
- [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md) for timing loads on a phone.
- [Lovable Workflow](~/workspace/custom-skills/lovable_workflow/SKILL.md) for how Ceyo previews and publishes.
- If nothing here fits, look on the web for a maintained reference and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom skill.
