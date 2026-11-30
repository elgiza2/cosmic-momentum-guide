import { supabase } from "@/integrations/supabase/client";

export type DeviceSession = { id: string; user_agent: string | null; created_at: string | null; last_active_at: string | null; is_current: boolean | null };

export async function listDeviceSessions(): Promise<DeviceSession[]> {
  const { data, error } = await supabase.rpc("my_device_sessions");
  if (error) throw error;
  return data ?? [];
}

export async function revokeOtherDeviceSessions(): Promise<void> {
  const { data, error: authError } = await supabase.auth.getUser();
  if (authError || !data.user) throw new Error("Please sign in again to manage your devices.");
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) throw error;
}

export function deviceLabel(ua: string | null): string {
  if (!ua) return "Unknown device";
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad/i.test(ua)) return "iPhone / iPad";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac/i.test(ua)) return "Mac";
  if (/Linux/i.test(ua)) return "Linux";
  return "Web browser";
}