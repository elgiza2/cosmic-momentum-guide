# Microworkers Mobile App Test

## What this skill is — and is not

- Use this skill for a Microworkers task that asks Hamza to install a mobile app from an official store, actually use it, and report honest findings (bugs, crashes, confusing screens) with screenshot proof.
- This is an HONEST TESTING skill, not a review farm. It never writes a rating or a review in exchange for pay, never fakes a test report, and never installs anything from outside an official store.
- Installs happen ONLY on Hamza's own Android device, through the device browser / Google Play Store. This VM has no Android SDK, no emulator, and no paired phone, so the VM cannot install or run the app itself — the device browser does the install, and this skill gives it the checklist.

## The gate — run it before you touch any Testing, Mobile Applications, or Download-Install task

The task PASSES only if ALL of these are true:

1. The app is installed ONLY from Google Play Store (Android) or Apple App Store (iPhone). Never sideload an APK, never install from a link, a file, or an unknown store.
2. The task asks for TESTING (open the app, use its features, report what works/breaks), NOT for a rating or review on the store.
3. The report is honest and specific: what you actually tapped, what happened, what was broken or confusing, with screenshots. Never write "great app, 5 stars" or any finding you did not observe.
4. Hamza's device has enough storage and the app asks for no permission it does not need for the test (contacts, SMS, device admin, accessibility for a non-accessibility app). If it asks, stop and mark it blocked.
5. The app is not a loan, crypto, gambling, or paid-subscription trap, and the task does not ask Hamza to deposit money, buy anything, or enter card/bank details.
6. No more than one install-test per day from this work. A burst of installs from one device is what store filters flag.

If ANY rule fails, mark the task SKIPPED in the tracker with the exact rule number, and move on.

## Why the gate is this strict — verified policy, Dec 9, 2026

- Google Play (User Ratings, Reviews, and Installs policy): "We prohibit any manipulation of ratings, reviews, or install counts. This includes incentivizing feedback, using forced pop-ups, or paying for fake reviews." An action is incentivized if the user is offered money, goods, or the equivalent in exchange for a rating, review, or install. Consequence: reviews removed, app visibility lowered, updates rejected, app removed, developer account terminated.
- Apple App Review Guidelines likewise prohibit manipulating ratings and reviews.
- So: install + honest test = allowed. Install + paid 5-star review = prohibited. Install + fake test report = fraud, and it also risks Hamza's Microworkers success rate when the employer rejects it.
- The existing local skill `mobile_app_qa` is for testing Hamza's own Ceyo Lovable web app, not for third-party Microworkers apps — do not confuse the two. This skill is the Microworkers one.

## How to do a task that passes the gate

- In the device browser (Hamza's Android phone), open Google Play, search the exact app name from the task, and check: the developer name matches the task, the app has real reviews and a real listing, and it is free with no forced payment to open it. If any of that fails, stop.
- Install it, open it, and actually use it for at least 5 minutes: sign in only with Hamza's real email if sign-in is genuinely needed for the app to work, and only if the task says so; tap the main features the task names; note load time, crashes, broken buttons, and anything confusing.
- Fill in the test checklist with `scripts/checklist.py "<app name>" "<job id>"` — it writes a blank honest-test report under `~/workspace/microworkers-proof/` for you to fill in by hand. Do not fill in findings you did not observe.
- Take screenshot proof inside the device browser session (app open, feature used, any bug visible), verify it with `muse.read`, then submit on Microworkers with the job id, pay, and file names recorded in the tracker.
- After the task is submitted, keep the app installed only if Hamza wants it. Otherwise uninstall it from Play Store — do not leave paid-install apps cluttering his phone.

## What stays SKIPPED — examples from the Dec 9, 2026 count

- TTV-Mobile App Test ($0.14) — MAY PASS, only if it asks for install + test + screenshot and does NOT ask for a Play Store rating/review. Check the full instructions first; most app-test tasks on Microworkers do ask for a review, and those FAIL rule 2.
- TTV-Screencast: Install + Watch ($0.14) — MAY PASS only as a watch + record task with no review required, using the recording skill. If it asks for a rating/review, SKIP.
- TTV-Website: Download + Install ($0.11, HG Jobs) — FAILS rule 1 if the download is not from an official store. SKIP unless the link is the official Play Store / App Store page.
- Any task that says "rate 5 stars", "leave a positive review", "review and rate" — FAILS rule 2. SKIP, no matter the pay.
- Any APK download, "install from this link", or app that demands a deposit or card — FAILS rules 1 and 5. SKIP.

## Available connectors

- [Microworkers Screenshot Proof](~/workspace/custom-skills/microworkers-screenshot-proof/SKILL.md) for screenshot proof (`screenshot.sh`) and screen recording (`record.sh`, Xvfb + ffmpeg). Note its limit: VM Chromium cannot fetch live pages, so install/test screenshots must be taken on the device, inside the device browser session.
- [Microtask Income Precheck](~/workspace/custom-skills/microtask_income_precheck/SKILL.md) for screening by proof type and payout before you start.
- [Mobile App QA](~/workspace/custom-skills/mobile_app_qa/SKILL.md) for Hamza's own Ceyo app only — reuse its checklist style (walk every main screen, record each bug with steps + screenshot), not its Ceyo-specific screens.

## Websites

- [Microworkers jobs](https://www.microworkers.com/jobs.php) for the jobs list. Do NOT log in while the account is banned. Ban: 1 day, Auto-refresh / Bot, unblocks Dec 9, 2026 21:05:56 EET. Account: Hamza Hassan Elgzairy [41418532], mrelgizas@gmail.com ONLY.
- [Google Play Ratings policy](https://support.google.com/googleplay/android-developer/answer/9898684) — Google Play policy, read Dec 9, 2026.

## Alternatives for better results

- Honest app testing pays $0.14 at most and needs Hamza's real phone, so it cannot carry the 100-task goal alone. Use it only when a task cleanly passes the gate.
- Prefer Click/Search screenshot tasks, which need no install and put nothing on Hamza's phone.
- If the task needs a test report in a format the employer specifies, follow their format exactly and put only observed facts in it — a blank "no bugs found" is a valid honest result if you really found none, and you must say what you tested.
