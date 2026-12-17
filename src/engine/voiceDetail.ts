// SPEC-VOICE-2 §4.5.6: the detail rows of the voice course's timed takes (stage 6). One small row a take for the
// server (engine/takeDetail.ts), built here without React so V2-ROW-1 checks them:
//   · time — one row a take: every onset (t = null) with `on` against its grid place;
//   · song — a row per phrase (`<itemId>#p<i>`) and a summary row;
//   · scat — a row per chorus, with the chord-tone check counts of its mode.
// Also the per-note level and held share (`db`, `h`) of a Voice-trainer take. Pure.

import { sungDetailOf, type SungCtx, type SungNoteDetail, type TakeDetail } from './takeDetail';
import type { SungFrame } from './sing';
import type { VocalItem } from './vocal';
import type { TimeFeel } from './voiceTime';
import type { SongGrade, SongPlan } from './voiceSongs';
import type { ImprovReport } from './perform';
import { timeWindow } from './voiceGrade';
import { VERDICT_PROFILES } from './drills/analyze';

const dbOf = (rms: number) => 20 * Math.log10(Math.max(1e-5, rms));
const voiced = (f: SungFrame) => !f.blanked && !!f.hz && f.confidence >= 0.75;
const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[s.length >> 1];
};

/**
 * Per note: its level against the take's median (dB, voiced frames; blanked frames are unknown, never counted) and the
 * share of its span that was voiced. `spans` = each note's [from, to) on the frames' clock (its written window, or from
 * its start to the next note's); null = not heard.
 */
export function noteDbHold(frames: readonly SungFrame[], spans: readonly ([number, number] | null)[]): { db: number | null; h: number | null }[] {
  const all = median(frames.filter(voiced).map((f) => dbOf(f.rms)));
  return spans.map((sp) => {
    if (!sp || all === null || !(sp[1] > sp[0])) return { db: null, h: null };
    const inSpan = frames.filter((f) => f.t >= sp[0] && f.t < sp[1] && !f.blanked);
    const v = inSpan.filter(voiced);
    const m = median(v.map((f) => dbOf(f.rms)));
    return { db: m === null ? null : Math.round((m - all) * 10) / 10, h: inSpan.length ? v.length / inSpan.length : 0 };
  });
}

type Common = Omit<SungCtx, 'id' | 'form' | 'notes' | 'rule' | 'verdict' | 'acc'> & { verdict: string; acc: number | null };

/** §4.5.6 `time`: every onset (t = null) with `on` (ms, + late) against the nearest grid place within the window
 *  (null = no grid place near it: an extra onset). One row a take. */
export function timeDetailRows(item: VocalItem, onsets: readonly number[], feel: TimeFeel | null, c: Common, hidden?: readonly boolean[]): TakeDetail[] {
  const ts = item.time;
  const beat = ts ? 60 / ts.bpm : 0.5;
  const grid = (ts?.hits ?? []).map((b) => b * beat);
  // each item's own grading window (the new levels: ST's; the older items: theirs)
  const win = timeWindow(item);
  const notes: SungNoteDetail[] = onsets.map((t, k) => {
    let best: number | null = null;
    for (const g of grid) if (Math.abs(t - g) <= win && (best === null || Math.abs(t - g) < Math.abs(t - best))) best = g;
    // an attack under a click's blank (or, review round 3, just before a blanked click): counted, its timing unknown.
    // `v` stays 'ok' (it matched a hit); `on: null` on an 'ok' note means "not timed" (an extra note has no hit at all).
    return { t: null, c: null, o: 0, on: best === null || hidden?.[k] ? null : Math.round((t - best) * 1000), v: best === null ? 'extra' : 'ok' };
  });
  const more: Record<string, unknown> = { hits: grid.length, ...(feel ? { matched: feel.n, timed: feel.timed, mean: feel.meanMs, sd: feel.sdMs } : {}) };
  return [sungDetailOf({ ...c, id: item.id, rule: 'voice', form: 'time', tempo: ts?.bpm ?? null, notes, more: { ...more, ...(c.more ?? {}) } })];
}

/** §4.5.6 `song`: a row per phrase (`<itemId>#p<i>`: its notes, with the share sung in tune as `h`) and a summary row. */
export function songDetailRows(item: VocalItem, song: SongGrade, plan: SongPlan, from: number, to: number, c: Common): TakeDetail[] {
  const sel = plan.notes.map((n, k) => ({ n, k })).filter(({ n }) => n.bar >= from && n.bar <= to);
  const rows: TakeDetail[] = [];
  for (const ph of song.phrases) {
    const notes: SungNoteDetail[] = sel
      .map(({ n }, j) => ({ n, j }))
      .filter(({ n }) => n.phrase === ph.i)
      .map(({ n, j }) => {
        const share = song.notePitch[j];
        return { t: n.midi, c: null, o: 0, on: null, v: share === null || share === undefined ? 'missed' : share >= 0.5 ? 'ok' : 'off', h: share ?? null };
      });
    rows.push(
      sungDetailOf({
        ...c,
        id: `${item.id}#p${ph.i}`,
        rule: 'voice',
        form: 'song',
        verdict: ph.score >= (item.song?.need ?? VERDICT_PROFILES.sungPhrase.clean) ? 'clean' : 'not',
        acc: ph.score,
        tempo: plan.bpm,
        notes,
        m: null,
        more: { ph: ph.i, pitch: r3(ph.pitch), time: ph.time === null ? null : r3(ph.time), breath: r3(ph.breath), sung: ph.sung, written: ph.notes },
      }),
    );
  }
  rows.push(sungDetailOf({ ...c, id: item.id, rule: 'voice', form: 'song', tempo: plan.bpm, notes: [], more: { phrases: song.phrases.length, mean: r3(song.mean), weakest: song.weakest, ...(song.feel ? { feelMs: song.feel.meanMs, feelSd: song.feel.sdMs } : {}), ...(song.chorusDb !== null ? { chorusDb: song.chorusDb } : {}), ...(c.more ?? {}) } }));
  return rows;
}

/** One chorus of a scat take: the guide-tone slots (ok / off / not sung) or the chord-tone report of its notes. */
export interface ScatChorus {
  slots?: ('ok' | 'off' | null)[];
  report?: ImprovReport | null;
}

/** §4.5.6 `scat`: a row per chorus with the chord-tone check counts of the item's mode. */
export function scatDetailRows(item: VocalItem, choruses: readonly ScatChorus[], c: Common): TakeDetail[] {
  const mode = item.scat?.mode ?? 'landing';
  return choruses.map((ch, k) => {
    const counts: Record<string, unknown> = ch.slots
      ? { ok: ch.slots.filter((x) => x === 'ok').length, off: ch.slots.filter((x) => x === 'off').length, none: ch.slots.filter((x) => x === null).length }
      : ch.report
        ? { noteCount: ch.report.notes, strong: r3(ch.report.strongChordTones), ends: ch.report.endsOnChordTone, approach: r3(ch.report.chromaticApproaches) }
        : { noteCount: 0 };
    return sungDetailOf({ ...c, id: choruses.length > 1 ? `${item.id}#c${k}` : item.id, rule: 'voice', form: 'scat', tempo: item.scat?.bpm ?? null, notes: [], more: { mode, chorus: k, ...counts, ...(c.more ?? {}) } });
  });
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;
