# Microworkers Genuine Comment

## What this skill is — and is not

- Use this skill ONLY for a Microworkers task that asks for a genuine, original comment or answer to a real question or discussion, written in Hamza's own words after actually reading it.
- This is a GATEKEEPER skill, not an automation skill. There is no script that votes, likes, follows, subscribes, or posts for Hamza. Every action is done by hand, once, inside `browser.browse`, on Hamza's real account.
- Do NOT use this skill to do a paid upvote, follow, like, or subscribe. Those are fake engagement and are prohibited by the platforms (see below). A task that requires one FAILS the gate and stays SKIPPED.

## The gate — run it before you touch any Questions / Answers / Comments or Moderation task

Run `scripts/gate.py "<task title>" "<task instructions>"` from this skill folder, or check the same rules by hand. The task PASSES only if ALL of these are true:

1. The task asks for a COMMENT or ANSWER, not a vote, upvote, downvote, like, follow, subscribe, or share.
2. The comment must be original, relevant, and honest — written after reading the post/question, in Hamza's own words, with no copy-paste from another task and no promotional link.
3. The account used is Hamza's REAL account on that platform (Reddit, Quora, a forum, a blog), signed in by Hamza himself if sign-in is needed. Never a fake, throwaway, bought, or second account.
4. The task does NOT ask Hamza to promote a product, service, link, or employer, to post the same text in many places, or to pretend to be a satisfied customer.
5. The task does NOT ask for a rating, a 5-star review, or a positive review of anything. A fake review is deception, even if the text is original.
6. No more than one such comment per platform per day from this work, and never in a burst. A burst of paid comments from one account is exactly what spam filters flag.

If ANY rule fails, mark the task SKIPPED in the tracker with the exact rule number, and move on. Do not try to reword the task to make it pass.

## Why the gate is this strict — verified policy, Dec 9, 2026

- Reddit: paid upvotes, voting services, multiple accounts to manipulate votes, and coordinated voting are vote manipulation under Reddit's "Disrupting Communities" policy, "whether manual, programmatic, or otherwise". Consequence: content removal, warning, temporary ban, permanent ban, and restriction from new accounts.
- Quora: vote manipulation, coordinated inauthentic activity, posting the same content repeatedly, and posting irrelevant answers/comments for monetary gain or to drive traffic are spam under Quora's Platform Policies. Consequence: warnings, edit-block, content removal, account ban.
- YouTube: engagement is illegitimate when its sole purpose is financial gain, or when it results from coercion or deception. Anything that artificially increases views, likes, comments, or subscribers is prohibited under YouTube's Fake Engagement policy. Consequence: content removal, strikes, channel termination.
- This is why the PRAW / reddit-api skill found on GitHub on Dec 9, 2026 (alinaqi, Reddit API with PRAW/Snoowrap) was deliberately NOT imported: it can automate votes and comments, and automating a paid vote is exactly the prohibited act. Do not import it later for this work.

## How to do a task that passes the gate

- Read the full post/question and the task instructions inside `browser.browse` first. If the post is deleted, locked, or in a language Hamza does not read, stop and mark it blocked.
- Write the comment/answer fresh, in plain language, answering the actual question. Keep it short. No link unless the question genuinely asks for a source and the source is real and relevant. Never mention Microworkers, the pay, or that this is a paid task.
- Post it once, by hand, from Hamza's real account. Take the screenshot proof inside the same `browser.browse` session (see microworkers-screenshot-proof), verify the posted text is visible and legible with `muse.read`, then submit on Microworkers with the job id, pay, and screenshot file name recorded in the tracker.
- Never edit the comment afterwards to add a link or promotion. Never delete it to redo it for another task.

## What stays SKIPPED — examples from the Dec 9, 2026 count

- TTV-Reddit: Upvote + Follow ($0.09) — FAILS rule 1. Paid upvote + follow is vote manipulation. SKIP.
- TTV-Youtube: Like ($0.06) — FAILS rule 1. Paid like where the sole purpose is financial gain is fake engagement. SKIP.
- Any "Upvote + Follow", "Like + Subscribe", "Vote + Comment" combo — FAILS rule 1, even if the comment part alone would pass. SKIP the whole task.
- Discussion: Comment ($0.10) — MAY PASS, only if the discussion is real, the comment is genuine and relevant, and no vote/follow/like is required. Check every such task against the gate; do not assume it passes.

## Available connectors

- [Microworkers Screenshot Proof](~/workspace/custom-skills/microworkers-screenshot-proof/SKILL.md) for taking and verifying the screenshot proof inside `browser.browse`.
- [Microtask Income Precheck](~/workspace/custom-skills/microtask_income_precheck/SKILL.md) for screening by proof type and payout before you start.
- [Social Publishing](/opt/muse/skills/social-publishing/SKILL.md) for writing in Hamza's own voice — but its approval rule still applies: Hamza approves the exact text before anything is posted in his name on his own channels. For a Microworkers comment task, the task text itself is the brief; do not post promotional copy for his own products through this skill.

## Websites

- [Microworkers jobs](https://www.microworkers.com/jobs.php) for the jobs list. Do NOT log in while the account is banned. Ban: 1 day, Auto-refresh / Bot, unblocks Dec 9, 2026 21:05:56 EET. Account: Hamza Hassan Elgzairy [41418532], mrelgizas@gmail.com ONLY.
- [Reddit Disrupting Communities policy](https://threadagencies.com/guides/buying-reddit-upvotes-and-accounts/) — secondary summary of Reddit's own policy, read Dec 9, 2026.
- [YouTube Fake Engagement policy](https://support.google.com/youtube/answer/3399767) — YouTube Help, read Dec 9, 2026.
- [Quora ban help](https://help.quora.com/hc/en-us/articles/360015712691-What-would-cause-my-account-to-be-banned) — Quora Help Center, read Dec 9, 2026.

## Alternatives for better results

- A genuine comment that passes the gate pays $0.10 at most and is rare. Do not chase this category to reach 100 tasks — most of its 82 jobs fail the gate.
- Prefer Click/Search screenshot tasks and honest app/website testing, which do not put Hamza's social accounts at risk.
- If Hamza's Reddit or Quora account does not exist or he has not used it, do not create one for a $0.09 task. A new account doing paid engagement is the highest-risk pattern of all.
