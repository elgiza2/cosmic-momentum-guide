/** Timer-based liveness, independent of model output or slow browser tools. */
export function startJobHeartbeat(update: () => Promise<void>, onError: () => void, intervalMs = 30_000) {
  let pending: Promise<void> | null = null;
  const timer = setInterval(() => {
    if (pending) return;
    pending = Promise.resolve().then(update).catch(onError).finally(() => { pending = null; });
  }, intervalMs);
  return async () => {
    clearInterval(timer);
    await pending;
  };
}