/** Stable app-thread selection. Channel threads never join the app timeline. */
export type TimelineThread = { id: string; bot_id: string | null; group_id: string | null; created_at: string };
export function botTimelineIds(rows: TimelineThread[], bot: string, group: string | null, channelIds: Set<string>): string[] {
  return rows.filter((row) => row.bot_id === bot && row.group_id === group && !channelIds.has(row.id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)).map((row) => row.id);
}

/**
 * Newest slice of a bot timeline, in chronological order. History only ever
 * shows the latest 150 messages, and 150 messages span at most 150 threads,
 * so the newest 200 threads always cover everything shown — capping the scan
 * keeps opening a well-used bot chat to one conversation page instead of
 * paging through every thread the bot ever had, oldest first.
 */
export function newestTimelineIds(rows: TimelineThread[], bot: string, group: string | null, channelIds: Set<string>, max: number): string[] {
  const ids = botTimelineIds(rows, bot, group, channelIds);
  return ids.length > max ? ids.slice(ids.length - max) : ids;
}