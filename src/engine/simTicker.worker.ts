let timerId: ReturnType<typeof setInterval> | null = null;

self.onmessage = (e: MessageEvent<{ speed: number }>) => {
  const { speed } = e.data;
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  if (speed > 0) {
    const intervalMs = Math.max(650, Math.round(3200 / speed));
    timerId = setInterval(() => {
      self.postMessage({ type: 'TICK' });
    }, intervalMs);
  }
};
