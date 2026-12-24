// Voice-leading drills: one take → the voicing the player chose at each chord → grade (voiceLead.ts) + timing. Pure.
//
// MIDI keys give note-on AND note-off, so a common tone HELD from the chord before still sounds in the next voicing
// (it is never re-struck). The voicing at a chord = the keys struck for it + the keys still down from before past the
// middle of the chord. Timed take: a voicing per bar / half bar on the click (struck within a window of its beat).
// Rubato take (opts.rubato): each voicing when ready — the struck notes are grouped by onset (150 ms) in order; no timing.

import { spreadRoom, type LevelLimits } from '../verdict/levelLimits';
import { tempoMark } from './isoLatin';
import type { Drill, NoteResult, PlayedNote, TakeMetrics, Verdict } from './types';
import { expTimeMs, npsOf, tempoBand, thresholds, barWhere, noteName } from './analyze';
import { notesClean, verdictOf } from '../verdict/bar';
import { errorNotes, FAR_SDS, lateNotes, onsetSpread, takeErrors, withErr } from '../verdict/take';
import { errorsSay, spreadSay } from '../verdict/say';
import { keyFault } from '../verdict/keyNotes';
import { gradeVoicings, stepLine, type VLGoal, type VLStep } from './voiceLead';

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
/** What a voice-leading take reports (TakeMetrics.vl): per chord, the voicing played and its grade. */
export interface VLReport {
  steps: VLStep[];
  /** The voicing heard at each chord (all keys down, low → high). */
  voicings: number[][];
  /** Played total motion and the smallest possible (summed per change, from what was really played). */
  total: number;
  best: number;
  rubato: boolean;
}

interface Cluster {
  /** First / last onset (ms). */
  t0: number;
  t1: number;
  notes: PlayedNote[];
}

/** The release time of a played note: its note-off, else the next strike of the same key, else still down. */
function releaseOf(p: PlayedNote, all: PlayedNote[]): number {
  if (p.off !== null) return p.off;
  const again = all.filter((q) => q !== p && q.pitch === p.pitch && q.on > p.on).map((q) => q.on);
  return again.length ? Math.min(...again) : Infinity;
}

/** The voicing at each chord of a take (and the onset clusters behind them; extra notes outside every chord). */
export function voicingsOfTake(drill: Drill, bpm: number, played: PlayedNote[], rubato = false): { voicings: number[][]; clusters: (Cluster | null)[]; extra: PlayedNote[] } {
  const g = drill.goal.vl!;
  const n = g.chords.length;
  const beatMs = 60000 / bpm;
  const ps = played.slice().sort((a, b) => a.on - b.on);
  const clusters: (Cluster | null)[] = Array.from({ length: n }, () => null);
  const extra: PlayedNote[] = [];
  if (rubato) {
    const groups: Cluster[] = [];
    for (const p of ps) {
      const last = groups[groups.length - 1];
      if (last && p.on - last.t0 <= 150) {
        last.notes.push(p);
        last.t1 = p.on;
      } else groups.push({ t0: p.on, t1: p.on, notes: [p] });
    }
    groups.forEach((gr, i) => {
      if (i < n) clusters[i] = gr;
      else extra.push(...gr.notes);
    });
  } else {
    const T = g.at.map((b) => expTimeMs(drill, b, bpm));
    for (const p of ps) {
      let k = -1;
      let bd = Infinity;
      T.forEach((t, i) => {
        const gapPrev = i > 0 ? t - T[i - 1] : Infinity;
        const gapNext = i < n - 1 ? T[i + 1] - t : Infinity;
        const w = Math.min(beatMs, gapPrev / 2, gapNext / 2);
        const d = Math.abs(p.on - t);
        if (d <= w && d < bd) {
          bd = d;
          k = i;
        }
      });
      if (k < 0) {
        extra.push(p);
        continue;
      }
      const c = clusters[k];
      if (c) {
        c.notes.push(p);
        c.t0 = Math.min(c.t0, p.on);
        c.t1 = Math.max(c.t1, p.on);
      } else clusters[k] = { t0: p.on, t1: p.on, notes: [p] };
    }
  }
  const tOf = (k: number): number => clusters[k]?.t0 ?? (rubato ? NaN : expTimeMs(drill, g.at[k], bpm));
  const voicings = clusters.map((c, k) => {
    const t = tOf(k);
    if (!Number.isFinite(t)) return [];
    // The middle of this chord: halfway to the next chord's onset (the last chord: half a bar / 600 ms on).
    let next = NaN;
    for (let j = k + 1; j < n && !Number.isFinite(next); j++) next = tOf(j);
    const mid = Number.isFinite(next) ? (t + next) / 2 : t + Math.max(600, (rubato ? 1200 : beatMs * 2) / 2);
    const struck = c ? c.notes : [];
    // Guitar: every chord is strummed again (the take's note-offs are not kept), so only the struck notes count.
    const held = g.strings ? [] : ps.filter((p) => !struck.includes(p) && p.on < t - 30 && releaseOf(p, ps) > mid);
    return [...new Set([...struck, ...held].map((p) => p.pitch))].sort((a, b) => a - b);
  });
  return { voicings, clusters, extra };
}

interface Factor {
  sev: number;
  en: string;
  he: string;
  /** Owner rule 2026-12-11: what it should have been (missWhy). */
  aim?: { en: string; he: string };
}

/**
 * One voice-leading take. `rubato`: untimed (each voicing when ready) — only the voicings are judged. The chord you
 * chose is right when it fits the type; the change is right when it moves at most `tol` semitones more than the
 * smallest move from your previous voicing.
 */
export function analyzeVoiceLeadTake(drill: Drill, bpm: number, played: PlayedNote[], opts: { rubato?: boolean; room?: LevelLimits } = {}): TakeMetrics {
  const g = drill.goal.vl as VLGoal;
  const rubato = !!opts.rubato;
  const { voicings, clusters, extra } = voicingsOfTake(drill, bpm, played, rubato);
  const steps = gradeVoicings(voicings, g);
  const wrongNotes = steps.reduce((a, s) => a + (s.cls.kind === 'wrong' ? voicings[s.i].filter((p) => s.cls.wrongPcs.includes(mod12(p))).length : 0), 0) + extra.length;
  const missingChords = steps.filter((s) => s.cls.kind === 'empty').length;

  // Timing (timed takes): a chord's onset = its first struck note.
  const T = g.at.map((b) => expTimeMs(drill, b, bpm));
  const devs: (number | null)[] = clusters.map((c, k) => (c && !rubato ? c.t0 - T[k] : null));
  // SPEC-TAKE-VERDICT §1: the voicings are counted note by note, as every written take: a wrong key 1, a tone left out 1. (The
  // voicing is the player's choice: a written note is right when the chord played there holds its tone.) What the item asks of
  // the shape and the motion are measures of their own, below
  const chordAtBeat = new Map<number, number>();
  g.at.forEach((b, k) => chordAtBeat.set(Math.round(b * 1e4), k));
  const chordOfNote = drill.notes.map((e) => chordAtBeat.get(Math.round(e.beat * 1e4)) ?? -1);
  const badNotes = new Set<number>();
  const wrongKeys: { beat: number; pitch: number; on: number }[] = extra.map((p) => ({ pitch: p.pitch, on: p.on, beat: rubato ? (g.at[g.at.length - 1] ?? 0) + 1 : (p.on * bpm) / 60000 }));
  steps.forEach((s, k) => {
    const mine = drill.notes.map((_, i) => i).filter((i) => chordOfNote[i] === k).sort((a, b) => drill.notes[a].pitch - drill.notes[b].pitch);
    const v = voicings[k];
    const key = (pitch: number | undefined) => pitch !== undefined && wrongKeys.push({ pitch, beat: g.at[k], on: clusters[k]?.t0 ?? 0 });
    const without = (pcs: (p: number) => boolean) => mine.filter((i) => pcs(mod12(drill.notes[i].pitch)));
    if (s.cls.kind === 'empty') mine.forEach((i) => badNotes.add(i));
    else if (s.cls.kind === 'wrong') {
      const bad = v.filter((p) => s.cls.wrongPcs.includes(mod12(p)));
      bad.forEach(key);
      without((pc) => !v.some((p) => mod12(p) === pc)).slice(0, Math.max(bad.length, mine.length - (v.length - bad.length))).forEach((i) => badNotes.add(i));
    } else if (s.cls.kind === 'missing') {
      const gone = without((pc) => s.cls.missingPcs.includes(pc));
      (gone.length ? gone : mine.slice(0, s.cls.missingPcs.length)).forEach((i) => badNotes.add(i));
    } else if (s.cls.kind === 'bass') (badNotes.add(mine[0] ?? -1), key(v[0]));
    else if (s.cls.kind === 'melody') (badNotes.add(mine[mine.length - 1] ?? -1), key(v[v.length - 1]));
  });
  const nps = npsOf(drill, bpm);
  const every = thresholds(tempoBand(nps));
  const th = opts.room ? { ...every, sd: Math.max(every.sd, spreadRoom(opts.room, 1000 / Math.max(0.1, nps), 60000 / bpm)), hands: Math.max(every.hands, opts.room.hands) } : every;
  const pn: NoteResult[] = drill.notes.map((e, i) => {
    const k = chordOfNote[i];
    const same = (k >= 0 ? voicings[k] : []).filter((p) => mod12(p) === mod12(e.pitch)).sort((a, b) => Math.abs(a - e.pitch) - Math.abs(b - e.pitch))[0];
    const src = same !== undefined && !badNotes.has(i) ? played.find((p) => p.pitch === same && (clusters[k]?.notes.includes(p) ?? false)) ?? played.find((p) => p.pitch === same) ?? null : null;
    return { exp: e, played: src, dev: k >= 0 ? devs[k] : null, ok: k >= 0 && !badNotes.has(i) };
  });
  const beatMs = 60000 / bpm;
  // (a chord is one onset, whichever hands hold it)
  const oneLine = pn.map((r) => ({ ...r, exp: { ...r.exp, hand: 'R' as const } }));
  const late = rubato ? new Map<number, number>() : lateNotes(oneLine, FAR_SDS * th.sd, { sdLim: th.sd, beatMs });
  const errors = takeErrors(pn, wrongKeys, { late });
  const accuracy = errors.share;
  const inError = errorNotes(errors);
  const lateChord = new Set([...late.keys()].map((i) => chordOfNote[i]));
  // (a chord at the wrong moment is counted in the errors: the time measures read the others)
  const dv = devs.filter((d, k): d is number => d !== null && !lateChord.has(k));
  const timingMean = dv.length ? mean(dv) : null;
  const timingSD = rubato ? null : onsetSpread(oneLine, (i) => inError.has(i)).sd;
  const spreads = clusters.filter((c, k): c is Cluster => !!c && !lateChord.has(k) && c.notes.length > 1).map((c) => c.t1 - c.t0);
  const chordSpread = !rubato && spreads.length ? Math.max(...spreads) : null;
  let hesitations = 0;
  if (!rubato) {
    const on = clusters.map((c, k) => (c && !lateChord.has(k) ? { t: c.t0, w: T[k] } : null)).filter((x): x is { t: number; w: number } => !!x);
    const rs = on.slice(1).map((x, k) => (x.t - on[k].t) / Math.max(1, x.w - on[k].w));
    if (rs.length >= 2) {
      const med = rs.slice().sort((a, b) => a - b)[Math.floor(rs.length / 2)];
      hesitations = rs.filter((r) => med > 0 && r / med > 1.5).length;
    }
  }

  const F: Factor[] = [];
  // the notes, in words (never a measure beside the count): the chord's own line when one chord holds them
  const NOTE_KINDS = ['empty', 'wrong', 'missing', 'bass', 'melody'];
  const said = errorsSay(errors, { name: (p) => noteName(drill, p), where: (b) => barWhere(drill, b) });
  if (said) errors.say = said;
  const badChord = steps.find((s) => NOTE_KINDS.includes(s.cls.kind));
  const noteF: Factor | null = said ? { sev: 1 + (errors.n / Math.max(1, errors.of)) * 20, ...((badChord && stepLine(badChord, g)) ?? said.line), aim: said.aim } : null;
  // the shape the item asks for (its type, its strings, no doubling)
  const shape = steps.filter((s) => !s.cls.ok && !NOTE_KINDS.includes(s.cls.kind));
  if (shape.length) F.push({ sev: 1 + (shape.length / Math.max(1, g.chords.length)) * 20, ...stepLine(shape[0], g)!, aim: { en: 'the written voicing', he: 'הקול הכתוב' } });
  // The worst change (motion, a dropped common tone, 7 → 3), then a start off the written voicing.
  const lead = steps.filter((s) => s.cls.ok && s.verdict !== 'clean').sort((a, b) => (a.verdict === 'not' ? 0 : 1) - (b.verdict === 'not' ? 0 : 1) || (b.excess ?? 0) - (a.excess ?? 0))[0];
  if (lead) {
    const line = stepLine(lead, g);
    if (line) F.push({ sev: lead.verdict === 'not' ? 2.2 : 1.3, ...line, aim: { en: 'the nearest voicing', he: 'הקול הקרוב' } });
  }
  if (timingSD !== null)
    F.push({ sev: timingSD / th.sd, ...spreadSay(timingSD), aim: { en: `under ${Math.round(th.sd)} ms`, he: `מתחת ל־${Math.round(th.sd)} ms` } });
  // Two hands and held tones: a chord's struck notes together within 40 ms.
  // Shared-hands voicings (Siskind): two hands, five to seven notes, the bass may come first ("not simultaneous" [PSJP-B]).
  const spreadLim = Math.max(g.type === 'shared' ? 60 : 40, opts.room?.chord ?? 0);
  if (chordSpread !== null) F.push({ sev: chordSpread / spreadLim, en: `Chord notes not together (${Math.round(chordSpread)} ms)`, he: `צלילי האקורד לא יחד (${Math.round(chordSpread)} ms)`, aim: { en: `under ${spreadLim} ms`, he: `מתחת ל־${spreadLim} ms` } });
  if (hesitations > 0) F.push({ sev: hesitations === 1 ? 1.4 : 2, en: `${hesitations} hesitation${hesitations === 1 ? '' : 's'}`, he: `${hesitations} היסוסים`, aim: { en: 'no stops', he: 'בלי עצירות' } });

  const worstF = F.reduce<Factor | null>((a, b) => (!a || b.sev > a.sev ? b : a), null);
  const saidF = noteF && !notesClean(accuracy) && !(worstF && worstF.sev > noteF.sev) ? noteF : worstF;
  // the colours the symbols name (docs/SPEC-FOCUS-NOTES.md)
  const key = keyFault(withErr(pn, errors), { name: (p) => noteName(drill, p), where: (b) => barWhere(drill, b) });
  const verdict: Verdict = verdictOf({ right: accuracy, errors, worst: worstF?.sev ?? 0, faults: hesitations + key.faults });
  const keyLed = verdict === 'almost' && !!key.faults && !(worstF && worstF.sev > 1);
  const why =
    verdict === 'clean'
      ? rubato
        ? { en: 'Smooth voice leading', he: 'הובלת קולות חלקה' }
        : { en: `Clean at ♩ = ${Math.round(bpm)}`, he: `נקי ב־${tempoMark(bpm, 'he', ' = ')}` }
      : keyLed
        ? key.line!
      : saidF && saidF.sev > 0
        ? { en: saidF.en, he: saidF.he }
        : { en: 'Almost — one more', he: 'כמעט — עוד אחד' };
  // owner rule 2026-12-11: the target of the measured line (engine/diagnose/missWhy.ts)
  const whyAim = keyLed ? { en: 'as written', he: 'כמו שכתוב' } : verdict !== 'clean' && saidF && saidF.sev > 0 ? saidF.aim : undefined;

  // Per written note: right when its tone was played, in a chord of the right shape that moved as asked
  const perNote: NoteResult[] = withErr(pn, errors).map((r, i) => {
    const k = chordOfNote[i];
    return { ...r, ok: r.ok && !(k >= 0 && (shape.includes(steps[k]) || steps[k].verdict === 'not')) };
  });
  const motions = steps.filter((s) => s.motion !== null);
  const report: VLReport = { steps, voicings, total: motions.reduce((a, s) => a + s.motion!, 0), best: motions.reduce((a, s) => a + s.best!, 0), rubato };
  const vels = played.map((p) => p.vel);
  return {
    bpm,
    nps,
    accuracy,
    errors,
    wrong: wrongNotes,
    missing: missingChords,
    timingMean,
    timingSD,
    cvR: null,
    cvL: null,
    handsMean: null,
    handsAbs: null,
    chordSpread,
    velSD: null,
    velMean: vels.length ? mean(vels) : null,
    bandHit: null,
    slope: null,
    r2: null,
    accentGap: null,
    kot: null,
    kdr: null,
    hesitations,
    glitches: [],
    chordToneOnBeats: null,
    voiceLeading: motions.length ? report.total / motions.length / Math.max(1, steps[0]?.cls.voices.length ?? 1) : null,
    perNote,
    verdict,
    why,
    ...(whyAim ? { whyAim } : {}),
    ...(key.of ? { key: { ...key, ...(keyLed ? { led: true as const } : {}) } } : {}),
    vl: report,
  };
}
