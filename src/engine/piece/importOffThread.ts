// SPEC-MYSONG-IMPORT §4.2 (P3): the score read in a Web Worker with a timeout, so a huge or hostile file never freezes
// the page. Kept apart from importFile.ts so the worker (importWorker.ts → importFile.ts) never bundles itself.

import { PARSE_TIMEOUT_MS, readScoreReport, type ImportReply, type ImportRequest, type ReadOptions, type ScoreReport } from './importFile';

/** The smallest part of a Worker this needs (a test passes a fake). */
export interface WorkerLike {
  onmessage: ((e: MessageEvent<ImportReply>) => void) | null;
  onerror: ((e: unknown) => void) | null;
  postMessage(m: ImportRequest): void;
  terminate(): void;
}

/** The worker, made on demand (a test or a browser without module workers reads on the page). */
let makeWorker: (() => WorkerLike) | null = typeof Worker !== 'undefined' ? () => new Worker(new URL('./importWorker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike : null;
/** Tests: replace the worker factory (null = read on the page). */
export const setImportWorker = (f: (() => WorkerLike) | null) => {
  makeWorker = f;
};

/**
 * Past `ms` the worker is stopped and the read fails with 'slow'. The bytes are copied to the worker (the caller keeps
 * its own, to re-read with another part or movement). Without a worker it reads on the page.
 */
export async function readScoreOffThread(fileName: string, bytes: Uint8Array, opts: ReadOptions = {}, ms = PARSE_TIMEOUT_MS): Promise<ScoreReport> {
  let w: WorkerLike | null = null;
  try {
    w = makeWorker ? makeWorker() : null;
  } catch {
    w = null;
  }
  if (!w) return readScoreReport(fileName, bytes, undefined, opts);
  const worker = w;
  return new Promise<ScoreReport>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = (f: () => void) => {
      if (timer === undefined) return;
      clearTimeout(timer);
      timer = undefined;
      worker.terminate();
      f();
    };
    timer = setTimeout(() => done(() => reject(new Error('slow'))), ms);
    worker.onmessage = (e) => done(() => (e.data?.ok ? resolve(e.data.report) : reject(new Error(e.data?.code || 'unreadable'))));
    worker.onerror = () => done(() => reject(new Error('unreadable')));
    worker.postMessage({ fileName, bytes, opts });
  });
}
