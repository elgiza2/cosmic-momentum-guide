/** Grok-style bot character looks: shape + solid colour, stored on this device per bot id. */
import type { AgentColor } from "@/lib/agentsky/client";

export type BotShape = { id: string; clip?: string; radius?: string };

/** Owner order 2026-12-11: only four bot shapes — cloud, heart, ghost, bolt. */
export const BOT_SHAPES: BotShape[] = [
  { id: "cloud", radius: "58% 52% 46% 54% / 60% 58% 44% 46%" },
  { id: "heart", clip: "polygon(50% 94%,14% 60%,3% 42%,3% 24%,12% 10%,28% 5%,42% 10%,50% 22%,58% 10%,72% 5%,88% 10%,97% 24%,97% 42%,86% 60%)" },
  { id: "ghost", clip: "polygon(50% 2%,74% 8%,90% 26%,96% 50%,96% 98%,80% 86%,64% 98%,50% 86%,36% 98%,20% 86%,4% 98%,4% 50%,10% 26%,26% 8%)" },
  { id: "bolt", clip: "polygon(58% 0%,18% 56%,46% 56%,36% 100%,84% 40%,54% 40%)" },
];

/** Removed shapes map deterministically onto the four kept shapes, so a bot
 *  whose stored/computed look used one keeps a stable, similar character. */
const LEGACY_SHAPES: Record<string, string> = {
  circle: "cloud", square: "cloud", puff: "cloud", drop: "cloud", pill: "cloud",
  pebble: "cloud", blob: "cloud", arch: "cloud", hexagon: "cloud", egg: "cloud",
  leaf: "cloud", ticket: "cloud",
  heart2: "heart", flower: "heart",
  moon: "ghost", shield: "ghost",
  diamond: "bolt", triangle: "bolt", hex: "bolt", octagon: "bolt", cross: "bolt",
};

export function normalizeBotShape(id: string): string {
  if (BOT_SHAPES.some((shape) => shape.id === id)) return id;
  return LEGACY_SHAPES[id] || "cloud";
}

export const BOT_COLORS: { hex: string; agent: AgentColor }[] = [
  { hex: "#ffffff", agent: "mono" },
  { hex: "#8f5e34", agent: "ember" },
  { hex: "#ff2d46", agent: "ember" },
  { hex: "#ff6a00", agent: "ember" },
  { hex: "#ff9f0a", agent: "sun" },
  { hex: "#14c96b", agent: "mint" },
  { hex: "#00b8a3", agent: "mint" },
  { hex: "#1484ff", agent: "ocean" },
  { hex: "#8a55ff", agent: "aurora" },
  { hex: "#ff2fa0", agent: "rose" },
  { hex: "#7a7a7a", agent: "mono" },
  { hex: "#ffd60a", agent: "sun" },
  { hex: "#5ac8fa", agent: "ocean" },
  { hex: "#30d158", agent: "mint" },
  { hex: "#bf5af2", agent: "aurora" },
  { hex: "#ff375f", agent: "rose" },
  { hex: "#a2845e", agent: "ember" },
];

const FALLBACK: Record<AgentColor, string> = {
  aurora: "#8a55ff", ocean: "#1484ff", ember: "#ff2d46", mint: "#14c96b", sun: "#ff9f0a", rose: "#ff2fa0", mono: "#7a7a7a",
};

export type BotLook = { shape: string; hex: string };
const KEY = "ceyo_bot_looks_v1";

function readAll(): Record<string, BotLook> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(window.localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; }
}

export function setBotLook(id: string, look: BotLook) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [id]: look })); } catch { /* storage unavailable */ }
}

function hash(value: string) { let h = 0; for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0; return Math.abs(h); }

export function lookFor(agent: { id?: string; name: string; color?: AgentColor; isDefault?: boolean }): BotLook {
  if (agent.isDefault) return { shape: "cloud", hex: "#ffffff" };
  const stored = agent.id ? readAll()[agent.id] : undefined;
  if (stored?.shape) return { ...stored, shape: normalizeBotShape(stored.shape) };
  const seed = hash(agent.id || agent.name);
  return { shape: BOT_SHAPES[seed % BOT_SHAPES.length].id, hex: FALLBACK[agent.color || "mono"] };
}

export function shapeStyle(look: BotLook): Record<string, string> {
  const shape = BOT_SHAPES.find((s) => s.id === normalizeBotShape(look.shape)) || BOT_SHAPES[0];
  return { "--look-fill": look.hex, "--look-clip": shape.clip || "none", "--look-radius": shape.radius || "0" };
}

export function agentColorFor(hex: string): AgentColor {
  return BOT_COLORS.find((c) => c.hex === hex)?.agent || "mono";
}
