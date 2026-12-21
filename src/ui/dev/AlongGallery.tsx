// Dev-only (#/dev/along?lang=he|en&part=scale|scale-both|piece|piece-both): the other hand of a one-hand step, greyed — a
// right-hand scale on the shared take staff (alone, and after the learner played both hands: marks on both staves) and a
// piece's hand-separate passage on the shared score (owner 2026-12-19). For screenshots; not in the app's flow.
import { useEffect, useMemo } from 'react';
import { generate } from '../../engine/drills/generate';
import { analyzeTake, expTimeMs } from '../../engine/drills/analyze';
import { bothHandsOf } from '../../engine/drills/bothHands';
import { withOtherHand } from '../../engine/drills/otherHand';
import { pdPiece, pdToPiece } from '../../content/classicalPD';
import { ScoreLegend, ScoreView } from '../ScoreView';
import { WaitJudge } from '../WaitMode';
import type { NoteMark } from '../NoteViews';
import type { PlayedNote } from '../../engine/drills/types';
import { AlongLegend } from '../DrillTake';
import { TakeStaff } from '../TakeStaff';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const part = q.get('part') ?? 'scale';
const BPM = 60;
const CAL = { latencyMs: 0, velMin: 20, velMax: 110 } as never;

function scaleCase(both: boolean) {
  const drill = withOtherHand(generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', scale: 'major', octaves: 1 } as Parameters<typeof generate>[0]));
  if (!both) return { drill, result: null };
  const src = generate({ ...drill.spec, hands: 'RL' });
  // the learner played both hands; two notes of the left hand a semitone off
  let k = 0;
  const played: PlayedNote[] = src.notes.map((n) => ({ pitch: n.hand === 'L' && ++k % 5 === 0 ? n.pitch + 1 : n.pitch, on: expTimeMs(src, n.beat, BPM), off: expTimeMs(src, n.beat + Math.min(n.dur, 0.5), BPM), vel: 80 }));
  const m = analyzeTake(drill, BPM, played, CAL);
  const b = bothHandsOf(drill, BPM, played, CAL, {}, m);
  return { drill, result: b ? { ...m, both: b } : m };
}

function pieceMarks(both: boolean): { marks: Map<number, NoteMark>; heard: boolean } {
  const p = pdToPiece(pdPiece('minuet-g')!, lang);
  const a = new WaitJudge(p, 0, 3, 'R', 50);
  const o = new WaitJudge(p, 0, 3, 'L', 50);
  const ns = p.notes.filter((n) => n.bar >= 0 && n.bar <= 3);
  let now = 1000;
  let wrong = 0;
  for (const s of [...new Set(ns.map((n) => n.start))].sort((x, y) => x - y)) {
    const here = ns.filter((n) => n.start === s && (both || n.hand === 'R'));
    const keys = here.map((n) => (n.hand === 'L' && ++wrong === 3 ? n.midi + 1 : n.midi));
    for (const m of keys) (a.note(m, true, now), o.note(m, true, now));
    for (const m of keys) (a.note(m, false, now + 50), o.note(m, false, now + 50));
    now += 600;
  }
  const heard = both && a.others >= Math.max(2, Math.ceil(o.groups.length / 2));
  return { marks: new Map([...a.marks, ...(heard ? o.marks : [])]), heard };
}

export function AlongGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, []);
  const he = lang === 'he';
  const sc = useMemo(() => (part.startsWith('scale') ? scaleCase(part === 'scale-both') : null), []);
  const pc = useMemo(() => (part.startsWith('piece') ? pieceMarks(part === 'piece-both') : null), []);
  const piece = useMemo(() => pdToPiece(pdPiece('minuet-g')!, lang), []);
  return (
    <main className="drills-screen" dir={he ? 'rtl' : 'ltr'} style={{ padding: 12, display: 'grid', gap: 10, maxWidth: 1180, margin: '0 auto', background: 'var(--bg)', color: 'var(--ink)', minHeight: '100vh', alignContent: 'start' }}>
      {sc && (
        <div className="drill-run" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>{he ? <>סולם <bdi>C</bdi> מז׳ור · יד ימין</> : 'C major scale · right hand'}</h2>
          <TakeStaff drill={sc.drill} lang={lang} result={sc.result} />
        </div>
      )}
      {pc && (
        <div className="pc-practice" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>{piece.title} · {he ? 'יד ימין לבד' : 'right hand alone'}</h2>
          <ScoreView piece={piece} from={0} to={3} cursorBeat={null} activeBar={null} rangeFrom={0} rangeTo={3} marks={pc.marks} fitNext greyHand="L" lang={lang} />
          <AlongLegend other="L" lang={lang} graded={pc.heard} />
          <ScoreLegend lang={lang} />
        </div>
      )}
    </main>
  );
}
