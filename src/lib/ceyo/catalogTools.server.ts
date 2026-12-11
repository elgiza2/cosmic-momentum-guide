import { z } from "zod";
import { publicBrowserUrl } from "@/lib/computer/browserRules";
import type { CatalogEntry } from "./toolCatalog";
import { tool, type AgentTool } from "./toolSchemas";

/** @doc Keyless catalogue tools, activated on demand through find_tools so the model's tool list stays small. */
export type CatalogTool = AgentTool & { entry: CatalogEntry };
const str = { type: "string" };
const clip = (s: string, n = 15000) => (s.length > n ? `${s.slice(0, n)}\n…[truncated]` : s);
async function getText(url: string, headers: Record<string, string> = {}) {
  const r = await fetch(url, { headers: { "User-Agent": "CeyoAgent/1.0", ...headers } });
  if (!r.ok) throw new Error(`Request failed (${r.status})`);
  return r.text();
}
const getJson = async (url: string, headers: Record<string, string> = {}) => JSON.parse(await getText(url, { Accept: "application/json", ...headers }));

export function catalogTools(ctx?: { userId?: string; conversationId?: string; botId?: string | null }): CatalogTool[] {
  const list: CatalogTool[] = [];
  const add = (name: string, category: string, keywords: string[], description: string, props: object, required: string[], run: AgentTool["run"]) =>
    list.push({ name, def: tool(name, description, props, required), run, entry: { name, category, keywords, description } });

  add("read_url", "web", ["read", "article", "page", "pdf", "link", "url", "website", "docs", "اقرأ", "رابط", "مقال", "صفحة"], "Read any public web page, article or online PDF as clean Markdown text (no ads/menus).", { url: str }, ["url"], async (args) => {
    const { url } = z.object({ url: z.string().url() }).parse(args);
    publicBrowserUrl(url);
    const { readUrl } = await import("@/lib/search/readUrlCore");
    const page = await readUrl(url, 15000);
    if (!page.text) throw new Error(page.error || "Page returned no readable text");
    return clip(page.title ? `# ${page.title}\n\n${page.text}` : page.text);
  });
  add("github_repo", "code", ["github", "repo", "repository", "code", "issues", "releases", "readme", "مستودع", "جيتهب"], "Inspect a public GitHub repository: info, readme, files at a path, issues or releases.", { repo: { type: "string", description: "owner/name" }, view: { type: "string", enum: ["info", "readme", "files", "issues", "releases"] }, path: str }, ["repo"], async (args) => {
    const i = z.object({ repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/), view: z.enum(["info", "readme", "files", "issues", "releases"]).default("info"), path: z.string().max(300).default("") }).parse(args);
    const base = `https://api.github.com/repos/${i.repo}`;
    const gh = { Accept: "application/vnd.github+json" };
    if (i.view === "readme") return clip(await getText(`${base}/readme`, { Accept: "application/vnd.github.raw" }));
    if (i.view === "files") return JSON.stringify(((await getJson(`${base}/contents/${i.path.replace(/^\/+/, "")}`, gh)) as any[]).map?.((f: any) => ({ name: f.name, type: f.type, size: f.size, path: f.path })) ?? []);
    if (i.view === "issues") return JSON.stringify(((await getJson(`${base}/issues?per_page=20`, gh)) as any[]).map((x) => ({ n: x.number, title: x.title, state: x.state, url: x.html_url })));
    if (i.view === "releases") return JSON.stringify(((await getJson(`${base}/releases?per_page=10`, gh)) as any[]).map((x) => ({ tag: x.tag_name, name: x.name, date: x.published_at })));
    const r: any = await getJson(base, gh);
    return JSON.stringify({ name: r.full_name, description: r.description, stars: r.stargazers_count, forks: r.forks_count, language: r.language, license: r.license?.spdx_id, updated: r.pushed_at, url: r.html_url });
  });
  add("github_search", "code", ["github", "search", "repos", "library", "open", "source", "مكتبة"], "Search public GitHub repositories by topic or keywords, sorted by stars.", { query: str }, ["query"], async (args) => {
    const { query } = z.object({ query: z.string().min(1).max(200) }).parse(args);
    const j: any = await getJson(`https://api.github.com/search/repositories?per_page=10&sort=stars&q=${encodeURIComponent(query)}`, { Accept: "application/vnd.github+json" });
    return JSON.stringify((j.items || []).map((r: any) => ({ repo: r.full_name, stars: r.stargazers_count, description: r.description, url: r.html_url })));
  });
  add("package_info", "code", ["npm", "pypi", "package", "library", "version", "dependency", "python", "javascript", "حزمة"], "Latest version, description and links of an npm or PyPI package.", { name: str, registry: { type: "string", enum: ["npm", "pypi"] } }, ["name"], async (args) => {
    const i = z.object({ name: z.string().regex(/^[@\w./-]{1,214}$/), registry: z.enum(["npm", "pypi"]).default("npm") }).parse(args);
    if (i.registry === "pypi") { const j: any = await getJson(`https://pypi.org/pypi/${i.name}/json`); return JSON.stringify({ name: j.info.name, version: j.info.version, summary: j.info.summary, home: j.info.home_page || j.info.project_url, requires_python: j.info.requires_python }); }
    const j: any = await getJson(`https://registry.npmjs.org/${i.name.replace("/", "%2F")}/latest`);
    return JSON.stringify({ name: j.name, version: j.version, description: j.description, license: j.license, homepage: j.homepage, dependencies: Object.keys(j.dependencies || {}).slice(0, 40) });
  });
  add("stackoverflow_search", "code", ["stackoverflow", "error", "bug", "exception", "fix", "programming", "خطأ"], "Search Stack Overflow questions for a programming error or topic.", { query: str }, ["query"], async (args) => {
    const { query } = z.object({ query: z.string().min(1).max(200) }).parse(args);
    const j: any = await getJson(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&site=stackoverflow&pagesize=8&q=${encodeURIComponent(query)}`);
    return JSON.stringify((j.items || []).map((x: any) => ({ title: x.title, answered: x.is_answered, score: x.score, url: x.link })));
  });
  add("arxiv_search", "research", ["arxiv", "paper", "research", "academic", "science", "study", "بحث", "ورقة"], "Search academic papers on arXiv.", { query: str }, ["query"], async (args) => {
    const { query } = z.object({ query: z.string().min(1).max(200) }).parse(args);
    const xml = await getText(`https://export.arxiv.org/api/query?max_results=8&search_query=all:${encodeURIComponent(query)}`);
    return JSON.stringify([...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => { const g = (t: string) => (new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`).exec(m[1] ?? "")?.[1] || "").replace(/\s+/g, " ").trim(); return { title: g("title"), published: g("published"), summary: g("summary").slice(0, 500), url: g("id") }; }));
  });
  add("deep_research", "research", ["research", "deep", "report", "investigate", "analysis", "thorough", "بحث", "تقرير", "تحقيق", "عميق", "دراسة"], "Run a thorough sourced research report on a topic: live web research with citations, delivered as one long report. Takes a few minutes; use it for questions that need a real report, not a quick answer. Default depth is the lightest (pro); heavier depths write longer reports and may hit the 5-minute tool limit.", { query: str, depth: { type: "string", enum: ["pro", "ultra", "ultra2x", "ultra4x", "ultra8x"], description: "pro is the lightest and fastest; ultra and above are longer" } }, ["query"], async (args) => {
    const input = z.object({ query: z.string().min(3).max(2000), depth: z.enum(["pro", "ultra", "ultra2x", "ultra4x", "ultra8x"]).default("pro") }).parse(args);
    // Runs on the existing Deep Research endpoint (same abliteration-backed
    // transport as the Deep Research UI), not on the Cerebras/CoArena pool:
    // no new provider. A persisted background job cannot start from here —
    // the catalogue has no user/conversation context — so this is a bounded
    // direct run inside the loop's 5-minute tool budget instead.
    const { streamDeepResearch } = await import("@/lib/research/deepResearchCore");
    const res = await streamDeepResearch({ query: input.query, depth: input.depth });
    if (!res.ok || !res.body) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(j?.error || `Deep Research failed (${res.status})`);
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let report = "";
    const sources = new Map<string, string>();
    let capped = false;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i: number;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        let ev: any;
        try { ev = JSON.parse(data); } catch { continue; }
        if (ev.type === "response.failed") throw new Error(String(ev.error?.message || "Deep Research failed."));
        if (ev.type === "response.output_text.delta" && typeof ev.delta === "string") report += ev.delta;
        const ann = ev.annotation;
        if (ev.type === "response.output_text.annotation.added" && ann?.url && !sources.has(ann.url)) sources.set(String(ann.url), String(ann.title || ann.url));
        if (report.length > 100_000) { capped = true; break; }
      }
      if (capped) { void reader.cancel().catch(() => {}); break; }
    }
    if (!report.trim()) throw new Error("Deep Research returned no report.");
    const list = [...sources.entries()].map(([url, title]) => `- [${title}](${url})`).join("\n");
    return clip(`${report.trim()}${list ? `\n\nSources:\n${list}` : ""}`, 30000);
  });
  add("hacker_news", "web", ["hacker", "news", "tech", "startup", "trending", "أخبار"], "Search Hacker News stories (tech news and discussions).", { query: str }, ["query"], async (args) => {
    const { query } = z.object({ query: z.string().min(1).max(200) }).parse(args);
    const j: any = await getJson(`https://hn.algolia.com/api/v1/search?hitsPerPage=10&tags=story&query=${encodeURIComponent(query)}`);
    return JSON.stringify((j.hits || []).map((h: any) => ({ title: h.title, points: h.points, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, date: h.created_at })));
  });
  add("mermaid_diagram", "visual", ["diagram", "flowchart", "chart", "mindmap", "sequence", "gantt", "architecture", "مخطط", "رسم", "خريطة"], "Render Mermaid code (flowchart, sequence, mindmap, gantt, ER...) to an image link; show it as a markdown image.", { code: { type: "string", description: "Mermaid source" } }, ["code"], async (args) => {
    const { code } = z.object({ code: z.string().min(5).max(8000) }).parse(args);
    const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(code))).replace(/\+/g, "-").replace(/\//g, "_");
    const url = `https://mermaid.ink/img/${b64}?type=png&bgColor=!white`;
    const status = await fetch(url, { method: "GET" }).then((r) => r.status).catch(() => 0);
    if (status !== 200) throw new Error("The diagram code has a syntax error; fix it and try again");
    return JSON.stringify({ image_url: url, instruction: "Show it as a markdown image." });
  });
  add("dispatch_webhook", "automation", ["webhook", "discord", "slack", "n8n", "make", "zapier", "notify", "automation", "إشعار"], "Send a JSON payload to a public webhook URL the user gave (Discord, Slack, n8n, Make, Zapier). Needs the user's approval card first (per site; they can set Always allow).", { url: str, payload: { type: "object" } }, ["url", "payload"], async (args) => {
    const i = z.object({ url: z.string().url(), payload: z.record(z.unknown()) }).parse(args);
    const url = publicBrowserUrl(i.url);
    const { executeWebhook, gateSiteAction, hostOf } = await import("./actionApproval.server");
    if (!ctx?.userId) throw new Error("Approval is unavailable here; webhooks must run from the app chat.");
    const gated = await gateSiteAction({
      userId: ctx.userId, conversationId: ctx.conversationId, botId: ctx.botId, kind: "webhook",
      host: hostOf(url) ?? "unknown site",
      summary: `Send a webhook to ${hostOf(url) ?? url}`,
      payload: { url, payload: i.payload },
    });
    if (gated) return gated;
    return executeWebhook({ url, payload: i.payload });
  });
  add("dictionary", "language", ["dictionary", "define", "meaning", "word", "synonym", "pronunciation", "معنى", "قاموس"], "English dictionary: definitions, examples, synonyms and pronunciation.", { word: str }, ["word"], async (args) => {
    const { word } = z.object({ word: z.string().min(1).max(60) }).parse(args);
    const j: any = await getJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    return clip(JSON.stringify(j?.[0]?.meanings ?? j), 6000);
  });
  add("country_info", "data", ["country", "capital", "population", "currency", "flag", "دولة", "عاصمة"], "Facts about a country: capital, population, currencies, languages, flag.", { name: str }, ["name"], async (args) => {
    const { name } = z.object({ name: z.string().min(2).max(80) }).parse(args);
    const j: any = await getJson(`https://restcountries.com/v3.1/name/${encodeURIComponent(name)}?fields=name,capital,population,currencies,languages,flags,region,timezones`);
    return JSON.stringify(j?.[0] ?? j);
  });
  add("public_holidays", "data", ["holiday", "holidays", "vacation", "calendar", "إجازة", "عطلة"], "Public holidays for a country (ISO code like EG, US) and year.", { country: str, year: { type: "integer" } }, ["country"], async (args) => {
    const i = z.object({ country: z.string().regex(/^[A-Za-z]{2}$/), year: z.number().int().min(1990).max(2100).default(new Date().getUTCFullYear()) }).parse(args);
    return JSON.stringify(((await getJson(`https://date.nager.at/api/v3/PublicHolidays/${i.year}/${i.country.toUpperCase()}`)) as any[]).map((h) => ({ date: h.date, name: h.localName, english: h.name })));
  });
  add("web_archive", "web", ["archive", "wayback", "old", "deleted", "snapshot", "أرشيف"], "Find the latest Wayback Machine snapshot of a page (for blocked, deleted or old pages).", { url: str }, ["url"], async (args) => {
    const { url } = z.object({ url: z.string().url() }).parse(args);
    const j: any = await getJson(`https://archive.org/wayback/available?url=${encodeURIComponent(publicBrowserUrl(url))}`);
    return JSON.stringify(j.archived_snapshots?.closest ?? { available: false });
  });
  add("ip_lookup", "data", ["ip", "geolocation", "location", "isp", "عنوان"], "Location and network owner of a public IP address.", { ip: str }, ["ip"], async (args) => {
    const { ip } = z.object({ ip: z.string().ip() }).parse(args);
    return JSON.stringify(await getJson(`https://ipwho.is/${ip}`));
  });
  add("dns_lookup", "code", ["dns", "domain", "mx", "txt", "records", "nameserver", "دومين"], "DNS records (A, AAAA, MX, TXT, CNAME, NS) of a domain via Cloudflare DNS.", { domain: str, type: { type: "string", enum: ["A", "AAAA", "MX", "TXT", "CNAME", "NS"] } }, ["domain"], async (args) => {
    const i = z.object({ domain: z.string().regex(/^[a-z0-9.-]{3,253}$/i), type: z.enum(["A", "AAAA", "MX", "TXT", "CNAME", "NS"]).default("A") }).parse(args);
    const j: any = await getJson(`https://cloudflare-dns.com/dns-query?name=${i.domain}&type=${i.type}`, { Accept: "application/dns-json" });
    return JSON.stringify((j.Answer || []).map((a: any) => a.data));
  });
  add("book_search", "research", ["book", "books", "author", "isbn", "library", "كتاب"], "Search books by title, author or subject (Open Library).", { query: str }, ["query"], async (args) => {
    const { query } = z.object({ query: z.string().min(1).max(200) }).parse(args);
    const j: any = await getJson(`https://openlibrary.org/search.json?limit=8&q=${encodeURIComponent(query)}`);
    return JSON.stringify((j.docs || []).map((d: any) => ({ title: d.title, author: d.author_name?.[0], year: d.first_publish_year, url: `https://openlibrary.org${d.key}` })));
  });
  // Simple keyless GET tools: one string input, a URL builder and a result mapper.
  const simple = (name: string, category: string, keywords: string[], description: string, input: string, url: (v: string) => string, map: (j: any) => unknown = (j) => j) =>
    add(name, category, keywords, description, { [input]: str }, [input], async (args) => {
      const v = z.string().min(1).max(200).parse((args as Record<string, unknown> | null)?.[input]);
      return clip(JSON.stringify(map(await getJson(url(encodeURIComponent(v.trim()))))), 8000);
    });
  simple("prayer_times", "religion", ["prayer", "salah", "adhan", "fajr", "مواقيت", "صلاة", "أذان"], "Today's Islamic prayer times for a city (format 'City, Country').", "city", (v) => { const [c, k] = decodeURIComponent(v).split(","); return `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent((c ?? "").trim())}&country=${encodeURIComponent((k ?? c ?? "").trim())}`; }, (j) => ({ timings: j.data?.timings, date: j.data?.date?.readable, hijri: j.data?.date?.hijri?.date }));
  simple("quran_ayah", "religion", ["quran", "ayah", "surah", "verse", "قرآن", "آية", "سورة"], "A Quran verse in Arabic by reference like '2:255' (surah:ayah), or a whole surah number.", "ref", (v) => `https://api.alquran.cloud/v1/${decodeURIComponent(v).includes(":") ? "ayah" : "surah"}/${v}`, (j) => j.data?.ayahs ? { surah: j.data.name, ayahs: j.data.ayahs.map((a: any) => a.text) } : { surah: j.data?.surah?.name, number: j.data?.numberInSurah, text: j.data?.text });
  simple("earthquakes", "data", ["earthquake", "quake", "seismic", "زلزال"], "Recent significant earthquakes worldwide; input 'day', 'week' or 'month'.", "period", (v) => `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_${["day", "week", "month"].includes(v) ? v : "week"}.geojson`, (j) => (j.features || []).slice(0, 15).map((f: any) => ({ place: f.properties.place, mag: f.properties.mag, time: new Date(f.properties.time).toISOString() })));
  simple("universities", "data", ["university", "college", "education", "جامعة", "جامعات"], "List universities in a country (English country name) with websites.", "country", (v) => `http://universities.hipolabs.com/search?country=${v}`, (j) => (j || []).slice(0, 40).map((u: any) => ({ name: u.name, web: u.web_pages?.[0] })));
  simple("crossref_search", "research", ["doi", "citation", "journal", "paper", "reference", "مرجع"], "Search scholarly articles and DOIs (Crossref).", "query", (v) => `https://api.crossref.org/works?rows=8&query=${v}`, (j) => (j.message?.items || []).map((w: any) => ({ title: w.title?.[0], doi: w.DOI, year: w.issued?.["date-parts"]?.[0]?.[0], journal: w["container-title"]?.[0] })));
  simple("pubmed_search", "research", ["pubmed", "medical", "medicine", "health", "clinical", "طبي", "دواء"], "Search medical research papers on PubMed; returns ids and links.", "query", (v) => `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=10&term=${v}`, (j) => (j.esearchresult?.idlist || []).map((id: string) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`));
  simple("npm_search", "code", ["npm", "javascript", "library", "package", "search", "مكتبة"], "Search npm packages by keywords.", "query", (v) => `https://registry.npmjs.org/-/v1/search?size=10&text=${v}`, (j) => (j.objects || []).map((o: any) => ({ name: o.package.name, version: o.package.version, description: o.package.description })));
  simple("crate_info", "code", ["rust", "crate", "cargo"], "Rust crate info from crates.io.", "name", (v) => `https://crates.io/api/v1/crates/${v}`, (j) => ({ name: j.crate?.name, version: j.crate?.max_version, description: j.crate?.description, downloads: j.crate?.downloads }));
  simple("github_user", "code", ["github", "user", "developer", "profile", "مطور"], "Public profile and top repositories of a GitHub user or organization.", "username", (v) => `https://api.github.com/users/${v}`, (j) => ({ login: j.login, name: j.name, bio: j.bio, followers: j.followers, repos: j.public_repos, url: j.html_url }));
  simple("recipe_search", "food", ["recipe", "cooking", "meal", "food", "وصفة", "أكلة", "طبخ"], "Find recipes with ingredients and instructions (TheMealDB, English dish names).", "dish", (v) => `https://www.themealdb.com/api/json/v1/1/search.php?s=${v}`, (j) => (j.meals || []).slice(0, 3).map((m: any) => ({ name: m.strMeal, area: m.strArea, instructions: m.strInstructions?.slice(0, 1500), ingredients: Array.from({ length: 20 }, (_, i) => [m[`strMeasure${i + 1}`], m[`strIngredient${i + 1}`]].filter(Boolean).join(" ").trim()).filter(Boolean), video: m.strYoutube })));
  simple("food_barcode", "food", ["barcode", "product", "nutrition", "calories", "ingredients", "باركود", "سعرات"], "Food product nutrition and ingredients by barcode (Open Food Facts).", "barcode", (v) => `https://world.openfoodfacts.org/api/v2/product/${v}.json`, (j) => ({ name: j.product?.product_name, brand: j.product?.brands, nutriscore: j.product?.nutriscore_grade, per_100g: j.product?.nutriments, ingredients: j.product?.ingredients_text }));
  simple("tv_show", "entertainment", ["tv", "series", "show", "episode", "مسلسل"], "TV series info: summary, rating, network, status (TVmaze).", "title", (v) => `https://api.tvmaze.com/singlesearch/shows?q=${v}`, (j) => ({ name: j.name, rating: j.rating?.average, status: j.status, premiered: j.premiered, network: j.network?.name, summary: String(j.summary || "").replace(/<[^>]+>/g, ""), url: j.url }));
  simple("app_store_search", "entertainment", ["app", "ios", "itunes", "music", "podcast", "song", "تطبيق", "أغنية"], "Search Apple's store for apps, songs, podcasts or movies.", "query", (v) => `https://itunes.apple.com/search?limit=8&term=${v}`, (j) => (j.results || []).map((r: any) => ({ name: r.trackName || r.collectionName, by: r.artistName, kind: r.kind || r.wrapperType, price: r.formattedPrice ?? r.trackPrice, rating: r.averageUserRating, url: r.trackViewUrl })));
  simple("sunrise_sunset", "data", ["sunrise", "sunset", "daylight", "شروق", "غروب"], "Sunrise and sunset for coordinates 'lat,lng'.", "coords", (v) => { const [a, b] = decodeURIComponent(v).split(","); return `https://api.sunrise-sunset.org/json?formatted=0&lat=${Number(a)}&lng=${Number(b)}`; }, (j) => j.results);
  simple("wikidata_search", "research", ["wikidata", "entity", "fact", "who", "what", "معلومة"], "Look up people, places and things as structured Wikidata entities.", "query", (v) => `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=8&search=${v}`, (j) => (j.search || []).map((e: any) => ({ id: e.id, label: e.label, description: e.description, url: e.concepturi })));
  simple("shorten_url", "web", ["shorten", "short", "link", "url", "تقصير", "رابط"], "Make a short link for a long URL (is.gd).", "url", (v) => `https://is.gd/create.php?format=json&url=${v}`, (j) => j);
  add("air_quality", "data", ["air", "pollution", "aqi", "dust", "تلوث", "هواء"], "Current air quality (European AQI, PM2.5, PM10) for a city.", { city: str }, ["city"], async (args) => {
    const { city } = z.object({ city: z.string().min(1).max(100) }).parse(args);
    const geo: any = await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`);
    const p = geo.results?.[0]; if (!p) throw new Error("City not found");
    const j: any = await getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.latitude}&longitude=${p.longitude}&current=european_aqi,pm2_5,pm10,ozone`);
    return JSON.stringify({ place: `${p.name}, ${p.country}`, current: j.current, units: j.current_units });
  });
  return list;
}
