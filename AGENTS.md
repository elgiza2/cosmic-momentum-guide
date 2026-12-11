<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- People-group invitations, message mutations and unread-state rules live in src/lib/people/AGENTS.md; keep database ownership checks and versioned tombstone merges. Why: preserve consent and cross-user isolation.

- The signed-in `/` and `/index` render the AgentHub bot/group home while `/chat` preserves the full primary-agent workspace. Groups and their coordinator/member relationships persist through owner-scoped database access; browser metadata is reserved for local preferences. Why: groups created by bots and users share one source of truth.
- Chat sends render optimistic user events and reconcile them by persisted message ID; history refreshes retain unconfirmed user events, and new-chat creation bridges its first message until history arrives. Why: prevent sent-message flicker during asynchronous saves and session creation.
- Integration operations use verified user-owned Composio accounts and single-claim approval requests; background jobs deliver idempotently through persisted jobs/messages. Why: prevent cross-account actions, duplicate execution and lost results.

- Generative UI: chat models answer with a ```ui JSON block validated by src/components/chat/genui/schema.ts and rendered by GenUIBlock; the prompt lives in genui/prompt.ts and is copied into supabase/functions/_shared/genui.ts (used by chat-fast and chat-alibaba; Deno cannot import src) — keep both in sync. ui blocks render outside the markdown pipeline so math/sanitize plugins cannot break them.
- Chat HTML widgets: ```widget blocks render in a sandboxed iframe (allow-scripts only) via genui/HtmlWidget.tsx with a built-in stylesheet; replies go back through megsy.send/postMessage. Why: rich model-drawn UI without access to the app session.
- Chat interactive answers use the vendored thesysdev/open-intelligent-ui component catalogue with @openuidev/react-lang, lazy-loaded behind ClientOnly; native openui fences and translated legacy ui specs share this renderer. Why: preserve original library behavior without importing Next.js or changing the primary agent.
- OpenUI SearchImage uses the existing browser-safe search resolver, and its CSS tokens are scoped to the chat and derived from Megsy's theme. Why: retain real searched photos and prevent library styles from changing the rest of the app.
- Domain cards extend the existing OpenUI catalogue and reuse its photo resolver and rendered action children; instructions are shared by browser and agent prompts. Why: keep places, menus and schedules interactive without a separate renderer or booking engine.
- Chat transport attaches the caller's bearer session to local proxy requests and waits for completion or explicit cancellation without browser generation deadlines; reasoning-only or empty streams are not successful answers. Why: avoid unauthorized proxy fallback, discarded generation and false completion.
- Authorized chat requests report unavailable provider or memory dependencies as terminal session.error events with a persistent in-chat alert; never emit a successful answer or page-level 503 for these operational states. Why: preserve saved messages and keep the workspace usable without concealing unavailable replies.
- Manual crypto checkout shares one inline payment panel; only supported comment-bearing networks are offered, and confirmation calls the service-only atomic settlement function. Why: prevent reference ambiguity, reused transactions and partial credit activation.
- Reward task eligibility uses a shared allowlist and server-only atomic claims; unavailable external verification must not award points. Why: prevent arbitrary tasks and fabricated completions.
- Telegram fullscreen and inset events update shared safe-area variables, and profile pictures synchronize after verified Telegram sign-in. Why: keep native controls clear and returning-user identity current.
- Telegram sign-in uses one shared in-flight promise and relies on verifyOtp to persist its session. Why: startup and the auth page must not race single-use login tokens or publish duplicate sign-in transitions.
- Code that still reads tables from the previous backend imports the untyped client from src/integrations/supabase/legacyClient.ts; new code uses the typed client. Why: keep the build clean while features move to the new schema.
- Sign-in uses Supabase email OTP directly, and signed-in users without profiles.onboarding_completed are routed to /onboarding (profile → user type → primary bot). Avatars are stored as small data URLs because public storage buckets are blocked in this workspace. Why: no dependency on the old backend functions.
- Hosted Auth SMTP is configured through an operator-only Management API script with secret-store credentials and read-back verification, never a browser/public endpoint or custom OTP system. Why: preserve native authentication and keep mailbox and management credentials private.
- Current agents share owner-scoped agent_memories and agent_documents; file references require read_file and unsupported binaries must be rejected. Why: keep recall and actual document contents consistent across primary and specialist chats.
- Minute/daily/weekly routines use leased unique runs and a signed private GitHub scheduler; operator setup encrypts its credential, verifies callback before enabling. Login handoffs pause. Why: no duplicate work or false scheduled success.
- The central loop rejects empty finals and exhausted step budgets; specialist tool events persist and interactive cards reach the caller. Why: incomplete tool work must not appear completed.
- Pricing and Vault presentation overrides are scoped in a shared stylesheet loaded after legacy styles; Vault editors retain the existing account-scoped data shape and last-four-only card validation. Why: reference styling must not alter other settings or expand sensitive-data storage.
- Browser rules: see src/lib/computer/AGENTS.md.
- Voice HTTP routes authenticate; bots.look stores preferences, messages.metadata recording origin, IndexedDB private audio. Calls share voice resolution; text has no speech controls. Why: retain voice identity without public storage.
- Voice is LiveKit only: calls (`/api/livekit-call`), one-shot speech (`/api/voice`), voice notes (`/api/voice-transcribe`), voiceover and word timings all run through LiveKit Inference (STT deepgram/nova-3, TTS cartesia/sonic-3 with the stored Cartesia voice id). Credentials are the server-only env vars LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET — never in the browser, never in the `provider_api_keys` pool (it stores one key string; LiveKit needs a key+secret pair). Why: one provider and one bill for all voice, no per-provider keys in the browser.
- Voice calls use LiveKit rooms: the server mints a short-lived token with the `ceyo-voice-agent` dispatch embedded (`/api/livekit-call`), the browser joins the room and publishes the mic, and a long-running agent worker (LiveKit Inference STT/LLM/TTS) speaks back; no chat writes and no master keys in the browser. Why: live barge-in conversation without a long-running server or per-provider keys. The old Deepgram/Cartesia/Vapi voice paths were removed on branch `fix/livekit-voice` — do not reintroduce them.
- Call language uses recent user messages; Anam pins multilingual STT. Video owns one cancellable client, disposes before retry, and attaches remote audio separately. Why: avoid language mismatch, overlapping sessions and silent video.
- Automatic bot voice IDs are allocated once and persisted in bots.look.voiceSettings.autoVoiceId; roster changes reuse assignments. Why: adding or deleting bots must not change existing voice identities.
- Service keys (Cerebras, Browserbase, Composio, E2B) live in the server-only provider_api_keys pool, filled by the owner-only Telegram bot; env vars are fallback only. LiveKit voice keys are env-only (LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET) because the pool stores one key string per provider and LiveKit needs a key+secret pair. Why: keys rotate without redeploying.
- Long background tasks run as persisted agent_jobs triggered by a signed self-request to /api/public/ceyo-jobs, with queued leftovers retried by the routines endpoint; no Inngest. Why: free and atomic claim prevents double runs.
- Telegram key administration reads its bot token through service-role-only Supabase Vault RPCs and calls Telegram directly; never restore connector-gateway transport. Why: the owner requires portable credentials independent of Lovable.
- First-run setup uses the invoker-rights complete_onboarding RPC with a profile row lock and one transaction. Why: retries cannot create duplicate primary bots or partially finish profiles.
- Update README.md's current-work and verification sections after every implementation pass, keeping roadmap.md as the active task list. Why: successor agents need an accurate handoff rather than historical completion claims.

- Read docs/ARCHITECTURE.md first for domains, payment split and code map. Why: one handoff map for successor agents.
- Vercel selects the existing Nitro adapter only for VERCEL=1; Lovable retains its managed preset. Why: external hosting must not break preview builds or duplicate plugins.
- Use nextHop as the single sequential, connection-budgeted warm-up scheduler; never independently prerender private app pages or warm every heavy screen at startup. Why: avoid duplicate app boot and network/main-thread contention.
- Persist only allowlisted page UI state through pageStateCache; version, validate, expire, bound and clear on identity changes; attach scroll retention to asynchronously inserted/replaced page scrollers without remounting routes. Never cache page HTML or private payloads. Why: instant return must survive lazy loading without replaying private content or duplicate React screens.
- Keep current subscription/checkout styles separate from obsolete paywall sheets; do not reintroduce duplicate global CSS copies. Why: unused global layers add parsing cost and conflicting decoration.
- CheckoutSheet uses one CheckoutBox for all payment stages and browser-only Dodo inline checkout with manual redirects; subscriptions require server verification. Why: avoid switching to a legacy payment page or granting plans from SDK events.
- RootComponent provides the router-owned QueryClient around Outlet; never assume router context alone supplies React Query hooks or introduce a second app client. Why: pricing and future queries must work in the actual app, not only provider-wrapped isolated tests.
- Agent-loop usage charges are owner-bound atomic server RPCs before each model step; usage reads are invoker-rights and displayed only as percentages. Why: concurrent requests must not overspend free allowance or expose other accounts.
- Landing hosts are listed in src/config/domains.ts; "/" there lazily renders a landing page from src/components/landing (isolated srcdoc frame reusing the real orb CSS) and never loads the app boot; the Android and web hosts never show landing pages. Why: landing stays web-only and fast, and bots look identical to the app.

- Landing plan prices are rendered from the shared payment catalogue; AI-facing static files list only public pages. Why: published descriptions must not invent prices, free use or private routes.
- Wallet creation is serialized in service-only database functions; transfer reservations persist by owner and operation key, and unknown outcomes are never replayed automatically. Why: concurrent requests must not replace keys or duplicate transfers.
- Account deletion reauthenticates the caller and removes owned artifacts/data before deleting Supabase Auth; interrupted jobs stop for review rather than repeating external side effects. Why: destructive operations require verified ownership and honest completion.
- Transactional email components share the CeyoMessage shell; hosted Auth templates are updated only through an operator-only Management API script and read-back. Why: branding must not replace native OTP or expose credentials.
- Referral and chat-run rules: see src/lib/referrals/AGENTS.md.
- The signed-in person's name, username and photo come from profiles through src/lib/profile/myProfile.ts (owner-bound cache + change event); never read them from auth metadata for display. Why: one source so a changed photo or username shows everywhere at once.
- Vault card/login/contact metadata syncs to owner-scoped vault_items so bots read it via read_vault; passwords stay device-only and cards keep only last four, holder, expiry and an AI-usage note (never full number or CVC). Why: bots can use the Vault without storing payment secrets.
- Bot libraries filter agent_documents/agent_artifacts by bot_id (primary bot also shows legacy rows without one); tools that save files must pass the bot id. Why: each bot's profile shows only its own files.
- Notifications are system-only: web while unfocused, Android via server FCM. Why: WhatsApp-style.
- Gate permissions on welcome completion; use readiness-based splash, atomic promotional order RPCs, owner-keyed quotes and pure PlayOfferTerms validation. Why: prevent overlapping screens, duplicate discounts and untested store pricing.
- Browser requests to the backend host fall back to /api/sb relay via a fetch patch in client.ts (keep it). Why: some networks block supabase.co.
- Chat history loads only the latest 150 messages. Why: full-history reads took minutes.
- Custom skills: bot_skills table, enabled ones appended to the prompt in /api/ceyo-chat. Why: per-bot taught skills.

- AI content reports use one shared sheet and owner-scoped content_reports writes; never acknowledge success before persistence. Why: all entry points must submit real reports without cross-user access.
