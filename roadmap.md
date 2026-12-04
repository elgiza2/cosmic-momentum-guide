## AI content reporting — interrupted pass
- [x] Applied owner-only content_reports migration and added shared reporting sheet, translations and HubChat flag.
- [ ] Finish PeopleChat/card coverage, settings/notice link destination, legal updates and tests; credits exhausted.
- [ ] Verify 1.3.1/code 14 release; /root/abuild setup/build scripts unavailable (uploaded kit exists).

# Roadmap — Android 1.3.0

## Current pass — browser login handoff errors
- [x] Treat successful login/show_user cards as a paused turn, not an empty-answer failure; stop subsequent tools and preserve background handoff cards.
- [x] 39 regression tests and automatic build; stream tests verify persisted cards and no session.error, while genuine empty replies remain errors.
- [x] Publication requested on cosmic-momentum-guide.lovable.app; deployment completion is not confirmed by scheduling.
- [ ] Signed-in login/I'm done/readback — blocked by unavailable user-managed app session.

## Current pass — Hyperbrowser disconnect recovery
- [x] Keep new and resumed Hyperbrowser sessions alive after each CDP step.
- [x] 32 regression tests and live Google sign-in disconnect/reconnect check: baseline closed, fixed remained active through two disconnects; temporary sessions stopped.
- [x] Publication requested for cosmic-momentum-guide.lovable.app; deployment completion and signed-in Android flow remain unverified.

## Current pass — Hyperbrowser
- [x] Secure credential configured and owner/bot profile field added.
- [x] Hyperbrowser primary provider with persisted sign-ins and existing live handoff/recovery.
- [x] Multiple Hyperbrowser keys: automatic LRU distribution, confirmed-failure rotation and account-bound saved profiles; owner Telegram intake enabled.
- [x] 30 focused tests and live two-session cookie/local-storage persistence verification; temporary profiles/sessions removed.
- [ ] Signed-in chat login/readback — requires a real app session.

## Current pass — 2026-12-01 (isolated test installation)
- [x] Built and delivered signed `ceyo test` code 15 with package `si.ceyo.app.trial` on the current published host, separate from production.
- [x] Verified actual APK identity, signature, 16KB alignment, host and private-file exclusion; 6 focused web tests + 23 native tests pass. Google Play purchases are not supported by this separate package.
- [ ] Physical-device installation check — requires the user's Android phone; APK package separation verified here.

## Current pass — 2026-12-01 (requested Ceyo test APK + current-site publication)
- [x] Initial publication requested; host returned 200. Final publication requested after saving changes; production domain unchanged.
- [x] Signed ceyo test APK code 14 built for cosmic-momentum-guide.lovable.app; verified downloadable.
- [x] Uploaded signing kit includes Google service account; saved in service-only Vault and wired into verification.
- [x] Six subscriptions + first-month/trial offers verified ACTIVE; six gift products created and verified ACTIVE. Google regional maximums exclude some annual gift markets (Ultra yearly in Egypt); prices unchanged.
- [x] 24 focused web tests + 23 native tests; APK signature/alignment/host/name/private-file exclusion verified.
- [ ] Real-device purchase and license-tester verification — requires an Android device and permitted Google Play tester account; external Supabase session cannot be minted here.
- Google rejected first-two-months (only one paid phase allowed); current first-month fallback retained. Second-month design is not part of this release.


## Current pass — 2026-12-01 (gift cards on Play, paywall look, copy, browser)
- [x] Gift cards and referrals pages use the plans paywall design.
- [x] Copy button in the long-press message menu.
- [x] Bot browser continues in the same window across replies; leases always released.
- [x] Gift card Google Play purchase: web, server verification and Android plugin code written.
- [x] Six one-time products created/activated; new APK compiled, signed and tested. Real-device payment remains unverified.
- [x] Browserbase HTTP 402 blocker bypassed with configured, live-verified Hyperbrowser primary; Browserbase remains an optional standby.

## Current pass — 2026-11-30
- [x] Production release AAB (si.ceyo.app, versionCode 13, app.ceyo.si host, signed); Play products, base plans, 3-day trial and first-month offers verified active via Play API.
- [ ] Owner will publish these web changes to app.ceyo.si later (domain lives in another workspace); until then the store app shows the older site and phone tools/floating assistant cannot reach the new endpoints.
- [x] Transparent system splash; retain steady 3-second home AgentOrb.
- [x] Bounded permitted device photos in +; original URI attachment, Android camera-only tile, unchanged design.
- [x] Wake-up call intent recognizes Arabic/English requests and cancellations; actual scheduling remains the existing authenticated call tool.
- [x] Single active-call notification and Android full-screen grant/settings path with policy tests.
- [x] Center native task entry; add private local voice memo recording/playback from the widget.
- [x] Standalone native assistant entry, encrypted expiring session and authenticated Deepgram audio; reuse owner-bound primary bot and saved voice.
- [x] Rebuilt and signed v11 arm64 APK; signature, alignment, trusted test host and secret-file exclusion verified. Web publication was requested; host responds HTTP 200, private voice endpoint rejects unauthenticated access (401).
- [ ] Real-device gallery permissions, voice audio, lock-screen ringing and task/memo testing — requires an Android phone; sandbox cannot verify these.

Done in first test build: version 1.3.0, animated robot splash, no long-press copy, "Ask Ceyo" text action, icon shortcuts.

- Done: Tools + Market widgets, robot splash, contacts/location permissions, app lock, PiP calls, in-app update/review, predictive back
- Splash: 3s minimum, home-page robot; transparent native icon.

Done also: English notifications, Ceyo chime, reply/like actions.

Still open:
- Home widgets: tasks, voice memo, OCR scan, crypto/market
- Android system actions (alarm, Do Not Disturb), default assistant, PiP call, audio ducking, headset controls
- Biometric lock, offline reading + draft recovery, undo, custom notification sound and channels, inline reply + like
- Predictive back, edge-to-edge, Material You, foldables, download manager, open code files
- In-app updates, in-app review, Play subscriptions + 3-day trial check, AI content report button

## 1.3.0 round 3 (done, untested on device)
- Steady 3s robot splash (superseded native robot by transparent icon in current pass)
- Floating call bubble + background call service, full-screen incoming calls
- Glass widgets with vector icons (Tools, Today checklist, Market, Robot)
- Assistant prompt knows phone features

## Open
- Offline reading and trash bin
- Do Not Disturb (needs special access)
- 3-day trial (needs Play Console setup)
