/** Builds the full Ceyo landing document (same design everywhere): main page, pricing and language/country pages. */
import template from "./ceyo-landing.html?raw";
import orbCss from "@/styles/agent.css?raw";
import skyPainting from "@/assets/landing/sky-painting.jpg";
import { LANDING_COPY } from "./landingContent";
import type { PageLang as LandingLang } from "./localePages";
import { PLAN_DAILY_TOKEN_LIMITS, PLAN_PRICES } from "@/lib/payments/plans";
import { LANG_NAMES, PAGE_LANGS, countryName, type Country } from "./localePages";
import { LANDING_I18N } from "./landingI18n";
import { COUNTRY_PROFILES } from "./countryProfiles";
import { footerPanels } from "@/components/countries/footerPanels";

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const orb = (color: string, size: number, state = "idle") => `<span class="o" data-c="${color}" data-s="${size}" data-st="${state}"></span>`;

export type LandingOptions = {
  lang: LandingLang;
  /** Builds a link into the web app for a path like /auth?mode=signup. */
  appLink: (path: string) => string;
  mode?: "home" | "pricing";
  country?: Country;
  /** SEO head for crawlable pages; omitted inside the app's preview frame. */
  seo?: { origin: string; path: string; alternates?: { hreflang: string; path: string }[] };
};

type Extra = Record<string, string>;
export const LANDING_EXTRA: Record<string, Extra> = {
  en: {
    plansTitle: "Plans for your next project",
    plansBody: "The free plan gives you 50,000 tokens a day with one bot, no card needed. Paid plans raise the daily limit: Plus 250,000, Pro 500,000, Ultra 1,000,000 tokens a day.",
    note: "Prices in USD. Local currency and payment methods are shown at checkout. Every plan is also available yearly.",
    month: "/month", yearly: "or ${p}/year, billed annually", monthly: "Billed monthly",
    choose: "Start free", dailyTokens: "{n} tokens a day",
    pricingEyebrow: "Plans and free plan", pricingBody: "See everything Ceyo bots can do and pick a plan. Start free — 50,000 tokens a day, no card needed.",
    inCountry: "Ceyo in {c}",
    countryBody: "Personal AI bots for people and teams in {c}. Each bot has its own cloud computer, browses the web, writes code and keeps working while your phone is off.",
    title: "Ceyo — Your Personal Bots and Group Chats", pricingTitle: "Ceyo Pricing — Plans and free plan",
    countryTitle: "Ceyo in {c} — Personal AI bots and agents",
    desc: "Ceyo personal bots work on complete projects with their own cloud computers, specialist teams, 1,000+ app connections and calls. Free plan: 50,000 tokens a day, no card needed.",
    elsewhere: "Ceyo around the world", languages: "Languages", pricingMenu: "Pricing",
  },
  ar: {
    plansTitle: "باقات لمشروعك الجاي",
    plansBody: "الباقة المجانية بتديك 50,000 توكن في اليوم مع روبوت واحد، من غير بطاقة. الباقات المدفوعة بترفع الحد اليومي: Plus بـ 250,000، وPro بـ 500,000، وUltra بـ 1,000,000 توكن في اليوم.",
    note: "الأسعار بالدولار. العملة المحلية وطرق الدفع بتظهر وقت الدفع. كل الباقات متاحة كمان باشتراك سنوي.",
    month: "/شهريًا", yearly: "أو ${p} في السنة", monthly: "بيتجدد شهريًا",
    choose: "ابدأ مجانًا", dailyTokens: "{n} توكن في اليوم",
    pricingEyebrow: "الباقات والباقة المجانية", pricingBody: "اتعرف على كل اللي روبوتات Ceyo تقدر تعمله واختار باقتك. ابدأ مجانًا — 50,000 توكن في اليوم، من غير بطاقة.",
    inCountry: "Ceyo في {c}",
    countryBody: "روبوتات ذكاء اصطناعي شخصية للأفراد والفرق في {c}. كل روبوت ليه كمبيوتر سحابي خاص، بيتصفح النت ويكتب كود ويكمل شغله حتى وموبايلك مقفول.",
    title: "Ceyo — روبوتاتك الشخصية ومجموعاتك", pricingTitle: "أسعار Ceyo — الباقات والباقة المجانية",
    countryTitle: "Ceyo في {c} — روبوتات ووكلاء ذكاء اصطناعي شخصية",
    desc: "روبوتات Ceyo الشخصية بتخلّص مشاريع كاملة بكمبيوتر سحابي لكل روبوت، وفرق متخصصة، وربط بأكتر من 1000 تطبيق ومكالمات. الباقة المجانية: 50,000 توكن في اليوم، من غير بطاقة.",
    elsewhere: "Ceyo حول العالم", languages: "اللغات", pricingMenu: "الأسعار",
  },
};

const fill = (v: string, k: string, x: string | number) => v.split(`{${k}}`).join(String(x));

export function buildLandingHtml(o: LandingOptions): string {
  const { lang } = o;
  const t = LANDING_EXTRA[lang] ?? LANDING_I18N[lang]?.extra ?? LANDING_EXTRA.en;
  const ar = lang === "ar";
  const rtl = ar;
  const copy = LANDING_COPY[lang as "en" | "ar"] ?? LANDING_I18N[lang]?.copy ?? LANDING_COPY.en;
  const cname = o.country ? countryName(o.country, lang, LANDING_I18N[lang]?.countries) : "";
  const values: Record<string, string> = { ...copy.text, skyPainting, appUrl: o.appLink("/auth?mode=signup") };
  if (o.country) { values.heroEyebrow = fill(t.inCountry, "c", cname); values.heroBody = fill(t.countryBody, "c", cname); }
  if (o.mode === "pricing") { values.heroEyebrow = ""; values.heroBody = t.pricingBody; }
  values.heroEyebrowTag = values.heroEyebrow ? `<p class="eyebrow">${esc(values.heroEyebrow)}</p>` : "";

  const pricing = (["plus", "pro", "ultra"] as const).map((tier) => {
    const p = PLAN_PRICES[tier];
    const name = tier[0].toUpperCase() + tier.slice(1);
    const href = o.appLink(`/auth?mode=signup&plan=${tier}&interval=monthly`);
    return `<article class="price-plan"><h3>${name}</h3><p class="price">$${p.monthly}<span>${t.month}</span></p><p class="annual">${esc(fill(t.dailyTokens ?? "{n} tokens a day", "n", PLAN_DAILY_TOKEN_LIMITS[tier].toLocaleString("en-US")))} · ${esc(p.yearly ? fill(t.yearly, "p", p.yearly) : t.monthly)}</p><a class="btn" href="${esc(href)}">${esc(t.choose)}</a></article>`;
  }).join("");
  const rows = copy.rows.map((r) => `<article class="story-row reveal"><h3>${orb(r.color, 34, "hello")}${esc(r.title)}</h3><div><p>${esc(r.body)}</p></div></article>`).join("");
  const colors = ["aurora", "ocean", "mint", "ember", "sun", "rose"];
  const faqs = copy.faqs.map((f, i) => `<details name="faq"><summary>${orb(colors[i % colors.length], 26)}<span class="q">${esc(f.q)}</span></summary><p>${esc(f.a)}</p></details>`).join("");

  let html = template
    .replace("Plans for your next project", esc(t.plansTitle))
    .replace("Start free — 50,000 tokens a day with one bot, no card needed. Paid plans raise the daily limit.", esc(t.plansBody))
    .replace(/Prices in USD\. Available checkout methods[^<]*/, esc(t.note))
    .replace('<a href="#pricing">Pricing</a>', `<a href="#pricing">${esc(t.pricingMenu)}</a>`);

  // Pricing page: plans come right after the hero.
  if (o.mode === "pricing") {
    const m = html.match(/<section class="section band" id="pricing">[\s\S]*?<\/section>\n?/);
    if (m) html = html.replace(m[0], "").replace('<section class="triptych"', `${m[0]}<section class="triptych"`);
  }

  // Country page: landmark photo + local audience and use cases.
  const prof = o.country ? COUNTRY_PROFILES[o.country.code] : undefined;
  if (prof) {
    const L = ar ? prof.ar : prof.en;
    const h = ar ? `Ceyo لـ${L.who} في ${cname}` : `Ceyo for ${L.who.toLowerCase()} in ${cname}`;
    const uses = L.uses.map((u, i) => `<li>${orb(colors[i % colors.length], 26)}<span>${esc(u)}</span></li>`).join("");
    const sec = `<section class="section" id="local"><div class="wrap local-grid reveal"><figure class="local-photo"><img src="${esc(prof.img)}" alt="${esc(prof.place)}, ${esc(cname)}" width="1200" height="630" loading="eager"><figcaption>${esc(prof.place)} · ${esc(L.city)}</figcaption></figure><div><h2>${esc(h)}</h2><ul class="local-uses">${uses}</ul><a class="btn" href="${esc(o.appLink("/auth?mode=signup"))}">${esc(values.startCta ?? "Start")}</a></div></div></section>`;
    html = html.replace('<section class="triptych"', `${sec}<section class="triptych"`);
  }

  // Crawlable links between every language and country page.
  if (o.seo) {
    const block = `<div class="f-links">${footerPanels({ labels: { world: ar ? "سيو حول العالم" : "SEO around the world", compare: ar ? "المقارنات" : "Comparisons", languages: t.languages }, langs: PAGE_LANGS.map((l) => ({ path: `/${l}${o.mode === "pricing" ? "/pricing" : ""}`, label: LANG_NAMES[l] })) })}</div>`;
    html = html.replace("</div>\n</footer>", `</div>\n${block}</footer>`).replace("</style>", ".f-links{position:relative;z-index:2;display:grid;gap:22px;padding:0 clamp(20px,5vw,64px) 40px}.f-links h3{font-size:13px;font-weight:500;opacity:.7;margin:0 0 10px;text-transform:uppercase;letter-spacing:.05em}.f-links div{display:flex;flex-wrap:wrap;gap:6px 18px}.f-links a{font-size:13px;opacity:.85}.f-links a:hover{opacity:1;text-decoration:underline}.local-grid{display:grid;gap:32px;align-items:center}@media(min-width:860px){.local-grid{grid-template-columns:1.1fr 1fr}}.local-photo{margin:0;border-radius:24px;overflow:hidden;background:var(--soft)}.local-photo img{width:100%;height:auto;display:block}.local-photo figcaption{padding:10px 14px;font-size:13px;color:var(--muted)}.local-uses{list-style:none;padding:0;margin:20px 0 24px;display:grid;gap:12px}.local-uses li{display:flex;gap:12px;align-items:center;font-size:17px}</style>");
  }

  html = html
    .replace("{{orbCss}}", `<style>${orbCss}</style>`)
    .replace("{{heroEyebrowTag}}", values.heroEyebrowTag)
    .replace("{{storyRows}}", rows).replace("{{pricingRows}}", pricing).replace("{{faqRows}}", faqs)
    .replace(/\{\{(\w+)\}\}/g, (_, k: string) => esc(values[k] ?? ""))
    .replace('<html lang="en">', `<html lang="${lang}" dir="${rtl ? "rtl" : "ltr"}">`)
    .replace("</head>", ar ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap"></head>' : "</head>");

  const title = o.country ? fill(t.countryTitle, "c", cname) : o.mode === "pricing" ? t.pricingTitle : t.title;
  const desc = o.country ? fill(t.countryBody, "c", cname) : o.mode === "pricing" ? t.pricingBody : t.desc;
  let head = `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}">`;
  if (o.seo) {
    const abs = (p: string) => `${o.seo!.origin}${p}`;
    // Social image: the country landmark photo when there is one, otherwise the 1200x630 social image.
    const ogImage = prof ? abs(prof.img) : `${o.seo.origin}/og-image.jpg`;
    head += `<meta property="og:image" content="${esc(ogImage)}"><meta name="twitter:image" content="${esc(ogImage)}">`;
    head += `<link rel="canonical" href="${esc(abs(o.seo.path))}"><meta property="og:url" content="${esc(abs(o.seo.path))}">`;
    head += (o.seo.alternates || []).map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${esc(abs(a.path))}">`).join("");
    const ld = [
      { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Ceyo", applicationCategory: "BusinessApplication", operatingSystem: "Web, Android", inLanguage: lang, description: desc, areaServed: o.country?.en, offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: PLAN_PRICES.plus.monthly, highPrice: PLAN_PRICES.ultra.monthly } },
      // The FAQ is already visible on the page (details elements above); mirror it as structured data.
      { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: copy.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Ceyo", item: abs("/") }, { "@type": "ListItem", position: 2, name: title, item: abs(o.seo.path) }] },
    ];
    head += ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("");
  }
  return html.replace("<title>Ceyo</title>", head);
}
