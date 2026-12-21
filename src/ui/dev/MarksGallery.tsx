// Dev-only (#/dev/marks?lang=he|en&part=reading|piece|take|live|wait&lv=6&piece=<library id>; take / live: a drill's
// graded take (`kind`, `key`, `wrong`=1 one wrong note in the 2nd chord, `timing`=1 one onset late and one early, `finger`=1 the fingering on a reading item's live take) as the review / the live layer draw it; wait: a
// wait-mode pass over bars `from`..`to` of a piece played right; take&review=1: the take review under the staff, its
// first fault named and its Why? sheet — `at=mid` puts the wrong key on the chord's middle note): the performance marks on the real
// shared staff (ScoreView: TakeStaff for a drill item, reading or technique, staff parts 3 and 4; a library piece) with the "Marks" legend, for
// screenshots (owner 2026-12-12). Not in the app's flow.
import { useEffect, useMemo, useState } from 'react';
import { DrillScore } from '../Drills';
import { ChartPrefsProvider } from '../ChartPrefs';
import { stepOfDrill } from '../../engine/drills/symbolsView';
import { analyzeFreeCompTake } from '../../engine/drills/freeCompAnalyze';
import { DEFAULT_DRILL_SETTINGS } from '../../engine/drills/types';
import type { Settings } from '../../storage/progress';
import { generate } from '../../engine/drills/generate';
import { familyById } from '../../engine/drills/plan';
import type { Drill } from '../../engine/drills/types';
import type { Piece } from '../../engine/piece/score';
import { ladderDrill, type Stage } from '../../engine/reading/ladder';
import { K_READ_LEVEL } from '../../engine/reading/phraseMarks';
import { libraryItem, loadLibraryPiece } from '../../content/classicalLibrary';
import { TakeStaff } from '../TakeStaff';
import { ScoreView } from '../ScoreView';
import { MarkLegend } from '../DrillTake';
import { catalog } from '../../engine/drills/generate';
import { analyzeTake, expTimeMs } from '../../engine/drills/analyze';
import { shownResult, spotLine, spotWhy, takeSpots } from '../../engine/drills/takeSpots';
import { TakeReview } from '../TakeReview';
import { DiagLine } from '../DiagLine';
import { harmonyItemOf, notesLine } from '../../engine/drills/notesShown';
import { liveGrade } from '../../engine/drills/liveGrade';
import type { PlayedNote, TakeMetrics, TouchMark } from '../../engine/drills/types';
import type { LiveTake } from '../../engine/drills/liveGrade';
import type { NoteMark } from '../../engine/noteMarks';
import { WaitJudge } from '../WaitMode';
import { BidiText } from '../BidiText';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const part = q.get('part') ?? 'reading';

/** A reading item at k-read step `step`: the ladder's passage (the generator fills in: no library loaded here). */
function readingItem(step: number, stage: Stage, key: number, salt: string): Drill {
  const lv = familyById('k-read')!.levels[step - 1];
  const level = K_READ_LEVEL[step];
  return ladderDrill({ level, stage, key, salt, own: new Set(), seen: new Set(), generate: (k, s) => generate({ ...lv.specs[0], key: k, tempo: lv.tempo?.[0] ?? 60, seed: [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100000 }) }).drill;
}

/** A drill's take played right (one wrong key in the 2nd chord with `wrong`; with `timing` the 4th onset 180 ms late and
 *  the 6th 180 ms early): the review's result and the live take. */
function takeItem(kind: string, key: number, wrong: boolean, mid = false, timing = false): { drill: Drill; result: TakeMetrics; live: LiveTake } {
  const spec = catalog().flatMap((f) => f.levels).flatMap((l) => l.specs).find((s) => s.kind === kind)!;
  // (`hands=RL`: the same item hands together)
  const drill = generate({ ...spec, key, ...(q.get('hands') ? { hands: q.get('hands') } : {}) } as Parameters<typeof generate>[0]);
  const bpm = 60;
  const beats = [...new Set(drill.notes.map((n) => n.beat))].sort((a, b) => a - b);
  const top = (b: number) => drill.notes.filter((n) => n.beat === b).reduce((a, n) => (n.pitch > a.pitch ? n : a));
  const midOf = (b: number) => drill.notes.filter((n) => n.beat === b && n.hand === 'R').sort((x, y) => x.pitch - y.pitch)[1] ?? top(b);
  const bad = wrong ? (mid ? midOf(beats[1]) : top(beats[1])) : null;
  const off = (b: number) => (!timing ? 0 : b === beats[3] ? 180 : b === beats[5] ? -180 : 0);
  const played: PlayedNote[] = drill.notes.map((n) => ({ pitch: n === bad ? n.pitch + 1 : n.pitch, on: expTimeMs(drill, n.beat, bpm) + off(n.beat), off: expTimeMs(drill, n.beat + n.dur, bpm) - 20, vel: 70 }));
  const m = analyzeTake(drill, bpm, played);
  const ts = takeSpots(drill, m, played, bpm);
  // as the key session's take review reads it (Drills.tsx withMistake): the first fault named, the voicing Why?
  const line = spotLine(drill, ts.spots, bpm);
  const why = line ? spotWhy(drill, ts.spots) : [];
  const shown = shownResult(m, ts);
  return { drill, result: line ? { ...shown, mistake: line, ...(why.length ? { mistakeWhy: why } : {}) } : shown, live: liveGrade(drill, m, bpm, expTimeMs(drill, beats[beats.length - 1] + 4, bpm)) };
}

/** A wait-mode pass over the bars played right: the marks the wait pass leaves. */
function waitMarks(p: Piece, from: number, to: number): Map<number, NoteMark> {
  const j = new WaitJudge(p, from, to, undefined);
  let t = 0;
  for (const g of j.groups) {
    for (const m of g.midis) j.note(m, true, (t += 50));
    for (const m of g.midis) j.note(m, false, (t += 5));
  }
  return new Map(j.marks);
}

/** Owner 2026-12-18 (mock-from-symbols / mock-voicing-marks): a step from chord symbols — #/dev/marks?part=symbols&kind=
 *  cp-free|cp-charleston&state=count|notes|after&ext=1&lang=en. The free take shows one of each class of chord mark. */
function SymbolsPart() {
  const kind = q.get('kind') ?? 'cp-free';
  const st = q.get('state') ?? 'count';
  // &lstep=<level id>&i=<spec index>: that step's item in C (SPEC-LH-FOUNDATIONS Q8 frames: exact / family / free)
  const [drill] = useState(() => {
    const lv = q.get('lstep') ? catalog().flatMap((f) => f.levels).find((l) => l.id === q.get('lstep')) : undefined;
    const sp = lv?.specs[Number(q.get('i') ?? 0)];
    return generate((sp ? { ...sp, key: 0 } : { family: 'k-comp', kind, key: 0, hands: 'L', option: 0 }) as Parameters<typeof generate>[0]);
  });
  const step = stepOfDrill(drill) ?? '';
  // line=1: the review after a take played with the left-hand notes shown (void, one line: counted for Harmony)
  const withLine = q.get('line') === '1';
  const result = useMemo((): TakeMetrics | null => {
    if (st !== 'after' && !withLine) return null;
    const bpm = 96;
    const tweak = (bar: number, ps: number[]): number[] => {
      if (bar === 1) return ps.map((p) => (p % 12 === 4 ? p - 1 : p)); // G7: E → E♭ (♭13, colour into C)
      if (bar === 2) return [...ps, 65]; // Cmaj7: F, an avoid note
      if (bar === 3) return [...ps, 68]; // A7: G♯, not in the chord
      if (bar === 4) return ps.slice(0, 1); // Dm7: one note, no 3rd and 7th
      if (bar === 5) return [...ps, 56]; // G7: A♭ beside the A (♭9 with 9: a clash)
      return ps;
    };
    const onsets = [...new Set(drill.notes.map((n) => n.beat))];
    const played: PlayedNote[] = onsets.flatMap((b) => {
      const ps = tweak(Math.floor((b + (b % 1 ? 0.5 : 0)) / 4), drill.notes.filter((n) => n.beat === b).map((n) => n.pitch));
      return ps.map((pitch) => ({ pitch, on: expTimeMs(drill, b, bpm), off: expTimeMs(drill, b + 0.5, bpm), vel: 70 }));
    });
    return kind === 'cp-free' ? analyzeFreeCompTake(drill, bpm, played) : analyzeTake(drill, bpm, played);
  }, [drill, st, kind, withLine]);
  const settings = { chartExtensions: q.get('ext') === '1', showNotesBy: { [step]: st === 'notes' } } as unknown as Settings;
  return (
    <ChartPrefsProvider settings={settings}>
      <div className="drill-run" style={{ display: 'grid', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 17 }}>{drill.title[lang]}</h2>
        <DrillScore drill={drill} ds={DEFAULT_DRILL_SETTINGS} result={st === 'after' ? result : null} beat={st === 'count' ? 0 : st === 'notes' ? 5.2 : -1} lang={lang} />
        {withLine && result && <TakeReview drill={drill} m={{ ...result, notesShown: true }} lang={lang} voided diagLine={<DiagLine line={notesLine(drill, harmonyItemOf(drill, DEFAULT_DRILL_SETTINGS.keyOrder))} lang={lang} bare={false} />} onAgain={() => undefined} onNext={() => undefined} />}
      </div>
    </ChartPrefsProvider>
  );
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
    if (part !== 'piece' && part !== 'wait') return;
    const it = libraryItem(q.get('piece') ?? 'burgmuller-100-02');
    if (it) void loadLibraryPiece(it, lang).then(setPiece);
  }, []);
  return (
    <main className="drills-screen" dir={he ? 'rtl' : 'ltr'} style={{ padding: 12, display: 'grid', gap: 10, maxWidth: 1180, margin: '0 auto', background: 'var(--bg)', color: 'var(--ink)', minHeight: '100vh', alignContent: 'start' }}>
      {part === 'reading' && (
        <div className="drill-run" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>{drill.title[lang]}</h2>
          <TakeStaff drill={drill} lang={lang} />
        </div>
      )}
      {(part === 'take' || part === 'live') && <TakePart />}
      {part === 'symbols' && <SymbolsPart />}
      {part === 'wait' && piece && (
        <div className="pc-practice" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>{piece.title}</h2>
          <ScoreView piece={piece} from={Number(q.get('from') ?? 3)} to={Number(q.get('to') ?? 3)} cursorBeat={null} activeBar={null} marks={waitMarks(piece, Number(q.get('from') ?? 3), Number(q.get('to') ?? 3))} lang={lang} />
          <MarkLegend lang={lang} />
        </div>
      )}
      {part === 'piece' && piece && (
        <div className="pc-practice" style={{ display: 'grid', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>{piece.title}</h2>
          <ScoreView piece={piece} from={Number(q.get('from') ?? 0)} to={Number(q.get('to') ?? 7)} cursorBeat={null} activeBar={Number(q.get('from') ?? 0)} lang={lang} />
        </div>
      )}
    </main>
  );
}

function TakePart() {
  const [t] = useState(() => {
    const t0 = takeItem(q.get('kind') ?? 'hl-3t', Number(q.get('key') ?? 6), q.get('wrong') === '1', q.get('at') === 'mid', q.get('timing') === '1');
    // `touch=short,roll,…`: those touch marks on the take's notes in turn (the 1st, 3rd, 5th note …) — their legend;
    // `extra=1`: one note played that is not in the score, a tone over the 3rd onset (its ✕ against the beams)
    const tm = (q.get('touch') ?? '').split(',').filter(Boolean) as TouchMark[];
    const beats = [...new Set(t0.drill.notes.map((n) => n.beat))].sort((a, b) => a - b);
    const ex = q.get('extra') === '1' && beats[2] !== undefined ? [{ pitch: Math.max(...t0.drill.notes.filter((n) => n.beat === beats[2]).map((n) => n.pitch)) + 2, on: 0, beat: beats[2] }] : [];
    return {
      ...t0,
      result: {
        ...t0.result,
        ...(tm.length ? { touch: { lines: [], marks: tm.map((mark, k) => ({ i: Math.min(k * 2, t0.drill.notes.length - 1), mark })) } } : {}),
        ...(ex.length ? { extras: [...(t0.result.extras ?? []), ...ex] } : {}),
      } as TakeMetrics,
    };
  });
  return (
    <div className="drill-run" style={{ display: 'grid', gap: 8 }}>
      <h2 style={{ margin: 0, fontSize: 17 }}><BidiText text={t.drill.title[lang]} /> · {part === 'live' ? (lang === 'he' ? 'בזמן הנגינה' : 'live') : lang === 'he' ? 'אחרי הנגינה' : 'review'}</h2>
      {part === 'live' ? <TakeStaff drill={t.drill} lang={lang} live={t.live} fingering={q.get('finger') === '1'} /> : <TakeStaff drill={t.drill} lang={lang} result={t.result} />}
      {part === 'take' && q.get('review') === '1' && <TakeReview drill={t.drill} m={t.result} lang={lang} onAgain={() => undefined} onNext={() => undefined} />}
    </div>
  );
}
