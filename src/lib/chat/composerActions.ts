/** @doc Text the chat + sheet writes into the composer for location and contact actions. */

export type Coords = { latitude: number; longitude: number };

const round = (value: number) => Math.round(value * 100000) / 100000;

/** A plain-text location line the agent can read: coordinates plus an openable map link. */
export function locationLine({ latitude, longitude }: Coords): string {
  const lat = round(latitude);
  const lng = round(longitude);
  return `My location: ${lat}, ${lng} (https://www.google.com/maps?q=${lat},${lng})`;
}

export type ContactLike = { displayName?: string | null; username?: string | null };

/** A plain-text contact line; empty when there is nothing to share. */
export function contactLine(person: ContactLike): string {
  const name = (person.displayName || "").trim();
  const username = (person.username || "").trim().replace(/^@/, "").toLowerCase();
  if (!name && !username) return "";
  if (name && username) return `Shared contact: ${name} (@${username})`;
  return `Shared contact: ${name || `@${username}`}`;
}

/** Add a line to the composer without repeating one that is already there. */
export function appendLine(current: string, line: string): string {
  const typed = current.trimEnd();
  if (!line.trim()) return typed;
  if (typed.includes(line)) return typed;
  return typed ? `${typed}\n\n${line}` : line;
}
