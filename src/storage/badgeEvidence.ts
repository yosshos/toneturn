// SPEC-BADGES §2.2: `badgeEvidence`, the session-scoped, device-local set of evidence ids that only the local writers
// append to (inside their own `updateProgress` section). A newly earned badge is a card candidate only when its
// evidence id is here, so a badge whose evidence came from another device (any merge) shows as a "new" dot only.
// Plus the device install id the `chal:<month>:<device>` facts are keyed by, and the "seen" set behind the dot.

import type { BadgeQueueEntry } from '../engine/badgeMoment';

const EVIDENCE_KEY = 'toneturn.badgeEvidence';
const CARDS_KEY = 'toneturn.badgeCards';
const SEEN_KEY = 'toneturn.badgeSeen';
const INSTALL_KEY = 'toneturn.installId';
const EVIDENCE_CAP = 2000;

let memEvidence: string[] = [];
let memCards: string[] = [];
let memSeen: Record<string, true> = {};
let memInstall: string | null = null;

const ss = (): Storage | null => {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
};
const ls = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};
function readList(s: Storage | null, key: string, mem: string[]): string[] {
  if (!s) return mem;
  try {
    const v = JSON.parse(s.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function writeList(s: Storage | null, key: string, list: string[]): void {
  if (!s) return;
  try {
    s.setItem(key, JSON.stringify(list));
  } catch {
    /* full or blocked: the memory copy still serves this page */
  }
}

/** Every evidence id this device's local writers produced in this session. */
export function badgeEvidence(): Set<string> {
  return new Set(readList(ss(), EVIDENCE_KEY, memEvidence));
}

/** Appends evidence ids (local writers only; never a merge). */
export function addBadgeEvidence(ids: readonly (string | null | undefined)[]): void {
  const add = ids.filter((x): x is string => !!x);
  if (!add.length) return;
  const cur = readList(ss(), EVIDENCE_KEY, memEvidence);
  const set = new Set(cur);
  for (const id of add) set.add(id);
  const next = [...set].slice(-EVIDENCE_CAP);
  memEvidence = next;
  writeList(ss(), EVIDENCE_KEY, next);
}

/** Card candidates (keys) waiting for the session's one card (§6.2). */
export function badgeCards(): string[] {
  return readList(ss(), CARDS_KEY, memCards);
}
export function setBadgeCards(keys: readonly string[]): void {
  memCards = [...keys];
  writeList(ss(), CARDS_KEY, memCards);
}

/** The "new" dot: keys seen on the shelf (device-local, never synced). */
export function badgeSeen(): Record<string, true> {
  const s = ls();
  if (!s) return memSeen;
  try {
    const v = JSON.parse(s.getItem(SEEN_KEY) ?? '{}');
    return v && typeof v === 'object' ? (v as Record<string, true>) : {};
  } catch {
    return {};
  }
}
export function markBadgesSeen(keys: readonly string[]): void {
  if (!keys.length) return;
  const cur = { ...badgeSeen() };
  let changed = false;
  for (const k of keys) if (!cur[k]) (cur[k] = true), (changed = true);
  if (!changed) return;
  memSeen = cur;
  const s = ls();
  if (s) {
    try {
      s.setItem(SEEN_KEY, JSON.stringify(cur));
    } catch {
      /* ignore */
    }
  }
}

/** The random install id `chal:<month>:<device>` keys use (cleared by the client fresh start). */
export function installId(): string {
  const s = ls();
  try {
    const cur = s?.getItem(INSTALL_KEY);
    if (cur) return cur;
  } catch {
    /* ignore */
  }
  if (memInstall) return memInstall;
  const id = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  memInstall = id;
  try {
    s?.setItem(INSTALL_KEY, id);
  } catch {
    /* ignore */
  }
  return id;
}

/** SPEC-BADGES §12.6 (D21): the card queue, `toneturn.badgeQueue:<userId>` — device-local, never synced, keyed by user. */
const QUEUE_PREFIX = 'toneturn.badgeQueue:';
const memQueue: Record<string, BadgeQueueEntry[]> = {};
const queueKey = (userId: string | null | undefined) => `${QUEUE_PREFIX}${userId || 'local'}`;
export function badgeQueue(userId: string | null | undefined): BadgeQueueEntry[] {
  const k = queueKey(userId);
  const s = ls();
  if (!s) return memQueue[k] ?? [];
  try {
    const v = JSON.parse(s.getItem(k) ?? '[]');
    return Array.isArray(v) ? v.filter((e): e is BadgeQueueEntry => !!e && typeof e.key === 'string' && typeof e.at === 'string' && typeof e.queuedAt === 'string') : [];
  } catch {
    return [];
  }
}
export function setBadgeQueue(userId: string | null | undefined, q: readonly BadgeQueueEntry[]): void {
  const k = queueKey(userId);
  memQueue[k] = [...q];
  const s = ls();
  try {
    if (q.length) s?.setItem(k, JSON.stringify(q));
    else s?.removeItem(k);
  } catch {
    /* full or blocked: the memory copy serves this page */
  }
}
/** Sign-out and the client fresh start: every user's queue on this device goes. */
export function clearBadgeQueues(): void {
  for (const k of Object.keys(memQueue)) delete memQueue[k];
  const s = ls();
  if (!s) return;
  try {
    for (let i = s.length - 1; i >= 0; i--) {
      const k = s.key(i);
      if (k?.startsWith(QUEUE_PREFIX)) s.removeItem(k);
    }
  } catch {
    /* ignore */
  }
}

/** The client fresh start / sign-out: forget this device's badge state. */
export function clearBadgeDeviceState(): void {
  memEvidence = [];
  memCards = [];
  memInstall = null;
  clearBadgeQueues();
  try {
    ss()?.removeItem(EVIDENCE_KEY);
    ss()?.removeItem(CARDS_KEY);
    ls()?.removeItem(INSTALL_KEY);
  } catch {
    /* ignore */
  }
}
