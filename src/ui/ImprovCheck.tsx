// The improvisation round, played (docs/SPEC-SKILLS-FIX.md §3.4, the studio's `check` mode): a fixed chart and key per
// item, no mode tabs, one Start per take. Three short solos, one chorus each, over improvisation levels' charts in their
// held-out keys (never met in practice). Each take goes through the one block writer with the round's id (the record
// was written when the check was announced); the verdict is one line, the round's result after the third.
// One phone screen; chord symbols and keys in <bdi dir="ltr">; no emoji.

import { useEffect, useRef, useState } from 'react';
import { chartBacking, parseChart } from '../engine/charts';
import { blockTierOf, chartInKey, levelOf, type BlockItem, type BlockTakeIn, type ImprovLogEntry } from '../engine/improvEvidence';
import { buildRotationSheet, gradeRotation, improvTake, type ImprovTake, type RbiTier } from '../engine/rotationSheet';
import type { ModeStats, PlayedNote } from '../engine/rotation';
import type { NoteEvent } from '../engine/lesson';
import type { CourseId } from '../engine/courses';
import { midi } from '../speech/midi';
import { piano } from './services';
import { Icon } from './icons';
import { kName } from './encore/bits';
import { AxisName } from './AxisName';
import { Button, Card } from './kit';
import { levelWord } from './RepShelf';

type Lang = 'he' | 'en';

const TX = {
  en: { title: (n: number) => `Level ${n} check`, item: 'Solo', of: 'of', start: 'Start', stop: 'Stop', clean: 'Clean', almost: 'Almost: kept the rules, the line can sit closer to the changes', not: 'A rule broke', notCounted: 'Not counted: play it on your MIDI keyboard, one whole chorus', midi: 'Connect your MIDI keyboard to play the check', passed: 'Check passed', failed: 'Not this time: the level waits for the next check', next: 'Next solo', done: 'Done', back: 'Back', how: 'One chorus over new changes in a new key. Pass: 2 of 3 clean.' },
  he: { title: (n: number) => `בדיקת רמה ${n}`, item: 'סולו', of: 'מתוך', start: 'התחלה', stop: 'עצירה', clean: 'נקי', almost: 'כמעט: הכללים נשמרו, הקו יכול לשבת קרוב יותר להרמוניה', not: 'כלל נשבר', notCounted: 'לא נספר: נגנו במקלדת MIDI, כורוס שלם', midi: 'חברו מקלדת MIDI כדי לנגן את הבדיקה', passed: 'הבדיקה עברה', failed: 'לא הפעם: הרמה מחכה לבדיקה הבאה', next: 'הסולו הבא', done: 'סיום', back: 'חזרה', how: 'כורוס אחד על מהלך חדש בסולם חדש. עוברים עם 2 נקיים מתוך 3.' },
};

export function ImprovCheck({ lang, course, t, items, rid, tier, stats, onTake, onBack }: { lang: Lang; course: CourseId; t: number; items: readonly BlockItem[]; rid: string; tier: RbiTier; stats: ModeStats; /** The take as one rated result plus its block (the writer answers with the log entry, null = not counted). */ onTake: (x: ImprovTake) => Promise<ImprovLogEntry | null>; onBack: () => void }) {
  const tx = TX[lang];
  const [i, setI] = useState(0);
  const [running, setRunning] = useState(false);
  const [verdicts, setVerdicts] = useState<ImprovLogEntry[]>([]);
  const [last, setLast] = useState<'ok' | 'none' | null>(null);
  const item = items[Math.min(i, items.length - 1)];
  const L = levelOf(item.level)!;
  const text = chartInKey(item.level, item.key);
  const meter = L.style === 'waltz' ? 3 : 4;
  const bpm = Math.min(L.bpm, tier === 1 ? 92 : tier === 2 ? 104 : 116);
  const beatS = 60 / bpm;
  const ctl = useRef<AbortController | null>(null);
  const t0 = useRef(0);
  const notes = useRef<PlayedNote[]>([]);
  const open = useRef(new Map<number, number>());
  useEffect(() => () => ctl.current?.abort(), []);
  const noteOn = (m: number, at = performance.now()) => {
    if (!t0.current) return;
    const b = (at - t0.current) / 1000 / beatS;
    open.current.set(m, b);
    notes.current.push({ beat: b, dur: 0.25, midi: m });
  };
  const noteOff = (m: number, at = performance.now()) => {
    const b = open.current.get(m);
    if (b === undefined) return;
    open.current.delete(m);
    const n = [...notes.current].reverse().find((x) => x.midi === m && x.beat === b);
    if (n) n.dur = Math.max(0.05, (at - t0.current) / 1000 / beatS - b);
  };
  useEffect(() => midi.onNote((m, on, at) => (on ? noteOn(m, at) : noteOff(m, at))));
  const hasMidi = midi.devices.length > 0;
  const played = verdicts.length;
  const finished = played >= items.length;
  const cleanN = verdicts.filter((v) => v.clean).length;
  const passed = finished && cleanN >= 2 && !verdicts.some((v) => !v.cardsPass);

  const start = async () => {
    const p = parseChart(text, meter);
    const sheet = buildRotationSheet(p, { tier, stats, meter, choruses: 1 });
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setRunning(true);
    const b = chartBacking(p, L.style, bpm, 1, meter);
    const total = p.bars * meter;
    const clicks: NoteEvent[] = Array.from({ length: total }, (_, k) => ({ midi: 96, start: (b.startBeat + k) * beatS, duration: 0.04, velocity: k % meter ? 0.16 : 0.26, perc: (k % meter ? 'click' : 'accent') as 'click' | 'accent' }));
    await piano.unlock();
    notes.current = [];
    open.current.clear();
    t0.current = performance.now() + 60 + b.startBeat * beatS * 1000;
    await piano.play([...b.events, ...clicks], b.length, c.signal).catch(() => {});
    const done = !c.signal.aborted;
    c.abort();
    t0.current = 0;
    setRunning(false);
    if (!done) return;
    const inTake = notes.current.filter((n) => n.beat >= -0.25 && n.beat <= total);
    const g = sheet ? gradeRotation(sheet, inTake, stats, new Date().toISOString()) : null;
    const score = g?.score ?? 0;
    const block: BlockTakeIn = { mode: 'check', course, level: item.level, key: item.key, notes: inTake.map((n) => ({ beat: n.beat, midi: n.midi, dur: n.dur })), bpm, bars: p.bars, score, midi: hasMidi, rid };
    const entry = await onTake({ ...improvTake('rotation', { score, notes: inTake.length, tier: blockTierOf(item.level) ?? 1, bpm, stats: g?.stats }), block });
    // a take that did not count (too few notes, not on MIDI) is not spent: the same solo again
    if (entry) setVerdicts((v) => [...v, entry]);
    setLast(entry ? 'ok' : 'none');
  };
  const v = verdicts[played - 1];

  return (
    <main className="panel-screen improv-studio improv-check" data-improv-check={t} data-check-item={i}>
      <header className="screen-head">
        <button className="icon-btn" onClick={() => (ctl.current?.abort(), onBack())} aria-label={tx.back}>
          <Icon k="back" />
        </button>
        <h1>
          {tx.title(t)} · <AxisName course={course} axis="improv" />
        </h1>
      </header>
      <p className="field-hint">{tx.how}</p>
      {!finished && (
        <>
          <p className="is-check-item" data-check-level={item.level} data-check-key={item.key}>
            <b>
              {tx.item} <bdi dir="ltr">{i + 1}</bdi> {tx.of} <bdi dir="ltr">{items.length}</bdi>
            </b>{' '}
            · {L.title[lang].replace(/ (in C|בדו)$/, '')} · <bdi dir="ltr">{kName(item.key)}</bdi>
          </p>
          <p className="ch-level-chart" dir="ltr">
            <bdi dir="ltr">{text}</bdi>
          </p>
        </>
      )}
      {last === 'none' && !running && <p className="no" data-check-verdict="none">{tx.notCounted}</p>}
      {last === 'ok' && v && !running && (
        <p className={v.clean ? 'ok' : 'no'} data-check-verdict={v.clean ? 'clean' : v.cardsPass ? 'almost' : 'not'}>
          <Icon k={v.clean ? 'check' : 'close'} size={14} /> {v.clean ? tx.clean : v.cardsPass ? tx.almost : tx.not}
        </p>
      )}
      {finished ? (
        <div className="is-result" data-check-result={passed ? 'pass' : 'fail'}>
          <p className={passed ? 'ok' : 'no'}>
            <Icon k={passed ? 'check' : 'close'} size={14} /> {passed ? tx.passed : tx.failed} · <bdi dir="ltr">{cleanN}/{items.length}</bdi>
          </p>
          <button className="btn primary" onClick={onBack} data-check-done="1">
            {tx.done}
          </button>
        </div>
      ) : running ? (
        <button className="btn primary" onClick={() => ctl.current?.abort()}>
          <Icon k="stop" /> {tx.stop}
        </button>
      ) : last === 'ok' && played > i ? (
        <button className="btn primary" onClick={() => (setI(played), setLast(null))} data-check-next="1">
          {tx.next}
        </button>
      ) : (
        <button className="btn primary" onClick={() => void start()} disabled={!hasMidi} data-check-start="1">
          <Icon k="play" /> {tx.start}
        </button>
      )}
      {!hasMidi && !finished && <small className="field-hint">{tx.midi}</small>}
    </main>
  );
}

/** The brief before the improvisation round (the announcement, SPEC-SKILLS-FIX §1.9 `roundBriefBlock`; the same card as
 *  the Sight-reading round's brief, FreshRound.tsx): what it asks, what passes, how long; Start or Not now. */
export function ImprovRoundBrief({ tier, lang, onStart, onSkip }: { tier: number; lang: Lang; onStart: () => void; onSkip: () => void }) {
  const he = lang === 'he';
  return (
    <Card title={he ? 'סבב עלייה' : 'Promotion round'} caption={
        <>
          <bdi dir="ltr">Improvisation</bdi> · {levelWord(tier, lang)}
        </>
      } className="rs-gate" data-improv-round-brief={tier}>
      <ul>
        <li>{he ? '3 סולואים קצרים בסולמות חדשים, כורוס אחד כל אחד.' : '3 short solos on new keys, one chorus each.'}</li>
        <li>{he ? 'עם ספירה, קליק ולהקה. מנגנים במקלדת MIDI.' : 'With count-in, click and the band. Play on your MIDI keyboard.'}</li>
        <li>{he ? 'עוברים עם 2 נקיים מתוך 3, בלי כלל שנשבר. כל אחד פעם אחת.' : 'Pass: 2 of 3 clean, no rule broken. Each once.'}</li>
        <li>{he ? 'כ־3 דקות.' : 'About 3 min.'}</li>
      </ul>
      <div className="rs-gate-act">
        <Button size="lg" variant="primary" block onClick={onStart} data-improv-round-start="1">
          {he ? 'להתחיל' : 'Start'}
        </Button>
        <Button size="md" variant="ghost" block onClick={onSkip} data-improv-round-skip="1">
          {he ? 'לא עכשיו' : 'Not now'}
        </Button>
      </div>
    </Card>
  );
}
