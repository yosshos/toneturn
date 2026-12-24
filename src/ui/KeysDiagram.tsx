// SPEC-PRESENTATION-MODES §6–§8, docs/mock-presentation-modes.html (approved 2026-12-18): the renderers of the modes that
// are not the staff. ONE of each, shared by every module through Drills.tsx DrillScore:
//   • KeysDiagram — the keyboard diagram (layout B): the demonstration's sounding marks, then the take's current step
//     solid (the finger in the dot until the pattern is clean: mockup question 3), the next outlined, a common tone kept,
//     and the step strip with the now-cue. Drawn on THE keyboard (Instrument.tsx KeysPad): no second keyboard layer.
//   • DiagramLegend — the marks on screen, in both languages.
//   • NameCard — the symbol mode of an item with no chart: its name (a single chord with its voicing, a Technique pattern).
//   • ModeEarCard — the ear mode of a written item: what plays, Hear again with the plays left, one empty box per chord.
//   • ModeWord — the one quiet word in the run header (mockup choice 1).
import './../keysdiagram.css';
import { useMemo, useRef, useState, useEffect, type CSSProperties, type ReactNode } from 'react';
import { useRoomScale, useWide } from './pageRoom';
import type { Drill } from '../engine/drills/types';
import type { LiveTake } from '../engine/drills/liveGrade';
import { diagramRange, diagramSteps, drillShape, marksAt, stepAt, type DiagramStep } from '../engine/drills/diagramSteps';
import { DIAG_MAX_NPS, EAR_REPLAYS, type Mode } from '../engine/presentationMode';
import { KeysPad, midiName, type KeyDot } from './Instrument';
import { LineIcon } from './LineIcon';
import { useDemoProgress, useDemoSounding } from './demoStore';
import { piano } from './services';
import { kName } from './encore/bits';
import { playDrill } from './HearDrill';
import { levelOfDrill } from '../engine/drills/plan';
import { displayNote } from '../engine/pitch';
import { namingFor } from '../storage/progress';
import type { ModeCause } from '../engine/modeCause';
import { axisNameText } from './AxisName';
import { ShowNotesButton } from './FadedScore';
import type { Measured } from '../engine/drills/takeAids';

type Lang = 'en' | 'he';
const T = (lang: Lang, en: string, he: string) => (lang === 'he' ? he : en);

/** A chord symbol in its own LTR isolate (Hebrew rules: English names their own isolate, never a list). */
export function ChordSym({ sym }: { sym: string }) {
  const m = /^([A-G])([#b♯♭]?)(.*)$/.exec(sym);
  if (!m) return <bdi dir="ltr">{sym}</bdi>;
  const acc = m[2] === '#' ? '♯' : m[2] === 'b' ? '♭' : m[2];
  return (
    <bdi dir="ltr" className="kd-sym">
      {m[1]}
      {acc}
      <span className="kd-q">{m[3]}</span>
    </bdi>
  );
}

const WORDS: Record<Mode | 'name', [string, string, string]> = {
  staff: ['mstaff', 'From the staff', 'מהתווים'],
  symbol: ['msymbol', 'From the chord name', 'משם האקורד'],
  name: ['msymbol', 'From the name', 'מהשם'],
  diagram: ['mkeys', 'From the keyboard', 'מהמקלדת'],
  ear: ['mear', 'By ear', 'בשמיעה'],
  memory: ['mstaff', 'From memory', 'מהזיכרון'],
};

/** The take's mode in the run header (mockup choice 1: the subtitle's end, a small icon, no chip). */
export function ModeWord({ mode, lang }: { mode: Mode | 'name'; lang: Lang }) {
  const [k, en, he] = WORDS[mode];
  return (
    <span className="mode-word" data-mode-word={mode}>
      <LineIcon k={k} size={14} />
      {T(lang, en, he)}
    </span>
  );
}

/** The strip's visible cells: up to STRIP_CELLS, the current one centred where it can be (spec §7.3). */
const STRIP_CELLS = 5;

function Strip({ steps, at, labels, pulse, next, empty, beat }: { steps: readonly DiagramStep[]; at: number; labels: boolean; pulse: boolean; next: boolean; empty?: boolean; beat: number }) {
  const n = steps.length;
  const from = Math.max(0, Math.min(n - STRIP_CELLS, at - Math.floor(STRIP_CELLS / 2)));
  const shown = steps.map((s, i) => ({ s, i })).slice(from, from + STRIP_CELLS);
  return (
    <div className="kd-strip" dir="ltr" data-strip-cells={n}>
      {shown.map(({ s, i }) => {
        const st = i < at ? 'past' : i === at ? 'now' : i === at + 1 && next ? 'next' : '';
        return (
          <div key={i} className={`kd-cell ${st}${empty ? ' empty' : ''}`} data-cell={i} data-cell-state={st || undefined}>
            {!empty && (labels && s.label ? <ChordSym sym={s.label} /> : <span>{i + 1}</span>)}
            {i === at && pulse && <i className="kd-pulse" key={Math.floor(beat)} aria-hidden="true" />}
            {labels && s.label && !empty && <span className="kd-n">{i + 1}</span>}
          </div>
        );
      })}
    </div>
  );
}

/** A run of chords (the strip, the keep mark, the ear card's boxes): more than one step, and in each some hand holds
 *  two keys or more. A line in both hands (a scale hands together) is not one: one key per hand per step. */
export const isChordRun = (steps: readonly DiagramStep[]): boolean =>
  steps.length > 1 && steps.every((s) => ['L', 'R'].some((h) => s.notes.filter((n) => n.hand === h).length > 1));

/** The marks of a moment as KeysPad dots. */
const dotsOf = (steps: readonly DiagramStep[], i: number, o: { next: boolean; sound?: boolean; fingers: boolean }): KeyDot[] => marksAt(steps, i, o).map((x) => ({ m: x.m, kind: x.kind, hand: x.hand, ...(x.finger ? { finger: x.finger } : {}) }));

/**
 * The keyboard diagram (layout B). `beat` = the running take's beat (−1 before it): the step played now; a demonstration
 * playing (Listen, the auto demo) lights what sounds. `labels`: the strip shows chord names (the symbol mode is open for
 * the learner), else step numbers. `fingers`: the finger in each dot (until the pattern is clean).
 */
export function KeysDiagram({ drill, beat = -1, lang, live, labels = false, fingers = true, autoDemo = false, bpm }: { drill: Drill; beat?: number; lang: Lang; live?: LiveTake | null; labels?: boolean; fingers?: boolean; /** §7.2 step 1 (a list run; the coach plays it as its demo): show it once on open, the marks moving with the sound. */ autoDemo?: boolean; bpm?: number }) {
  const demoAc = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!autoDemo) return;
    const ac = new AbortController();
    demoAc.current = ac;
    void piano.unlock().then(() => playDrill(drill, bpm ?? drill.startBpm, ac.signal)).catch(() => {});
    return () => ac.abort();
  }, [drill.itemId, autoDemo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (beat >= 0) demoAc.current?.abort();
  }, [beat >= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const root = useRef<HTMLDivElement>(null);
  const steps = useMemo(() => diagramSteps(drill), [drill]);
  const [lo, hi] = useMemo(() => diagramRange(steps), [steps]);
  const sounding = useDemoSounding(drill.itemId);
  const prog = useDemoProgress(drill.itemId);
  const demo = !!sounding;
  const grow = useRoomScale(root, useWide(), { w: 704, max: 1.9, id: `${drill.itemId}|${demo}` });
  const demoAt = demo ? stepAt(steps, Math.max(-1, ...sounding.map((n) => n.beat))) : -1;
  const at = demo ? Math.max(0, demoAt) : Math.max(0, stepAt(steps, beat));
  const chords = isChordRun(steps);
  const dots = demo ? (demoAt >= 0 ? dotsOf(steps, demoAt, { next: false, sound: true, fingers }) : []) : dotsOf(steps, at, { next: true, fingers });
  // the learner's wrong keys in the current step (settled extras: liveGrade), a small red dot (mockup choice 4)
  if (!demo && live?.extras?.length && steps[at]) {
    const s = steps[at];
    for (const x of live.extras) if (x.beat >= s.beat - 0.05 && x.beat < s.beat + s.beats) dots.push({ m: x.pitch, kind: 'wrong' });
  }
  const label = dots.filter((d) => d.kind !== 'next').map((d) => midiName(d.m)).join(', ');
  return (
    <div ref={root} className="keys-diagram" {...(grow > 1 ? { 'data-grown': 1, style: { '--room-k': grow } as CSSProperties } : {})} data-keys-diagram={demo ? 'demo' : 'take'} data-diagram-step={at} data-diagram-steps={steps.length} data-sounding={demo ? sounding.map((n) => n.midi).join(' ') : undefined}>
      {demo && (
        <div className="kd-demo" role="status" data-diagram-demo="1">
          <LineIcon k="mear" size={18} />
          <span>{T(lang, 'Watch and listen', 'לצפות ולהקשיב')}</span>
          <span className="kd-sp" />
          <small>{T(lang, 'count-in after it', 'ספירה אחריה')}</small>
          <span className="kd-pb" dir="ltr">
            <i style={{ width: `${Math.round((prog ?? 0) * 100)}%` }} />
          </span>
        </div>
      )}
      <div className="kd-card">
        <KeysPad lo={lo} hi={hi} dots={dots} octaves className="kd" label={label} />
        {chords && <Strip steps={steps} at={demo ? demoAt : at} labels={labels} pulse={!demo && beat >= 0} next={!demo} beat={beat} />}
      </div>
    </div>
  );
}

/** The first lesson's keyboard (owner 2026-12-24): THE keyboard with every white key named, the note to play now and the next one
 *  marked as in the diagram. The names are the learner's (C D E, or do re mi). */
export function NamedKeys({ drill, beat = -1, lang }: { drill: Drill; beat?: number; lang: Lang }) {
  const steps = useMemo(() => diagramSteps(drill), [drill]);
  const [lo, hi] = useMemo(() => diagramRange(steps), [steps]);
  const at = Math.max(0, stepAt(steps, beat));
  const whites = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((m) => [0, 2, 4, 5, 7, 9, 11].includes(m % 12));
  const naming = namingFor('auto', lang);
  const labels = whites.map((m) => displayNote({ letter: 'CDEFGAB'[[0, 2, 4, 5, 7, 9, 11].indexOf(m % 12)] as 'C', acc: 0 }, naming, lang));
  return (
    <div className="keys-diagram kd-named" data-named-keys="1">
      <div className="kd-card">
        <KeysPad lo={lo} hi={hi} dots={dotsOf(steps, at, { next: true, fingers: false })} aid={{ notes: whites, labels }} className="kd" label={T(lang, 'The keys with their names', 'הקלידים והשמות שלהם')} />
      </div>
    </div>
  );
}

/** The keyboard diagram's legend (spec §7.3): every mark on screen, in both languages. */
export function DiagramLegend({ lang, drill, demo = false }: { lang: Lang; drill: Drill; demo?: boolean }) {
  const steps = useMemo(() => diagramSteps(drill), [drill]);
  const next = steps.length > 1;
  const hands = new Set(steps.flatMap((s) => s.notes.map((n) => n.hand))).size > 1;
  const chords = isChordRun(steps);
  const dot = (kind: KeyDot['kind'], hand: 'L' | 'R' = 'L') => <span className={`kd-dot lg ${kind} ${hand === 'R' ? 'rh' : 'lh'}`} aria-hidden="true" />;
  const rows: ReactNode[] = [];
  if (demo) rows.push(<span key="s">{dot('sound')}{T(lang, 'sounding now (the demonstration)', 'נשמע עכשיו (ההדגמה)')}</span>);
  else {
    // the finger's number only where the item carries fingering (a voicing step may not)
    const fingered = drill.notes.some((n) => n.finger);
    rows.push(<span key="n">{dot('now')}{fingered ? T(lang, 'play now; the number is the finger', 'לנגן עכשיו; המספר הוא האצבע') : T(lang, 'play now', 'לנגן עכשיו')}</span>);
    if (next) {
      rows.push(<span key="x">{dot('next')}{T(lang, 'next', 'הבא')}</span>);
      if (chords) rows.push(<span key="k">{dot('keep')}{T(lang, 'keep: in both chords', 'להשאיר: בשני האקורדים')}</span>);
    }
    rows.push(<span key="w">{dot('wrong')}{T(lang, 'a wrong key', 'מקש שגוי')}</span>);
  }
  if (hands) rows.push(<span key="l">{dot('now', 'L')}{T(lang, 'left hand', 'יד שמאל')}</span>, <span key="r">{dot('now', 'R')}{T(lang, 'right hand', 'יד ימין')}</span>);
  if (chords) rows.push(<span key="y"><i className="kd-sw" aria-hidden="true" />{T(lang, 'yellow: the chord now; the dot beats with the click', 'צהוב: האקורד עכשיו; הנקודה פועמת עם הקליק')}</span>);
  return (
    <div className="kd-legend" data-diagram-legend="1">
      <span className="lt">{T(lang, 'Marks on the keys', 'סימנים על המקשים')}</span>
      {rows}
    </div>
  );
}

/** The item's name for the symbol mode with no chart: the step's title, and why there is no keyboard picture when the
 *  neutral mode fell back to the name (§7.5, mockup state c-diagram). */
export function NameCard({ drill, lang, bpm, reason = false, onReveal, revealCost = null }: { drill: Drill; lang: Lang; bpm?: number; reason?: boolean; /** Owner 2026-12-21: every view without the notation has Show notes (the take is then a staff take). */ onReveal?: () => void; /** drills/takeAids.ts: what Show notes costs this take (its line by the button). */ revealCost?: Measured }) {
  // the item's own name (key and pattern first, then its details), as the take's header names it; the step's title
  // only when the item has none
  const title = (drill.title?.[lang] || levelOfDrill(drill)?.title[lang]) ?? '';
  // "Hands together, 2 octaves: C major · parallel": the name after the colon, its details after it, the prefix last
  const colon = title.indexOf(': ');
  const pre = colon > 0 ? title.slice(0, colon) : null;
  const [head, ...more] = (colon > 0 ? title.slice(colon + 2) : title).split(' · ');
  const rest = pre ? [...more, pre] : more;
  const nps = reason ? drillShape(drill, bpm ?? drill.startBpm).nps : null;
  return (
    <div className="name-mode" data-name-card="1">
      {nps !== null && nps > DIAG_MAX_NPS && (
        <p className="kd-reason" data-diagram-reason="1">
          <LineIcon k="minfo" size={17} />
          <span>
            {T(
              lang,
              `No keyboard picture for this one: about ${Math.round(nps)} notes a second is too fast to follow (it shows up to ${DIAG_MAX_NPS}). From the name instead.`,
              `אין כאן תמונת מקלדת: כ־${Math.round(nps)} צלילים בשנייה מהיר מדי למעקב (היא מציגה עד ${DIAG_MAX_NPS}). מנגנים מהשם.`,
            )}
          </span>
        </p>
      )}
      <div className="namecard">
        <span className="nc-big">{head}</span>
        {rest.length > 0 && (
          <span className="nc-sub">
            {rest.flatMap((r, i) => [...(i ? [<span key={`s${i}`} aria-hidden="true">·</span>] : []), <span key={i}>{r}</span>])}
          </span>
        )}
      </div>
      {onReveal && (
        <div className="fs-actions">
          <ShowNotesButton lang={lang} onShow={onReveal} cost={revealCost} />
        </div>
      )}
    </div>
  );
}

/** The ear prompt of a written item (spec §8 step 1): a single chord block, broken from the bottom, block; else the
 *  notes at the take's tempo. */
/** What the ear prompt plays of an item: the item itself, or (transpose by ear, Drill.heardIn) it in the key it is heard in. */
export const heardOf = (d: Drill): Drill => (d.heardIn ? { ...d, notes: d.heardIn.notes } : d);

export function earPromptEvents(d0: Drill, bpm: number): { events: { midi: number; start: number; duration: number; velocity: number }[]; length: number } {
  const d = heardOf(d0);
  const steps = diagramSteps(d);
  const beatS = 60 / Math.max(20, bpm);
  if (steps.length === 1 && steps[0].notes.length > 1) {
    const ns = steps[0].notes.map((n) => n.m);
    const ev = [
      ...ns.map((m) => ({ midi: m, start: 0.05, duration: 1.2, velocity: 0.55 })),
      ...ns.map((m, i) => ({ midi: m, start: 1.5 + i * 0.45, duration: 0.42, velocity: 0.55 })),
      ...ns.map((m) => ({ midi: m, start: 1.6 + ns.length * 0.45, duration: 1.4, velocity: 0.55 })),
    ];
    return { events: ev, length: 1.6 + ns.length * 0.45 + 1.8 };
  }
  const ev = d.notes.map((n) => ({ midi: n.pitch, start: 0.05 + n.beat * beatS, duration: Math.max(0.08, (n.dur ?? 1) * beatS * 0.95), velocity: 0.55 }));
  return { events: ev, length: 0.05 + Math.max(0, ...d.notes.map((n) => n.beat + (n.dur ?? 1))) * beatS + 0.4 };
}

/** The ear prompt as a drill (the same item id, so the card's "Playing it once" and the demo bar follow it): what the
 *  take's automatic prompt plays before the count-in (spec §8 step 1, mockup choice 9). */
export function earPromptDrill(d: Drill, bpm: number): Drill {
  const p = earPromptEvents(d, bpm);
  const beatS = 60 / Math.max(20, bpm);
  const handOf = new Map(heardOf(d).notes.map((n) => [n.pitch, n.hand] as const));
  const notes = p.events.map((e) => ({ pitch: e.midi, beat: e.start / beatS, dur: e.duration / beatS, hand: handOf.get(e.midi) ?? ('R' as const) }));
  return { ...d, notes, beats: p.length / beatS };
}

/** The ear mode on the drill take (mockup b-ear1–3): the prompt's state, Hear again (EAR_REPLAYS, before the count-in
 *  only), the first note for a line, one empty box per chord with the now-cue. */
export function ModeEarCard({ drill, beat = -1, lang, bpm, autoPlay = false, onReveal, revealCost = 'ear' }: { drill: Drill; beat?: number; lang: Lang; bpm?: number; /** Owner 2026-11-14 / 2026-12-22 (every passage can be shown as notes): Show notes before the take — the take is then a staff take, not an ear one (drills/takeAids.ts; its line by the button). */ onReveal?: () => void; revealCost?: Measured; /** §8 step 1 (a list run; the coach plays it as its demo): the prompt once on open, before the count-in (not one of the replays). */ autoPlay?: boolean }) {
  const steps = useMemo(() => diagramSteps(drill), [drill]);
  const demo = !!useDemoSounding(drill.itemId);
  const [playing, setPlaying] = useState(false);
  const [left, setLeft] = useState(EAR_REPLAYS);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  useEffect(() => {
    if (autoPlay) void again(true);
  }, [drill.itemId, autoPlay]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (beat >= 0) stop.current?.abort();
  }, [beat >= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const sounding = demo || playing;
  const counting = beat >= 0;
  const chords = isChordRun(steps);
  const single = steps.length === 1 && steps[0].notes.length > 1;
  const line = !chords && !single;
  const hands = new Set(drill.notes.map((n) => n.hand)).size > 1;
  const again = async (first = false) => {
    if (!first && (left <= 0 || counting)) return;
    if (!first) setLeft((n) => n - 1);
    stop.current?.abort();
    const ac = new AbortController();
    stop.current = ac;
    setPlaying(true);
    try {
      await piano.unlock();
      const s = earPromptEvents(drill, bpm ?? drill.startBpm);
      await piano.play(s.events, s.length, ac.signal);
    } catch {
      /* stopped */
    }
    if (stop.current === ac) setPlaying(false);
  };
  const how = single
    ? T(lang, 'You hear it together, then broken from the bottom, then together again.', 'שומעים אותו יחד, אחר כך שבור מלמטה, ואז שוב יחד.')
    : chords
      ? T(lang, `${steps.length} chords, voice-led.`, `${steps.length} אקורדים, בהובלת קולות.`)
      : hands
        ? T(lang, 'One line, both hands.', 'קו אחד, שתי ידיים.')
        : T(lang, 'One line.', 'קו אחד.');
  // a line's first note (mockup: "First note: F♯ in both hands"); hands an octave apart share its name
  const firstNames = line && steps[0] ? [...new Set(steps[0].notes.map((n) => midiName(n.m).replace(/-?\d+$/, '')))] : [];
  const first = firstNames.length && !drill.heardIn ? steps[0].notes[0].m : null;
  const bothHands = hands && firstNames.length === 1 && new Set(steps[0].notes.map((n) => n.hand)).size > 1;
  return (
    <div className="mode-ear" data-mode-ear={sounding ? 'listen' : counting ? 'play' : 'ready'}>
      <div className="ear">
        <span className={`playb${sounding ? ' on' : ''}`} aria-hidden="true">
          <LineIcon k="mear" size={30} />
        </span>
        <span className="st">{sounding ? T(lang, 'Playing it once', 'מתנגן פעם אחת') : counting ? T(lang, 'Your turn: play it back', 'תורך: לנגן בחזרה') : T(lang, 'Your turn after the count-in', 'תורך אחרי הספירה')}</span>
        <span className="how">{how}</span>
        {drill.heardIn && (
          <span className="fnote" data-heard-in={`${drill.heardIn.from}>${drill.heardIn.to}`}>
            {T(lang, 'Heard in ', 'נשמע ב־')}
            <bdi dir="ltr">{kName(drill.heardIn.from, drill.heardIn.minor)}</bdi>
            {T(lang, ' · play it in ', ' · נגנו ב־')}
            <bdi dir="ltr">{kName(drill.heardIn.to, drill.heardIn.minor)}</bdi>
          </span>
        )}
        {first !== null && (
          <span className="fnote" data-first-note={first}>
            {T(lang, 'First note: ', 'הצליל הראשון: ')}
            {firstNames.map((nm, i) => (
              <span key={nm}>
                {i > 0 && (lang === 'he' ? ' ו־' : ' and ')}
                <bdi dir="ltr">{nm}</bdi>
              </span>
            ))}
            {bothHands && T(lang, ' in both hands', ' בשתי הידיים')}
          </span>
        )}
        <button type="button" className={`again2${counting || left <= 0 ? ' off' : ''}`} onClick={() => void again()} disabled={counting || left <= 0} data-ear-again={left}>
          <LineIcon k="encore" size={16} />
          {counting ? T(lang, 'Hear again: before the count-in only', 'לשמוע שוב: רק לפני הספירה') : T(lang, `Hear again · ${left} left`, `לשמוע שוב · עוד ${left}`)}
        </button>
        {onReveal && !counting && (
          <span className="fs-actions">
            <ShowNotesButton lang={lang} onShow={onReveal} cost={revealCost} />
          </span>
        )}
      </div>
      {chords && <Strip steps={steps} at={counting ? Math.max(0, stepAt(steps, beat)) : -1} labels={false} pulse={counting} next={false} empty beat={beat} />}
    </div>
  );
}

/** The ear card's legend (one box per chord, the now-cue). */
export function EarModeLegend({ lang, drill }: { lang: Lang; drill: Drill }) {
  const steps = useMemo(() => diagramSteps(drill), [drill]);
  if (!isChordRun(steps)) return null;
  return (
    <div className="kd-legend" data-ear-legend="1">
      <span className="lt">{T(lang, 'Marks', 'סימנים')}</span>
      <span>
        <i className="kd-sw" aria-hidden="true" />
        {T(lang, 'yellow: the chord now; the dot beats with the click', 'צהוב: האקורד עכשיו; הנקודה פועמת עם הקליק')}
      </span>
      <span>
        <i className="kd-box" aria-hidden="true" />
        {T(lang, 'one box per chord, no notes', 'תיבה לכל אקורד, בלי תווים')}
      </span>
    </div>
  );
}

/** SPEC-PRESENTATION-MODES §4.1 (PM6, mockup iso / causes): the cause line under a miss's verdict — one line, a small
 *  icon, the area it names as a tag (English in every language, its own isolate). */
export function CauseLine({ cause, lang }: { cause: ModeCause; lang: Lang }) {
  return (
    <p className="mode-cause" data-mode-cause={cause.kind} dir={lang === 'he' ? 'rtl' : 'ltr'}>
      <span className="mi" aria-hidden="true">
        <LineIcon k="search" size={16} />
      </span>
      <span>
        {cause.line[lang]}
        {cause.area && (
          <span className="atag">
            <bdi dir="ltr" lang="en" translate="no">
              {axisNameText('keys', cause.area)}
            </bdi>
          </span>
        )}
      </span>
    </p>
  );
}

/** The level test's probe mode (mockup choice 11): a chip first in the probe's chip row (its subtitle is the progress
 *  line); marked as changed when the mode differs from the last probe's (the re-probe). */
export function ModeChip({ mode, lang, fresh }: { mode: Mode | 'name'; lang: Lang; fresh: boolean }) {
  const [k, en, he] = WORDS[mode];
  return (
    <span className={`lt2-pc lt2-mode${fresh ? ' new' : ''}`} data-test-mode-chip={mode}>
      <LineIcon k={k} size={15} />
      {T(lang, en, he)}
    </span>
  );
}
