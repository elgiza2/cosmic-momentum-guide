import { z } from "zod";
const lookSchema = z.object({ voiceSettings: z.object({ voice: z.string().optional(), autoVoiceId: z.string().optional(), language: z.string().optional() }).optional() });
/** Reuse a stored assignment; native activation must never allocate a different voice. */
export function nativeVoiceIdentity(look: unknown) {
  const parsed = lookSchema.safeParse(look);
  const settings = parsed.success ? parsed.data.voiceSettings : undefined;
  const explicit = z.string().uuid().safeParse(settings?.voice);
  const automatic = z.string().uuid().safeParse(settings?.autoVoiceId);
  return { voiceId: explicit.success ? explicit.data : automatic.success ? automatic.data : "", language: settings?.language === "Auto" ? "" : settings?.language || "" };
}