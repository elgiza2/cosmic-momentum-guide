export type SchedulerTasks = Record<"results" | "jobs" | "phone" | "x" | "cards", () => Promise<unknown>> & Partial<Record<"trials", () => Promise<unknown>>>;

/** Run independent services once; never replay a partially successful tick. */
export async function runSchedulerTasks(tasks: SchedulerTasks) {
  const entries = Object.entries(tasks);
  const settled = await Promise.allSettled(entries.map(([, run]) => Promise.resolve().then(run)));
  const output: Record<string, unknown> = {};
  const failed: string[] = [];
  settled.forEach((result, index) => {
    const entry = entries[index];
    if (!entry) return;
    const [name] = entry;
    if (result.status === "rejected") {
      failed.push(name);
      output[name] = { error: true };
    } else {
      output[name] = result.value;
      if (result.value && typeof result.value === "object" && "error" in result.value && result.value.error) failed.push(name);
    }
  });
  return { ...output, ok: failed.length === 0, failed };
}