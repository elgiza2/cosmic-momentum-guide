
// Each language's dictionary is its own lazily loaded chunk (~250 KB each); importing all of them
// statically put ~6 MB of JSON in the first download. Load the active language with loadBundledLanguage().
export const BUNDLED_DICTIONARIES: Record<string, Record<string, string>> = {};
const LOADERS = import.meta.glob<{ default: Record<string, string> }>("./bundled/*.json");
const FILE: Record<string, string> = { "zh-cn": "zh-CN", "zh-tw": "zh-TW" };
const pending = new Map<string, Promise<boolean>>();
const loadedListeners = new Set<(language: string) => void>();
export function onBundledLanguageLoaded(cb: (language: string) => void): () => void {
  loadedListeners.add(cb);
  return () => { loadedListeners.delete(cb); };
}
/** Fetch one language's dictionary; resolves true once it is usable. English/Arabic need none. */
export function loadBundledLanguage(language: string): Promise<boolean> {
  if (BUNDLED_DICTIONARIES[language]) return Promise.resolve(true);
  const loader = LOADERS[`./bundled/${FILE[language] ?? language}.json`];
  if (!loader) return Promise.resolve(false);
  let job = pending.get(language);
  if (!job) {
    job = loader().then((mod) => {
      BUNDLED_DICTIONARIES[language] = mod.default;
      for (const cb of loadedListeners) { try { cb(language); } catch { /* ignore */ } }
      return true;
    }).catch(() => { pending.delete(language); return false; });
    pending.set(language, job);
  }
  return job;
}
export const APP_LANGUAGES = [
  ["en", "English"], ["ar-eg", "العربية"], ["fr", "Français"], ["de", "Deutsch"],
  ["es", "Español"], ["pt", "Português"], ["it", "Italiano"], ["nl", "Nederlands"],
  ["pl", "Polski"], ["tr", "Türkçe"], ["ru", "Русский"], ["uk", "Українська"],
  ["hi", "हिन्दी"], ["bn", "বাংলা"], ["id", "Bahasa Indonesia"], ["ms", "Bahasa Melayu"],
  ["vi", "Tiếng Việt"], ["th", "ไทย"], ["ja", "日本語"], ["ko", "한국어"],
  ["zh-cn", "简体中文"], ["zh-tw", "繁體中文"], ["fa", "فارسی"], ["ur", "اردو"],
  ["sw", "Kiswahili"], ["sv", "Svenska"],
] as const;
export type AppLanguage = typeof APP_LANGUAGES[number][0];
export function normalizeAppLanguage(code: string): AppLanguage | null {
  const value = code.toLowerCase();
  if (value === "ar" || value.startsWith("ar-")) return "ar-eg";
  const exact = APP_LANGUAGES.find(([key]) => key === value);
  if (exact) return exact[0];
  return APP_LANGUAGES.find(([key]) => key === value.split("-")[0])?.[0] ?? null;
}
export function bundledText(text: string, language: string): string {
  const hit = BUNDLED_DICTIONARIES[language]?.[text];
  if (hit) return hit;
  return bundledPattern(text, language) || text;
}

// Interface strings that embed a name or a number ("Message Dev",
// "Auto-review on · 2 rules") cannot be exact dictionary keys.
const AUTO_REVIEW: Record<string, [string, string]> = {
  bn: ["স্বয়ংক্রিয় পর্যালোচনা", "নিয়ম"], de: ["Automatische Prüfung", "Regeln"], es: ["Revisión automática", "reglas"],
  fa: ["بازبینی خودکار", "قانون"], fr: ["Vérification automatique", "règles"], hi: ["स्वचालित समीक्षा", "नियम"],
  id: ["Tinjauan otomatis", "aturan"], it: ["Revisione automatica", "regole"], ja: ["自動レビュー", "件のルール"],
  ko: ["자동 검토", "개 규칙"], ms: ["Semakan automatik", "peraturan"], nl: ["Automatische controle", "regels"],
  pl: ["Automatyczny przegląd", "reguł"], pt: ["Revisão automática", "regras"], ru: ["Автопроверка", "правил"],
  sv: ["Automatisk granskning", "regler"], sw: ["Ukaguzi wa kiotomatiki", "sheria"], th: ["ตรวจสอบอัตโนมัติ", "กฎ"],
  tr: ["Otomatik inceleme", "kural"], uk: ["Автоперевірка", "правил"], ur: ["خودکار جائزہ", "قواعد"],
  vi: ["Tự động xem xét", "quy tắc"], "zh-CN": ["自动审核", "条规则"], "zh-TW": ["自動審核", "條規則"],
};
function bundledPattern(text: string, language: string): string | null {
  const dict = BUNDLED_DICTIONARIES[language];
  if (!dict) return null;
  const message = /^Message (.+?)(…)?$/.exec(text);
  if (message && dict.Message) return `${dict.Message} ${message[1]}${message[2] || ""}`;
  const review = /^Auto-review (on|off) · (\d+) rules?$/.exec(text);
  const words = AUTO_REVIEW[language];
  if (review && words) return `${words[0]}: ${dict[review[1] === "on" ? "On" : "Off"] || review[1]} · ${review[2]} ${words[1]}`;
  return null;
}