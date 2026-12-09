// The physical audio output behind "default" (owner 2026-12-09, the late marks on every note). The timing calibration is
// kept per route (engine/latencyRoute.ts): input × output. With no output chosen in Settings the output was always
// "default", so switching the system's sound to another device (a Bluetooth speaker, headphones) kept the same route:
// the old calibration went on being used while the click reached the ears later by a delay the browser does not report
// (getOutputTimestamp / outputLatency cover its own buffer, not a wireless link). Every MIDI take from 2026-12-05 on
// measured +120…+215 ms, constant in ms at every tempo, against −20…−40 ms before. Here the "default" entry's group
// (the physical device it stands for) is read from enumerateDevices and kept current on `devicechange`, so a new output
// is a new route and the calibration gate asks once for it.

/** A short, stable tag of the device behind "default": its groupId (or label, without the "Default - " prefix). Pure. */
export function defaultOutputTag(devs: readonly { kind: string; deviceId: string; groupId: string; label: string }[]): string | null {
  const outs = devs.filter((d) => d.kind === 'audiooutput');
  const def = outs.find((d) => d.deviceId === 'default') ?? (outs.length === 1 ? outs[0] : undefined);
  if (!def) return null;
  if (def.groupId) return `g${def.groupId.slice(0, 12)}`;
  const label = def.label.replace(/^(default|communications)\s*-\s*/i, '').trim();
  return label ? `l${label.slice(0, 40)}` : null;
}

let tag: string | null = null;
let started = false;
const subs = new Set<() => void>();

async function refresh(): Promise<void> {
  try {
    const ds = await navigator.mediaDevices?.enumerateDevices?.();
    const next = ds ? defaultOutputTag(ds) : null;
    if (next !== tag) {
      tag = next;
      subs.forEach((f) => f());
    }
  } catch {
    /* no device list: the route stays "default" */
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

/** A change of the device behind "default". */
export function onDefaultOutput(f: () => void): () => void {
  subs.add(f);
  return () => void subs.delete(f);
}

/** Tests: set the tag as if read from the device list. */
export function setDefaultOutputForTest(t: string | null): void {
  tag = t;
  subs.forEach((f) => f());
}
