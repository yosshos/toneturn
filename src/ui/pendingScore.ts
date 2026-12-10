// SPEC-MYSONG-IMPORT P2: a score picked with My song's one import button, handed to the import page (ui/Pieces.tsx
// 'new'). Kept in sessionStorage too, so a reload of the import page still has the file (never lose progress). Tiny:
// the app shell imports it.

export interface PickedFile {
  name: string;
  type: string;
  bytes: Uint8Array;
}
const PENDING_KEY = 'toneturn-pending-score';
/** Kept in sessionStorage up to this size (base64); a larger file is kept for this page only. */
const PENDING_MAX = 3_000_000;
let pending: PickedFile | null = null;
const b64 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export function setPendingScore(f: PickedFile): void {
  pending = f;
  try {
    sessionStorage.removeItem(PENDING_KEY);
    if (f.bytes.length <= PENDING_MAX) sessionStorage.setItem(PENDING_KEY, JSON.stringify({ name: f.name, type: f.type, b: b64(f.bytes) }));
  } catch {
    /* blocked or full: kept for this page only */
  }
}
export function pendingScore(): PickedFile | null {
  if (pending) return pending;
  try {
    const v = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null') as { name: string; type: string; b: string } | null;
    return v ? (pending = { name: v.name, type: v.type, bytes: unb64(v.b) }) : null;
  } catch {
    return null;
  }
}
/** Started, or left with Back: the hand-over is done. */
export function clearPendingScore(): void {
  pending = null;
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}
