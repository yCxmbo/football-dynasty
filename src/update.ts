/* New versions: the service worker (public/sw.js) installs an update alongside and waits; this module notices it
   (on load, every 30 minutes and when the tab comes back) and lets the page offer a reload. Reloading saves first,
   then asks the new worker to take over, and reloads once it has. */
const listeners = new Set<() => void>();
let waiting: ServiceWorker | null = null;
let reloading = false;

export const updateReady = () => !!waiting;
export function onUpdate(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }
const found = (w: ServiceWorker) => { waiting = w; listeners.forEach((f) => f()); };

/** Registers the service worker and watches for updates (production builds only). */
export function registerWorker(url: string) {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register(url).then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) found(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw?.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) found(nw); });
    });
    const check = () => { void reg.update().catch(() => undefined); };
    setInterval(check, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  }).catch(() => undefined);
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) location.reload(); });
}

/** Saves, then switches to the new version (the page reloads). */
export async function applyUpdate(save: () => Promise<void>) {
  if (!waiting) { location.reload(); return; }
  try { await save(); } catch { /* reload anyway: the save is retried on the next change */ }
  reloading = true;
  waiting.postMessage('SKIP_WAITING');
}
