import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Trash2, Play, Pause, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { loadArtifact } from "@/lib/computer/artifactClient";
import { routineState, routineRecurrenceText } from "@/lib/ceyo/routineStatus";
import { isMediaFile } from "@/lib/previewKind";
import { loadPreviewFile, textToObjectUrl } from "@/lib/previewFile";
import { MediaLightbox } from "@/components/agent/MediaLightbox";

export function ResourceList({ kind, query = "", botId, primary = false }: { kind: "files" | "routines"; query?: string; botId?: string; primary?: boolean }) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const [lightbox, setLightbox] = useState<{ url: string; mime: string; name: string; row: any } | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const table = kind === "files" ? "agent_documents" : "agent_routines";
  const refresh = async () => {
    const db = supabase as any;
    let request = db.from(table).select("*").order("created_at", { ascending: false }).limit(100);
    // A bot's library holds only its own files; the primary bot also keeps files saved before libraries were per bot.
    const ownFiles = (q: any) => !botId ? q : primary ? q.or(`bot_id.eq.${botId},bot_id.is.null`) : q.eq("bot_id", botId);
    if (kind === "files") request = ownFiles(request);
    if (kind === "routines" && botId) {
      const { data, error: convError } = await db.from("conversations").select("id").eq("bot_id", botId);
      if (convError) { setError(convError.message); setLoading(false); return; }
      request = request.in("conversation_id", (data || []).map((c: any) => c.id));
    }
    const { data, error: readError } = await request;
    if (kind === "files") {
      const artifacts = await ownFiles(db.from("agent_artifacts").select("id,name,mime,created_at").order("created_at", { ascending: false }).limit(100));
      setRows([...(data || []), ...(artifacts.data || []).map((row) => ({ ...row, artifact: true }))]);
      setError(readError?.message || artifacts.error?.message || "");
    } else { setRows(data || []); setError(readError?.message || ""); }
    setLoading(false);
  };
  useEffect(() => { void refresh(); }, [kind, botId, primary]);
  useEffect(() => {
    if (kind !== "routines") return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    const channel = supabase.channel(`routine-list:${botId || "all"}`).on("postgres_changes", { event: "*", schema: "public", table: "agent_routines" }, () => void refresh()).subscribe();
    return () => { clearInterval(timer); void supabase.removeChannel(channel); };
  }, [kind, botId, primary]);
  const toggleRoutine = async (row: any) => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(row.id);
    try {
      const { data, error } = await supabase.from("agent_routines").update({ active: !row.active }).eq("id", row.id).eq("active", row.active).select("id").maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Routine changed. Refresh and try again.");
      await refresh();
    } catch { toast.error("Could not update this routine. Try again."); }
    finally { pendingRef.current = false; setPending(null); }
  };
  const remove = async (id: string) => {
    const row = rows.find((item) => item.id === id);
    if (row?.artifact) {
      const found = await supabase.from("agent_artifacts").select("storage_path").eq("id", id).single();
      if (found.error) { toast.error(found.error.message); return; }
      const removed = await supabase.storage.from("agent-artifacts").remove([found.data.storage_path]);
      if (removed.error) { toast.error(removed.error.message); return; }
    }
    const { error } = await (supabase as any).from(row?.artifact ? "agent_artifacts" : table).delete().eq("id", id);
    if (error) toast.error(error.message); else await refresh();
  };
  const download = async (row: any) => {
    let blob = new Blob([row.content || ""], { type: row.mime || "text/plain" });
    if (row.artifact) { try { const artifact = await loadArtifact(row.id); if (!artifact) throw new Error("File unavailable"); blob = artifact.blob; } catch { toast.error("Could not download this file"); return; } }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = row.name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  /** Tapping a file previews it: images and videos open in the MediaLightbox
   *  popup over the Library; every other file opens the dedicated preview
   *  page (/library/preview/:id). */
  const openRow = async (row: any) => {
    if (kind !== "files") return;
    if (!isMediaFile(row.name || "", row.mime)) {
      navigate(`/library/preview/${encodeURIComponent(row.id)}`);
      return;
    }
    if (previewing) return;
    setPreviewing(row.id);
    try {
      const loaded = await loadPreviewFile(row.id, row.name || "File");
      if (!loaded) { toast.error("Could not load this file"); return; }
      if (loaded.kind === "binary") {
        setLightbox({ url: loaded.url, mime: loaded.mime, name: loaded.name, row });
      } else if (loaded.mime.startsWith("image/")) {
        // An image stored as document text (e.g. SVG) renders from a blob URL.
        setLightbox({ url: textToObjectUrl(loaded.content, loaded.mime), mime: loaded.mime, name: loaded.name, row });
      } else {
        navigate(`/library/preview/${encodeURIComponent(row.id)}`);
      }
    } finally {
      setPreviewing(null);
    }
  };
  const closeLightbox = () => {
    if (lightbox) URL.revokeObjectURL(lightbox.url);
    setLightbox(null);
  };
  if (loading) return <p className="p-4 text-muted-foreground" role="status">Loading…</p>;
  if (error) return <div className="p-4"><p className="text-destructive" role="alert">{error}</p><Button variant="ghost" onClick={() => void refresh()}><RefreshCw />Retry</Button></div>;
  const shown = rows.filter((r) => `${r.name || r.title} ${r.goal || ""}`.toLowerCase().includes(query.toLowerCase()));
  // B13: the library can hold duplicate rows (same Apify run / .txt saved
  // twice). Dedupe at render time — files by name + source, routines by
  // title + goal — without changing the fetch.
  const seenKeys = new Set<string>();
  const deduped = shown.filter((r) => {
    const key = kind === "files"
      ? `${r.name || ""}|${r.source ?? (r.artifact ? "artifact" : "")}`
      : `${r.title || ""}|${r.goal || ""}`;
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });
  return <div className="px-4">{!deduped.length && <p className="py-8 text-muted-foreground">{kind === "files" ? "No saved files" : "No routines"}</p>}{deduped.map((row) => { const recurrence = routineRecurrenceText(row); return (<div key={row.id} className="flex items-start gap-2 border-b border-border py-3">
    <div className="min-w-0 flex-1">{kind === "files" ? <button type="button" className="block min-w-0 cursor-pointer text-start" disabled={previewing === row.id} aria-label={`Preview ${row.name}`} onClick={() => void openRow(row)}><strong className="block break-words">{row.name || row.title}</strong></button> : <strong className="block break-words">{row.name || row.title}</strong>}{kind === "routines" && <><p className="text-sm text-muted-foreground break-words">{row.goal}</p>{recurrence && <p className="text-xs text-muted-foreground">{recurrence}</p>}<small className={routineState(row, now) === "overdue" ? "text-destructive" : "text-muted-foreground"}>{({ paused: "Paused", running: "Running", overdue: "Overdue", scheduled: "Scheduled" })[routineState(row, now)]}</small>{row.active && <p className="text-xs text-muted-foreground">{routineState(row, now) === "overdue" ? "Due: " : "Next: "}<span dir="ltr">{new Date(row.next_run_at).toLocaleString()}</span></p>}{row.last_error && <p className="break-words text-sm text-destructive">{row.last_error}</p>}{row.last_result && <details className="mt-2"><summary className="cursor-pointer text-sm text-muted-foreground">Last result</summary><p className="mt-1 whitespace-pre-wrap break-words text-sm">{row.last_result}</p></details>}</>}</div>
    {kind === "files" ? <Button variant="ghost" size="icon-sm" aria-label={`Download ${row.name}`} onClick={() => download(row)}><Download /></Button> : <Button variant="ghost" size="icon-sm" disabled={pending !== null} aria-busy={pending === row.id} title={row.active ? "Pause" : "Resume"} aria-label={row.active ? `Pause ${row.title}` : `Resume ${row.title}`} onClick={() => void toggleRoutine(row)}>{row.active ? <Pause /> : <Play />}</Button>}
    <Button variant="ghost" size="icon-sm" disabled={pending !== null} aria-label={`Delete ${row.name || row.title}`} onClick={() => void remove(row.id)}><Trash2 /></Button>
  </div>); })}
  {lightbox && <MediaLightbox open onClose={closeLightbox} name={lightbox.name} url={lightbox.url} mime={lightbox.mime} onDownload={() => void download(lightbox.row)} />}
  </div>;
}