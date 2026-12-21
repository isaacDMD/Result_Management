type Listener = (payload: string) => void;

const cache = globalThis as unknown as { juryListeners?: Set<Listener> };

function listeners(): Set<Listener> {
  cache.juryListeners ??= new Set();
  return cache.juryListeners;
}

export function publishChange(reason: string): void {
  const payload = JSON.stringify({ reason, at: Date.now() });
  for (const listener of listeners()) {
    listener(payload);
  }
}

export function subscribe(listener: Listener): () => void {
  listeners().add(listener);
  return () => {
    listeners().delete(listener);
  };
}
