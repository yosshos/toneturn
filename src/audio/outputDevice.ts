// The physical audio output behind "default" (owner 2026-12-09, the late marks on every note). The timing calibration is
// kept per route (engine/latencyRoute.ts): input × output. With no output chosen in Settings the output was always
// "default", so switching the system's sound to another device (a Bluetooth speaker, headphones) kept the same route:
// the old calibration went on being used while the click reached the ears later by a delay the browser does not report
// (getOutputTimestamp / outputLatency cover its own buffer, not a wireless link). Every MIDI take from 2026-12-05 on
// measured +120…+215 ms, constant in ms at every tempo, against −20…−40 ms before. Here the "default" entry's group
// (the physical device it stands for) is read from enumerateDevices and kept current on `devicechange`, so a new output
// is a new route and the calibration gate asks once for it.
// Owner 2026-12-24 ("I calibrate again after every version"): the group's id itself was the tag, and Chrome makes a new groupId
// on every page load (measured: four loads, four ids, the same speaker). The group only tells WHICH device "default" is; the tag
// is that device's own deviceId, which stays the same on this site.

/** A short, stable tag of the device behind "default": that device's own deviceId (or its label, without the "Default - " prefix);
 *  never the groupId, which is another one after every reload. Pure. */
export function defaultOutputTag(devs: readonly { kind: string; deviceId: string; groupId: string; label: string }[]): string | null {
  const outs = devs.filter((d) => d.kind === 'audiooutput');
  const def = outs.find((d) => d.deviceId === 'default') ?? (outs.length === 1 ? outs[0] : undefined);
  if (!def) return null;
  const label = def.label.replace(/^(default|communications)\s*-\s*/i, '').trim();
  const own = outs.filter((d) => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications' && !!def.groupId && d.groupId === def.groupId);
  // (one sound card can hold several outputs in one group: the one of the same name)
  const dev = own.find((d) => d.label.trim() === label) ?? (own.length === 1 ? own[0] : undefined) ?? (def.deviceId && def.deviceId !== 'default' ? def : undefined);
  if (dev) return `d${dev.deviceId.slice(0, 16)}`;
  return label ? `l${label.slice(0, 40)}` : null;
}

let tag: string | null = null;
let started = false;
/** The device list has been read once this visit (a result, or none to read). */
let listRead = false;
const subs = new Set<() => void>();

/**
 * Owner 2026-12-20 (the timing check came back several times mid-practice): a Bluetooth link settling, dropping and
 * reconnecting makes the device list flicker (the "default" entry missing for a moment, another group for a moment, then
 * the old one again). A reading that is no device never replaces a known one, and a different device counts only after it
 * has stayed for SETTLE_MS (two readings that far apart agree). The first reading of a visit is taken at once.
 */
export const SETTLE_MS = 2500;
/** The tag to hold after a reading: `read` (a device that is not the held one is `pending` until it settles). Pure. */
export function nextTag(held: string | null, read: string | null, pending: string | null, settled: boolean): { tag: string | null; pending: string | null } {
  if (read === null || read === held) return { tag: held, pending: null };
  if (held === null || (settled && pending === read)) return { tag: read, pending: null };
  return { tag: held, pending: read };
}

let pendingTag: string | null = null;
let settleTimer: ReturnType<typeof setTimeout> | null = null;

async function refresh(settled = false): Promise<void> {
  try {
    const ds = await navigator.mediaDevices?.enumerateDevices?.();
    const read = ds ? defaultOutputTag(ds) : null;
    const n = nextTag(tag, read, pendingTag, settled);
    pendingTag = n.pending;
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = null;
    if (n.pending) settleTimer = setTimeout(() => void refresh(true), SETTLE_MS);
    const first = !listRead;
    listRead = true;
    if (n.tag !== tag) {
      tag = n.tag;
      subs.forEach((f) => f());
    } else if (first) subs.forEach((f) => f()); // the first reading found the same (no) device: whoever waited for it asks again
  } catch {
    /* no device list: the route stays "default" */
    if (!listRead) {
      listRead = true;
      subs.forEach((f) => f());
    }
  }
}

/** Start following the default output (once; App). */
export function watchDefaultOutput(): void {
  if (started || typeof navigator === 'undefined' || !navigator.mediaDevices) return;
  started = true;
  void refresh();
  try {
    navigator.mediaDevices.addEventListener?.('devicechange', () => void refresh());
  } catch {
    /* old browsers: read once */
  }
}

/** The device behind "default" now (null: unknown — no device list, or no permission to read it). */
export const defaultOutputNow = (): string | null => tag;

/**
 * Owner 2026-12-21 (the timing check offered twice in one practice, after a reload): until the device list has been read once,
 * the device behind "default" is unknown (null), and a route recorded WITH its device looks like a new route. False only while
 * a list is being read for the first time; true when it was read, or when there is no list to read.
 */
export const defaultOutputRead = (): boolean => listRead || !started;

/** A change of the device behind "default". */
export function onDefaultOutput(f: () => void): () => void {
  subs.add(f);
  return () => void subs.delete(f);
}

/** Tests: set the tag as if read from the device list. */
export function setDefaultOutputForTest(t: string | null): void {
  tag = t;
  listRead = true;
  subs.forEach((f) => f());
}

/** Tests: a visit that has started to follow the output and has not read the device list yet (the first moments after a load). */
export function setOutputListUnreadForTest(): void {
  started = true;
  listRead = false;
  tag = null;
}
