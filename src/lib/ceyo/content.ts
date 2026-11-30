import { z } from "zod";

export const documentInput = z.object({ name: z.string().trim().min(1).max(200), mime: z.string().max(150), content: z.string().min(1).max(100000) });
export const routineWordCount = (value: string) => value.trim() ? value.trim().split(/\s+/u).length : 0;
export const routineTitleInput = z.string().trim().min(1).max(100).refine((value) => routineWordCount(value) === 4, "Routine title must be exactly 4 words");
export const routineGoalInput = z.string().trim().min(1).max(4000).refine((value) => routineWordCount(value) === 6, "Routine description must be exactly 6 words");
export const libraryNameInput = z.string().trim().min(1).max(100).refine((value) => routineWordCount(value) === 3, "File name must be exactly 3 words");
export const routineInput = z.object({ title: routineTitleInput, goal: routineGoalInput, interval_hours: z.union([z.literal(24), z.literal(168)]).default(24), interval_minutes: z.number().int().min(5).max(10080).optional() });
export function nextMinuteRoutineRun(minutes: number, from = new Date()) {
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 10080) throw new Error("Choose an interval between 5 minutes and 7 days");
  return new Date(from.getTime() + minutes * 60000).toISOString();
}
/** Next run of a daily/weekly routine. With `previous` (the run that just happened) the
 *  routine keeps its original clock time instead of drifting to "now + interval". */
export function nextRoutineRun(hours: number, from = new Date(), previous?: string | null) {
  if (hours !== 24 && hours !== 168) throw new Error("Choose daily or weekly");
  const step = hours * 3600000;
  const base = previous ? Date.parse(previous) : NaN;
  if (!Number.isFinite(base)) return new Date(from.getTime() + step).toISOString();
  let next = base + step;
  while (next <= from.getTime()) next += step;
  return new Date(next).toISOString();
}

/** First slot on the user's chosen time grid strictly after `from`; early triggers never shift the grid. */
export function nextAnchoredRun(hours: number, anchor: string, from = new Date()) {
  if (hours !== 24 && hours !== 168) throw new Error("Choose daily or weekly");
  const step = hours * 3600000, now = from.getTime();
  let next = Date.parse(anchor);
  if (!Number.isFinite(next)) return nextRoutineRun(hours, from);
  if (next <= now) next += Math.ceil((now - next + 1) / step) * step;
  else next -= Math.floor((next - now - 1) / step) * step;
  return new Date(next).toISOString();
}

export function validTimeZone(tz: string | undefined | null): string {
  if (!tz) return "UTC";
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return tz; } catch { return "UTC"; }
}

function zoneParts(ms: number, tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" }).formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return { y: Number(get("year")), m: Number(get("month")), d: Number(get("day")), h: Number(get("hour")) % 24, min: Number(get("minute")), s: Number(get("second")), wd: days.indexOf(get("weekday")) };
}

/** UTC instant of a wall-clock time in a time zone (handles DST by re-checking the offset). */
function zonedToUtc(y: number, m: number, d: number, h: number, min: number, tz: string) {
  const wall = Date.UTC(y, m - 1, d, h, min);
  let guess = wall;
  for (let i = 0; i < 2; i++) {
    const p = zoneParts(guess, tz);
    const offset = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - guess;
    guess = wall - offset;
  }
  return guess;
}

/** First run of a daily/weekly routine at a clock time ("HH:MM") in the user's time zone. */
export function firstRoutineRun(opts: { hours: 24 | 168; timeOfDay: string; dayOfWeek?: number; timeZone?: string | null }, from = new Date()) {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(opts.timeOfDay.trim());
  if (!match) throw new Error("Use a time like 09:00 or 18:30");
  const tz = validTimeZone(opts.timeZone);
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  const today = zoneParts(from.getTime(), tz);
  for (let add = 0; add <= 8; add++) {
    const day = new Date(Date.UTC(today.y, today.m - 1, today.d + add));
    if (opts.hours === 168 && opts.dayOfWeek !== undefined && day.getUTCDay() !== opts.dayOfWeek) continue;
    const at = zonedToUtc(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), hh, mm, tz);
    if (at > from.getTime()) return new Date(at).toISOString();
  }
  throw new Error("Could not compute the next run time");
}

export const routineScheduleInput = z.object({
  time_of_day: z.string().trim().regex(/^([01]?\d|2[0-3]):[0-5]\d$/).optional(),
  day_of_week: z.number().int().min(0).max(6).optional(),
  timezone: z.string().trim().max(64).optional(),
});
export function validateVaultDetail(kind: string, detail: string) {
  if (kind === "card" && !/^\d{4}$/.test(detail.trim())) throw new Error("Enter only the last 4 digits, never the full card number or security code");
  return detail.trim();
}
export async function readTextAttachment(file: File) {
  if (file.size > 100000) throw new Error(`${file.name}: maximum text file size is 100 KB`);
  if (!/\.(txt|md|csv|json|js|ts|tsx|jsx|py|html|css|xml|yaml|yml|log|sql)$/i.test(file.name)) throw new Error(`${file.name}: use a text, code, CSV or JSON file; image, video and PDF analysis is not connected`);
  const parsed = documentInput.parse({ name: file.name, mime: file.type || "text/plain", content: await file.text() });
  if (!parsed.name || !parsed.mime || !parsed.content) throw new Error("Empty document");
  return { name: parsed.name, mime: parsed.mime, content: parsed.content };
}