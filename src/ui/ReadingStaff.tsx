// Sight-reading on the one staff renderer (owner rule: one shared engine per concern; staff part 3). A reading item —
// a generated passage, a library or exercise excerpt of the reading ladder — is drawn by ScoreView like a piece: its
// written notes as a Piece (engine/notation/drillPiece), the take's marks and live marks by note index, the note played
// instead beside a wrong one, the playhead read every frame from the take's beat (placed by the real onsets), the 8va
// room, the performance marks with their legend, the count-in cue and, after the take, the legend of the marks on it.
// The take itself (count-in, click, grading, hands-free between takes) is the drill run's, unchanged.

import { useMemo, useRef } from 'react';
import type { Drill, ExpNote, NoteResult, TakeMetrics } from '../engine/drills/types';
import type { LiveTake } from '../engine/drills/liveGrade';
import { READ_FAMILIES } from '../engine/drills/channel';
import { isDrumDrill, isGuitarDrill } from '../engine/drills/events';
import { drillPiece, drillQ } from '../engine/notation/drillPiece';
import { markOf, markWin, type NoteMark } from '../engine/noteMarks';
import { layoutPiece } from '../engine/piece/layout';
import { ScoreView, systemsFor } from './ScoreView';
import { AlongLegend, isBassDrill, OrnamentLegend, useLineWindow } from './DrillTake';

type Lang = 'he' | 'en';
const KINDS = ['ok', 'early', 'late', 'wrong', 'missed'] as const;

/** A sight-reading item read from the shared staff: a reading family's item on the keyboard (the guitar's, the bass's
 *  and the drums' reading keep their own views: tab, the bass clef an octave up, the kit staff). */
export const readsOnScore = (d: Drill): boolean => READ_FAMILIES.has(String(d.spec.family)) && !isGuitarDrill(d) && !isDrumDrill(d) && !isBassDrill(d);

const keyOf = (n: Pick<ExpNote, 'hand' | 'beat' | 'pitch'>) => `${n.hand}:${n.beat}:${n.pitch}`;

/** The marks of a take's results by Piece.notes index (a note matched by hand, beat and pitch), and the notes played instead. */
export function readingMarks(drill: Drill, noteOf: readonly number[], rs: readonly NoteResult[], win: number): { marks: Map<number, NoteMark>; played: Map<number, number[]> } {
  const idx = new Map(drill.notes.map((n, i) => [keyOf(n), i] as const));
  const marks = new Map<number, NoteMark>();
  const played = new Map<number, number[]>();
  for (const r of rs) {
    const i = idx.get(keyOf(r.exp));
    if (i === undefined) continue;
    const pi = noteOf[i];
    const mk = markOf(r, win);
    if (mk) marks.set(pi, mk);
    if (r.played && r.played.pitch !== r.exp.pitch) played.set(pi, [r.played.pitch]);
  }
  return { marks, played };
}

export function ReadingStaff({ drill, result, live, beat = -1, cue = false, fingering = false, lang = 'en' }: { drill: Drill; result?: TakeMetrics | null; live?: LiveTake | null; /** The running take's beat (drill beats; −1 idle, negative in the count-in). */ beat?: number; /** The count-in is running: the first heads pulse. */ cue?: boolean; fingering?: boolean; lang?: Lang }) {
  const dp = useMemo(() => drillPiece(drill), [drill]);
  const qk = drillQ(drill);
  const along = dp.greyHand && dp.piece.notes.length > dp.noteOf.length ? dp.greyHand : null;
  const res = useMemo(() => (result ? readingMarks(drill, dp.noteOf, result.perNote, markWin(result)) : null), [result, drill, dp]);
  const lv = useMemo(() => (!result && live ? readingMarks(drill, dp.noteOf, live.perNote, live.win).marks : undefined), [result, live, drill, dp]);
  // the fingering under the heads (before the take; the review's marks take the staff after it)
  const labels = useMemo(() => {
    if (!fingering || result) return undefined;
    const m = new Map<number, string>();
    drill.notes.forEach((n, i) => n.finger && m.set(dp.noteOf[i], String(n.finger)));
    return m.size ? m : undefined;
  }, [fingering, result, drill, dp]);
  // the playhead: the take's beat, read every frame (no React render per frame), in the piece's quarter beats
  const beatRef = useRef(beat);
  beatRef.current = result ? -1 : beat;
  const source = useMemo(() => () => (beatRef.current >= 0 ? beatRef.current * qk : null), [qk]);
  // after the take the score opens at the first bar that went wrong (else the start)
  const firstBad = res ? Math.min(...[...res.marks].filter(([, m]) => m && m !== 'ok').map(([pi]) => dp.piece.notes[pi]?.bar ?? 0), Infinity) : Infinity;
  const kinds = res ? KINDS.filter((k) => [...res.marks.values()].includes(k)) : [];
  const he = lang === 'he';
  // the systems of the whole passage (ScoreView's own rule: two bars a system on a phone for one staff), the same in the
  // take and in the review; the review pages through them with the kit pager (two systems of one staff, one of a grand
  // staff), opened at the first bar that went wrong — every bar reachable, never a hidden scroll box
  const layout = useMemo(() => layoutPiece(dp.piece), [dp]);
  const twoStaves = !!along || layout.some((b) => b.hands.L.some((e) => e.midis.length));
  const sys = useMemo(() => systemsFor(layout, twoStaves), [layout, twoStaves]);
  const nSys = Math.max(1, Math.ceil(layout.length / sys.perLine));
  const size = twoStaves ? 1 : 2;
  const focusSys = Number.isFinite(firstBad) ? Math.floor(firstBad / sys.perLine) : 0;
  const win = useLineWindow(nSys, -1, 1, focusSys, size, { lang: he ? 'he' : 'en', bars: sys.perLine === 1 });
  const paged = !!result && nSys > size;
  const from = paged ? win.from * sys.perLine : 0;
  const to = paged ? Math.min(layout.length, (win.from + size) * sys.perLine) - 1 : undefined;
  return (
    <div className="reading-staff" data-reading-staff="1" data-review={result ? 1 : undefined} data-reading-page={paged ? `${from}-${to}` : undefined}>
      <ScoreView
        piece={dp.piece}
        from={from}
        to={to}
        barsPerLine={sys.perLine}
        units={sys.units}
        cursorBeat={null}
        cursorSource={source}
        marks={res?.marks}
        played={res?.played}
        live={lv}
        cue={cue && !result}
        chordRow={!!dp.piece.chords?.length}
        labels={labels}
        rangeFrom={Number.isFinite(firstBad) ? firstBad : 0}
        focusKey={drill.itemId}
        scrollKey={result ? 'review' : 'take'}
        fitNext
        lang={he ? 'he' : 'en'}
        {...(along ? { greyHand: along } : {})}
      />
      {paged ? win.pager : null}
      {drill.ornaments?.length ? <OrnamentLegend drill={drill} lang={lang} /> : null}
      {/* every set of marks has a legend: after the take, the marks it left on the staff (and the other hand, grey) */}
      <AlongLegend other={along} lang={lang} marks={kinds} />
    </div>
  );
}
