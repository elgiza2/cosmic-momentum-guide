import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Copy, Flag, Info, MoreHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { t, useUserLang } from "@/lib/authI18n";
import { appCopyRestricted } from "@/lib/appInteractionPolicy";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { REPORT_REASONS, ReportSignInRequired, submitContentReport, type ReportTarget } from "@/lib/chat/contentReports";

const ReportContext = createContext<((target: ReportTarget) => void) | null>(null);
const TargetContext = createContext<ReportTarget | null>(null);
const reasonKeys = { offensive: "reportOffensive", sexual: "reportSexual", violent: "reportViolent", harassment: "reportHarassment", misinformation: "reportMisinformation", other: "reportOther" };

export function ReportContentSheet({ target, onClose }: { target: ReportTarget | null; onClose: () => void }) {
  const lang = useUserLang();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const sending = useRef(false);
  const submit = async () => {
    if (!target || !reason || sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      await submitContentReport(target, reason, details);
      toast.success(t("reportSuccess", lang));
      onClose();
    } catch (error) {
      const needsSignIn = error instanceof ReportSignInRequired;
      setSignIn(needsSignIn);
      toast.error(t(needsSignIn ? "reportSignIn" : "reportError", lang));
    } finally { sending.current = false; setBusy(false); }
  };
  return <Drawer open={!!target} onOpenChange={(open) => { if (!open && !busy) onClose(); }} dismissible={!busy} shouldScaleBackground={false}>
    <DrawerContent className="max-h-[90dvh] overflow-y-auto pb-[max(16px,env(safe-area-inset-bottom))]" dir={lang.startsWith("ar") ? "rtl" : "ltr"} data-no-translate>
      <div className="mx-auto w-full max-w-lg">
        <DrawerHeader><DrawerTitle>{t("reportTitle", lang)}</DrawerTitle><DrawerDescription>{t("reportReason", lang)}</DrawerDescription></DrawerHeader>
        <form className="space-y-4 px-4 pb-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <fieldset disabled={busy} className="space-y-1"><legend className="sr-only">{t("reportReason", lang)}</legend>
            {REPORT_REASONS.map((value) => <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="radio" name="report-reason" value={value} checked={reason === value} required onChange={() => setReason(value)} />{t(reasonKeys[value], lang)}</label>)}
          </fieldset>
          <label className="block space-y-2"><span>{t("reportDetails", lang)}</span><textarea className="min-h-24 w-full rounded-md border border-input bg-background p-3 text-foreground" dir="auto" maxLength={1000} value={details} disabled={busy} onChange={(e) => setDetails(e.target.value)} /></label>
          {signIn && <p role="alert">{t("reportSignIn", lang)} <Button asChild variant="link"><a href="/auth">{t("reportSignInAction", lang)}</a></Button></p>}
          <div className="flex gap-3"><Button className="min-h-11 flex-1" type="submit" disabled={busy || !reason}>{t(busy ? "reportSending" : "reportSubmit", lang)}</Button><Button className="min-h-11 flex-1" type="button" variant="outline" disabled={busy} onClick={onClose}>{t("reportCancel", lang)}</Button></div>
        </form>
      </div>
    </DrawerContent>
  </Drawer>;
}

export function ReportContentProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<ReportTarget | null>(null);
  return <ReportContext.Provider value={setTarget}>{children}{target && <ReportContentSheet target={target} onClose={() => setTarget(null)} />}</ReportContext.Provider>;
}
export function ReportTargetScope({ target, children }: { target: ReportTarget; children: ReactNode }) {
  return <TargetContext.Provider value={target}>{children}</TargetContext.Provider>;
}
export function useReportContent() { return useContext(ReportContext); }
export function ReportButton({ target }: { target?: ReportTarget }) {
  const inherited = useContext(TargetContext);
  const report = useReportContent();
  const lang = useUserLang();
  if (!report || (!target && !inherited)) return null;
  return <Button type="button" variant="ghost" size="sm" className="min-h-11 min-w-11 shrink-0 gap-2 text-muted-foreground" aria-label="Report" title={t("report", lang)} data-no-translate onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); report({ ...inherited, ...target }); }}><Flag size={16} aria-hidden="true" />{t("report", lang)}</Button>;
}
const NOTICE_KEY = "ceyo-ai-notice-dismissed";
const NOTICE_EVENT = "ceyo-ai-notice-dismissed";
const noticeDismissed = () => { try { return localStorage.getItem(NOTICE_KEY) === "1"; } catch { return false; } };
/** Called when the user sends a message: the notice has done its job and never comes back. */
export function dismissAIContentNotice() {
  try { localStorage.setItem(NOTICE_KEY, "1"); } catch { /* storage unavailable: it only hides for this session */ }
  window.dispatchEvent(new Event(NOTICE_EVENT));
}

export function AIContentNotice() {
  const lang = useUserLang();
  const [hidden, setHidden] = useState(noticeDismissed);
  useEffect(() => {
    const sync = () => setHidden(true);
    window.addEventListener(NOTICE_EVENT, sync);
    return () => window.removeEventListener(NOTICE_EVENT, sync);
  }, []);
  if (hidden) return null;
  return <div className="flex shrink-0 items-start gap-2 px-4 py-2 text-xs leading-relaxed text-muted-foreground" dir={lang.startsWith("ar") ? "rtl" : "ltr"} data-no-translate><Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{t("reportNotice", lang)} <Button asChild variant="link" className="h-auto whitespace-normal p-0 text-xs"><Link to="/settings/report-content">{t("reportPolicy", lang)}</Link></Button></span></div>;
}

/** Compact ⋯ menu on an assistant reply: Copy (when text is available) and Report. */
export function ReplyMoreMenu({ text, target, onCopy }: { text?: string; target?: ReportTarget; onCopy?: (text: string) => void }) {
  const inherited = useContext(TargetContext);
  const report = useReportContent();
  const lang = useUserLang();
  const resolved = { ...inherited, ...target };
  const canReport = !!report && !!(target || inherited);
  const canCopy = !!text?.trim() && !appCopyRestricted();
  if (!canReport && !canCopy) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="cx-msg-more"
          aria-label={lang.startsWith("ar") ? "المزيد" : "More"}
          title={lang.startsWith("ar") ? "المزيد" : "More"}
          data-no-translate
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal size={16} aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="min-w-40 z-[60]" style={{ direction: lang.startsWith("ar") ? "rtl" : "ltr" }} data-no-translate onCloseAutoFocus={(e) => e.preventDefault()}>
        {canCopy && (
          <DropdownMenuItem className="min-h-11 gap-2" onSelect={() => { const value = text!.trim(); if (onCopy) onCopy(value); else void navigator.clipboard.writeText(value); }}>
            <Copy size={16} aria-hidden="true" />{t("copy", lang)}
          </DropdownMenuItem>
        )}
        {canReport && (
          <DropdownMenuItem className="min-h-11 gap-2" onSelect={() => report(resolved)}>
            <Flag size={16} aria-hidden="true" />{t("report", lang)}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** AI-generated image, video, file or page: report (and copy, when excerpt exists) via the ⋯ menu. */
export function ReportableCard({ contentType, excerpt, children, menu = true }: { contentType: NonNullable<ReportTarget["contentType"]>; excerpt?: string; children: ReactNode; menu?: boolean }) {
  return <div className="cx-bubble-wrap">{children}{menu && <ReplyMoreMenu target={{ contentType, excerpt }} text={excerpt} />}</div>;
}
