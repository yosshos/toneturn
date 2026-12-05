// SPEC-EAR-SUNG-CHORD §3.2.1: one shared VexFlow load for every staff (ScoreView, NoteViews, RhythmStaff).
// A failed load is not kept: the next caller (the next question's staff) tries again, so one network error no longer
// leaves every staff on its stand-in for the rest of the session. `vexflowReady()` says, synchronously, whether the
// module is in (the sung staff shows its stand-in only while it is not).

export type VF = typeof import('vexflow/bravura');

const realImporter = (): Promise<VF> => import('vexflow/bravura');
let importer: () => Promise<VF> = realImporter;
let p: Promise<VF> | null = null;
let ready = false;

/** The VexFlow module; concurrent callers share one promise, and a rejected promise is dropped (the next call retries). */
export function loadVF(): Promise<VF> {
  return (p ??= importer().then(
    (vf) => {
      ready = true;
      return vf;
    },
    (e: unknown) => {
      p = null;
      throw e;
    },
  ));
}

/** True once VexFlow has loaded (synchronous). */
export function vexflowReady(): boolean {
  return ready;
}

/** Tests only: a stand-in importer (null = the real one), and a fresh state. */
export function setVexflowImporterForTest(fn: (() => Promise<VF>) | null): void {
  importer = fn ?? realImporter;
  p = null;
  ready = false;
}
