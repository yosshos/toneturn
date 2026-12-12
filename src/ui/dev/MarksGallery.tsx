// Dev-only (#/dev/marks?lang=he|en&part=reading|piece&lv=6&piece=<library id>): the performance marks on the real
// shared staff (DrillStaff → NoteStaff for a reading item, ScoreView for a library piece) with the "Marks" legend, for
// screenshots (owner 2026-12-12). Not in the app's flow.
import { useEffect, useState } from 'react';
import { generate } from '../../engine/drills/generate';
import { familyById } from '../../engine/drills/plan';
import type { Drill } from '../../engine/drills/types';
import type { Piece } from '../../engine/piece/score';
import { ladderDrill, type Stage } from '../../engine/reading/ladder';
import { K_READ_LEVEL } from '../../engine/reading/phraseMarks';
import { libraryItem, loadLibraryPiece } from '../../content/classicalLibrary';
import { DrillStaff } from '../DrillTake';
import { ScoreView } from '../ScoreView';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const part = q.get('part') ?? 'reading';

/** A reading item at k-read step `step`: the ladder's passage (the generator fills in: no library loaded here). */
function readingItem(step: number, stage: Stage, key: number, salt: string): Drill {
  const lv = familyById('k-read')!.levels[step - 1];
  const level = K_READ_LEVEL[step];
  return ladderDrill({ level, stage, key, salt, own: new Set(), seen: new Set(), generate: (k, s) => generate({ ...lv.specs[0], key: k, tempo: lv.tempo?.[0] ?? 60, seed: [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100000 }) }).drill;
}

export function MarksGallery() {
  useEffect(() => {
    const r = document.documentElement;
    r.lang = lang;
    r.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, []);
  const he = lang === 'he';
  const step = Number(q.get('step') ?? 8);
  const [drill] = useState(() => readingItem(step, (q.get('stage') as Stage) ?? 'a', Number(q.get('key') ?? 7), q.get('salt') ?? 'gallery'));
  const [piece, setPiece] = useState<Piece | null>(null);
  useEffect(() => {
    if (part !== 'piece') return;
    const it = libraryItem(q.get('piece') ?? 'burgmuller-100-02');
    if (it) void loadLibraryPiece(it, lang).then(setPiece);
  }, []);
  return (
    <main className="drills-screen" dir={he ? 'rtl' : 'ltr'} style={{ padding: 12, display: 'grid', gap: 10, maxWidth: 1180, margin: '0 auto', background: 'var(--bg)', color: 'var(--ink)', minHeight: '100vh', alignContent: 'start' }}>
      {part === 'reading' && (
        <div className="drill-run" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>{drill.title[lang]}</h2>
          <DrillStaff drill={drill} lang={lang} />
        </div>
      )}
      {part === 'piece' && piece && (
        <div className="pc-practice" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>{piece.title}</h2>
          <ScoreView piece={piece} from={0} to={Number(q.get('to') ?? 7)} cursorBeat={null} activeBar={0} lang={lang} />
        </div>
      )}
    </main>
  );
}
