# Web SEO

## When to use it

- Use this skill when you create or revise a web page, add a locale, or change pricing, copy, or site structure.
- Use it when a page is not appearing in search, when a listing shows the wrong title or image, or before a release that touches meta tags, robots, or the sitemap.
- Use it for the Ceyo marketing site (landing, pricing, compare, country, legal pages) and for any new public page.

## Every public page

- Unique `<title>` and unique meta description per page. No two public pages share a title or description — duplicate titles were a real Ceyo defect across compare pages before PR #4.
- One canonical URL per page, self-referencing, using the production domain (ceyo.si, never ceyo.app).
- `hreflang` for every locale the page exists in. Ceyo serves 10 locales (/en /ar /es /fr /de /pt /ru /tr /hi /zh); a page missing its hreflang set is an incomplete page.
- Open Graph image 1200×630 (`og:image`) plus `twitter:card` with the same image. The image must exist at the URL and be fetchable — a missing og:image shows a blank card in search and social.
- Never publish a page with placeholder, trial, or outdated pricing copy. Ceyo's live homepage still showed the cancelled 3-day trial after PR #8 merged, because the deploy was stuck — copy and deploy status are both part of SEO.

## Structured data

- JSON-LD on the pages that need it: `FAQPage` for FAQ sections, `BreadcrumbList` for navigation, `Product`/`Offer` or `AggregateOffer` for pricing (Ceyo: Plus $20, Pro $60, Ultra $120).
- Structured data must match the visible page. FAQ answers in JSON-LD that differ from the visible answers are a defect.
- Validate with Google's Rich Results Test before shipping a new schema.

## Robots, sitemap, indexing

- `robots.txt` allows public pages, disallows private surfaces (auth, settings, app internals), and points at the production sitemap (`Sitemap: https://ceyo.si/sitemap.xml`). The sitemap URL must match the live domain — Ceyo's robots.txt pointing at ceyo.app was a real defect.
- `sitemap.xml` lists every public URL and stays in sync with the site: home, pricing, 30 compare pages, 10 locales, 195 country pages, legal. Ceyo's sitemap has 256 URLs. A new public page that is not in the sitemap is effectively hidden.
- One production domain only. A second domain serving the same content (ceyo.app serving Ceyo's homepage with no redirect) is duplicate content — fix with a 301 to the canonical domain, never by ignoring it.
- Thin pages: a country or compare page with only a few generic sentences risks being treated as thin content. Every indexed page needs genuine, specific copy (Ceyo's thinnest country pages were audited at ~1,500+ characters of real local copy, and the decision was to keep them indexed).
- Verify in Search Console after a change: indexed count, top queries, and the Generative AI report (clicks and impressions for AI Overviews / AI Mode). Judge a core update only after the rollout completes plus one week.

## AI search readiness

- Allow AI crawlers that matter (GPTBot, ClaudeBot, PerplexityBot) in robots.txt.
- Keep an `llms.txt` that describes the product in plain text for AI search.
- Brand queries and misspellings matter early: Ceyo's first Search Console queries were brand terms and typos (ceyo, ciyos, ceyo ai). Own the brand terms first, then earn non-brand traffic.

## Ceyo copy rules (do not break)

- Free tier wording only: free 50,000 tokens/day, no card, 1 bot; Plus $20/250k, Pro $60/500k, Ultra $120/1M per day. NEVER mention the cancelled 3-day trial in any new copy.
- Founder: Hamza Hassan, solo founder, Cairo, Egypt. Company: Megsy LLC. Contact: hello@ceyo.si.

## Sources and related skills

- Adapted from WebDev Pro Skills "seo-mastery" (technical SEO, canonical integrity, robots.txt, XML sitemaps, JSON-LD Schema.org graphs, Core Web Vitals, AI search readiness) and the Mercury skills collection "SEO Strategy" (technical SEO, content optimization, analytics).
- [Web Performance](~/workspace/custom-skills/web_performance/SKILL.md) for Core Web Vitals budgets.
- [Responsive Web Design](~/workspace/custom-skills/responsive_web_design/SKILL.md) for mobile rendering, which search engines use.
- [Supabase Backend](~/workspace/custom-skills/supabase_backend/SKILL.md) for the data behind gated pages (never index private data).
- If nothing here fits, look on the web for a maintained reference and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom skill.
