// MOCKUP, dev only (#/dev/rings?lang=he|en&c=a|b|c|d|looks&s=before|take|after&look=violet|yellow|ring&keys=1&answers=0|1&today=1):
// owner 2026-12-24, the notes to land on marked on the lead sheet at their beat, instead of on the static keyboard. Real
// stages, the real staff (ScoreView), the real take frame and result strip; only the marks (landingMarks.tsx), the legend line
// and the small keyboard are new. The played line is a mechanical walk along the scale from landing to landing, not composed.
// c: a = a chord note as each chord starts (I–IV–V), b = the 3rd of each chord (ii–V–I), c = two chords a bar (landings on beats
// 1 and 3), d = a written scale switch (its first changed note). today=1: the product's own take screen with the same take.
import { useEffect, useMemo, type ReactNode } from 'react';
import '../../engine/topics';
import { generate } from '../../engine/drills/generate';
import { analyzeTake } from '../../engine/drills/analyze';
import { sigOf } from '../../engine/drills/exerciseSig';
import type { Drill, DrillSpec, PlayedNote } from '../../engine/drills/types';
import { STAGES } from '../../engine/improv/stageLadder';
import { classifyNotes } from '../../engine/improv/stageMeasure';
import { barRoles, handKeys, passLines, taskSentence } from '../../engine/improv/stageTask';
import { fifthsOfSig, noteName, transcriptOf } from '../../engine/improv/transcript';
import { takeWords } from '../../engine/resultWords';
import { drillPiece } from '../../engine/notation/drillPiece';
import type { NoteMark } from '../../engine/noteMarks';
import { ImproTake } from '../ImproTake';
import { marksOf, overlayOf, TxHead } from '../ImprovTranscript';
import { KeysPad, type KeyDot } from '../Instrument';
import { ScoreView } from '../ScoreView';
import { Icon } from '../icons';
import { useWide } from '../pageRoom';
import { Button, Legend, ResultStrip, Segmented, TakeLine, TakeToggle, type LegendItem } from '../kit';
import { ExerciseSignature } from '../kit/signature';
import { beatX, landingLayer, landings, Cross, LandShape, Tick, type Landing, type LandLook, type LandState } from './landingMarks';

type Lang = 'en' | 'he';
type Case = 'a' | 'b' | 'c' | 'd';
type Phase = 'before' | 'take' | 'after';
const bd = (s: ReactNode) => <bdi dir="ltr">{s}</bdi>;

const TXT = {
  land: {
    a: { en: 'Land here, any octave', he: 'נחתו כאן על אחד מאלה, בכל אוקטבה' },
    b: { en: 'Land here, any octave', he: 'נחתו כאן על הצליל הזה, בכל אוקטבה' },
    c: { en: 'Land here, any octave', he: 'נחתו כאן על אחד מאלה, בכל אוקטבה' },
    d: { en: 'The first note that changes in the new scale', he: 'הצליל הראשון שמשתנה בסולם החדש' },
  },
  hit: { en: 'Landed', he: 'נחתתם' },
  miss: { en: 'Not landed', he: 'לא נחתתם' },
  hitD: { en: 'Played right', he: 'נוגן נכון' },
  missD: { en: 'Missed', he: 'הוחמץ' },
  keys: { en: 'Show the keyboard', he: 'להציג מקלדת' },
  keysNow: { en: 'Notes of', he: 'הצלילים של' },
  pass: { en: 'To pass:', he: 'כדי לעבור:' },
  ready: { en: 'Ready', he: 'מוכנים' },
  again: { en: 'Again', he: 'שוב' },
  why: { en: 'Why?', he: 'למה?' },
  count: { en: 'Count-in 1 bar', he: 'ספירה: תיבה אחת' },
  read: { en: 'Read from the staff', he: 'קוראים מהחמשה' },
} as const;

/** Dev styles: the sheet's own slashes stand where the notes will stand (today they are spread evenly, off the beats). */
const CSS = `
:root:root:root[data-taking] [data-rings].app, :root:root:root [data-rings].app:has(.rg-looks) { max-width: 1290px; width: 100%; }
:root:root:root [data-rings] main:has(.rg-looks) { max-width: none; width: 100%; }
:root:root[data-taking] [data-rings] :is(main, .drill-run) { max-width: none; width: 100%; }
[data-rings] .rg-look .tx-role text { display: none; }
:root:root:root [data-rings] .rg-look .tx-card { padding: 0; border: 0; }
@media (min-width: 1024px) { :root:root:root [data-rings].app:not(:has(.rg-looks)) { max-width: 1060px; width: 100%; } :root:root:root [data-rings] :is(main, .drill-run) { max-width: none; width: 100%; } }
:root:root:root[data-taking] [data-rings].app.app { max-width: 1290px; }
[data-rings] .impro.rg .tx-slash, [data-rings] .rg-look .tx-slash { display: none; }
[data-rings] .rg-slash { fill: var(--ink); }
[data-rings] .rg-foot { display: grid; gap: var(--space-4); align-items: center; }
[data-rings] .rg-line { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3) var(--space-8); }
[data-rings] .rg-line .k-legend { margin: 0; font-size: var(--fs-lg); font-weight: 600; color: var(--ink); justify-content: flex-start; line-height: 1.3; }
[data-rings] .rg-line .k-legend-1 .k-legend-i { white-space: normal; }
[data-rings] .rg-pass { margin: 0; font-size: var(--fs-md); line-height: 1.4; color: var(--ink-soft); }
[data-rings] .rg-start { display: flex; align-items: center; justify-content: center; gap: var(--space-6); font-size: var(--fs-md); font-weight: 600; }
[data-rings] .rg-chord { font-family: var(--font); font-weight: 700; fill: var(--ink); }
[data-rings] .rg-pad { width: min(100%, 620px); }
[data-rings] .rg-pad p { margin: 0 0 var(--space-2); font-size: var(--fs-sm); font-weight: 600; color: var(--ink-soft); }
[data-rings] .rg-key-name { font-family: var(--font); font-weight: 700; fill: var(--kd-violet); }
[data-rings] .rg-cursor { stroke: var(--lemon); stroke-width: 4; stroke-linecap: round; }
[data-rings] .rg-room { height: 140px; }
[data-rings] .rg-written .score-view { padding-bottom: 24px; }
[data-rings] .rg-looks { display: grid; gap: var(--space-5); }
[data-rings] .rg-look { display: grid; gap: var(--space-2); }
[data-rings] .rg-look h3 { margin: 0; font-size: var(--fs-lg); color: var(--ink); }
[data-rings] .rg-look .tx-card { border-radius: var(--radius-lg); background: var(--score-paper); }
@media (min-width: 1024px) { [data-rings] .rg-line .k-legend-1 .k-legend-i { white-space: nowrap; } }
@media (max-width: 1023px) {
  [data-rings] .rg-line .k-legend { font-size: var(--fs-md); }
  [data-rings] .rg-start { flex-wrap: wrap; white-space: nowrap; }
  [data-rings] .rg-start .k-primary { width: 100%; }
  [data-rings] .rg-pass { font-size: var(--fs-sm); }
}`;

const CASES: Record<Exclude<Case, 'd'>, { code: string; key: number; bpm: number; target: number; title: string }> = {
  a: { code: '2b', key: 6, bpm: 96, target: 112, title: 'I–IV–V · G♭' },
  b: { code: '3d', key: 0, bpm: 96, target: 120, title: 'ii–V–I · C' },
  c: { code: '5b', key: 10, bpm: 110, target: 160, title: 'Rhythm changes A · B♭' },
};

function drillOf(c: Exclude<Case, 'd'>): Drill {
  const i = STAGES.findIndex((s) => s.code === CASES[c].code);
  const st = STAGES[i];
  const d = generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key: CASES[c].key, tempo: st.tempo[0] } as DrillSpec);
  if (c !== 'b') return d;
  // (the single target: the rule "the 3rd on beat 1" on the ii–V–I)
  const g = d.goal.stage!;
  const third = (s: (typeof g.scales)[number]) => s.cts.filter((pc) => [3, 4].includes((((pc - s.root) % 12) + 12) % 12));
  const targets = g.scales.filter((s, k) => !k || g.scales[k - 1].sym !== s.sym).map((s) => ({ at: s.at, pcs: third(s) }));
  return { ...d, goal: { ...d.goal, improv: { ...d.goal.improv!, cards: ['three-on-one', 'inside'] }, stage: { ...g, targets } } };
}

/** The line played: at each landing one of its notes (the middle one; `miss`: a scale step off it; `low`: an octave lower),
 *  between them the scale, step by step towards the next landing. */
function walk(d: Drill, marks: readonly Landing[], o: { miss: readonly number[]; low: readonly number[] }): PlayedNote[] {
  const g = d.goal.stage!;
  const ms = 60000 / d.startBpm;
  const scaleAt = (b: number) => g.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6) ?? g.scales[g.scales.length - 1];
  const key = new Set([0, 2, 4, 5, 7, 9, 11].map((i) => (i + fifthsOfSig(d.keySig) * 7 + 84) % 12));
  const ok = (p: number, b: number) => scaleAt(b).pcs.includes(((p % 12) + 12) % 12) && (key.has(((p % 12) + 12) % 12) || !scaleAt(b).pcs.some((x) => key.has(x)));
  const land = marks.map((m, k) => {
    let p = m.midis[Math.floor(m.midis.length / 2)];
    if (o.low.includes(k)) p -= 12;
    if (o.miss.includes(k)) {
      const t = g.targets![k].pcs;
      do p++;
      while (!ok(p, m.beat) || t.includes(p % 12));
    }
    return p;
  });
  const out: PlayedNote[] = [];
  marks.forEach((m, k) => {
    const to = marks[k + 1]?.beat ?? d.beats;
    const next = land[k + 1] ?? land[k];
    // (a chord that goes on for a second bar: a bar of rest between two phrases)
    const n = Math.min(d.meter || 4, Math.round(to - m.beat));
    let was = -1;
    for (let j = 0; j < n; j++) {
      let p = j ? Math.round(land[k] + ((next - land[k]) * j) / n + (j % 2 ? 2 : -1)) : land[k];
      if (j) while (!ok(p, m.beat + j) || p === was) p++;
      was = p;
      out.push({ pitch: p, on: (m.beat + j) * ms, off: (m.beat + j + 0.92) * ms, vel: 74 } as PlayedNote);
    }
  });
  return out;
}

const Mark = ({ look, state, wide = false }: { look: LandLook; state: LandState; wide?: boolean }) => (
  <svg width={wide ? 40 : 34} height="22" viewBox="0 0 34 22" className="tx-mk" aria-hidden="true">
    <LandShape look={look} state={state} x={17} y={11} w={28} sp={14} single />
    {state === 'hit' && <ellipse cx="17" cy="11" rx="5.4" ry="4" transform="rotate(-20 17 11)" fill="var(--ink)" />}
  </svg>
);
const Badge = ({ ok }: { ok: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" className="tx-mk" aria-hidden="true">
    <circle cx="10" cy="10" r={ok ? 8 : 7.4} fill={ok ? 'var(--fb-right)' : 'var(--card)'} stroke={ok ? 'none' : 'var(--fb-wrong)'} strokeWidth="1.8" />
    <path d={ok ? 'M6 10.3l2.9 2.9l5.2-6' : 'M7 7l6 6M13 7l-6 6'} fill="none" stroke={ok ? '#fff' : 'var(--fb-wrong)'} strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);
function legendOf(c: Case, s: Phase, look: LandLook, lang: Lang, answers: boolean): LegendItem[] {
  const it: LegendItem[] = [{ mark: <Mark look={look} state="open" />, label: TXT.land[c][lang], id: 'land' }];
  if (s === 'before' || !answers) return it;
  const two: LegendItem[] = [
    { mark: <Badge ok />, label: TXT[c === 'd' ? 'hitD' : 'hit'][lang], id: 'hit' },
    { mark: <Badge ok={false} />, label: TXT[c === 'd' ? 'missD' : 'miss'][lang], id: 'miss' },
  ];
  return s === 'after' ? [...two, ...(c === 'd' ? [] : [{ mark: <TxHead c="out" />, label: lang === 'he' ? 'לא לפי הכללים' : 'Not by the rules', id: 'out' }])] : [...it, ...two];
}

/** The lead sheet with its landings. */
function Sheet({ d, played, beat, look, lang, answers, held, bars, symbolsAtBeats, plain }: { d: Drill; played: readonly PlayedNote[]; beat: number; look: LandLook; lang: Lang; answers: boolean; held: boolean; bars?: number; symbolsAtBeats?: boolean; plain?: boolean }) {
  const wide = useWide();
  const g = d.goal.stage!;
  const meter = d.meter || 4;
  const fifths = fifthsOfSig(d.keySig);
  const ms = 60000 / d.startBpm;
  const roles = useMemo(() => barRoles(d), [d]);
  const marks = useMemo(() => landings(g.targets ?? [], fifths), [g, fifths]);
  const heard = useMemo(() => classifyNotes({ ...g, feel: 'straight' }, played.filter((n) => held || n.on / ms < beat + 0.05).map((n) => ({ beat: n.on / ms, dur: ((n.off ?? n.on) - n.on) / ms, midi: n.pitch }))), [g, played, beat, held, ms]);
  const t = useMemo(() => transcriptOf({ ...g, feel: 'straight' }, heard, { meter, fifths, mode: 'live', live: true, colours: held }), [g, heard, meter, fifths, held]);
  const now = held ? d.beats : beat;
  const states: Landing[] = marks.map((m, k) => {
    const n = heard.find((x) => Math.abs(x.beat - m.beat) <= 0.25);
    const past = m.beat <= now + 0.05 && now >= 0;
    if (past) return n && g.targets![k].pcs.includes(n.midi % 12) ? { ...m, state: 'hit', played: n.midi } : { ...m, state: 'missed' };
    return { ...m, state: now >= 0 && !plain && marks.findIndex((x) => x.beat > now + 0.05) === k ? 'next' : 'open' };
  });
  // (a note at a landing that is not one asked for: red, though the scale has it)
  const heads = marksOf(t);
  if (held) states.forEach((m) => m.state === 'missed' && t.piece.notes.forEach((n, i) => Math.abs(n.start - m.beat) < 0.26 && heads.set(i, 'wrong')));
  const colour = t.colour.map((c, i) => (heads.get(i) === 'wrong' ? ('out' as const) : c));
  const line = bars ?? (wide ? 4 : 2);
  const per = bars ?? (wide ? 8 : 4);
  const from = held || beat < 0 ? 0 : Math.floor(Math.floor(beat / meter) / per) * per;
  const to = Math.min(t.bars, from + per) - 1;
  const hasNote = new Set(t.piece.notes.map((n) => n.bar));
  const at = t.piece.notes.map((n) => ({ bar: n.bar, at: n.start }));
  const ringBeats = new Set(marks.map((m) => m.beat));
  const base = overlayOf({ ...t, colour }, { sel: null, now: null, cursor: null, lang, roles, big: line < 4, stand: wide && (held || beat >= 0) });
  return (
    <div className="tx-live">
      <section className="tx-card k-card">
        <div className="tx-sheet" data-rg-sheet={`${from + 1}-${to + 1}`}>
          <ScoreView
            piece={t.piece}
            grand={false}
            from={from}
            to={to}
            barsPerLine={line}
            units={line >= 4 ? 220 : wide ? 240 : 195}
            lang={lang}
            marks={heads}
            timeSig={from === 0}
            chordRow={!symbolsAtBeats}
            noRest={new Set(roles.flatMap((r, b) => (r === 'improvise' && !hasNote.has(b) ? [b] : [])))}
            overlay={(c) => {
              const cur = beat >= 0 && !held && !plain ? beatX(c, meter, at, beat) : null;
              return [
                ...base(c),
                ...landingLayer(c, { marks: states, look, fifths, meter, notes: at, answers, symbols: symbolsAtBeats ? g.scales.map((x) => ({ beat: x.at, sym: x.sym })) : [], symY: wide ? 29 : 17 }),
                ...Array.from({ length: (to - from + 1) * meter }, (_, k) => from * meter + k)
                  .filter((b) => !ringBeats.has(b) && !hasNote.has(Math.floor(b / meter)))
                  .map((b) => {
                    const p = beatX(c, meter, at, b);
                    return p && <path key={`s${b}`} className="rg-slash" d={`M${p.x - 7} ${p.top + 29}l10 -18h4l-10 18z`} />;
                  }),
                ...(symbolsAtBeats
                  ? g.scales
                      .filter((s, k) => !k || g.scales[k - 1].sym !== s.sym || s.at % meter === 0)
                      .map((s) => {
                        const p = beatX(c, meter, at, s.at);
                        return p && <text key={`c${s.at}`} className="rg-chord" fontSize={15} x={p.x - 9} y={p.top - (wide ? 24 : 12)}>{s.sym.replace(/b/g, '♭').replace(/#/g, '♯')}</text>;
                      })
                  : []),
                cur && <line key="cur" className="rg-cursor" x1={cur.x} x2={cur.x} y1={cur.top - 8} y2={cur.top + 48} />,
              ];
            }}
            {...(wide && !bars && (held || beat >= 0) ? { fitNext: 'whole' as const, writing: true } : {})}
          />
        </div>
      </section>
    </div>
  );
}

/** V2: the small keyboard of the chord sounding now, only the notes to land on. */
function SmallKeys({ d, beat, lang }: { d: Drill; beat: number; lang: Lang }) {
  const k = handKeys(d, Math.max(0, beat));
  if (!k) return null;
  const f = fifthsOfSig(d.keySig);
  const dots: KeyDot[] = [...k.target, ...k.target.map((m) => m + 12)].filter((m) => m <= 83).map((m) => ({ m, kind: 'now', hand: 'R', text: noteName(m, f) }));
  return (
    <div className="rg-pad impro" data-rg-pad={k.sym}>
      <p>
        {TXT.keysNow[lang]} {bd(k.sym.replace(/b/g, '♭'))}
      </p>
      <KeysPad className="kd" lo={60} hi={83} dots={dots} label={lang === 'he' ? 'המקלדת של האקורד' : 'The chord’s keys'} />
    </div>
  );
}

const Frame = ({ lang, taking, children }: { lang: Lang; taking: boolean; children: ReactNode }) => {
  useEffect(() => {
    document.documentElement.toggleAttribute('data-taking', taking);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, [taking, lang]);
  return (
    <div className="app" dir={lang === 'he' ? 'rtl' : 'ltr'} lang={lang} data-rings="1">
      <style>{CSS}</style>
      {children}
    </div>
  );
};

export function RingsGallery() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const lang = (q.get('lang') as Lang) ?? 'he';
  const c = (q.get('c') ?? 'a') as Case | 'looks';
  const s = (q.get('s') ?? 'before') as Phase;
  const look = (q.get('look') ?? 'violet') as LandLook;
  const answers = s === 'after' || q.get('answers') !== '0';
  if (c === 'looks') return <Looks lang={lang} />;
  if (c === 'd') return <Switch lang={lang} s={s} look={look} />;
  return <Take c={c} lang={lang} s={s} look={look} keys={q.get('keys') === '1'} answers={answers} today={q.get('today') === '1'} beat={Number(q.get('beat') ?? (c === 'c' ? 7.5 : 11.5))} />;
}

function TakeHead({ d, title, bpm, target, lang, before }: { d: Drill; title: string; bpm: number; target: number; lang: Lang; before?: boolean }) {
  const sig = sigOf(d);
  return <TakeLine sig={sig ? <ExerciseSignature sig={sig} lang={lang} size="take" /> : undefined} what={title} bpm={bpm} target={target} toggle={before ? undefined : <TakeToggle paused={false} lang={lang} onToggle={() => {}} />} />;
}

function Take({ c, lang, s, look, keys, answers, today, beat }: { c: Exclude<Case, 'd'>; lang: Lang; s: Phase; look: LandLook; keys: boolean; answers: boolean; today: boolean; beat: number }) {
  const k = CASES[c];
  const d = useMemo(() => ({ ...drillOf(c), startBpm: k.bpm }), [c, k.bpm]);
  const marks = useMemo(() => landings(d.goal.stage!.targets ?? [], fifthsOfSig(d.keySig)), [d]);
  const played = useMemo(() => walk(d, marks, c === 'a' ? { miss: [2, 4], low: [5] } : { miss: [2], low: [] }), [c, d, marks]);
  const m = useMemo(() => (s === 'after' ? analyzeTake(d, k.bpm, played) : null), [d, k.bpm, played, s]);
  const w = m ? takeWords(m, { notes: false }) : null;
  const ms = 60000 / k.bpm;
  const wide = useWide();
  const now = s === 'take' ? beat : -1;
  const pass = passLines(d).filter((x) => x.id !== 'inside').slice(0, 2);
  const strip = s === 'after' && w && (
    <ResultStrip lang={lang} verdict={w.verdict} line={w.line?.[lang]} count={w.count?.[lang] ?? null} next={{ ask: { what: { en: 'Same task', he: 'אותה משימה' }, bpm: k.bpm, unit: '♩', noClick: false }, how: 'auto', input: 'keys', onGo: () => {}, clock: () => ({ left: 2600, total: 4000 }) }}>
      <Button size="sm" variant="ghost">{TXT.again[lang]}</Button>
      <Button size="sm" variant="ghost">{TXT.why[lang]}</Button>
    </ResultStrip>
  );
  const start = s === 'before' && (
    <div className="rg-start">
      <span>{TXT.count[lang]}</span>
      <Segmented size="sm" label={TXT.count[lang]} value="1" onChange={() => {}} options={[{ id: '1', label: '1' }, { id: '2', label: '2' }]} />
      {bd(`♩ = ${k.bpm}`)}
      <Button variant="primary" size="md" icon={<Icon k="play" size={18} />}>{TXT.ready[lang]}</Button>
    </div>
  );
  return (
    <Frame lang={lang} taking={s !== 'before'}>
      <main className="drills-screen k-tf" data-drills="run" data-shot="rings">
        <div className="drill-run k-tf k-tf-keep">
          <TakeHead d={d} title={k.title} bpm={k.bpm} target={k.target} lang={lang} before={s === 'before'} />
          {today ? (
            <ImproTake drill={d} heard={s === 'before' ? null : played.map((n) => ({ beat: n.on / ms, midi: n.pitch, dur: 0.92 })).filter((n) => s === 'after' || n.beat < beat + 0.05)} beat={now} lang={lang} colours={false} onColours={() => {}} held={s === 'after'} />
          ) : (
            <section className="impro rg" data-impro={d.goal.stage!.code} data-impro-taking={s !== 'before' ? '1' : undefined}>
              <h2 className="impro-task">{taskSentence(d)[lang]}</h2>
              <Sheet d={d} played={s === 'before' ? [] : played} beat={now} look={look} lang={lang} answers={answers} held={s === 'after'} symbolsAtBeats={c === 'c'} />
              <div className="rg-foot">
                <div className="rg-line">
                  <Legend inline lang={lang} items={legendOf(c, s, look, lang, answers)} />
                  {!keys && s === 'before' && (
                    <Button size="sm" variant="tonal">{TXT.keys[lang]}</Button>
                  )}
                </div>
                {keys && s !== 'after' && <SmallKeys d={d} beat={now} lang={lang} />}
                {s === 'before' && (wide || !keys) && (
                  <p className="rg-pass">
                    <b>{TXT.pass[lang]}</b> {pass.map((x) => x[lang]).join(' · ')}
                  </p>
                )}
              </div>
            </section>
          )}
          {start}
          {strip}
          {/* the result strip's room is kept during the take: the page is laid out once, nothing moves when the take ends */}
          {s === 'take' && !today && wide && !keys && <div className="k-legend-1 rg-room" aria-hidden="true" />}
        </div>
      </main>
    </Frame>
  );
}

/** Case D: written music. The first note that differs in the new scale. */
function Switch({ lang, s, look }: { lang: Lang; s: Phase; look: LandLook }) {
  const wide = useWide();
  const d = useMemo(() => generate({ family: 'k-switch', kind: 'sw-pair', hands: 'R', option: 0, key: 0, tempo: 72 } as DrillSpec), []);
  // (the hand that plays, alone; its notes found again by their place)
  const piece = useMemo(() => {
    const p = drillPiece(d).piece;
    return { ...p, notes: p.notes.filter((n) => n.hand === 'R') };
  }, [d]);
  const tells = piece.notes.flatMap((n, i) => (d.notes.some((x) => (x as { keyNote?: unknown }).keyNote && x.pitch === n.midi && Math.abs(x.beat - n.start) < 0.01) ? [i] : []));
  const per = wide ? 8 : 4;
  const cur = 18.5;
  const state = (i: number): LandState => (s === 'before' ? 'open' : s === 'take' ? (piece.notes[i].start > cur ? (tells.find((x) => piece.notes[x].start > cur) === i ? 'next' : 'open') : 'hit') : tells.indexOf(i) === 1 ? 'missed' : 'hit');
  const marks = new Map<number, NoteMark>(s === 'after' ? piece.notes.map((_, i) => [i, state(i) === 'missed' && tells.includes(i) ? 'wrong' : 'ok'] as [number, NoteMark]) : []);
  return (
    <Frame lang={lang} taking={s !== 'before'}>
      <main className="drills-screen k-tf" data-drills="run" data-shot="rings">
        <div className="drill-run k-tf k-tf-keep">
          <TakeHead d={d} title={d.title[lang]} bpm={72} target={100} lang={lang} />
          <section className="impro">
            <div className="tx-sheet rg-written">
              <ScoreView
                piece={piece}
                grand={false}
                from={0}
                to={per - 1}
                barsPerLine={wide ? 4 : 1}
                units={wide ? 220 : 340}
                lang={lang}
                marks={marks}
                overlay={(c) => tells.map((i) => {
                  const h = c.head(i);
                  if (!h) return null;
                  const st = state(i);
                  return (
                    <g key={i} style={{ mixBlendMode: st === 'hit' || st === 'missed' ? undefined : 'multiply' }} data-land={piece.notes[i].start}>
                      <g style={{ mixBlendMode: 'multiply' }}><LandShape look={look} state={st} {...(noteName(piece.notes[i].midi, 0).includes('♯') ? { x: h.x + 2.5, w: 31 } : { x: h.x, w: 22 })} y={h.y} sp={h.sp} single /></g>
                      {st === 'hit' && <Tick x={h.x + 2} y={h.top + 66} />}
                      {st === 'missed' && <Cross x={h.x} y={h.top + 66} />}
                    </g>
                  );
                })}
                {...(wide ? { fitNext: 'whole' as const } : {})}
              />
            </div>
            <div className="rg-line">
              <Legend inline lang={lang} items={legendOf('d', s, look, lang, true)} data-rg-legend="d" />
            </div>
          </section>
        </div>
      </main>
    </Frame>
  );
}

/** The three looks on the same bars, beside real half and whole notes. */
function Looks({ lang }: { lang: Lang }) {
  const a = useMemo(() => drillOf('a'), []);
  const b = useMemo(() => drillOf('b'), []);
  const names: Record<LandLook, { en: string; he: string }> = { ring: { en: '1. Ring', he: '1. עיגול' }, yellow: { en: '2. Yellow patch, no outline', he: '2. כתם צהוב, בלי מסגרת' }, violet: { en: '3. Violet patch, no outline', he: '3. כתם סגול, בלי מסגרת' } };
  const wide = useWide();
  const one = (d: Drill, look: LandLook) => {
    const f = fifthsOfSig(d.keySig);
    const ms = 60000 / d.startBpm;
    const m = landings(d.goal.stage!.targets ?? [], f);
    // bar 1 as asked; bar 2 landed on with a half note (I–IV–V) or a whole note (ii–V–I)
    const p = (d === a
      ? [{ pitch: m[1].midis[1], on: 4 * ms, off: 5.95 * ms, vel: 70 }, { pitch: m[1].midis[0], on: 6 * ms, off: 7.95 * ms, vel: 70 }]
      : [{ pitch: m[1].midis[0], on: 4 * ms, off: 7.95 * ms, vel: 70 }]) as PlayedNote[];
    return <Sheet d={d} played={p} beat={7.9} look={look} lang={lang} answers={false} held={false} bars={2} plain />;
  };
  return (
    <Frame lang={lang} taking={false}>
      <main className="drills-screen" data-shot="rings">
        <div className="rg-looks">
          {(['ring', 'yellow', 'violet'] as const).map((l) => (
            <div key={l} className="rg-look">
              <h3>{names[l][lang]}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: wide ? '1fr 1fr' : '1fr', gap: 'var(--space-5)' }}>
                {one(a, l)}
                {one(b, l)}
              </div>
            </div>
          ))}
        </div>
      </main>
    </Frame>
  );
}
