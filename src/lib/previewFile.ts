import { supabase } from "@/integrations/supabase/client";
import { loadArtifact } from "@/lib/computer/artifactClient";

/** A saved file ready to render: either a binary blob URL (artifacts and
 *  binary documents) or the stored text of a document row. */
export type PreviewFileData =
  | { kind: "binary"; url: string; mime: string; name: string }
  | { kind: "text"; content: string; mime: string; name: string };

/** Load a saved file by its document/artifact id. Binary artifacts win;
 *  otherwise the agent_documents row supplies the text. Returns null when
 *  the id resolves to nothing (e.g. a "file:<name>" pseudo-id from a chat
 *  card). The caller owns the object URL and must revoke it on unmount. */
export async function loadPreviewFile(id: string, fallbackName: string): Promise<PreviewFileData | null> {
  const artifact = await loadArtifact(id).catch(() => null);
  if (artifact) return { kind: "binary", url: URL.createObjectURL(artifact.blob), mime: artifact.mime, name: artifact.name || fallbackName };
  const { data, error } = await supabase.from("agent_documents").select("content,mime,name").eq("id", id).maybeSingle();
  if (error || !data) return null;
  return { kind: "text", content: data.content ?? "", mime: data.mime || "text/plain", name: data.name || fallbackName };
}

/** Turn stored text (e.g. an SVG document) into a blob URL for <img>. */
export function textToObjectUrl(content: string, mime: string): string {
  return URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
}
