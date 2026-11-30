// A finished result was saved on this device: the app uploads it soon (App.tsx, debounced like the drill sync), not
// only at the next app start. Listeners only; the result itself lives in progress.history until the server has it.
const listeners = new Set<() => void>();

export function onResultSaved(f: () => void): () => void {
  listeners.add(f);
  return () => void listeners.delete(f);
}

export function markResultSaved(): void {
  for (const f of listeners) {
    try {
      f();
    } catch {
      /* a listener never breaks a save */
    }
  }
}

// ---- whose results these are (an account switch never uploads one person's history into another account) ----
let account: string | null = null;
/** The first account that signed in on this device: it owns the untagged results (older ones, ones played signed out). */
const OWNER_KEY = 'toneturn.deviceOwner.v1';

function ls(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** The device's owner account, or null while no account has signed in here. */
export function deviceOwner(): string | null {
  try {
    return ls()?.getItem(OWNER_KEY) ?? null;
  } catch {
    return null;
  }
}

/** The signed-in account (null when signed out). The first account to sign in claims the device. */
export function setResultAccount(uid: string | null): void {
  account = uid;
  if (uid && deviceOwner() === null) {
    try {
      ls()?.setItem(OWNER_KEY, uid);
    } catch {
      /* storage blocked: untagged rows then go to whoever is signed in, as before */
    }
  }
}

/** The tag a new result carries: the signed-in account, else the device's owner, else none. */
export function resultTag(): { uid?: string } {
  const u = account ?? deviceOwner();
  return u ? { uid: u } : {};
}
