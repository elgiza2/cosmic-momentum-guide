# Web UI/UX

## When to use it

- Use this skill when you design or revise a web screen: landing pages, dashboards, settings, chat, forms, data tables, pricing.
- Use it when a screen feels generic, confusing, or "like a template", or when Hamza says a design is not clean enough.
- Use it before writing a new component, to decide hierarchy and states first.

## Hierarchy first

- Every screen has one primary task. Spend size, color, contrast, and position on that task, and almost nothing on the rest. Stock layouts give every element equal weight, which is why they look like templates.
- One primary action per screen. Secondary actions are quiet links or ghost buttons, never a second loud button competing with the first.
- Real content from the first draft, never lorem ipsum or placeholder text. Placeholder copy hides hierarchy problems.
- Sans-first typography, one family for UI and one for display type at most. Vary weight and size for hierarchy, not the number of fonts.

## The four states

- Every data surface must handle all four states: Loading, Empty, Populated, Error. A screen that only designs the populated state is unfinished.
- Loading: skeleton or a short "One moment…" message, never a blank black screen. Ceyo's black boot screens lasting 10–15 seconds were a real defect — measure the time, do not just feel it.
- Empty: say what is missing and what to do next, with one action. Never show a bare empty tab (Ceyo's Group Chats empty state was a real bug).
- Error: say what failed in plain words and offer a retry. Never show a raw error or a broken frame.
- In-chat cards (approvals, tasks, progress): clean and minimal like a chat UI — whitespace, a clear title, short text, obvious approve/reject buttons, obvious status, no horizontal overflow on a phone. This is Hamza's explicit direction for Ceyo.

## Forms, tables, feedback

- Inline feedback on every form field: validate on blur, show the error next to the field, never only at submit time.
- High-density data tables: sticky headers, right-aligned numbers, row hover, and a visible scroll or stacked-card fallback on phones.
- Every toggle and switch shows its state in words (On/Off) as well as color. Color alone is not a state — this was a real Ceyo bug (AI Permissions toggles).
- Destructive or surprising actions ask for confirmation first (Ceyo's Haptics toggle flipping with no confirmation was a real bug).
- Dark mode through semantic color tokens, not hard-coded colors. Light and dark must both be checked.

## Language and direction

- Ceyo's site default language is English. Never auto-switch a user to another language from their browser locale.
- RTL layouts: use logical CSS properties (`margin-inline-start`, not `margin-left`) and `dir="auto"` on user content. Dates in RTL need `unicode-bidi: isolate` — garbled RTL dates were a real Ceyo bug.

## Anti-slop checks

- Vary the layout between pages: different hero structures, different section rhythms. Same-width centered columns on every page is the generic look.
- No purple-blue gradient on a white card as the default "designed" look. Use the product's own palette and one strong idea per page.
- Motion is purposeful and under 300ms for interactions; respect `prefers-reduced-motion`. See [Motion Design](~/workspace/custom-skills/motion_design_skill/SKILL.md).

## Sources and related skills

- Adapted from WebDev Pro Skills "ui-ux-pro" (application UX, four states, data tables, inline form feedback) and "design-taste-frontend" (anti-slop craft, design dials, sans-first typography).
- [Responsive Web Design](~/workspace/custom-skills/responsive_web_design/SKILL.md) for layouts that fit every width.
- [Web Accessibility](~/workspace/custom-skills/web_accessibility/SKILL.md) for contrast, focus, and keyboard rules.
- [Motion Design](~/workspace/custom-skills/motion_design_skill/SKILL.md) for timing and easing.
- [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md) for verifying the result on a phone.
- If nothing here fits, look on the web for a maintained reference and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom skill.
