/**
 * Yields to the event loop so queued messages (e.g. "cancel") get delivered.
 *
 * setTimeout(0) is a poor fit: browsers clamp nested timers to >= 4 ms and Windows
 * timer resolution can be ~15 ms, so 200 yields per training run cost 0.8–3 s.
 * A MessageChannel round-trip is an un-clamped macrotask (~0.1 ms).
 */
export function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(null);
  });
}
