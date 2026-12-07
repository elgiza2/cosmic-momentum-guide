import { z } from "zod";
import type { Computer } from "./e2b.server";

export const artifactInput = z.object({ path: z.string().min(1).max(500), name: z.string().min(1).max(200).regex(/^[^/\\]+$/), mime: z.string().min(1).max(150) });
/** Paths already delivered per computer, so the end-of-run sweep never attaches a file twice. */
export const exportedPaths = new WeakMap<Computer, Set<string>>();

/** Extension for a MIME type, so a saved file always has one. The agent often
 * exports bare titles ("Morning Bean Banner"), and every name-based branch in
 * chat (preview kind, download label, Library) keys off the extension. */
const EXT_FOR_MIME: Record<string, string> = {
  "image/png": ".png", "image/jpeg": ".jpg", "image/svg+xml": ".svg", "image/webp": ".webp", "image/gif": ".gif",
  "video/mp4": ".mp4", "video/webm": ".webm", "audio/mpeg": ".mp3", "audio/wav": ".wav",
  "application/pdf": ".pdf", "text/html": ".html", "text/plain": ".txt", "text/csv": ".csv",
  "application/json": ".json", "application/zip": ".zip",
};
export function nameWithExtension(name: string, mime: string): string {
  if (/\.[a-z0-9]{1,10}$/i.test(name)) return name;
  const ext = EXT_FOR_MIME[mime.toLowerCase()];
  if (!ext) return name;
  return `${name.slice(0, 200 - ext.length)}${ext}`;
}

export async function exportArtifact(computer: Computer, userId: string, raw: unknown, botId?: string | null) {
  const input = artifactInput.parse(raw);
  if (!exportedPaths.has(computer)) exportedPaths.set(computer, new Set());
  exportedPaths.get(computer)!.add(input.path);
  const bytes = await computer.readFile(input.path);
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const id = crypto.randomUUID();
  // The agent often exports a bare title with no extension; give the saved file
  // the extension its MIME implies so chat preview, download and Library can
  // tell a PNG from a page without guessing.
  const name = nameWithExtension(input.name, input.mime);
  const path = `${userId}/${id}/${name}`;
  const upload = await db.storage.from("agent-artifacts").upload(path, bytes, { contentType: input.mime });
  if (upload.error) throw new Error("Could not save produced file");
  const saved = await db.from("agent_artifacts").insert({ id, user_id: userId, name, mime: input.mime, size_bytes: bytes.byteLength, storage_path: path, bot_id: botId ?? null });
  if (saved.error) { await db.storage.from("agent-artifacts").remove([path]); throw new Error("Could not register produced file"); }
  return JSON.stringify({ type: "ceyo.file", id, name, mime: input.mime, size: bytes.byteLength, artifact: true, instruction: "File saved privately; the chat displays its download card." });
}