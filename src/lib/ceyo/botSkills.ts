/** Per-bot skills: each groups agent tools. A bot stores switched-off skill ids in bots.look.skillsOff;
 *  everything is on by default so existing bots keep every capability. */
export type BotSkill = { id: string; name: string; nameAr: string; description: string; tools: string[] };

export const BOT_SKILLS: BotSkill[] = [
  { id: "web", name: "Web search & reading", nameAr: "البحث في الويب", description: "Searches the web, news and reads pages", tools: ["web_search", "news_search", "read_url"] },
  { id: "browser", name: "Browser", nameAr: "المتصفح", description: "Uses its own signed-in browser on sites", tools: ["browser"] },
  { id: "computer", name: "Cloud computer & code", nameAr: "الكمبيوتر والأكواد", description: "Runs code, edits files, git", tools: ["run_code", "file_editor", "grep_code", "code_outline", "git", "export_project_zip"] },
  { id: "documents", name: "Documents & PDFs", nameAr: "المستندات و PDF", description: "Creates PDFs and downloadable files", tools: ["generate_pdf", "export_file", "save_file"] },
  { id: "video", name: "Video & media", nameAr: "الفيديو والميديا", description: "Edits and renders videos, voiceovers, stock media", tools: ["prepare_media", "analyze_media", "inspect_media", "transcribe_words", "search_stock_media", "make_promo_video", "create_video_montage", "create_voiceover", "create_full_video", "create_motion_video", "render_html_video"] },
  { id: "routines", name: "Routines", nameAr: "الروتينات", description: "Schedules recurring tasks", tools: ["create_routine", "update_routine", "delete_routine", "set_routine_active", "list_routines"] },
  { id: "memory", name: "Memory", nameAr: "الذاكرة", description: "Remembers what you ask it to", tools: ["remember", "forget", "list_memories"] },
  { id: "apps", name: "Connected apps", nameAr: "التطبيقات المربوطة", description: "Gmail, Calendar and other connected apps", tools: ["list_connected_accounts", "find_integration_tools", "connect_app", "request_integration_action"] },
  { id: "calls", name: "Calls", nameAr: "المكالمات", description: "Calls you or places phone calls", tools: ["call_user", "phone_call"] },
];

export function skillsOff(look: unknown): string[] {
  const off = (look as { skillsOff?: unknown } | null)?.skillsOff;
  return Array.isArray(off) ? off.filter((x): x is string => typeof x === "string" && BOT_SKILLS.some((s) => s.id === x)) : [];
}

export function disabledTools(look: unknown): Set<string> {
  const off = new Set(skillsOff(look));
  return new Set(BOT_SKILLS.filter((s) => off.has(s.id)).flatMap((s) => s.tools));
}
