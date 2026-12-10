// The score import off the page (SPEC-MYSONG-IMPORT §4.2, P3): one request, one reply, then the page stops the worker.
// A read that runs past the timeout is stopped by the page (importFile.ts readScoreOffThread), so the UI never freezes.

import { readScoreReport, type ImportReply, type ImportRequest } from './importFile';

self.onmessage = async (e: MessageEvent<ImportRequest>) => {
  const { fileName, bytes, opts } = e.data;
  let reply: ImportReply;
  try {
    reply = { ok: true, report: await readScoreReport(fileName, bytes, undefined, opts) };
  } catch (err) {
    reply = { ok: false, code: (err as Error)?.message || 'unreadable' };
  }
  (self as unknown as { postMessage: (m: ImportReply) => void }).postMessage(reply);
};
// Loaded (its imports fetched and run): the page starts the read's timeout now, so a cold load (a slow network, a dev
// server compiling the module graph) is not counted as a slow read.
(self as unknown as { postMessage: (m: ImportReply) => void }).postMessage({ ready: true });
