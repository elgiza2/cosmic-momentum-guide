/** @doc Searchable tool catalogue: tools here are hidden from the model until find_tools activates the best matches. Pure and client-safe. */
export type CatalogEntry = { name: string; category: string; keywords: string[]; description: string };

const words = (s: string) => s.toLowerCase().normalize("NFKC").split(/[^\p{L}\p{N}_]+/u).filter((w) => w.length > 1);

/** Rank entries for a query: exact name > keyword > description word overlap. Runs in well under 1 ms for thousands of entries. */
export function searchCatalog(entries: CatalogEntry[], query: string, limit = 5): CatalogEntry[] {
  const q = words(query);
  if (!q.length) return [];
  const scored = entries.map((e) => {
    const name = e.name.toLowerCase();
    const keys = e.keywords.map((k) => k.toLowerCase());
    const desc = new Set(words(e.description));
    let score = 0;
    for (const w of q) {
      if (name === w) score += 10;
      else if (name.includes(w)) score += 4;
      if (keys.some((k) => k === w)) score += 5;
      else if (keys.some((k) => k.includes(w) || w.includes(k))) score += 2;
      if (desc.has(w)) score += 1;
      if (e.category.toLowerCase() === w) score += 2;
    }
    return { e, score };
  });
  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, Math.max(1, Math.min(limit, 8))).map((s) => s.e);
}
