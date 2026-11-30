/** Grok-style bot character looks: shape + solid colour, stored on this device per bot id. */
import type { AgentColor } from "@/lib/agentsky/client";

export type BotShape = { id: string; clip?: string; radius?: string };

export const BOT_SHAPES: BotShape[] = [
  { id: "circle", radius: "50%" },
  { id: "cloud", radius: "58% 52% 46% 54% / 60% 58% 44% 46%" },
  { id: "square", radius: "24%" },
  { id: "puff", radius: "46% 54% 40% 60% / 52% 44% 56% 48%" },
  { id: "heart", radius: "50% 50% 50% 50% / 60% 60% 40% 40%" },
  { id: "drop", radius: "50% 50% 50% 50% / 40% 40% 60% 60%" },
  { id: "pill", radius: "50% / 42%" },
  { id: "pebble", radius: "30% 40% 26% 34%" },
  { id: "blob", radius: "62% 38% 54% 46% / 48% 56% 44% 52%" },
  { id: "heart2", clip: "polygon(50% 94%,14% 60%,3% 42%,3% 24%,12% 10%,28% 5%,42% 10%,50% 22%,58% 10%,72% 5%,88% 10%,97% 24%,97% 42%,86% 60%)" },
  { id: "diamond", clip: "polygon(50% 2%,98% 50%,50% 98%,2% 50%)" },
  { id: "arch", radius: "50% 50% 18% 18%" },
  { id: "hexagon", radius: "34%" },
  { id: "triangle", clip: "polygon(50% 6%,97% 92%,3% 92%)" },
  { id: "hex", clip: "polygon(25% 4%,75% 4%,99% 50%,75% 96%,25% 96%,1% 50%)" },
  { id: "octagon", clip: "polygon(30% 2%,70% 2%,98% 30%,98% 70%,70% 98%,30% 98%,2% 70%,2% 30%)" },
  { id: "flower", clip: "polygon(50% 0%,61% 26%,85% 15%,74% 39%,100% 50%,74% 61%,85% 85%,61% 74%,50% 100%,39% 74%,15% 85%,26% 61%,0% 50%,26% 39%,15% 15%,39% 26%)" },
  { id: "cross", clip: "polygon(34% 2%,66% 2%,66% 34%,98% 34%,98% 66%,66% 66%,66% 98%,34% 98%,34% 66%,2% 66%,2% 34%,34% 34%)" },
  { id: "ghost", clip: "polygon(50% 2%,74% 8%,90% 26%,96% 50%,96% 98%,80% 86%,64% 98%,50% 86%,36% 98%,20% 86%,4% 98%,4% 50%,10% 26%,26% 8%)" },
  { id: "bolt", clip: "polygon(58% 0%,18% 56%,46% 56%,36% 100%,84% 40%,54% 40%)" },
  { id: "moon", clip: "polygon(62% 2%,40% 8%,22% 22%,10% 42%,10% 62%,20% 80%,38% 94%,60% 98%,82% 92%,96% 78%,72% 80%,52% 70%,40% 52%,40% 32%,48% 14%)" },
  { id: "shield", clip: "polygon(50% 2%,96% 16%,92% 58%,50% 98%,8% 58%,4% 16%)" },
  { id: "egg", radius: "50% 50% 50% 50% / 64% 64% 36% 36%" },
  { id: "leaf", radius: "6% 94% 6% 94%" },
  { id: "ticket", radius: "12%" },
];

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
  if (stored && BOT_SHAPES.some((shape) => shape.id === stored.shape)) return stored;
  const seed = hash(agent.id || agent.name);
  return { shape: BOT_SHAPES[seed % BOT_SHAPES.length].id, hex: FALLBACK[agent.color || "mono"] };
}

export function shapeStyle(look: BotLook): Record<string, string> {
  const shape = BOT_SHAPES.find((s) => s.id === look.shape) || BOT_SHAPES[0];
  return { "--look-fill": look.hex, "--look-clip": shape.clip || "none", "--look-radius": shape.radius || "0" };
}

export function agentColorFor(hex: string): AgentColor {
  return BOT_COLORS.find((c) => c.hex === hex)?.agent || "mono";
}
