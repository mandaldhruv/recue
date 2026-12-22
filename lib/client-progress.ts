let pending: Promise<void> = Promise.resolve();

export function queueProgress(action: () => Promise<void>) {
  pending = pending.catch(() => {}).then(action);
  return pending;
}

export function flushProgress() {
  return pending;
}
