// SPEC-SCALE-SWITCHING §5.2–§5.5 (P1): the switch measure of one take. Pure.
// - Switch accuracy (§5.2): a switch is right when its tell note and the note after it are right (on the scale rungs the
//   bar note too; on the chord rungs the bar note belongs to the change measure). acc = right / switches with a tell;
//   0 / 0 = 1.
// - The named errors (§5.2): at the bar note `repeat`, `restart`, `turn`, `no-ct`; at the tell `late`, `stayed`; at the
//   previous segment's last A-only note `early`; anything else `other`. Wrong pitches are read from the take's extras
//   (timed, within ½ slot of the written beat) or from the played onsets the order alignment skipped (free time).
// - The change measure (§5.2, chord rungs only, `to.chordTones`): every chord change, its bar note.
// - Hesitation (§5.3): the 2nd-largest switch delay ÷ the hand's median IOI over right switches and changes, with an
//   onset-jitter floor (30 ms MIDI, 60 ms mic); fewer than 2 values: the single one, else 0. Hands together: the larger.
// - The factors and the verdict rule (§5.4) are applied by the graders (analyze.ts timed, rubato.ts free time).

import type { Drill, DrillSwitch, Hand, SwitchMetrics, SwitchWhy } from './types';
import { majorSpell } from './switchLines';

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
const EPS = 1e-4;
type T2 = { en: string; he: string };

/** §5.3 ⚙ the onset-jitter floor of a switch delay (ms), per input; calibrated on the two calibration accounts. */
export const SWITCH_DELAY_FLOOR_MS = { midi: 30, mic: 60 } as const;
/** §5.3 ⚙ the hesitation bands: above HES_ALMOST `switch-wait` sev 1.4 (at best "almost"), above HES_NOT sev 2. */
export const HES_ALMOST = 0.15;
export const HES_NOT = 0.3;
/** §5.4: `acc` / `chg` below this fail the take ("almost" needs both at or above it). */
export const SWITCH_ALMOST = 0.75;
/** §5.5 ⚙ free time: a bar note that came this many times the median gap after the note before it is a pause (shown only). */
export const FREE_PAUSE = 2;

/** How a grader reads the take at a written note (drill.notes index). */
export interface SwitchReader {
  /** The note was played right (matched, the right pitch). */
  ok(i: number): boolean;
  /** The pitch played at the note: the matched one, else the wrong note there; null = nothing played there. */
  at(i: number): number | null;
  /** The played IOI into the note ÷ the written one, relative to the hand's median (timed: analyze.ts `ioiRatio`). */
  rel?(i: number): number | undefined;
  /** The hand's median played IOI (ms), for the delay floor. */
  medMs?(h: Hand): number | undefined;
}

/** A form whose written line turns at every change (SW2, CH4 op 1): the `turn` line names the turn (§5.2). */
export const fixedDirection = (d: Pick<Drill, 'spec'>): boolean => d.spec.kind === 'sw-updown' || (d.spec.kind === 'ch-river' && (d.spec.option ?? 0) === 1);
/** The chord rungs: a change measure is kept (`chg`). */
export const hasChanges = (d: Pick<Drill, 'switches'>): boolean => !!d.switches?.some((s) => !!s.to.chordTones?.length);

/** Each hand's single-note line, as note indices in beat order. */
function linesOf(d: Drill): Record<Hand, number[]> {
  const out: Record<Hand, number[]> = { R: [], L: [] };
  d.notes.forEach((n, i) => {
    if (n.hand === 'R' || n.hand === 'L') out[n.hand].push(i);
  });
  for (const h of ['R', 'L'] as Hand[]) out[h].sort((a, b) => d.notes[a].beat - d.notes[b].beat);
  return out;
}

/** The note of a hand's line at a beat (index into the line), or -1. */
const atBeat = (d: Drill, line: number[], beat: number): number => line.findIndex((i) => Math.abs(d.notes[i].beat - beat) < EPS);

type Miss = SwitchMetrics['misses'][number];

/**
 * §5.2–§5.3: the switch measure of a take, or null for a drill without switches. `mic`: the delay floor of the mic.
 */
export function measureSwitches(drill: Drill, read: SwitchReader, opts: { mic?: boolean } = {}): SwitchMetrics | null {
  const sws = drill.switches ?? [];
  if (!sws.length) return null;
  const lines = linesOf(drill);
  const hands = (['R', 'L'] as Hand[]).filter((h) => lines[h].length);
  const chord = hasChanges(drill);
  const floor = SWITCH_DELAY_FLOOR_MS[opts.mic ? 'mic' : 'midi'];
  const misses: Miss[] = [];
  let ok = 0;
  let total = 0;
  let chgOk = 0;
  let chgTotal = 0;
  const hesVals: number[] = [];
  const exp = drill.notes;
  // a previous switch missed: its segment's notes are that miss (a stayed line reads as B's pitch there), never `early`
  let prevMissed = false;

  sws.forEach((sw, j) => {
    const next = sws[j + 1];
    const segEnd = next ? next.beat : Infinity;
    const segStart = j > 0 ? sws[j - 1].beat : -Infinity;
    const A = new Set(sw.from.pcs.map(mod12));
    const B = new Set(sw.to.pcs.map(mod12));
    const stayD = new Map((sw.stay ?? []).map((x) => [Math.round(x.beat / EPS), x.d]));
    const stayOf = (i: number): number | undefined => {
      const d = stayD.get(Math.round(exp[i].beat / EPS));
      return d === undefined ? undefined : exp[i].pitch + d;
    };
    const isSwitch = sw.kind === 'switch' && sw.tellBeat !== undefined;
    let miss: Miss | null = null;
    let barRight = true;
    let switchRight = true;
    let delay = 0;
    for (const h of hands) {
      const line = lines[h];
      const kb = atBeat(drill, line, sw.beat);
      if (kb < 0) continue;
      const ib = line[kb];
      const ip = kb > 0 ? line[kb - 1] : -1;
      const p = ip >= 0 ? (read.at(ip) ?? exp[ip].pitch) : exp[ib].pitch;
      const kt = isSwitch ? atBeat(drill, line, sw.tellBeat!) : -1;
      const it = kt >= 0 ? line[kt] : -1;
      const it2 = it >= 0 && kt + 1 < line.length && exp[line[kt + 1]].beat < segEnd - EPS ? line[kt + 1] : -1;
      const bar = sw.bar;
      let hm: Miss | null = null;
      // early: the previous segment's last A-only note, within its last 2 notes, played as B's version
      if (isSwitch && !prevMissed) {
        for (let k = kb - 1; k >= Math.max(0, kb - 2); k--) {
          const i = line[k];
          if (exp[i].beat < segStart - EPS) break;
          const pc = mod12(exp[i].pitch);
          if (!A.has(pc) || B.has(pc)) continue;
          const q = read.at(i);
          if (!read.ok(i) && q !== null && q !== exp[i].pitch && Math.abs(q - exp[i].pitch) <= 2 && B.has(mod12(q)) && !A.has(mod12(q))) hm = { j, bar, why: 'early', played: q, want: exp[i].pitch };
          break;
        }
      }
      // the tell's classes (the tell, then the later changed degrees of the segment)
      const tellClass = (): Miss | null => {
        if (it < 0 || read.ok(it)) return null;
        const q = read.at(it);
        const sp = stayOf(it);
        if (q !== null && sp !== undefined && q === sp) {
          const later = line.filter((i) => exp[i].beat > exp[it].beat + EPS && exp[i].beat < segEnd - EPS && B.has(mod12(exp[i].pitch)) && !A.has(mod12(exp[i].pitch)));
          return { j, bar, why: later.length && later.some((i) => read.ok(i)) ? 'late' : 'stayed', played: q, want: exp[it].pitch };
        }
        return { j, bar, why: 'other', ...(q !== null ? { played: q } : {}), want: exp[it].pitch };
      };
      // the bar note
      const bOk = read.ok(ib);
      if (!bOk) {
        barRight = false;
        if (!hm) {
          const q = read.at(ib);
          const want = exp[ib].pitch;
          let why: SwitchWhy | null = null;
          if (q === null) why = 'other';
          else if (it === ib && stayOf(ib) === q) why = null; // a stayed tell on the bar note itself
          else if (q === p) why = 'repeat';
          else if (mod12(q) === mod12(sw.to.tonic) && Math.abs(q - p) > 2) why = 'restart';
          else if (!sw.edge && (q - p) * sw.dir < 0) why = 'turn';
          else if (sw.to.chordTones?.length && !sw.to.chordTones.map(mod12).includes(mod12(q))) why = 'no-ct';
          else if (it !== ib) why = 'other';
          hm = why ? { j, bar, why, ...(q !== null ? { played: q } : {}), want } : tellClass();
        }
      }
      if (!hm) hm = tellClass();
      if (!hm && it2 >= 0 && !read.ok(it2)) {
        const q = read.at(it2);
        hm = { j, bar, why: 'other', ...(q !== null ? { played: q } : {}), want: exp[it2].pitch };
      }
      // acc: the tell and the note after it, no early switch; on the scale rungs the bar note too
      if (isSwitch) {
        const tellOk = (it < 0 || read.ok(it)) && (it2 < 0 || read.ok(it2));
        if (!tellOk || hm?.why === 'early' || (!chord && !bOk)) switchRight = false;
      }
      if (!miss && hm) miss = hm;
      // §5.3: the delay at the bar note (timed takes), the larger of the hands
      const rel = read.rel?.(ib);
      const med = read.medMs?.(h);
      if (rel !== undefined && med !== undefined && med > 0) {
        const ms = Math.max(0, rel - 1) * med;
        delay = Math.max(delay, ms >= floor ? ms / med : 0);
      }
    }
    if (isSwitch) {
      total++;
      if (switchRight) ok++;
    }
    if (chord) {
      chgTotal++;
      if (barRight) chgOk++;
    }
    const right = isSwitch ? switchRight : barRight;
    if (right) hesVals.push(delay);
    if (miss) misses.push(miss);
    prevMissed = !!miss;
  });
  hesVals.sort((a, b) => b - a);
  const hes = hesVals.length >= 2 ? hesVals[1] : (hesVals[0] ?? 0);
  return { ok, total, ...(chord ? { chg: { ok: chgOk, total: chgTotal } } : {}), hes: Math.round(hes * 1000) / 1000, misses };
}

/** acc (0 / 0 = 1) and chg (1 without changes). */
export const switchAcc = (s: SwitchMetrics): number => (s.total ? s.ok / s.total : 1);
export const changeAcc = (s: SwitchMetrics): number => (s.chg && s.chg.total ? s.chg.ok / s.chg.total : 1);

/** §5.3 / §5.4: the switch factors (severity as analyze.ts: > 1 keeps the take from clean, > 1.5 fails it). */
export function switchFactors(s: SwitchMetrics): { id: 'switch-miss' | 'change-miss' | 'switch-wait'; sev: number; en: string; he: string }[] {
  const out: { id: 'switch-miss' | 'change-miss' | 'switch-wait'; sev: number; en: string; he: string }[] = [];
  const acc = switchAcc(s);
  if (acc < 1 - 1e-9) out.push({ id: 'switch-miss', sev: acc < SWITCH_ALMOST - 1e-9 ? 2 : 1.4, en: `Switches: ${s.ok} of ${s.total} right`, he: `החלפות: ${s.ok} מתוך ${s.total} נכונות` });
  const chg = changeAcc(s);
  if (s.chg && chg < 1 - 1e-9) out.push({ id: 'change-miss', sev: chg < SWITCH_ALMOST - 1e-9 ? 2 : 1.4, en: `Chord changes: ${s.chg.ok} of ${s.chg.total} right`, he: `חילופי אקורד: ${s.chg.ok} מתוך ${s.chg.total} נכונים` });
  if (s.hes > HES_ALMOST + 1e-9) out.push({ id: 'switch-wait', sev: s.hes > HES_NOT + 1e-9 ? 2 : 1.4, ...WAIT_LINE });
  return out;
}

/** §5.4 the wait line. */
export const WAIT_LINE: T2 = { en: 'A short wait at each switch. Read the next scale a bar early.', he: 'המתנה קצרה בכל החלפה. קוראים את הסולם הבא תיבה מראש.' };

/**
 * §5.5 stretching (subDrill, quartersDrill): the switches' beats (bar note, tell, stay) and the windows' beats × k, the
 * bars recomputed from the meter. `ExpNote.sw` rides on the notes. {} for a drill without them.
 */
export function stretchSwitches(d: Pick<Drill, 'switches' | 'windows' | 'meter'>, k: number): Pick<Drill, 'switches' | 'windows'> {
  const meter = d.meter || 4;
  const r = (x: number) => Math.round(x * k * 1e6) / 1e6;
  return {
    ...(d.switches
      ? {
          switches: d.switches.map((s) => ({
            ...s,
            beat: r(s.beat),
            bar: Math.floor(r(s.beat) / meter + 1e-9),
            ...(s.tellBeat !== undefined ? { tellBeat: r(s.tellBeat) } : {}),
            ...(s.stay ? { stay: s.stay.map((x) => ({ ...x, beat: r(x.beat) })) } : {}),
          })),
        }
      : {}),
    ...(d.windows ? { windows: d.windows.map((w) => ({ ...w, beat: r(w.beat) })) } : {}),
  };
}

// ───────────────────────────── the coach lines (§5.2) ─────────────────────────────

const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const iso = (s: string) => `⁨${s}⁩`;
/** A key's letter name from its T2 name ("G major" → "G"); the whole name when it is no major key (a chord). */
const keyOfName = (n: T2): string => n.en.replace(/ major$/, '');
/** A pitch spelled in a major key (the key's letters), else the flat-side default. */
function spellIn(pitch: number, key: string): string {
  try {
    return majorSpell(key)[mod12(pitch)] ?? FLAT[mod12(pitch)];
  } catch {
    return FLAT[mod12(pitch)];
  }
}
/** The written name of a note of the drill at a pitch (its own spelling, else its key's). */
function writtenName(d: Drill, pitch: number, sw: DrillSwitch): string {
  const n = d.notes.find((x) => x.pitch === pitch && x.spell);
  return n?.spell ?? spellIn(pitch, keyOfName(sw.to.name));
}

/** §5.2: the one-line coach text of a named miss; null for `other` (the normal why stands). */
export function switchMissLine(d: Drill, m: SwitchMetrics['misses'][number]): T2 | null {
  const sw = d.switches?.[m.j];
  if (!sw) return null;
  const b = m.bar + 1;
  const A = keyOfName(sw.from.name);
  const B = keyOfName(sw.to.name);
  switch (m.why) {
    case 'repeat': {
      const pn = m.played !== undefined ? spellIn(m.played, A) : '';
      const wn = m.want !== undefined ? writtenName(d, m.want, sw) : '';
      return { en: `Bar ${b}: ${pn} twice. Go on to ${wn}.`, he: `תיבה ${b}: ${iso(pn)} פעמיים. ממשיכים ל־${iso(wn)}.` };
    }
    case 'restart':
      return { en: `Bar ${b}: you restarted on the root. Go on from the last note.`, he: `תיבה ${b}: התחלתם מחדש מהשורש. ממשיכים מהצליל האחרון.` };
    case 'turn':
      if (fixedDirection(d)) return sw.dir > 0 ? { en: `Bar ${b}: turn up into ${B} here.`, he: `תיבה ${b}: כאן מסתובבים למעלה אל ${iso(B)}.` } : { en: `Bar ${b}: turn down into ${B} here.`, he: `תיבה ${b}: כאן מסתובבים למטה אל ${iso(B)}.` };
      return sw.dir > 0 ? { en: `Bar ${b}: you turned back. Keep going up.`, he: `תיבה ${b}: הסתובבתם. ממשיכים למעלה.` } : { en: `Bar ${b}: you turned back. Keep going down.`, he: `תיבה ${b}: הסתובבתם. ממשיכים למטה.` };
    case 'late':
      return { en: `Bar ${b}: you switched late.`, he: `תיבה ${b}: החלפתם מאוחר.` };
    case 'early':
      return { en: `Bar ${b}: you switched early.`, he: `תיבה ${b}: החלפתם מוקדם.` };
    case 'stayed': {
      const pn = m.played !== undefined ? spellIn(m.played, A) : '';
      const wn = m.want !== undefined ? writtenName(d, m.want, sw) : '';
      return { en: `Bar ${b}: you stayed in ${A} (${pn}). ${sw.to.name.en} has ${wn}.`, he: `תיבה ${b}: נשארתם ב־${iso(A)} (${iso(pn)}). ב־${iso(B)} מז׳ור יש ${iso(wn)}.` };
    }
    case 'no-ct': {
      const wn = m.want !== undefined ? writtenName(d, m.want, sw) : '';
      return { en: `Bar ${b}: land on a ${B} chord tone (${wn}).`, he: `תיבה ${b}: נוחתים על צליל של ${iso(B)} (${iso(wn)}).` };
    }
    default:
      return null;
  }
}

/** §5.4 the coach line's switch part: the first named miss, else the wait line (null: the normal why stands). */
export function switchWhy(d: Drill, s: SwitchMetrics): T2 | null {
  for (const m of s.misses) {
    const l = switchMissLine(d, m);
    if (l) return l;
  }
  return s.hes > HES_ALMOST + 1e-9 ? WAIT_LINE : null;
}
