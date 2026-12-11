import { getSkill, type SkillEntry } from "./index";

/**
 * Lazy playbook loader: each skill's full text is its own chunk, loaded only
 * when the agent calls load_skill for that id — the same pattern as the
 * bundled i18n dictionaries. Nothing here is imported by the chat UI; only
 * the agent loop (server) uses it, so the 2.6 MB of playbook text never
 * reaches the browser bundle.
 */
const LOADERS = import.meta.glob<{ default: string }>("./content/*.md", { query: "?raw", import: "default" });

/** Full playbook text for one skill id, or null when the id is not in the library. */
export async function loadSkillContent(id: string): Promise<string | null> {
  const entry = getSkill(id.trim().toLowerCase());
  if (!entry) return null;
  const load = LOADERS[`./content/${entry.file}`];
  if (!load) return null;
  try {
    const mod = await load();
    // With `import: "default"` the loader resolves to the raw string itself;
    // without it, it resolves to a module with a .default string. Accept both.
    const text = typeof mod === "string" ? mod : (mod as { default?: unknown } | null)?.default;
    return typeof text === "string" && text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

/** Catalogue entry plus full text for one skill id, or null when unknown. */
export async function loadSkill(id: string): Promise<{ entry: SkillEntry; content: string } | null> {
  const entry = getSkill(id.trim().toLowerCase());
  if (!entry) return null;
  const content = await loadSkillContent(id);
  if (!content) return null;
  return { entry, content };
}
