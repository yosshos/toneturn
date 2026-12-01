// The corpus graders: feed a take's samples through the app's own capture features and graders, offline, and compare
// with expected.json. Each grader names the app entry points it calls; where the app's logic lives inside a React
// component (and could not be imported), the replica is marked REPLICA with the source location.

import { captureFrames } from './capture';
import { noteMidi, parseChord, type ChordExpected, type CorpusExpected, type OnsetsExpected, type PianoExpected, type VoiceExpected } from './schema';
import { evaluateSung, type SungFrame } from '../../src/engine/sing';
import { chordSymbol, findChord, judgeStrum, strumSplitter, type StrumFrame } from '../../src/engine/chordFinder';
import { captureOptsFor, detectOnsets, onsetOptsFor, type GFrame } from '../../src/engine/drills/guitarAnalyze';
import { acousticOnsets } from '../../src/engine/drumAcoustic';
import { scoreInformedNotes } from '../../src/engine/drills/pianoMic';
import { analyzeTake } from '../../src/engine/drills/analyze';
import { analyzeMicTouch } from '../../src/engine/drills/micTouch';
import { generate } from '../../src/engine/drills/generate';
import { MT } from '../../src/i18n/measureText';
import type { Drill, DrillSpec, ExpNote, PlayedNote } from '../../src/engine/drills/types';

export type Verdict = 'PASS' | 'FAIL' | 'SKIP';
export interface GradeOutcome {
  verdict: Verdict;
  /** Headline numbers for the report. */
  numbers: Record<string, number | string | boolean | null>;
  /** One line per checked item ("note 2 C4: −18 ¢ accurate (want accurate)"), failures prefixed with "✗ ". */
  lines: string[];
  /** The app entry points used. */
  via: string[];
}

const r1 = (x: number) => Math.round(x * 10) / 10;

class Checks {
  lines: string[] = [];
  bad = 0;
  ok(cond: boolean, line: string) {
    this.lines.push(cond ? line : `✗ ${line}`);
    if (!cond) this.bad++;
  }
}

// ───────────────────────────── voice ─────────────────────────────

/** The sing-the-note game (game/controller.ts → BrowserPitchCapture.sing, hop 33 ms → evaluateSung), per labelled note window. */
function gradeVoice(x: Float32Array, sr: number, e: VoiceExpected): GradeOutcome {
  const frames = captureFrames(x, sr, { hopMs: 33 });
  const c = new Checks();
  const tol = e.tolCents ?? 15;
  const errs: number[] = [];
  e.notes.forEach((n, i) => {
    const midi = noteMidi(n.note);
    const win: SungFrame[] = frames.filter((f) => f.t * 1000 >= n.startMs && f.t * 1000 <= n.endMs);
    const r = evaluateSung(win, midi, { octaveSensitive: !!e.octaveSensitive });
    const want = n.status ?? (n.cents === undefined ? 'accurate' : undefined);
    const parts: string[] = [];
    let ok = true;
    if (want) {
      parts.push(`want ${want}`);
      ok &&= r.status === want;
    }
    if (n.cents !== undefined) {
      const err = r.cents === null ? null : r.cents - n.cents;
      if (err !== null) errs.push(Math.abs(err));
      parts.push(`want ${n.cents} ± ${tol} ¢`);
      ok &&= err !== null && Math.abs(err) <= tol;
    }
    c.ok(ok, `note ${i + 1} ${typeof n.note === 'string' ? n.note : midi}: ${r.cents === null ? '—' : `${r.cents > 0 ? '+' : ''}${r.cents} ¢`} ${r.status}, voiced ${r1(r.voicedSeconds)} s (${parts.join(', ')})`);
  });
  return {
    verdict: c.bad ? 'FAIL' : 'PASS',
    numbers: { notes: e.notes.length, wrongNotes: c.bad, meanAbsCentsErr: errs.length ? r1(errs.reduce((a, b) => a + b, 0) / errs.length) : null },
    lines: c.lines,
    via: ['engine/micFrame.micFrame (YIN)', 'engine/sing.evaluateSung'],
  };
}

// ───────────────────────────── guitar chords ─────────────────────────────

/** Strum questions and the chord finder (ui/strumListen.ts → chordFinder.strumSplitter → findChord / judgeStrum), hop 25 ms, chroma on. */
function gradeChord(x0: Float32Array, sr: number, e: ChordExpected): GradeOutcome {
  // 0.7 s of silence after the take, so a strum at the very end is still handed over (the live capture keeps listening).
  const x = new Float32Array(x0.length + Math.round(0.7 * sr));
  x.set(x0);
  const frames = captureFrames(x, sr, { hopMs: 25, chroma: true });
  const strums: StrumFrame[][] = [];
  const push = strumSplitter((fs) => strums.push(fs));
  for (const f of frames) push({ t: f.t * 1000, hz: f.hz, conf: f.confidence, rms: f.rms, chroma: f.chroma });
  const played = parseChord(e.chord)!;
  const target = parseChord(e.target ?? e.chord)!;
  const sameAsTarget = played.root === target.root && played.quality === target.quality && (target.bass === undefined || target.bass === (played.bass ?? played.root));
  const mode = e.mode ?? 'both';
  const allowUnsure = e.allowUnsure ?? true;
  const c = new Checks();
  if (e.strums !== undefined) c.ok(strums.length === e.strums, `strums found: ${strums.length} (want ${e.strums})`);
  if (!strums.length) c.ok(false, 'no strum detected (loudness never jumped ×3 over the quiet before it, above 0.02 RMS)');
  let right = 0;
  let unsure = 0;
  let wrong = 0;
  strums.forEach((fs, i) => {
    const at = Math.round((fs[0]?.t ?? 0) + 150); // the splitter hands over from 150 ms before the onset
    if (mode !== 'closed') {
      const o = findChord(fs);
      const heard = o.best ? o.best.symbol : `${o.status}${o.near.length ? ` (near ${o.near.map((n) => n.symbol).join(', ')})` : ''}`;
      let ok: boolean;
      if (e.expectUnsure) ok = o.status !== 'ok';
      else if (o.status === 'ok' && o.best) {
        const match = o.best.root === played.root && o.best.quality === played.quality && (played.bass === undefined || o.best.bass === played.bass);
        ok = match;
        if (match) right++;
        else wrong++;
      } else {
        ok = allowUnsure;
        unsure++;
      }
      c.ok(ok, `strum ${i + 1} @${at} ms open set: ${heard} (want ${e.expectUnsure ? 'unsure' : chordSymbol(played)}${!e.expectUnsure && allowUnsure ? ' or unsure' : ''})`);
    }
    if (mode !== 'open') {
      const v = judgeStrum(fs, target, target.bass !== undefined);
      const want = e.expectUnsure ? 'again' : sameAsTarget ? 'right' : 'wrong';
      const ok = v.verdict === want || (v.verdict === 'again' && allowUnsure && !e.expectUnsure);
      if (!e.expectUnsure && v.verdict !== 'again' && v.verdict !== want) wrong++;
      c.ok(ok, `strum ${i + 1} @${at} ms closed set (asked ${chordSymbol(target)}): ${v.verdict}${v.heard ? ` (${v.heard})` : ''} (want ${want}${!e.expectUnsure && allowUnsure ? ' or again' : ''})`);
    }
  });
  return {
    verdict: c.bad ? 'FAIL' : 'PASS',
    numbers: { strums: strums.length, openRight: right, unsure, wrong },
    lines: c.lines,
    via: ['engine/micFrame.micFrame (chroma, YIN)', 'engine/chordFinder.strumSplitter', 'engine/chordFinder.findChord', 'engine/chordFinder.judgeStrum'],
  };
}

// ───────────────────────────── onsets ─────────────────────────────

/** A drill shell for the per-instrument options (guitarAnalyze.onsetOptsFor / captureOptsFor read only the spec). */
const shell = (instrument: 'guitar' | 'bass'): Drill => ({ spec: { family: instrument === 'bass' ? 'b-corpus' : 'g-corpus', instrument } }) as unknown as Drill;

function detect(x: Float32Array, sr: number, det: OnsetsExpected['detector']): { ms: number[]; via: string[] } {
  if (det === 'acoustic-drums') {
    // DrillTake (acoustic kit): bands on, hop 25 → drumAcoustic.acousticOnsets.
    const fr = captureFrames(x, sr, { hopMs: 25, bands: true });
    return { ms: acousticOnsets(fr.map((f) => ({ t: f.t * 1000, bands: f.bands }))).map((o) => o.t), via: ['engine/micFrame.micFrame (bands)', 'engine/drumAcoustic.acousticOnsets'] };
  }
  if (det === 'pad') {
    // DrillTake (practice pad by mic): plain frames, hop 25 → detectOnsets({ refractoryMs: 35, ratio: 1.8 }).
    const fr = captureFrames(x, sr, { hopMs: 25 });
    const g: GFrame[] = fr.map((f) => ({ t: f.t * 1000, hz: f.hz, conf: f.confidence, rms: f.rms }));
    return { ms: detectOnsets(g, { refractoryMs: 35, ratio: 1.8 }).map((p) => p.on), via: ['engine/micFrame.micFrame', 'drills/guitarAnalyze.detectOnsets (pad options)'] };
  }
  // DrillTake (guitar / bass by mic): captureOptsFor(drill) (bass: 28 Hz floor, 4096 window, centroid), hop 25 → detectOnsets(onsetOptsFor(drill)).
  const d = shell(det);
  const co = captureOptsFor(d);
  const fr = captureFrames(x, sr, { hopMs: 25, ...(co ?? {}) });
  const g: GFrame[] = fr.map((f) => ({ t: f.t * 1000, hz: f.hz, conf: f.confidence, rms: f.rms, centroid: f.centroid }));
  return { ms: detectOnsets(g, onsetOptsFor(d)).map((p) => p.on), via: ['engine/micFrame.micFrame', 'drills/guitarAnalyze.captureOptsFor', 'drills/guitarAnalyze.detectOnsets', 'drills/guitarAnalyze.onsetOptsFor'] };
}

/** Labels to detections: each label takes the nearest unused detection within the tolerance. */
export function matchOnsets(labels: number[], found: number[], tol: number): { pairs: [number, number][]; missed: number[]; extra: number[] } {
  const used = new Set<number>();
  const pairs: [number, number][] = [];
  const missed: number[] = [];
  for (const l of [...labels].sort((a, b) => a - b)) {
    let best = -1;
    for (let j = 0; j < found.length; j++) if (!used.has(j) && Math.abs(found[j] - l) <= tol && (best < 0 || Math.abs(found[j] - l) < Math.abs(found[best] - l))) best = j;
    if (best < 0) missed.push(l);
    else {
      used.add(best);
      pairs.push([l, found[best]]);
    }
  }
  return { pairs, missed, extra: found.filter((_, j) => !used.has(j)) };
}

function gradeOnsets(x: Float32Array, sr: number, e: OnsetsExpected, labels: number[]): GradeOutcome {
  const { ms, via } = detect(x, sr, e.detector);
  const tol = e.toleranceMs ?? 30;
  const m = matchOnsets(labels, ms, tol);
  const errs = m.pairs.map(([l, f]) => f - l);
  const meanSigned = errs.length ? r1(errs.reduce((a, b) => a + b, 0) / errs.length) : null;
  const meanAbs = errs.length ? r1(errs.reduce((a, b) => a + Math.abs(b), 0) / errs.length) : null;
  const c = new Checks();
  c.ok(m.missed.length <= (e.maxMissed ?? 0), `missed labels: ${m.missed.length} (allowed ${e.maxMissed ?? 0})${m.missed.length ? ` at ${m.missed.map(Math.round).join(', ')} ms` : ''}`);
  c.ok(m.extra.length <= (e.maxExtra ?? 0), `extra detections: ${m.extra.length} (allowed ${e.maxExtra ?? 0})${m.extra.length ? ` at ${m.extra.map(Math.round).join(', ')} ms` : ''}`);
  if (e.maxMeanAbsMs !== undefined) c.ok(meanAbs !== null && meanAbs <= e.maxMeanAbsMs, `mean |error| ${meanAbs ?? '—'} ms (allowed ${e.maxMeanAbsMs})`);
  c.lines.push(`hits ${m.pairs.length}/${labels.length} within ±${tol} ms; error (detected − label) mean ${meanSigned ?? '—'} ms, mean |e| ${meanAbs ?? '—'} ms, max |e| ${errs.length ? Math.round(Math.max(...errs.map(Math.abs))) : '—'} ms`);
  return {
    verdict: c.bad ? 'FAIL' : 'PASS',
    numbers: { labels: labels.length, detected: ms.length, hits: m.pairs.length, missed: m.missed.length, extra: m.extra.length, meanErrMs: meanSigned, meanAbsErrMs: meanAbs },
    lines: c.lines,
    via,
  };
}

// ───────────────────────────── piano by microphone ─────────────────────────────

/**
 * REPLICA of the single-note piano-by-mic note tracker inside ui/DrillTake.tsx (the `else if (!useMidi && !drum)`
 * listenLoop callback): a confident (≥ 0.85) YIN pitch, rounded to a semitone, held > 60 ms and different from the last
 * note starts a note at the moment it first appeared. Kept identical by hand; extract it to a pure helper to share.
 */
export function pianoNoteTracker(frames: GFrame[]): PlayedNote[] {
  const notes: PlayedNote[] = [];
  let cand: number | null = null;
  let since = 0;
  let last: number | null = null;
  for (const f of frames) {
    if (!f.hz || (f.conf ?? 0) < 0.85) {
      last = null;
      cand = null;
      continue;
    }
    const m = Math.round(69 + 12 * Math.log2(f.hz / 440));
    if (m !== cand) {
      cand = m;
      since = f.t;
      continue;
    }
    if (f.t - since > 60 && m !== last) {
      last = m;
      notes.push({ pitch: m, on: since, off: null, vel: 64 });
    }
  }
  return notes;
}

/** A one-hand drill carrying the case's events (a real generated drill underneath, so analyzeTake sees a full goal). */
function pianoDrill(e: PianoExpected): Drill {
  const touch = e.touch?.goal;
  const spec = { family: 'control', kind: 'scale', key: 0, hands: 'R', octaves: 1, ...(touch === 'cresc' ? { dynamics: 'cresc' } : touch ? { articulation: touch } : {}) } as DrillSpec;
  const base = generate(spec);
  const notes: ExpNote[] = [];
  e.events.forEach((ev, i) => {
    for (const p of ev.pitches) notes.push({ pitch: noteMidi(p), beat: ev.beat, dur: 1, hand: 'R', ...(ev.pitches.length > 1 ? { chordId: i } : {}) });
  });
  const lastBeat = Math.max(...e.events.map((ev) => ev.beat));
  return { ...base, notes, beats: Math.ceil(lastBeat) + 1 };
}

function gradePiano(x: Float32Array, sr: number, e: PianoExpected): GradeOutcome {
  const drill = pianoDrill(e);
  const chords = drill.notes.some((n) => n.chordId !== undefined);
  // DrillTake: chords in the drill → chroma frames + scoreInformedNotes; single notes → the YIN note tracker. Hop 25 ms; t on the take's clock (beat 0 = 0).
  const fr = captureFrames(x, sr, { hopMs: 25, chroma: chords });
  const g: GFrame[] = fr.map((f) => ({ t: f.t * 1000 - e.beat0Ms, hz: f.hz, conf: f.confidence, rms: f.rms, chroma: f.chroma }));
  const played = chords ? scoreInformedNotes(drill, e.bpm, g) : pianoNoteTracker(g);
  const env = g.map((f) => ({ t: f.t, rms: f.rms }));
  const m = analyzeTake(drill, e.bpm, played, { latencyMs: 0, velMin: 20, velMax: 110 }, { mic: true, ...(!chords ? { frames: env } : {}) });
  const extra = m.extras?.length ?? 0;
  const c = new Checks();
  const via = ['engine/micFrame.micFrame', chords ? 'drills/pianoMic.scoreInformedNotes' : 'REPLICA of the DrillTake piano note tracker', 'drills/analyze.analyzeTake (mic)'];
  if (e.notes) {
    const lim = e.notes === 'all' ? { maxMissing: 0, maxExtra: 0 } : e.notes;
    if (lim.maxMissing !== undefined) c.ok(m.missing <= lim.maxMissing, `missing ${m.missing} (allowed ${lim.maxMissing})`);
    if (lim.minMissing !== undefined) c.ok(m.missing >= lim.minMissing, `missing ${m.missing} (want at least ${lim.minMissing})`);
    if (lim.maxExtra !== undefined) c.ok(extra + m.wrong <= lim.maxExtra, `wrong ${m.wrong} + extra ${extra} (allowed ${lim.maxExtra})`);
  }
  let touchSaid: string | null = null;
  if (e.touch) {
    via.push('drills/micTouch.analyzeMicTouch');
    const t = analyzeMicTouch(drill, m.perNote, env);
    const line = t?.lines[0]?.line;
    const noClaim = !!line && line.id === 'mic';
    touchSaid = t === null ? 'not applicable' : noClaim ? `no claim: ${line!.text.en}` : `measured: ${t.lines.map((l) => `${l.line.id} ${l.line.ok ? 'ok' : 'not ok'}`).join(', ')}`;
    // The no-claim line carries the reason's text object itself (micTouch.noClaim(MT.micFast) …).
    const REASON = { fast: MT.micFast, few: MT.micFew, quiet: MT.micQuiet };
    let ok = e.touch.expect === 'no-claim' ? noClaim : t !== null && !noClaim;
    if (ok && e.touch.expect === 'no-claim' && e.touch.reason) ok = line!.text === REASON[e.touch.reason];
    c.ok(ok, `touch (${e.touch.goal}): ${touchSaid} (want ${e.touch.expect}${e.touch.reason ? ` / ${e.touch.reason}` : ''})`);
  }
  c.lines.push(`notes read: ${played.length} (${played.map((p) => `${p.pitch}@${Math.round(p.on)}`).join(' ')})`);
  return {
    verdict: c.bad ? 'FAIL' : 'PASS',
    numbers: { expectedNotes: drill.notes.length, read: played.length, missing: m.missing, wrong: m.wrong, extra, touch: touchSaid },
    lines: c.lines,
    via,
  };
}

// ───────────────────────────── dispatch ─────────────────────────────

export function gradeCase(x: Float32Array, sr: number, e: CorpusExpected, labels: number[] | null): GradeOutcome {
  switch (e.kind) {
    case 'voice':
      return gradeVoice(x, sr, e);
    case 'guitar-chord':
      return gradeChord(x, sr, e);
    case 'onsets':
      return gradeOnsets(x, sr, e, labels ?? e.onsetsMs ?? []);
    case 'piano-mic':
      return gradePiano(x, sr, e);
  }
}
