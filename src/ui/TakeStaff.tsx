// A drill take's staff on the one staff renderer (owner rule: one shared engine per concern; staff parts 3 and 4). Every
// written drill item — a technique drill (scales, arpeggios, voicings, two-hand items), a sight-reading passage, a bass or
// guitar line on the staff, the rhythm-only line — is drawn by ScoreView like a piece: its written notes as a Piece
// (engine/notation/drillPiece; a bass written an octave up, the upright's tenor / treble clef), the take's marks, live marks
// and timing ticks by note index, the last take's ticks faded, the note played instead beside a wrong one, the extra notes'
// ✕, the touch marks, the preview's lit heads, the playhead read every frame from the take's beat (placed by the real
// onsets), the systems not being played faded, the count-in cue, a lead sheet's chords (the one sounding now, the role
// dots) and, after the take, the legend of the marks on it. The take itself (count-in, click, grading, hands-free between
// takes) is the drill run's, unchanged.

import { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Drill, ExpNote, NoteResult, TakeMetrics, TouchMark } from '../engine/drills/types';
import type { LiveTake } from '../engine/drills/liveGrade';
import type { NoteRole } from '../engine/drills/chartCells';
import { takeOtherHand } from '../engine/drills/bothHands';
import { alongOf } from '../engine/drills/otherHand';
import { drillPiece, drillQ, type DrillPiece } from '../engine/notation/drillPiece';
import { markOf, markWin, type NoteMark } from '../engine/noteMarks';
import { layoutPiece } from '../engine/piece/layout';
import { CompactScore, ScoreView, systemsFor } from './ScoreView';
import type { LookPlan } from './lookLayout';
import { landLegend, type LandLayer } from './LandingPatches';
import { headResults, landMarks, type LandMark } from '../engine/landing';
import { fingersShown } from './LookPage';
import { AlongLegend, isBassDrill, OrnamentLegend, PlayProgress, useLineWindow, type MarkKind } from './DrillTake';
import { ExprLabel } from './ExprTake';
import { VelGraph } from './VelGraph';
import { RbrChordRow } from './RbrChordRow';
import { useDemoSounding } from './demoStore';
import '../measure.css';

type Lang = 'he' | 'en';
const KINDS = ['ok', 'early', 'late', 'wrong', 'missed'] as const;

const keyOf = (n: Pick<ExpNote, 'hand' | 'beat' | 'pitch'>) => `${n.hand}:${n.beat}:${n.pitch}`;

/** Each written note's Piece.notes index by hand, beat and pitch: the graded notes, then the other hand's (drawn grey). */
function noteIndex(drill: Drill, dp: DrillPiece): Map<string, number> {
  const idx = new Map<string, number>();
  drill.notes.forEach((n, i) => {
    const k = keyOf(n);
    if (!idx.has(k)) idx.set(k, dp.noteOf[i]);
  });
  if (dp.greyHand) alongOf(drill).forEach((a, j) => idx.set(keyOf({ hand: dp.greyHand!, beat: a.beat, pitch: a.pitch }), dp.noteOf.length + j));
  return idx;
}

/** A take's results as the staff draws them, by Piece.notes index: each note's mark, its offset off the click (the
 *  timing tick) and the key played instead of a wrong note (in the drawing's pitch: `written` semitones up). */
export function takeMarks(drill: Drill, dp: DrillPiece, rs: readonly NoteResult[], win: number, written = 0): { marks: Map<number, NoteMark>; played: Map<number, number[]>; devs: Map<number, number | null> } {
  const idx = noteIndex(drill, dp);
  const marks = new Map<number, NoteMark>();
  const played = new Map<number, number[]>();
  const devs = new Map<number, number | null>();
  for (const r of rs) {
    const pi = idx.get(keyOf(r.exp));
    if (pi === undefined) continue;
    const mk = markOf(r, win);
    if (mk) marks.set(pi, mk);
    if (r.played) devs.set(pi, r.dev ?? null);
    const instead = r.played ? (r.played.pitch !== r.exp.pitch ? r.played.pitch : undefined) : r.err === 'replaced' ? r.got : undefined;
    if (instead !== undefined) played.set(pi, [instead + written]);
  }
  return { marks, played, devs };
}

/** What stands under the music: the rows that follow it, to where the last one ends, and the heights of what stands at the screen's foot. */
export const underMusic = (musicBottom: number, rowBottoms: readonly number[], foot: readonly number[]): number =>
  Math.max(0, ...rowBottoms.map((b) => b - musicBottom)) + foot.reduce((h, x) => h + x, 0);
/** The height left for the music over what stands under it on a phone's result: the pager, Clear marks, the legend, the strip (at the
 *  screen's foot). The rows count where they stand, their gaps too: summed by a list of names, Clear marks was left out and lay under
 *  the strip (the level test, 390 px, 2026-12-25). */
const roomOver = (view: HTMLElement): number => {
  const run = view.closest('.drill-run');
  const all = (sel: string) => [...(run?.querySelectorAll<HTMLElement>(sel) ?? [])];
  const rows = all('.tab-pager, .staff-legend, .ml-clear').filter((e) => e.offsetHeight > 0);
  const under = underMusic(view.getBoundingClientRect().bottom, rows.map((e) => e.getBoundingClientRect().bottom), all('.k-res, .drill-actions').map((e) => e.offsetHeight));
  return innerHeight - view.getBoundingClientRect().top - window.scrollY - under - 2 * FIT_SLACK;
};
/** A system's own margin inside the box (px). */
const FIT_SLACK = 8;

export function TakeStaff({ drill: drill0, result, live, beat = -1, upTo, cue = false, fingering = false, prior, roles, rhythmOnly = false, lang = 'en' }: { drill: Drill; result?: TakeMetrics | null; live?: LiveTake | null; /** The running take's beat (drill beats; −1 idle, negative in the count-in). */ beat?: number; /** Only the notes before this beat (the written bars of a free-choice drill). */ upTo?: number; /** The count-in is running: the first heads pulse. */ cue?: boolean; fingering?: boolean; /** The last take of this item: its timing ticks, faded, under the review's. */ prior?: TakeMetrics | null; /** Note-role dots per bar of the chord row (played notes, live). */ roles?: NoteRole[][] | null; /** Owner 2026-12-14: the rhythm-only view (channelPlan rhythmDrill) on one percussion line — no clef, no key signature, no fingering. */ rhythmOnly?: boolean; lang?: Lang }) {
  // (a host that builds its drill object anew on every render — the key session's run does — keeps the same drawing: the
  // drill is the same while its content is; otherwise each render drew the score again, and the drawing's own state
  // update re-rendered the host: "Maximum update depth exceeded", the take's staff gone — coordinator 2026-12-21 e2e)
  const sig = JSON.stringify(drill0);
  const drillSame = useMemo(() => drill0, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const drill = useMemo(() => (upTo === undefined ? drillSame : { ...drillSame, notes: drillSame.notes.filter((n) => n.beat < upTo - 1e-6) }), [drillSame, upTo]);
  // B1 (0.64): bass is written in the bass clef an octave above where it sounds; the upright's upper register in the tenor
  // clef, its thumb position in the treble clef (ABRSM Gr 8), also an octave up
  const bass = !rhythmOnly && isBassDrill(drill);
  const written = bass ? 12 : 0;
  const clef = bass ? (drill.spec.kind === 'tenor' ? 'tenor' : drill.spec.kind === 'treble' ? 'treble' : 'bass') : undefined;
  const dp = useMemo(() => drillPiece(drill, written), [drill, written]);
  const qk = drillQ(drill);
  const along = dp.greyHand && dp.piece.notes.length > dp.noteOf.length ? dp.greyHand : null;
  // the keyboard heard the other hand too (both hands graded, bothHands.ts): its notes carry their own marks
  const alongGraded = result?.both && along ? takeOtherHand(result.both.id) : null;
  const res = useMemo(() => {
    if (!result) return null;
    const rs = alongGraded ? [...result.perNote, ...alongGraded.m.perNote] : result.perNote;
    return takeMarks(drill, dp, rs, markWin(result), written);
  }, [result, alongGraded, drill, dp, written]);
  const lv = useMemo(() => (!result && live ? takeMarks(drill, dp, live.perNote, live.win, written) : null), [result, live, drill, dp, written]);
  const pr = useMemo(() => (result && prior ? { ...takeMarks(drill, dp, prior.perNote, markWin(prior), written), win: markWin(prior) } : null), [result, prior, drill, dp, written]);
  // MEASUREMENT-AUDIT: the take's touch marks, by note index
  const touch = useMemo(() => {
    const ms = result?.touch?.marks;
    if (!ms?.length) return undefined;
    return new Map<number, TouchMark>(ms.flatMap((x) => (dp.noteOf[x.i] !== undefined ? [[dp.noteOf[x.i], x.mark] as [number, TouchMark]] : [])));
  }, [result, dp]);
  // hands together: an extra note under middle C goes over the bass staff
  const twoHands = drill.notes.some((n) => n.hand === 'L') && drill.notes.some((n) => n.hand === 'R');
  // (a key played in a written note's place is drawn as that note's wrong head, never again as an extra one)
  const instead = useMemo(() => new Set((result?.errors?.list ?? []).flatMap((e) => (e.kind === 'replaced' && e.on !== undefined ? [`${e.got}:${e.on}`] : []))), [result]);
  const extras = useMemo(() => ((result ? result.extras : live?.extras) ?? []).filter((e) => !e.voice && !instead.has(`${e.pitch}:${e.on}`)).map((e) => ({ q: e.beat * qk, low: twoHands && e.pitch < 60 })), [result, live, qk, twoHands, instead]);
  // SPEC-PLAYBACK-VISUAL §2.2: a preview playing — the notes sounding now, lit in their hand's tone (the audio clock)
  const sounding = useDemoSounding(drill.itemId);
  const lit = useMemo(() => {
    if (!sounding?.length) return undefined;
    const now = new Set(sounding.map((n) => `${n.midi}@${n.beat.toFixed(4)}`));
    const out = new Set<number>();
    drill.notes.forEach((n, i) => now.has(`${n.pitch}@${n.beat.toFixed(4)}`) && out.add(dp.noteOf[i]));
    if (dp.greyHand) alongOf(drill).forEach((a, j) => now.has(`${a.pitch}@${a.beat.toFixed(4)}`) && out.add(dp.noteOf.length + j));
    return out.size ? out : undefined;
  }, [sounding, drill, dp]);
  // the fingering under the heads (before the take; the review's marks take its place after it: labelsOff)
  const labels = useMemo(() => {
    if (!fingering || rhythmOnly) return undefined;
    const m = new Map<number, string>();
    for (const [i, f] of fingersShown(drill)) m.set(dp.noteOf[i], String(f));
    return m.size ? m : undefined;
  }, [fingering, rhythmOnly, drill, dp]);
  // a rule-card take: the note-role dots of each bar's chord while it runs
  const dots = useMemo(() => (!result && roles?.length ? new Map(roles.map((r, bar) => [bar, r] as const).filter(([, r]) => r?.length)) : undefined), [result, roles]);
  // the playhead: the take's beat, read every frame (no React render per frame), in the piece's quarter beats
  const beatRef = useRef(beat);
  beatRef.current = result ? -1 : beat;
  const source = useMemo(() => () => (beatRef.current >= 0 ? beatRef.current * qk : null), [qk]);
  const playing = beat >= 0 && !result;
  // after the take the score opens at the first bar that went wrong (else the start)
  const firstBad = res ? Math.min(...[...res.marks].filter(([, m]) => m && m !== 'ok').map(([pi]) => dp.piece.notes[pi]?.bar ?? 0), Infinity) : Infinity;
  // the notes this take is about, marked before it and coloured after it (engine/landing.ts: a scale switch's first changed note)
  const land = useMemo<LandLayer | null>(() => {
    const ms = rhythmOnly ? [] : landMarks(drill);
    if (!ms.length) return null;
    const up = (m: LandMark): LandMark => ({ ...m, midis: m.midis.map((x) => x + written) });
    return { marks: ms.map(up), q: qk, ...(result ? { results: headResults(ms, result.perNote) } : {}) };
  }, [drill, dp, qk, result, rhythmOnly, written]);
  const landNow = useMemo<LandLayer | null>(() => (land && beat >= 0 && !result ? { ...land, now: beat } : land), [land, beat, result]);
  const kinds: MarkKind[] = res && !rhythmOnly ? [...KINDS.filter((k) => [...res.marks.values()].includes(k)), ...(extras.length ? (['extra'] as const) : [])] : [];
  const he = lang === 'he';
  // the systems of the whole item (ScoreView's own rule: two bars a system on a phone for one staff), the same in the take
  // and in the review; the review pages through them with the kit pager (two systems of one staff, one of a grand staff),
  // opened at the first bar that went wrong — every bar reachable, never a hidden scroll box
  const layout = useMemo(() => layoutPiece(dp.piece), [dp]);
  const twoStaves = !!along || layout.some((b) => b.hands.L.some((e) => e.midis.length));
  const compact = useContext(CompactScore);
  // (a wide screen: the systems ScoreView drew to fill the room, lookLayout takeLayout; a page is what it keeps in view)
  const [plan, setPlan] = useState<LookPlan | null>(null);
  const narrow = useMemo(() => systemsFor(layout, twoStaves, compact), [layout, twoStaves, compact]);
  const sys = plan ? { perLine: plan.k } : narrow;
  const nSys = Math.max(1, Math.ceil(layout.length / sys.perLine));
  // a phone, after a take (owner 2026-12-23: one bar of four, and an empty screen under it): as many whole systems as the page has
  // room for, all of them when they fit. Read once a result: the height of a system as drawn, and the room over the strip.
  const boxRef = useRef<HTMLDivElement>(null);
  const base = plan ? plan.shown : twoStaves ? 1 : 2;
  const [fit, setFit] = useState<{ of: TakeMetrics; n: number; h: number } | null>(null);
  const fitNow = result && !plan && fit?.of === result ? fit : null;
  /** A system's height as the take drew it, the whole passage on it. */
  const oneRef = useRef(0);
  const measure = (one: number) => {
    const view = boxRef.current?.querySelector<HTMLElement>('.score-view');
    if (!result || plan || fitNow || nSys <= base || !view || !(one > 0)) return;
    const n = Math.max(base, Math.min(nSys, Math.floor((roomOver(view) - FIT_SLACK) / one)));
    setFit({ of: result, n, h: Math.ceil(n * one) + FIT_SLACK });
  };
  useLayoutEffect(() => measure(oneRef.current)); // (once a result: fitNow)
  const drawn = () => {
    const h = boxRef.current?.querySelector('.score-view svg')?.getBoundingClientRect().height ?? 0;
    if (!result) oneRef.current = h / nSys;
    else if (!oneRef.current) measure(h / Math.min(nSys, base));
  };
  const size = fitNow?.n ?? base;
  const focusSys = Number.isFinite(firstBad) ? Math.floor(firstBad / sys.perLine) : 0;
  const win = useLineWindow(nSys, -1, 1, focusSys, size, { lang: he ? 'he' : 'en', bars: sys.perLine === 1 });
  const paged = !!result && nSys > size;
  const from = paged ? win.from * sys.perLine : 0;
  const to = paged ? Math.min(layout.length, (win.from + size) * sys.perLine) - 1 : undefined;
  return (
    <>
      {/* SPEC-VARIATIONS v2 §6.2: a combination take's one-line label over its staff */}
      {drill.goal.expr?.length || drill.goal.exprOff?.length ? <ExprLabel c={drill.goal.expr ?? []} off={drill.goal.exprOff ?? []} lang={he ? 'he' : 'en'} className="dt-combo" /> : null}
      <div
        ref={boxRef}
        className="take-staff"
        style={fitNow ? ({ '--res-h': `${fitNow.h}px` } as React.CSSProperties) : undefined}
        data-take-staff="1"
        data-mid={plan ? '1' : undefined}
        data-review={result ? 1 : undefined}
        data-take-page={paged ? `${from}-${to}` : undefined}
        data-now-beat={playing ? beat.toFixed(3) : undefined}
        data-last-onset={drill.notes.length ? Math.max(...drill.notes.map((n) => n.beat)) : 0}
        data-clef={clef ?? 'treble'}
        data-hands-together={twoHands ? 1 : undefined}
        data-song-chart={drill.chart?.length || undefined}
        data-rhythm-only={rhythmOnly ? 1 : undefined}
      >
        <PlayProgress itemId={drill.itemId} />
        <ScoreView
          piece={dp.piece}
          from={from}
          to={to}
          barsPerLine={sys.perLine}
          units={narrow.units}
          pageOf={layout.length}
          onPlan={setPlan}
          onStatus={(s) => s === 'drawn' && drawn()}
          cursorBeat={null}
          cursorSource={source}
          marks={res?.marks}
          played={res?.played}
          devs={res?.devs}
          live={lv?.marks}
          liveDevs={lv?.devs}
          win={result ? markWin(result) : (live?.win ?? 40)}
          prior={pr}
          touch={touch}
          extras={extras.length ? extras : undefined}
          lit={lit}
          chordDots={dots}
          fadeAhead={playing}
          cue={cue && !result}
          chordRow={!!dp.piece.chords?.length}
          labels={labels}
          land={landNow}
          labelsOff={!!result}
          rangeFrom={Number.isFinite(firstBad) ? firstBad : 0}
          focusKey={drill.itemId}
          scrollKey={result ? 'review' : 'take'}
          fitNext
          legendTitled={!!drill.goal.expr?.length}
          lang={he ? 'he' : 'en'}
          {...(clef ? { clef } : {})}
          {...(rhythmOnly ? { perc: 'compact' as const } : {})}
          {...(along ? { greyHand: along } : {})}
        />
        {paged ? win.pager : null}
        {drill.ornaments?.length ? <OrnamentLegend drill={drill} lang={lang} /> : null}
        {/* owner rule 2026-12-11: a loudness take's velocities on the notes (the band, the notes outside it, the one named) */}
        {result?.vel && result.src !== 'mic' ? <VelGraph vel={result.vel} lang={he ? 'he' : 'en'} /> : null}
      </div>
      {/* SPEC-REHARM v2: the chord read in each slot, kept or broken, with its own key (under the score, never cut) */}
      {result?.rbr && drill.goal.rbr ? <RbrChordRow m={result.rbr} goal={drill.goal.rbr} lang={he ? 'he' : 'en'} /> : null}
      {/* every set of marks has a legend: the other hand's heads, and after a take the marks it left on the staff */}
      <AlongLegend other={along} lang={lang} graded={!!alongGraded} marks={kinds} touch={touch ? [...new Set(touch.values())] : undefined} land={landNow ? landLegend(landNow, he ? 'he' : 'en') : undefined} />
    </>
  );
}
