import { supabase } from "@/integrations/supabase/client";

export async function loadArtifact(id: string) {
  const { data, error } = await supabase.from("agent_artifacts").select("storage_path,mime,name").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this file");
  if (!data) return null;
  const result = await supabase.storage.from("agent-artifacts").download(data.storage_path);
  if (result.error || !result.data) throw new Error("Could not download this file");
  return { blob: result.data, mime: data.mime, name: data.name };
}

/** Load a file the bot saved, by its file name, for inline display (a model
 *  pasting `![alt](/home/user/x.png)` in its reply). Owner RLS scopes both
 *  lookups. Returns null when nothing matches. */
export async function loadSavedFileByName(name: string) {
  const base = name.split(/[\\/]/).pop() || name;
  const art = (await supabase.from("agent_artifacts").select("id").eq("name", base).order("created_at", { ascending: false }).limit(1).maybeSingle()).data;
  if (art) {
    const artifact = await loadArtifact(art.id).catch(() => null);
    if (artifact) return artifact;
  }
  const { data } = await supabase.from("agent_documents").select("content,mime,name").eq("name", base).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  return { blob: new Blob([data.content], { type: `${data.mime || "text/plain"};charset=utf-8` }), mime: data.mime || "text/plain", name: data.name || base };
}
function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Download a file the bot saved, by id or (for links in a reply) by its file name. Owner RLS scopes both lookups. */
export async function downloadSavedFile(ref: { id?: string; name: string }) {
  const base = ref.name.split(/[\\/]/).pop() || ref.name;
  if (ref.id) {
    const artifact = await loadArtifact(ref.id).catch(() => null);
    if (artifact) return saveBlob(artifact.blob, artifact.name || base);
  }
  // An id that resolves to nothing (e.g. a "file:<path>" pseudo-id from a chat
  // card) must not skip the by-name lookup: fall through to it instead.
  const art = (await supabase.from("agent_artifacts").select("id").eq("name", base).order("created_at", { ascending: false }).limit(1).maybeSingle()).data;
  if (art) { const artifact = await loadArtifact(art.id); if (artifact) return saveBlob(artifact.blob, artifact.name || base); }
  const query = supabase.from("agent_documents").select("content,mime,name");
  const { data } = await (ref.id ? query.eq("id", ref.id) : query.eq("name", base).order("created_at", { ascending: false }).limit(1)).maybeSingle();
  if (!data) throw new Error("Could not find this file");
  saveBlob(new Blob([data.content], { type: `${data.mime || "text/plain"};charset=utf-8` }), data.name || base);
}
