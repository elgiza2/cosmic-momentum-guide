import { z } from "zod";

/** Home-screen tools the phone app can run without opening the full workspace. */
export const quickToolInput = z.object({
  tool: z.enum(["link", "plan", "text"]),
  input: z.string().trim().min(1).max(8000),
  operationId: z.string().uuid(),
});
export type QuickToolInput = z.infer<typeof quickToolInput>;

/** Only public http(s) links are read; anything else is rejected before a fetch is attempted. */
export function linkFromInput(input: string): string | null {
  const match = input.match(/https?:\/\/[^\s<>"']+/i);
  if (!match) return null;
  try {
    const url = new URL(match[0]);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const LANGUAGE_RULE = "Reply in the language the user's own text is written in; if there is none, reply in English.";

export function quickToolMessages(tool: QuickToolInput["tool"], input: string, page?: { title: string; text: string }) {
  const system =
    tool === "link"
      ? `You summarize web pages for a phone widget. Give a one-line title, then exactly 5 short bullet points with the key insights, then one line of action items if any. Plain text, no tables. ${LANGUAGE_RULE} The page language does not decide the reply language.`
      : tool === "plan"
        ? `You plan the user's day for a phone widget. Order the tasks, give a suggested time block and a rough duration for each, and one short tip. Plain text, numbered list, under 160 words. ${LANGUAGE_RULE}`
        : `You clean up text scanned from a photo. Fix obvious recognition errors, keep the original language and meaning, and format it as clean Markdown. Do not add content.`;
  const user = tool === "link" && page ? `Link: ${input}\nTitle: ${page.title}\n\nPage text:\n${page.text.slice(0, 9000)}` : input;
  return [
    { role: "system" as const, content: system },
    { role: "user" as const, content: user },
  ];
}
