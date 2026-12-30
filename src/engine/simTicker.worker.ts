let timerId: ReturnType<typeof setInterval> | null = null;

self.onmessage = (e: MessageEvent<{ speed: number }>) => {
  const { speed } = e.data;
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  if (speed > 0) {
    // Comfortable, unhurried month duration: 1x = 6.5s/month, 2x = 3.25s/month, 5x = 1.4s/month
    const intervalMs = Math.max(1350, Math.round(6500 / speed));
    timerId = setInterval(() => {
      self.postMessage({ type: 'TICK' });
    }, intervalMs);
  }
};
