import { supabase } from "@/integrations/supabase/client";

export const REPORT_REASONS = ["offensive", "sexual", "violent", "harassment", "misinformation", "other"] as const;
export type ReportReason = typeof REPORT_REASONS[number];
export type ReportTarget = {
  messageId?: string;
  botId?: string;
  sessionId?: string;
  contentType?: "message" | "image" | "video" | "file" | "page";
  excerpt?: string;
};
export class ReportSignInRequired extends Error {}

export function reportPayload(target: ReportTarget, reason: string, details: string, userId: string) {
  if (!REPORT_REASONS.includes(reason as ReportReason)) throw new Error("Reason required");
  if (details.length > 1000) throw new Error("Details exceed 1000 characters");
  if (!userId) throw new ReportSignInRequired();
  return {
    user_id: userId,
    message_id: target.messageId || null,
    bot_id: target.botId || null,
    session_id: target.sessionId || null,
    content_type: target.contentType || "message",
    content_excerpt: target.excerpt ? target.excerpt.slice(0, 500) : null,
    reason: reason as ReportReason,
    details: details.trim() || null,
  };
}

export async function submitContentReport(target: ReportTarget, reason: string, details: string) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ReportSignInRequired();
  const payload = reportPayload(target, reason, details, user.id);
  const { error } = await supabase.from("content_reports").insert(payload);
  if (error) throw new Error("Report could not be saved");
}