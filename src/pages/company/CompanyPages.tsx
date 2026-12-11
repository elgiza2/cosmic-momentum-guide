/** Big-company presence pages: About, Research, Advisors, News, Contact.
 *  Plain anchors only, so the same component renders in SSR and in the SPA.
 *  Copy rules: English, prices $20/$60/$120, "Free to start, no card",
 *  no token numbers, no invented people, benchmarks or investors. */
import type { ReactNode } from "react";
import TornSky from "./TornSky";
import "@/styles/company-pages.css";
import "@/styles/company-presence.css";

export type CompanySlug = "about" | "research" | "advisors" | "news" | "contact";

export const COMPANY_PAGES: Record<CompanySlug, { title: string; description: string }> = {
  about: { title: "About Ceyo", description: "Ceyo is the personal AI bot team platform built by founder Hamza Hassan Elgzairy — AI infrastructure from Egypt, for the world." },
  research: { title: "Research", description: "The Ceyo system paper: agent loop, tools, browser and computer use, memory, skills, multi-bot teams, safety gates and voice." },
  advisors: { title: "Advisory Board", description: "Ceyo's advisory board — founder-led today, with open seats for operators in AI, product and growth." },
  news: { title: "News", description: "Company news and milestones from Ceyo." },
  contact: { title: "Contact", description: "Contact Ceyo — hello@ceyo.si, support@ceyo.si and our public channels." },
};

const NAV: Array<[CompanySlug, string]> = [
  ["about", "About"], ["research", "Research"], ["advisors", "Advisors"], ["news", "News"], ["contact", "Contact"],
];

function Shell({ slug, kicker, heading, lede, children }: { slug: CompanySlug; kicker: string; heading: string; lede: string; children: ReactNode }) {
  return (
    <div className="ceyo-presence" data-no-translate>
      <header className="cp-top">
        <a className="cp-brand" href="/" aria-label="Ceyo home">
          <img src="/brand/ceyo-ghost-light-192.png" alt="" width={34} height={34} />
          <span>Ceyo</span>
        </a>
        <nav className="cp-nav" aria-label="Company">
          {NAV.map(([key, label]) => (
            <a key={key} href={`/${key}`} aria-current={key === slug ? "page" : undefined}>{label}</a>
          ))}
          <a className="cp-cta" href="/auth?mode=signup">Start free</a>
        </nav>
      </header>
      <section className="cp-hero">
        <TornSky />
        <div className="cp-hero-text">
          <p className="cp-kicker">{kicker}</p>
          <h1>{heading}</h1>
        </div>
      </section>
      <main className="cp-main">
        <p className="cp-lede">{lede}</p>
        {children}
        <section className="cp-band">
          <h2>Your bot team is waiting.</h2>
          <p>Free to start, no card. Plans at $20, $60 and $120 a month, with a 7-day free Plus trial — no card required.</p>
          <a className="cp-cta cp-cta-big" href="/auth?mode=signup">Create your first bot</a>
        </section>
      </main>
      <footer className="cp-footer">
        <span>© 2026 Megsy LLC · Ceyo</span>
        {NAV.map(([key, label]) => <a key={key} href={`/${key}`}>{label}</a>)}
        <a href="/pricing">Pricing</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="mailto:hello@ceyo.si">hello@ceyo.si</a>
      </footer>
    </div>
  );
}

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <article className="cp-card"><h3>{title}</h3><div>{children}</div></article>
);

function About() {
  return (
    <Shell slug="about" kicker="COMPANY" heading="AI that does the work, not just the talking."
      lede="Ceyo gives every person a team of personal AI bots that carry real tasks end to end — research, browsing, files, messages, reminders and whole projects — while you stay in control of every important step.">
      <section className="cp-grid">
        <Card title="What we build">A personal agent workspace: your own bots with their own instructions, organized into group chats where a coordinator bot delegates to specialists. They search the live web, read pages and documents, use a real browser, remember what matters to you, speak and listen by voice, and keep working on long tasks in the background.</Card>
        <Card title="Why it exists">Chatbots answer. People need outcomes. Ceyo was built so one person — a founder, a freelancer, a student — can run with the leverage of a whole team, without hiring one.</Card>
        <Card title="How we work">Small, fast and honest. We ship in public, we publish how the system actually works on our <a href="/research">research page</a>, and we never sell capabilities we have not built.</Card>
      </section>
      <section className="cp-section">
        <h2>The founder</h2>
        <div className="cp-founder">
          <img src="/brand/ceyo-ghost-light-192.png" alt="Ceyo" width={96} height={96} />
          <div>
            <h3>Hamza Hassan Elgzairy</h3>
            <p className="cp-role">Founder &amp; CEO</p>
            <p>Hamza is an Egyptian founder who started coding at 15 and shipped his first real product at 17. He founded Megsy AI, an all-in-one platform unifying dozens of AI models in one interface, built from Egypt. Ceyo is his next step: AI agents that complete real tasks end to end, not just chat.</p>
            <p>His mission is to build AI infrastructure from Egypt for the world — proof that world-class AI companies can be founded anywhere. Ceyo is founder-led: Hamza is the sole CEO and leads product, engineering and strategy.</p>
            <p><a href="https://www.linkedin.com/in/hamzame" target="_blank" rel="noreferrer">LinkedIn</a> · <a href="mailto:hello@ceyo.si">hello@ceyo.si</a></p>
          </div>
        </div>
      </section>
      <section className="cp-section">
        <h2>Principles</h2>
        <ul className="cp-list">
          <li><strong>You stay in control.</strong> Sensitive actions wait for your approval — always.</li>
          <li><strong>Honest capability.</strong> If a bot cannot do something, it says so.</li>
          <li><strong>Free to start, no card.</strong> Try the real product before paying anything.</li>
          <li><strong>Built in the open.</strong> Research, news and milestones are published as they happen.</li>
        </ul>
      </section>
    </Shell>
  );
}

function Research() {
  return (
    <Shell slug="research" kicker="RESEARCH" heading="The Ceyo System"
      lede="A technical paper on the agent system behind Ceyo: how personal bot teams plan, act, remember and stay under human control.">
      <article className="cp-paper">
        <header>
          <p className="cp-paper-meta">Ceyo Research · December 2026 · Hamza Hassan Elgzairy, Megsy LLC</p>
          <h2>Abstract</h2>
          <p>Ceyo is a personal agent system in which a user owns a team of specialized bots that complete real tasks end to end. This paper describes the system as built: a central agent loop with tool use, live web search and extraction, browser and computer operation behind human approval gates, persistent owner-scoped memory, a library of hundreds of skill playbooks loaded on demand, multi-bot group coordination, background long-running tasks, and real-time voice. Ceyo orchestrates leading language models rather than training its own foundation model; the contribution is the system around the model — planning, tools, memory, safety and persistence — that turns answers into finished work.</p>
        </header>
        <h2>1. Architecture overview</h2>
        <p>Each bot runs the same central loop: understand the goal, plan, call tools, observe results, and continue until the task is done or genuinely blocked. The loop is shared across surfaces — web chat, group chats, Telegram-hosted bots and voice calls — so a bot behaves consistently everywhere. Usage is metered atomically per step on the server, so concurrent work can never overspend an account's allowance.</p>
        <h2>2. Tools and the live web</h2>
        <p>Bots search the live web and extract page content through Nimble's Search and Extract APIs (Ceyo was accepted into the Nimble startup program in December 2026), read documents and files the user shares, generate media, send messages through connected accounts, and operate a real browser and computer environment for tasks that need clicking, forms and logged-in sites. Tool results are evidence: bots are instructed to ground claims in what tools returned and to say plainly when something could not be verified.</p>
        <h2>3. Memory</h2>
        <p>Memory is owner-scoped and shared across a user's bots: saved memories, documents and pinned context persist between chats, with lexical retrieval over the user's own material. Bots must read a file before citing it, and unsupported binaries are rejected rather than guessed at. Users can inspect and delete what their bots remember.</p>
        <h2>4. Skills</h2>
        <p>A library of hundreds of skill playbooks — procedures for research, writing, coding, marketing, operations and more — is indexed for the bots. A bot searches the library for relevant playbooks and loads them on demand, so expertise is pulled in when a task needs it instead of bloating every prompt. Users can also teach their own bots custom skills.</p>
        <h2>5. Multi-bot teams</h2>
        <p>Bots are organized into groups with a coordinator that delegates to specialist members and merges their work. Group membership and coordinator relationships persist server-side under owner-scoped access, so a team is one source of truth across devices. Long tasks run as persisted background jobs with checkpoints and an effects log, so work survives disconnects and never silently repeats side effects.</p>
        <h2>6. Safety and human control</h2>
        <p>Sensitive actions — sending messages, changing data in connected services, spending, anything irreversible — pass through an approval gate: the bot proposes, the human approves. Secrets are kept out of model context, personal accounts are locked from bot operation by default, outbound fetches go through an SSRF guard, and browser use is metered per plan. When a capability or dependency is unavailable, the system reports a terminal, visible error instead of pretending success.</p>
        <h2>7. Voice</h2>
        <p>Voice runs on LiveKit: real-time calls with barge-in, where the same agent loop and tools answer by speech. Call language follows the user's recent messages, so a conversation can move between Arabic and English naturally.</p>
        <h2>8. Limitations</h2>
        <p>Ceyo does not train its own foundation model and publishes no benchmark claims. Model quality is inherited from the underlying providers; system quality — task completion, honesty about failures, and respect for approval boundaries — is where our engineering goes. AI can make mistakes, and important output still needs human review.</p>
        <h2>Cite this work</h2>
        <pre className="cp-cite">{`@techreport{ceyo2026system,
  title  = {The Ceyo System: Personal Bot Teams That Do Real Work},
  author = {Elgzairy, Hamza Hassan},
  institution = {Megsy LLC},
  year   = {2026},
  url    = {https://ceyo.si/research}
}`}</pre>
        <p className="cp-note">Questions about this paper: <a href="mailto:hello@ceyo.si">hello@ceyo.si</a></p>
      </article>
    </Shell>
  );
}

function Advisors() {
  const seats = [
    ["AI Systems", "Agent architecture, evaluation and reliability at scale."],
    ["Product & Growth", "Consumer AI products, activation and retention."],
    ["Trust & Safety", "Approval design, abuse prevention and policy."],
    ["Partnerships", "Platforms, integrations and distribution."],
  ] as const;
  return (
    <Shell slug="advisors" kicker="ADVISORY BOARD" heading="Guided by experience. Built by the founder."
      lede="Ceyo is founder-led today. We are forming an advisory board of operators who have built and scaled AI products — and we would rather leave a seat open than fill it with a name that does no work.">
      <section className="cp-section">
        <h2>Founder</h2>
        <div className="cp-founder">
          <img src="/brand/ceyo-ghost-light-192.png" alt="Ceyo" width={96} height={96} />
          <div>
            <h3>Hamza Hassan Elgzairy</h3>
            <p className="cp-role">Founder &amp; CEO — sole CEO</p>
            <p>Egyptian founder, coding since 15, first product at 17, founder of Megsy AI. Leads Ceyo's product, engineering and strategy. <a href="/about">More about the founder</a>.</p>
          </div>
        </div>
      </section>
      <section className="cp-section">
        <h2>Open advisor seats</h2>
        <div className="cp-grid">
          {seats.map(([title, body]) => (
            <article className="cp-card cp-seat" key={title}>
              <p className="cp-seat-tag">OPEN SEAT</p>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
        <p className="cp-note">Advisors are announced here only once they have formally joined. No names are listed before that — by design.</p>
      </section>
      <section className="cp-section cp-join">
        <h2>Join our advisory board</h2>
        <p>If you have built AI products, scaled consumer platforms, or led trust and safety — and you want to help build AI infrastructure from Egypt for the world — we would like to talk.</p>
        <a className="cp-cta cp-cta-big" href="mailto:hello@ceyo.si?subject=Ceyo%20Advisory%20Board">hello@ceyo.si</a>
      </section>
    </Shell>
  );
}

const NEWS: Array<[string, string, string]> = [
  ["December 11, 2026", "Accepted into the Nimble startup program", "Ceyo joins Nimble's startup program, bringing production-grade web search and extraction to every bot. Search and page reading now run on Nimble."],
  ["December 11, 2026", "7-day free Plus trial", "New users can try the full Plus plan free for 7 days — no card required. After the trial, stay free or subscribe; nothing is charged automatically."],
  ["December 11, 2026", "Ceyo on Meta", "Ceyo's official Facebook Page and Meta business presence are live as we prepare our first campaigns."],
  ["December 7, 2026", "Ceyo opens to the public", "Free to start, no card: one personal bot, renewing daily allowance, and plans at $20, $60 and $120 a month."],
  ["November 30, 2026", "Ceyo is founded", "Hamza Hassan Elgzairy starts building Ceyo — personal AI bot teams that do real work end to end — from Egypt."],
];

function News() {
  return (
    <Shell slug="news" kicker="NEWS" heading="Company news"
      lede="Milestones as they happen — no inflated numbers, no announcements we have not shipped.">
      <section className="cp-news">
        {NEWS.map(([date, title, body]) => (
          <article className="cp-card" key={title}>
            <p className="cp-date">{date}</p>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </section>
      <p className="cp-note">Press and partnership enquiries: <a href="mailto:hello@ceyo.si">hello@ceyo.si</a></p>
    </Shell>
  );
}

function Contact() {
  const channels: Array<[string, string, string]> = [
    ["General & partnerships", "hello@ceyo.si", "mailto:hello@ceyo.si"],
    ["Product support", "support@ceyo.si", "mailto:support@ceyo.si"],
    ["X (Twitter)", "@ceyo_ai", "https://x.com/ceyo_ai"],
    ["Instagram", "@ceyoai", "https://www.instagram.com/ceyoai"],
    ["Reddit", "u/ceyoai", "https://www.reddit.com/user/ceyoai/"],
    ["Product Hunt", "@ceyoai", "https://www.producthunt.com/@ceyoai"],
    ["Founder on LinkedIn", "Hamza Hassan Elgzairy", "https://www.linkedin.com/in/hamzame"],
  ];
  return (
    <Shell slug="contact" kicker="CONTACT" heading="Talk to us"
      lede="Ceyo is operated by Megsy LLC. The fastest way to reach a human is email — tell us what happened, the page involved and the approximate time. Never send a password, sign-in code or full card number.">
      <section className="cp-grid">
        {channels.map(([label, value, href]) => (
          <article className="cp-card" key={label}>
            <h3>{label}</h3>
            <p><a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{value}</a></p>
          </article>
        ))}
      </section>
      <section className="cp-section">
        <h2>Before you write</h2>
        <ul className="cp-list">
          <li><strong>Billing:</strong> include the purchase date, payment provider and receipt reference. See <a href="/subscription-terms">Subscription Terms</a>.</li>
          <li><strong>Privacy &amp; account requests:</strong> write from your account email where possible. See <a href="/privacy">Privacy Policy</a>.</li>
          <li><strong>Security reports:</strong> describe the page and reproducible steps without exposing anyone's data. See <a href="/security">Security</a>.</li>
        </ul>
      </section>
    </Shell>
  );
}

const PAGES: Record<CompanySlug, () => ReactNode> = { about: About, research: Research, advisors: Advisors, news: News, contact: Contact };

export default function CompanyPage({ slug }: { slug: CompanySlug }) {
  const Page = PAGES[slug];
  return <>{Page()}</>;
}
