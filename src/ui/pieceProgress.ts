// The stored pieces as a progress store (SPEC-REPERTOIRE-READING §2.6): the Repertoire area reads the piece coach's plans
// synchronously (progressView), so the list is loaded once and again after every save (a take, a sync), and handed to
// the progress screens through `registerProgressStores({ pieces })`.

import { loadPieces, onPiecesSaved } from '../storage/pieceStore';
import { registerProgressStores } from './courseProgress';

let STARTED = false;

/** Load the pieces into the progress stores, and keep them current (idempotent). */
export function startPieceStores(): void {
  if (STARTED) return;
  STARTED = true;
  const load = () =>
    void loadPieces()
      .then((ps) => registerProgressStores({ pieces: ps }))
      .catch(() => {
        /* no piece store on this device (private window): Repertoire shows nothing measured */
      });
  load();
  onPiecesSaved(load);
}
