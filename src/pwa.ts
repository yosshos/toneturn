// PWA shell state: install prompt, service-worker updates, push subscription. Small observable store.

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaState {
  /** Browser offered installation (Chrome/Edge/Android). */
  canInstall: boolean;
  /** Running as an installed app. */
  installed: boolean;
  /** iOS Safari: install is manual via Share → Add to Home Screen. */
  iosManual: boolean;
  /** A new version is downloaded and waiting. */
  updateReady: boolean;
  checking: boolean;
  lastChecked: number | null;
  swSupported: boolean;
}

import { APP_COMMIT } from './version';
let deferred: BeforeInstallPromptEvent | null = null;
let reg: ServiceWorkerRegistration | null = null;
/** Set only when the player chose "Update now"; first-time activation must not reload. */
let updateRequested = false;
const listeners = new Set<() => void>();

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);

let state: PwaState = {
  canInstall: false,
  installed: typeof window !== 'undefined' && isStandalone(),
  iosManual: typeof window !== 'undefined' && isIos() && !isStandalone(),
  updateReady: false,
  checking: false,
  lastChecked: null,
  swSupported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
};

function set(p: Partial<PwaState>) {
  state = { ...state, ...p };
  listeners.forEach((l) => l());
}
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  const q = new URLSearchParams(location.search).get('pwa');
  if (q) setTimeout(() => set({ updateReady: q.includes('update'), canInstall: q.includes('install'), installed: false }), 800);
}
export const pwa = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  get: () => state,
};

/** The build a worker carries ("<commit>-<time>"), asked over a message channel; null when it does not answer. */
function workerBuild(w: ServiceWorker): Promise<string | null> {
  return new Promise((res) => {
    const ch = new MessageChannel();
    const t = setTimeout(() => res(null), 3000);
    ch.port1.onmessage = (e) => {
      clearTimeout(t);
      res(e.data && e.data.type === 'VERSION' ? String(e.data.build ?? '') : null);
    };
    try {
      w.postMessage({ type: 'VERSION' }, [ch.port2]);
    } catch {
      clearTimeout(t);
      res(null);
    }
  });
}

/** The waiting worker holds the build this page already runs (the page came from the network after a refresh):
 *  nothing new to offer, so the worker takes over quietly with no button and no reload. */
export const sameBuild = (pageCommit: string, workerBuildId: string | null): boolean =>
  !!workerBuildId && pageCommit !== 'dev' && workerBuildId.split('-')[0] === pageCommit;

async function offerOrAdopt(w: ServiceWorker | null) {
  if (!w || !navigator.serviceWorker.controller) return;
  if (sameBuild(APP_COMMIT, await workerBuild(w))) {
    w.postMessage({ type: 'SKIP_WAITING' }); // updateRequested stays false: controllerchange does not reload
    set({ updateReady: false });
    return;
  }
  set({ updateReady: true });
}

export function initPwa(register: boolean) {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    set({ canInstall: false, installed: true });
  });
  if (!register || !('serviceWorker' in navigator)) return;
  const bootAt = Date.now();
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !updateRequested) return;
    reloading = true;
    location.reload();
  });
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).then((r) => {
    reg = r;
    const watch = (w: ServiceWorker | null) => {
      if (!w) return;
      w.addEventListener('statechange', () => {
        if (w.state === 'installed') void offerOrAdopt(w);
      });
    };
    if (r.waiting) void offerOrAdopt(r.waiting);
    // 0.63: a new version found right after opening the app is applied at once (nothing started yet, so nothing is
    // lost); later in the session the player still chooses when ("Update now").
    const freshStart = () => Date.now() - bootAt < 20000 && /^(#\/?(home)?)?$/.test(location.hash);
    if (r.waiting && navigator.serviceWorker.controller && freshStart()) applyUpdate();
    r.addEventListener('updatefound', () => {
      const w = r.installing;
      w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller && freshStart()) applyUpdate();
      });
    });
    watch(r.installing);
    r.addEventListener('updatefound', () => watch(r.installing));
    // Check again every hour while the app is open.
    setInterval(() => void checkForUpdate(), 60 * 60 * 1000);
  });
}

export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferred) return 'unavailable';
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  set({ canInstall: false });
  return outcome;
}

export async function checkForUpdate(): Promise<boolean> {
  if (!reg) return false;
  set({ checking: true });
  try {
    // update() can stay pending (slow network, worker still installing) — never leave the UI stuck.
    await Promise.race([reg.update(), new Promise((r) => setTimeout(r, 8000))]);
  } catch {
    /* offline */
  }
  // give the new worker a moment to install
  await new Promise((r) => setTimeout(r, 1500));
  const ready = !!reg.waiting;
  set({ checking: false, lastChecked: Date.now(), updateReady: ready || state.updateReady });
  return ready;
}

/** Activate the waiting version; the page reloads on controllerchange. Call only outside a lesson. */
export function applyUpdate() {
  if (!reg?.waiting) return;
  updateRequested = true;
  reg.waiting.postMessage({ type: 'SKIP_WAITING' });
}

export const swRegistration = () => reg;
