// Hear it, play it (0.76): Play It Back (keys — a note, a tune, a bass line, a phrase with its rhythm) and Roots by Ear
// (bass — a progression comped without bass, play its roots). Measured by MIDI or the microphone's pitch onsets; the
// notes are graded in order by pitch class, and on the rhythm tiers by their place in the bar after a count-in.

import { useMemo } from 'react';
import { gradeSequence, hearEvents, playbackItem, playbackLevelAt, rootsItem, takeSeed, type HearItem, type PlaybackInst, type Played, type TakeSave } from '../engine/instGames';
import { chordParts } from '../engine/chordFinder';
import { chordLabel } from '../engine/drills/chartCells';
import type { GameScreenProps } from './gameProps';
import { listenNotes, type Heard } from './instCapture';
import { midiName } from './Instrument';
import { piano } from './services';
import { TakeShell, type TakeCtx, type TakeGameCfg, type TakeLegend, type TakeOutcome, type TakePhase } from './TakeShell';
import { BOUNDARY_DEFAULTS, courseKind, neckCourse, profileOf } from '../engine/registry/owner';
import { countInBeats, countInClicks } from '../engine/drills/timeline';
import { missWhy } from '../engine/diagnose/missWhy';
import { notesSummary, verdictWord } from './TakeReview';

type Lang = 'he' | 'en';
const PC = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const KEY_HE = ['דו', 'דו דיאז', 'רה', 'מי במול', 'מי', 'פה', 'פה דיאז', 'סול', 'לה במול', 'לה', 'סי במול', 'סי'];

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((res, rej) => {
    const id = window.setTimeout(res, ms);
    signal.addEventListener('abort', () => (clearTimeout(id), rej(new Error('aborted'))), { once: true });
  });

async function hearItem(c: { item: HearItem; save: TakeSave; signal: AbortSignal }) {
  try {
    await piano.unlock();
  } catch {
    /* audio may still start */
  }
  const { events, end } = hearEvents(c.item, c.save.bpm, 0.05, c.item.game === 'rootsear' || c.item.level === 4);
  await piano.play(events, end + 0.4, c.signal);
}

/** One measured take: free (play when ready, ends after the last note) or, on rhythm items, after a count-in. */
async function takeItem(c: TakeCtx<HearItem>): Promise<TakeOutcome | 'mic-error' | null> {
  const { item, save, signal, settings, lang } = c;
  const heard: Heard[] = [];
  const bass = item.game === 'rootsear' || profileOf(item.inst).bassLine;
  try {
    await piano.unlock();
  } catch {
    /* audio may still start */
  }
  if (c.input === 'mic') c.setPhase('open');
  const ok = await listenNotes(signal, c.input, settings, heard, { bass, maxMs: 40_000 });
  if (signal.aborted) return null;
  if (!ok) return 'mic-error';
  let played: Played[];
  if (item.rhythm) {
    const beat = 60 / save.bpm;
    const last = item.notes[item.notes.length - 1];
    const len = last.at + last.len;
    // the one time engine's count-in (whole bars, at least 4 beats, the same at every tempo)
    const ci = countInBeats();
    const clicks = countInClicks(ci, beat);
    for (let b = 0; b < Math.ceil(len) + 1; b++) clicks.push({ t: (ci + b) * beat, accent: false, count: false });
    let origin = performance.now() + 120 + ci * beat * 1000;
    c.setPhase('play');
    c.setCell(-1);
    // The now-cue: the cell of the note that is due lights on the grid (nothing during the count-in).
    const cue = window.setInterval(() => {
      const b = (performance.now() - origin) / 1000 / beat;
      let k = -1;
      item.notes.forEach((n, i) => {
        if (n.at <= b + 0.05) k = i;
      });
      c.setCell(k);
    }, 30);
    try {
      await piano.playTimeline({ clicks: clicks.map((k) => ({ ...k, soft: !k.count })), wood: [], responseAt: ci * beat, responseEnd: (ci + len + 1.5) * beat }, signal, undefined, (perf) => {
        origin = perf;
      });
    } finally {
      window.clearInterval(cue);
    }
    played = heard.map((h) => ({ ms: h.perf - origin - h.lat, midi: h.midi })).filter((p) => p.ms > -300);
  } else {
    c.setPhase('play');
    // free time: done when every note has come and nothing new for 1.2 s, or 2.5 s after the last note, or 20 s
    const t0 = performance.now();
    for (;;) {
      await wait(100, signal);
      const now = performance.now();
      const lastAt = heard.length ? heard[heard.length - 1].perf : t0;
      if (heard.length >= item.notes.length && now - lastAt > 1200) break;
      if (heard.length && now - lastAt > 2500) break;
      if (now - t0 > 20_000) break;
      c.setCell(Math.min(item.notes.length - 1, heard.length));
    }
    played = heard.map((h) => ({ ms: h.perf - t0, midi: h.midi }));
  }
  return hearOutcome(item, played, save.bpm, { mic: c.input === 'mic', ...(c.inst ? { inst: c.inst } : {}) }, lang);
}

/** The shared take path (owner 2026-12-18): the drill grader's verdict is the pass; its word and its one line — the notes
 *  right on a clean take, else what missed measured against its target (missWhy). */
export function hearOutcome(item: HearItem, played: Played[], bpm: number, o: Parameters<typeof gradeSequence>[3], lang: Lang): TakeOutcome {
  const g = gradeSequence(item, played, bpm, o);
  const right = g.marks.filter((m) => m === 'hit').length;
  const line = g.clean ? notesSummary(right, g.marks.length, lang) : missWhy(g.metrics)[lang];
  return { score: g.score, clean: g.clean, head: verdictWord(g.metrics.verdict, lang), line, marks: g.marks };
}

function HearBoard({ item, phase, outcome, cell, lang }: { item: HearItem; save: TakeSave; phase: TakePhase; outcome: TakeOutcome | null; cell: number; lang: Lang }) {
  const reveal = phase === 'review';
  const key = lang === 'he' ? `${KEY_HE[item.key]} מז׳ור` : `${PC[item.key]} major`;
  const cells = item.game === 'rootsear' && item.chords ? item.chords.map((ch, i) => ({ top: reveal ? chordLabel(chordParts(ch)) : '?', sub: reveal ? (lang === 'he' ? KEY_HE : PC)[((item.notes[i].midi % 12) + 12) % 12] : '' })) : item.notes.map((n) => ({ top: reveal ? midiName(n.midi) : '?', sub: '' }));
  return (
    <div className="inst-board">
      <p className="inst-meta">
        {item.game === 'playback' && <bdi dir="ltr">{key}</bdi>}
        <span>
          {cells.length} {item.game === 'rootsear' ? (lang === 'he' ? 'אקורדים' : 'chords') : lang === 'he' ? 'צלילים' : 'notes'}
        </span>
        {item.rhythm && <span>♩ {item.swing ? (lang === 'he' ? 'סווינג' : 'swing') : lang === 'he' ? 'במקצב' : 'in rhythm'}</span>}
      </p>
      <div className={`inst-cells ${cells.length > 8 ? 'many' : ''}`} dir="ltr">
        {cells.map((x, i) => (
          <span key={i} className={`inst-cell ${phase === 'play' && i === cell ? 'now' : ''} ${reveal ? (outcome?.marks?.[i] ?? '') : ''}`}>
            <b>{x.top}</b>
            {x.sub && <small>{x.sub}</small>}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The key to the board's cells after a take. */
const HEAR_LEGEND: TakeLegend = {
  cls: 'inst-cell',
  items: [
    { k: 'hit', en: 'Right', he: 'נכון' },
    { k: 'pitch', en: 'Another note', he: 'צליל אחר' },
    { k: 'miss', en: 'Missed', he: 'חסר' },
  ],
};
/** Play It Back on the course's instrument (owner 2026-11-14): keys, guitar or bass. */
const playbackInstOf = (course: string | undefined): PlaybackInst => neckCourse(course) ?? BOUNDARY_DEFAULTS.soundCourseDefault;
const PB_ON: { readonly [C in PlaybackInst]: { en: string; he: string } } = {
  keys: { en: 'on your keyboard (MIDI) or piano (microphone)', he: 'על הקלידים (MIDI) או על הפסנתר (מיקרופון)' },
  guitar: { en: 'on your guitar (microphone or MIDI)', he: 'על הגיטרה (מיקרופון או MIDI)' },
  bass: { en: 'on your bass (microphone or MIDI)', he: 'על הבס (מיקרופון או MIDI)' },
};
export function playbackCfg(inst: PlaybackInst): TakeGameCfg<HearItem> {
  const onKeys = courseKind(inst) === 'keyboard';
  return {
    game: 'playback',
    className: 'playback',
    tx: {
      title: { en: 'Play It Back', he: 'לנגן בחזרה' },
      blurb: { en: `The key sounds, then a phrase. Play it back ${PB_ON[inst].en}. From Stage 5, after a count-in and in its rhythm; Stage 6 climbs to bebop lines. Six phrases.`, he: `הסולם נשמע, ואחריו משפט. נגנו אותו בחזרה ${PB_ON[inst].he}. משלב 5 — אחרי ספירה ובמקצב שלו; בשלב 6 עד קווי ביבופ. שישה משפטים.` },
      unit: { en: 'Phrase', he: 'משפט' },
      play: { en: 'Play it back', he: 'לנגן בחזרה' },
      playing: { en: 'Your turn — play it', he: 'תורכם — נגנו' },
    },
    legend: HEAR_LEGEND,
    inputs: onKeys ? ['midi', 'mic'] : ['mic', 'midi'],
    defaultInput: () => (onKeys ? 'midi' : 'mic'),
    item: (s, i) => playbackItem(takeSeed(s, i), playbackLevelAt(s, i), inst),
    hear: (c) => hearItem(c),
    take: takeItem,
    board: (p) => <HearBoard {...p} />,
    keyOf: (it) => ({ key: it.key, inst: neckCourse(inst) ?? BOUNDARY_DEFAULTS.instrumentDefault }),
  };
}

/** Whose take a run of roots is for a player of no neck: a bass line's. */
const ROOTS_INST = 'bass';
const ROOTS: TakeGameCfg<HearItem> = {
  game: 'rootsear',
  className: 'rootsear',
  tx: {
    title: { en: 'Roots by Ear', he: 'שורשים מהאוזן' },
    blurb: { en: 'A progression on the piano, no bass. Play its roots, low on your bass or guitar, one per chord, in order. Eight progressions.', he: 'מהלך בפסנתר, בלי בס. נגנו את השורשים שלו, נמוך בבס או בגיטרה, אחד לכל אקורד, לפי הסדר. שמונה מהלכים.' },
    unit: { en: 'Progression', he: 'מהלך' },
    play: { en: 'Play the roots', he: 'לנגן את השורשים' },
    playing: { en: 'Your turn — the roots, in order', he: 'תורכם — השורשים, לפי הסדר' },
  },
  legend: HEAR_LEGEND,
  inputs: ['mic', 'midi'],
  defaultInput: () => 'mic',
  item: (s, i) => rootsItem(takeSeed(s, i), s.level),
  hear: (c) => hearItem(c),
  take: takeItem,
  board: (p) => <HearBoard {...p} />,
  keyOf: (it, settings) => ({ key: it.key, inst: neckCourse(settings.activeCourse) ?? ROOTS_INST }),
};

export function PlayItBack(p: GameScreenProps) {
  const inst = playbackInstOf(p.settings.activeCourse);
  const cfg = useMemo(() => playbackCfg(inst), [inst]);
  return <TakeShell cfg={cfg} {...p} />;
}
export const RootsByEar = (p: GameScreenProps) => <TakeShell cfg={ROOTS} {...p} />;
