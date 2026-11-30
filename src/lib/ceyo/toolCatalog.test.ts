import { describe, expect, it } from "vitest";
import { searchCatalog, type CatalogEntry } from "./toolCatalog";

const entries: CatalogEntry[] = [
  { name: "read_url", category: "web", keywords: ["article", "page", "pdf", "رابط"], description: "Read any web page as clean text" },
  { name: "github_repo", category: "code", keywords: ["github", "repository", "issues"], description: "Inspect a GitHub repository" },
  { name: "mermaid_diagram", category: "visual", keywords: ["diagram", "flowchart", "مخطط"], description: "Draw a diagram image" },
];

describe("searchCatalog", () => {
  it("returns the matching tool first", () => {
    expect(searchCatalog(entries, "open this github repository")[0]?.name).toBe("github_repo");
  });
  it("matches Arabic keywords", () => {
    expect(searchCatalog(entries, "ارسم مخطط")[0]?.name).toBe("mermaid_diagram");
  });
  it("returns nothing for unrelated or empty queries and caps results", () => {
    expect(searchCatalog(entries, "")).toEqual([]);
    expect(searchCatalog(entries, "zzzz")).toEqual([]);
    expect(searchCatalog(entries, "page github diagram", 2)).toHaveLength(2);
  });
});
