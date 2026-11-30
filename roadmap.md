# Roadmap — Android 1.3.0

## Current pass — 2026-12-01 (requested Ceyo test APK + current-site publication)
- [ ] Publish current web app to its Lovable URL; keep production domain unchanged.
- [ ] Build signed ceyo test APK pointing at the newly published host, and provide download.
- [ ] Check existing Google Play verification/key configuration before asking for credentials.
- [ ] Configure/verify Play products if operator access is available; otherwise report exact blocker.
- [ ] Run focused Android/payment tests and inspect APK signature, host and private-file exclusion.


## Current pass — 2026-12-01 (gift cards on Play, paywall look, copy, browser)
- [x] Gift cards and referrals pages use the plans paywall design.
- [x] Copy button in the long-press message menu.
- [x] Bot browser continues in the same window across replies; leases always released.
- [x] Gift card Google Play purchase: web, server verification and Android plugin code written.
- [ ] Owner: create the 6 one-time products in Play Console (ceyo_gift_<plus|pro|ultra>_<monthly|yearly>, prices as in PLAY_GIFT_CATALOG) and ship a new Android build; the plugin change is not compiled or device-tested.
- [ ] Owner: Browserbase account returns HTTP 402 (payment required); add credit or a Browser Use key, otherwise the browser cannot open.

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
