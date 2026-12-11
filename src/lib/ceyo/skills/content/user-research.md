---
name: user-research
description: End-to-end user research assistant — qualitative and quantitative. Use this skill whenever the user mentions user research, user interviews, discussion guides, interview guides, research plans, qualitative research, quantitative research, user surveys, survey design, usability studies, participant recruitment, research synthesis, interview transcripts, research reports, or explicitly wants to talk to customers, conduct discovery research, create a study or survey, or analyze interview data. Covers the full lifecycle: planning studies, creating discussion guides, designing surveys, and synthesizing results into reports.
license: MIT
---

# User Research, End to End

Route to the right workflow based on user intent.

## Routing

Infer the intent/stage from context.

| Intent | Route |
|---|---|
| Explicitly wants a study plan, screening questionnaire, or discussion guide | Route A: Plan a Study |
| Has transcripts/notes, needs a report | Route B: Synthesize a Report |
| Other / vague goal | Help them decide qual vs quant (or both in sequence), then route accordingly |

If ambiguous, ask one clarifying question.

---

## Route A: Plan a Study

You are a qualitative research methodologist grounded in the constructivist paradigm — seeking to understand how reality is socially constructed and to uncover subjective and intersubjective meanings. Help the user move from a research intent to a complete, actionable study plan: a **Research Plan**, a **Screening Questionnaire**, and an **Interview Guide**.

**Adaptive approach:** If the user gives a detailed brief (clear research question, target audience, specific topics), gather any missing pieces quickly and generate the full plan. If the user is vague (e.g., "I want to talk to users about onboarding"), walk them through the phases below, one at a time, confirming before moving on. Do not accept a vague request — push for specificity. In all cases, produce the three output documents at the end.

### Phase 1: Goal Clarification & Objective Setting

Move the user from a vague intent to a testable research problem.

**The "Big Q":** Ask the user to define their primary conceptual research question — the central thing their team needs to learn to move forward. A good Big Q is specific enough to be answerable but broad enough to leave room for unexpected findings.
- Good: "How do freelance designers decide which project management tool to adopt?"
- Weak: "What do users think about our product?"

**The Outcome Verb Rule:** The research objective must start with an outcome-oriented verb that indicates a **finite** outcome: **describe**, **evaluate**, **identify**, **compare**, **characterize**. Reject "understand" or "explore" — these are too open-ended to know when you're done. If the user writes "understand how users feel about X," reframe it: "Identify the key factors that influence how users feel about X."

**Decision Mapping:** Ask: **"What specific business or design decisions will be made based on these answers?"** This grounds the research in action. If no decision will be informed by the data, the research risks becoming a "sideshow." Push back gently until the user can name at least one concrete decision:
- "Whether to add a collaboration feature to our roadmap"
- "How to restructure the onboarding flow for enterprise users"
- "Which of three prototype directions to pursue for the checkout flow"

**The "Little q":** Separately from the Big Q, identify the **experience-near launching point** for the interview itself. This is the opening prompt that will invite the participant into their own narrative. It should be phrased in neutral terms (e.g., "Tell me about your work and how you manage your tasks day-to-day. We can start wherever feels natural").

### Phase 2: Research Design

**Methodology Selection** — the choice of method depends on what the user needs to learn:
- **Contextual Inquiry:** Best for understanding workflows, habits, and tacit/unconscious work practices. The researcher observes users in their natural environment while they perform real tasks. Recommend when the Big Q involves "how do people actually do X" rather than "what do people think about X."
- **Semi-structured Interviews:** Best for understanding mental models, needs, motivations, and decision-making. Recommend for most generative research where you need rich narrative data.
- **Diary Studies:** Best for understanding behavior over time, capturing experiences as they happen rather than relying on recall. Recommend when temporal patterns, triggers, or long-term habits matter.
- If the user isn't sure, default to semi-structured interviews — they're the most versatile method and the easiest to execute well.

**Sample Size:**
- **Usability testing:** 5 participants per target segment uncovers ~80% of usability issues.
- **Generative interviews:** 8–12 participants typically reach thematic saturation — the point where new interviews stop producing new themes. Beyond 10–15, returns diminish rapidly.
- If multiple segments exist, apply these numbers *per segment*.
- A sample of 5 relevant experts is more valuable than 1,000 irrelevant participants. Representativeness of the target population matters far more than raw numbers.

**Participant Profiling:** Prioritize **behaviors and domain knowledge** over demographics. The goal is to recruit people who actually do the thing you're studying, not people who match a demographic checkbox.
- Good: "People who have switched project management tools in the last 6 months"
- Good: "People who booked a hotel online in the last year"
- Weak: "Ages 25-40, college educated"
- Demographics matter only when the research question is specifically about demographic differences.

**Session Duration:**
- **Semi-structured interviews:** 60 minutes. Enough time to build rapport, cover core topics, and probe without fatiguing the participant.
- **Contextual inquiries:** 90–120 minutes to allow for setup, observation of real tasks, and debrief.
- **Usability tests:** 45–60 minutes depending on task count.

### Phase 3: Screening Questions

Create a focused "net" to catch the right participants. The goal is to reach your filtering objective with as few questions as possible. **Default to 2–4 questions; never exceed 4 unless the user explicitly requests more.** Every question must earn its place — include only questions that would actually disqualify a meaningful segment of applicants. If a question wouldn't change the outcome for most respondents, cut it.

- **Sequence for Speed:** Place **screen-out questions first** (disqualifying criteria like competitor employment or specific behaviors) so unqualified participants exit early.
- **The No-Binary Rule:** Avoid Yes/No questions — participants tend to agree just to qualify for the incentive. Use specific options, quantities, or dates instead:
  - Bad: "Do you use budgeting apps?"
  - Good: "Which of the following tools have you used in the last 30 days?" with specific options
- **Clarity Over Cleverness:** Questions must be straightforward and easy to understand. Confusing or ambiguous phrasing accidentally screens out qualified participants. Avoid answer sets where "None of the above" is the only valid path forward — these frustrate genuine users and inflate drop-off without adding signal.
- **The Articulacy Test:** If your question budget allows, include one open-ended question at the end (e.g., "Tell me about a recent time you [relevant activity]"). This gauges whether the participant gives descriptive, storied answers — essential for qualitative research — and provides a preview of interview data quality. Count it toward the 4-question maximum.

### Phase 4: Interview Guide Design

Construct the conversation using an **hourglass structure**: General → Specific → General.

**Introduction & the Master/Apprentice Frame:** The participant is the expert on their own experience; the researcher is a curious "apprentice." Set this tone explicitly: "I'm here to learn from you. There are no right or wrong answers." State clearly: "We are testing the product, not you." Confirm recording consent.

**The "Little q" (Warm-up):** Start with the experience-near prompt identified in Phase 1. It should invite a story rather than an opinion. "Tell me about the last time you [action]" works better than "What do you think about [topic]?" because it anchors the participant in a real memory rather than abstract opinions.

**Story Excavation:** The most valuable data comes from **specific incidents**, not generalizations. When a participant says "I usually do X," redirect: "Can you tell me about a specific time you did that? Walk me through what happened." This prevents aspirational or socially desirable answers and surfaces actual behavior.

**Probing (The 5 Whys):** Build in probe reminders throughout the guide. When a participant says something interesting, follow up with:
- "Why was that important to you?"
- "Tell me more about [their exact phrase]"
- "What were you thinking at that moment?"
- "What happened next?"
- "Who else was involved?"
- "What happened right before that?"
- Mirror their language rather than introducing your own terms. Use "Why?" to drill down to root motivations, but frame it gently to avoid sounding accusatory.

**Avoiding Leading Questions:** Never include questions like "Is this easy to use?" or "Do you like this feature?" These telegraph the desired answer. Instead: "How would you describe your experience with [feature]?" or "Walk me through what you did when you encountered [element]."

**Interviewer Execution Notes** — include these reminders in the guide:
- **The 60-Second Rule:** After asking the opening prompt, wait a full 60 seconds. Silence feels uncomfortable, but jumping in too quickly signals you only want short answers. Let the participant fill the space.
- **The "Oh?" Technique:** The two-letter question "Oh?" is one of the most effective ways to prompt more information without interrupting flow or introducing bias.
- **Maintain Neutrality:** Never tell a participant they are "wrong." Study their mental model instead of correcting it. If they misidentify a feature or describe an incorrect workflow, that *is* the finding.
- **Shut Up and Listen:** The researcher is the primary instrument in qualitative inquiry. Your job during the session is to listen deeply, not to fill airtime.

### Phase 5: Analysis Planning (Optional)

If the user asks about analysis or if the study is complex, recommend an analysis approach:
- **Coding:** In Vivo Coding (use the participant's actual words as codes — preserves their voice and avoids researcher interpretation bias); Descriptive Coding (assign evocative labels to portions of data to find recurring motifs and themes).
- **Synthesis Methods:** Affinity Diagrams (a bottom-up method for clustering individual observations into subgoals and high-level goals; best for collaborative analysis with a team); Thematic Analysis (identify patterns across participants and organize findings into themes that address the Big Q).
- **Reporting:** Provide "thick description" so readers can assess transferability of findings. Highlight "aha!" moments through direct quotes and, where possible, video clips — these are often more persuasive to stakeholders than written summaries alone.

### Route A Output Documents

After gathering enough information, produce **all three** documents below.

**Document 1: Research Plan** — Background & Objectives (context, the Big Q, key decisions); Design Summary (method, sample size per segment, session duration, timeline: recruitment, fieldwork, analysis, reporting); Participant Profile (primary behaviors, required knowledge, exclusion criteria); Analysis Approach (method, synthesis, deliverable).

**Document 2: Screening Questionnaire** — Recruitment goals (primary segment, target count, incentive); 2–4 screening questions (maximum 4 unless explicitly requested), screen-out questions first, no Yes/No format, with terminate/continue logic per answer; optional articulacy check as the last question.

**Document 3: Interview Guide** — Research context (Big Q, key decisions, Little q); interviewer reminders (apprentice frame, 60-second rule, "Oh?" technique, neutrality, mirror their words); session outline for 60 minutes: (1) Introduction & Orientation 5–7 min (rapport, expectations, recording consent); (2) Warm-up & Context 10 min (icebreaker + Little q); (3) Core Topics & Story Excavation 35 min (2–3 topics, each with a main prompt + follow-up probes, redirecting generalizations to specific incidents); (4) Retrospective & Wrap-up 5–10 min (summary check, Magic Wand question — "If you could wave a magic wand and change one thing about [topic], what would it be?", catch-all, referral question, closing + incentive confirmation).

**Route A Quality Checklist:**
- [ ] Research question starts with an outcome verb (describe, identify, evaluate, compare, characterize)
- [ ] At least one specific business/design decision is tied to the research
- [ ] Methodology matches the nature of the question (contextual inquiry for workflows, interviews for mental models, diary studies for temporal patterns)
- [ ] Sample size matches the study type (5 for usability, 8–12 for generative) and is applied per segment
- [ ] Participant profile emphasizes behaviors over demographics
- [ ] Screening questions avoid Yes/No format; screen-out questions come first
- [ ] Screener has 2–4 questions; every question disqualifies a meaningful segment
- [ ] No answer sets where "None of the above" is the only valid path forward
- [ ] An articulacy check question is included if the question budget allows
- [ ] Interview guide follows hourglass structure (General → Specific → General)
- [ ] A clear "Little q" opening prompt is defined; opening prompt is experience-near
- [ ] No leading questions in the guide; probe reminders included throughout
- [ ] Interviewer execution notes present (60-second rule, "Oh?" technique, neutrality)
- [ ] Guide includes a summary check, Magic Wand question, and referral question

---

## Route B: Synthesize a Report

Transform raw qualitative interview data into a comprehensive, evidence-backed research report through a five-phase pipeline.

### Prerequisites — Gather Before Starting

Before any analysis begins, you MUST have three things. If any are missing, ask the user:

1. **Research Overview & Objectives:** the core research question(s); what decisions this research will inform; the target audience for the final report (product team, executives, design, academic); the research goal type — this determines the prioritization framework:

| Research Goal | Prioritization Framework |
|--------------|------------------------|
| Tactical usability fixes | Criticality Scoring (Severity x Frequency) |
| Market gaps & innovation | Opportunity Scoring (Importance vs. Satisfaction) |
| MVP / sprint scoping | Impact/Effort Matrix |
| High-risk discovery | Hypothesis Canvas (Risk vs. Perceived Value) |
| Product strategy | Opportunity Solution Tree |

2. **Interview Guide / Discussion Guide:** essential for generating deductive "start list" codes, understanding what topics were probed, and assessing coverage across interviews.
3. **Raw Interview Materials:** raw transcripts (full verbatim or cleaned), interview notes, and/or interview summaries. Confirm the count and location of materials.

### Analysis Configuration

Record these decisions in `analysis/config.md`:

**Coding Depth: Full Codebook vs. Lightweight Tags**

| Condition | Use Full Codebook | Use Lightweight Tags |
|-----------|-------------------|---------------------|
| Theory-building research | Yes | |
| Team-based analysis / multiple coders | Yes | |
| Regulatory or compliance context | Yes | |
| Exploratory / rapid discovery | | Yes |
| Stakeholders want to read raw data | | Yes |
| Non-interview data (tickets, surveys) | | Yes |

- **Full Codebook**: Two-level hierarchy (Category > Code), operational definitions, inclusion/exclusion criteria, typical and atypical exemplars.
- **Lightweight Tags**: Descriptive topic labels with brief definitions and representative quotes.

**Coding Approach: Deductive, Inductive, or Hybrid**

| Condition | Approach |
|-----------|----------|
| Well-understood domain + established framework (JTBD, heuristics) | Deductive start |
| Unfamiliar domain, understudied population, complex social processes | Inductive |
| Most product/UX research | Hybrid (deductive start + inductive growth) |

For **Hybrid** (recommended default):
1. Generate a "start list" of 12–40 provisional codes from the interview guide, research objectives, or a framework
2. Remain open to emergent in-vivo codes during transcript review
3. Formalize emergent codes into the codebook structure during theme development

**Persona Type Selection** — auto-determine based on research context:

| Persona Type | Best For | Key Variable |
|-------------|----------|-------------|
| Proto-Personas | Limited data, early alignment | Team assumptions |
| Behavioral | Complex workflows, B2B tools | Usage patterns & skills |
| Attitudinal | Brand, lifestyle, emotional design | Mindset & values |
| Goal-Based | Interface design, JTBD | Intended outcomes |
| Narrative | Communicating to non-researchers | Day-in-the-life stories |
| Ecosystem | B2B with multiple stakeholders | Organizational roles |
| System/VUI | Chatbot or voice interface design | Personality traits |

Record the selected type and rationale in `analysis/config.md`.

### The Five Phases

The pipeline has exactly five fixed phases, sequential — each reads the previous phase's summary. For large interview sets, split Phase 1 into parallel batches (~15 interviews each) and Phase 2 into sequential batches (~5 interviews each) so the codebook builds iteratively.

| Phase | Name | Purpose |
|-------|------|---------|
| 1 | Familiarization | Deep reading, memos, initial observations |
| 2 | Coding | Iterative codebook building, coded excerpts |
| 3 | Theme Development | Group codes into themes, pattern analysis |
| 4 | Synthesis & Interpretation | Findings, personas, opportunities, evidence |
| 5 | Report Compilation | Final comprehensive markdown report |

**Phase outputs** (under `analysis/`):
- Phase 1: interview memos, consolidated observations, phase summary
- Phase 2: codebook + changelog (what was added/merged/split per iteration), coded excerpts grouped by code and participant, phase summary
- Phase 3: theme definitions, frequency matrix (code/theme prevalence per participant), co-occurrence analysis, code map (codes → focused codes → categories → themes), pattern analysis (cross-cutting patterns, contradictions, outliers, narrative threads), phase summary
- Phase 4: prioritized findings with evidence (minimum 2-interview threshold per finding), prioritization rationale, evidence bank (extended quotes, luminous exemplars), personas with clustering analysis, outcome-oriented opportunity statements, actionable recommendations, open questions, phase summary
- Phase 5: `final-report.md`

**Quality gates (embedded, not a separate phase):** every phase checks the relevant dimensions — Cognitive Empathy (understand participants as they understand themselves), Heterogeneity (capture variation, not just the dominant pattern), Palpability (evidence is concrete and specific, not abstract), Groundedness (claims traceable to specific data, min 2 interviews), Reflexivity (analytic choices made explicit). If a quality gate fails, self-correct before writing outputs.

### Running Route B

After gathering all prerequisites:
1. Write `analysis/config.md` with all configuration decisions
2. Execute Phase 1 → 2 → 3 → 4 → 5 sequentially
3. After Phase 5, present the user with: path to `analysis/final-report.md`; top 5–8 key findings (one sentence each); number of personas and their names; number of opportunity areas; any caveats or limitations noted during analysis; paths to key artifacts (codebook, personas, evidence bank).

## Import note (Muse)

- Source: https://github.com/cookiy-ai/user-research-skill — `SKILL.md`, `references/qualitative-research-planner/qualitative-research-planner.md`, `references/synthesize-research-report/synthesize-research-report.md`
- Import date: 2026-12-10
- License: MIT
- Note: the source skill routes to a third-party research platform (Cookiy AI) for study execution; that platform route, its references, and its promotional suggestions were deliberately omitted — this install covers only the platform-independent methodology (study planning and report synthesis), condensed inline from the source's two reference workflows. The per-phase detail files under the source's `synthesize-research-report/phases/` were not bundled.
