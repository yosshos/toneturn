// The sources the reading items' excerpt step draws from (engine/reading/itemPassage.ts): the piano library pieces that
// have a reading window, loaded in the background, and the learner's own pieces (never excerpted). Until the own pieces
// are known no excerpt is offered (null), so an own piece can never slip in; the generator fills in meanwhile.
import { useEffect, useState } from 'react';
import { LIBRARY, loadLibraryPiece } from '../content/classicalLibrary';
import { windowsOf } from '../engine/library/excerpts';
import { familyById, levelDrills } from '../engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type Drill } from '../engine/drills/types';
import type { PassageSources } from '../engine/reading/itemPassage';
import { READING_INST } from '../engine/reading/ladder';
import { loadPieces } from '../storage/pieceStore';
import { seenSources } from '../storage/readingSeen';

/** At most this many library scores are loaded per run (each pick uses one; the generator fills the rest). */
const LIB_MAX = 8;

let EXERCISES: Drill[] | null = null;
/** The existing written reading exercises (the graded reading levels' passages in every key), built once, on the first
 *  salted reading take (never on render). */
export function readingExercises(): Drill[] {
  if (!EXERCISES) EXERCISES = (familyById('k-read')?.levels ?? []).flatMap((lv) => levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder));
  return EXERCISES;
}

export function useReadingSources(on: boolean, lang: 'en' | 'he'): PassageSources | null {
  const [own, setOwn] = useState<ReadonlySet<string> | null>(null);
  const [library, setLibrary] = useState<NonNullable<PassageSources['library']>>([]);
  useEffect(() => {
    if (!on) return;
    let live = true;
    void (async () => {
      let mine: Set<string>;
      try {
        const ps = await loadPieces();
        mine = new Set(ps.flatMap((x) => [x.id, ...(x.libId ? [x.libId] : [])]));
      } catch {
        mine = new Set();
      }
      if (!live) return;
      setOwn(mine);
      const seen = seenSources('');
      const cands = LIBRARY.filter((x) => x.instrument === READING_INST &&!mine.has(x.id) && !seen.has(`lib:${x.id}`) && windowsOf(x.id).length > 0).slice(0, LIB_MAX);
      const out: NonNullable<PassageSources['library']>[number][] = [];
      for (const item of cands) {
        try {
          out.push({ item, piece: await loadLibraryPiece(item, lang) });
        } catch {
          /* a score that doesn't load is skipped */
        }
        if (!live) return;
      }
      setLibrary(out);
    })();
    return () => void (live = false);
  }, [on, lang]);
  return own ? { library, own, seen: new Set() } : null;
}
