// My charts (SPEC-0.48 §P2): type chord symbols, get a backing track in a style, key and tempo — loop it and play
// along. Charts are kept in the settings (synced with the profile). Templates are free progressions, not songs.

import { Icon } from './icons';
import { useClockBeat, useTakeClock } from './useTakeClock';
import type { NoteEvent } from '../engine/lesson';
import { debrief } from '../engine/improvCoach';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RHYTHMS, RHYTHM_NAME, STRIDES, VOICINGS, VOICING_NAME, chartKind, type ChartMode, type ChartVoicing, type CompRhythm } from '../engine/drills/chartDrills';
import { CHART_STYLES, CHART_TEMPLATES, STYLE_NAME, chartBacking, chordAtBeat, parseChart, sliceChart, transposeChart, type ChartStyle } from '../engine/charts';
import type { Settings } from '../storage/progress';
import { piano, SIMULATED } from './services';
import { framesFromNotes, improvReportBy, type ImprovReport } from '../engine/perform';
import { BleedGate } from '../engine/bleed';
import { BrowserPitchCapture } from '../speech/pitchCapture';
import type { SungFrame } from '../engine/sing';
import { useHeadphones } from './Perform';
import { segmentNotes } from '../engine/memory';
import { midi } from '../speech/midi';
import { keysByMidi } from '../speech/inputSource';
import { MODE_NAMES, type ModeId } from '../engine/modes';
import { chordScales } from '../engine/voicing';
import { BAR_SCALES, RULE_NAME, challengeOf, checkRules, type PlayedNote, type RuleSet, type RulesReport } from '../engine/improvRules';
import { LeadSheetImport, RulesPanel } from './ImprovRules';
import { improvCaptureOpts } from '../engine/drills/bassNiche';
import { irealStyle, type LeadSheet } from '../engine/leadsheet';
import { ListenIcons, ListenOriginal } from './ListenOriginal';
import { OfficialEmbed } from './OfficialEmbed';
import { POP_STARTER, PD_TUNES } from '../content/realMusic';
import { tuneChart, tuneIdOfChart } from '../engine/realTunes';
import { keyUp, referenceOf } from '../content/references';
import { ScoreView } from './ScoreView';
import { ChartPrefsProvider } from './ChartPrefs';
import { chartPieceOfBars } from '../engine/drills/chartCells';
import { KeepButton } from './encore/bits';
import { keepPhrase } from '../engine/encore/takeSource';
import { keepChartTake } from './recKeep';
import { recordingPrefs } from '../storage/recordings';
import { spansOfChart } from '../engine/ruleCards';
import { lickFits, takeUses, type LickUse } from '../engine/vocab';
import { type Lick } from '../engine/licks';
import { LicksFound, type FoundUses } from './LicksFound';
import { compOnTime } from '../engine/compByEar';

/** The player's vocabulary in Improvise (SPEC-LICKS-IN-IMPROV, phase 4): the pool, today's lick, the usage log. */
export interface VocabCtx {
  pool: Lick[];
  today: Lick | null;
  log?: LickUse[];
  /** Phase 8: per lick, the keys it is closed in (the "new key" card). */
  closed?: Record<string, number[]>;
  /** The uses found in a take (booked by the app: the log, the review) and their XP. */
  onUses?: (uses: LickUse[], xp: number) => void;
  /** The timing tolerance of a clean use (beats; lickDetect.lickTimingTol by the improvisation tier). */
  tol?: number;
}

export interface MyChart {
  id: string;
  title: string;
  text: string;
  style: ChartStyle;
  bpm: number;
  /** Improvising under rules (owner 2026-11-08): a scale per chart bar (absent = the chord's usual scale) and the rules. */
  scales?: Record<number, ModeId>;
  rules?: RuleSet;
  /** The tune from an imported lead sheet (b = beat, d = length in beats, m = MIDI): the head, played before the solo. */
  melody?: { b: number; d: number; m: number }[];
  /** An improvisation level this chart came from (best scores are kept per level). */
  level?: string;
  /** The standard (standards.ts id) this chart came from: its reference recordings are linked (owner 2026-11-11). */
  std?: string;
  /** Opened from a lick page ("use it in improvisation"): today's lick is this lick (phase 4). */
  lick?: string;
}

/** The pitch class of a chart's first chord root (null when it has none). */
import { firstRootPc } from './chartRoot';
import { ReportButton } from './ReportProblem';
import { STANDARDS, STANDARD_GROUPS, standardById, type StandardGroup, chartText } from '../engine/standardsLib';
import { ChartTake } from './ChartTake';
import { LiveLeadSheet, TakeTranscript, encoreSender, usePhraseBook, type PhraseBook } from './ImprovTranscript';
import { useTxColours } from './ChartPrefs';
import { chartKeyOf, openGoal } from '../engine/improv/transcript';
import { pickableForChart } from '../engine/drills/variationAxes';
import type { EncoreSrc } from '../engine/improv/sendToEncore';
import { moved, refHome } from '../engine/stdKey';
import { fifthsOf } from '../engine/piece/fromChart';
import { classifyNotes, type CapturedNote } from '../engine/improv/stageMeasure';
import type { PassLike } from '../engine/practice/keyState';
export { firstRootPc };

const RX = {
  en: { rules: 'Rules', notes: 'Notes', intervals: 'Intervals', rhythm: 'Rhythm', free: 'Free', barScale: 'Scale for bar', auto: 'Auto', result: 'Rules kept', where: 'Bars with breaks are marked', midi: 'MIDI keyboard' },
  he: { rules: 'כללים', notes: 'צלילים', intervals: 'מרווחים', rhythm: 'קצב', free: 'חופשי', barScale: 'סולם לתיבה', auto: 'אוטומטי', result: 'עמידה בכללים', where: 'תיבות עם חריגות מסומנות', midi: 'מקלדת MIDI' },
};

const IMP = {
  en: { go: 'Improvise', hint: 'Sing or play one line over the chart (microphone). The first bar is for listening.', listen: 'Listen…', now: 'Now play!', score: 'Score', strong: 'Chord tones on strong beats', ending: 'Ends on a chord tone', rhythm: 'Rhythmic variety', range: 'Range (semitones)', approach: 'Half-step approaches', headphones: 'Headphones', tips: { strong: 'Land on a chord tone (1, 3, 5, 7) on beats 1 and 3.', ending: 'End on a note of the last chord.', rhythm: 'Mix long and short notes — and leave some space.', range: 'Use more of your range: climb and fall.', approach: 'Slide into chord tones from a half step above or below.' } },
  he: { go: 'לאלתר', hint: 'שירו או נגנו קו אחד מעל המהלך (מיקרופון). התיבה הראשונה להקשבה.', listen: 'מקשיבים…', now: 'עכשיו לנגן!', score: 'ציון', strong: 'צלילי אקורד בפעמות חזקות', ending: 'סיום על צליל אקורד', rhythm: 'גיוון קצבי', range: 'מנעד (חצאי טונים)', approach: 'גישות בחצי טון', headphones: 'אוזניות', tips: { strong: 'נחתו על צליל אקורד (1, 3, 5, 7) בפעמות 1 ו־3.', ending: 'סיימו על צליל של האקורד האחרון.', rhythm: 'ערבבו צלילים ארוכים וקצרים — והשאירו מקום.', range: 'השתמשו ביותר מנעד: לעלות ולרדת.', approach: 'החליקו לצלילי אקורד מחצי טון מעל או מתחת.' } },
};

const TX = {
  en: { title: 'Play-along', mine: 'My charts', templates: 'Start from a progression', new: 'New chart', name: 'Name', chords: 'Chords — bars split by |, e.g. Dm7 G7 | Cmaj7 | %', bad: 'Not a chord:', play: 'Play', stop: 'Stop', save: 'Save', del: 'Delete', back: 'Back', key: 'Key', tempo: 'Tempo', drums: 'Drums', untitled: 'My chart', empty: 'No charts yet — start from a progression or a new chart.' },
  he: { title: 'נגינה עם להקה', mine: 'המהלכים שלי', templates: 'להתחיל ממהלך מוכר', new: 'מהלך חדש', name: 'שם', chords: 'אקורדים — תיבות מופרדות ב־|, למשל Dm7 G7 | Cmaj7 | %', bad: 'לא אקורד:', play: 'לנגן', stop: 'עצירה', save: 'שמירה', del: 'מחיקה', back: 'חזרה', key: 'סולם', tempo: 'טמפו', drums: 'תופים', untitled: 'המהלך שלי', empty: 'עדיין אין מהלכים — התחילו ממהלך מוכר או ממהלך חדש.' },
};

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

export function ChartsScreen({ settings, onChange, onBack, onImprov, onDrill, onMixer, initial, vocab, chartLearner, ruleAcquired }: { /** The learner's improvisation stage is acquired (varyAcquired, the Drills gate): the rules panel's textures and hand rules open. */ ruleAcquired?: () => boolean; /** SPEC-CHART-PLAYER §4: the learner's Comping level and passes (the coached take's keys and variants). */ chartLearner?: () => { level: number | null; passes: readonly PassLike[] } | null; /** The lick pool and today's lick (phase 4). */ vocab?: VocabCtx; settings: Settings; onChange: (p: Partial<Settings>) => void; onBack: () => void; onImprov?: (score: number, bpm: number, chords: number, level?: string, challenge?: string, /** The take's channel: the lead sheet in view (page, known) or hidden (from memory). */ channel?: 'page-known' | 'unaided', /** The played notes of a chart-player take (beats from the chart's first beat), for the block writer. */ take?: { notes: { beat: number; midi: number; dur: number }[]; text: string; bars: number; midi: boolean }) => void; onDrill?: (kind: string, stride: boolean) => void; onMixer?: () => void; initial?: () => MyChart | null }) {
  const lang = settings.uiLang;
  const tx = TX[lang];
  const mine = settings.myCharts ?? [];
  const [open, setOpen] = useState<MyChart | null>(() => initial?.() ?? null);
  // Opened on a piece (Repertoire's piece page, Improvise, a teacher's assignment): its Back returns there (phase 3).
  const [direct] = useState(() => !!open);
  /** SPEC-CHART-PLAYER §5: a standard's coached take (the hard-bar loop on the one piece coach). */
  const [coached, setCoached] = useState(false);
  const close = () => (direct ? onBack() : setOpen(null));
  const addSheets = (sheets: LeadSheet[]) => {
    const made: MyChart[] = sheets.map((l) => ({ id: newId(), title: l.title === 'Untitled' ? tx.untitled : l.title, text: l.text, style: l.meter === 3 ? 'waltz' : l.style ? (irealStyle(l.style) as ChartStyle) : 'swing', bpm: l.bpm && l.bpm > 30 ? l.bpm : 120, ...(l.melody ? { melody: l.melody.map((n) => ({ b: n.beat, d: n.dur, m: n.midi })) } : {}) }));
    onChange({ myCharts: [...made, ...mine].slice(0, 120) });
    if (made.length === 1) setOpen(made[0]);
  };
  // the improvisation transcript's Send to Encore (Play-along, owner 2026-12-21): the phrase into the learner's book
  const txPhrases = usePhraseBook(settings.lickBook, onChange);
  const coachStd = open?.std ? standardById(open.std) : undefined;
  if (open && coached && coachStd)
    return (
      <ChartPrefsProvider settings={settings} onSettings={onChange}>
        <ChartTake lang={lang} entry={coachStd} settings={settings} learner={chartLearner} onBack={() => setCoached(false)} />
      </ChartPrefsProvider>
    );
  if (open)
    return (
      <ChartPrefsProvider settings={settings} onSettings={onChange}>
      <ChartPlayer
        onCoach={coachStd ? () => setCoached(true) : undefined}
        lang={lang}
        capture={improvCaptureOpts(settings)}
        chart={open}
        saved={mine.some((c) => c.id === open.id)}
        onSave={(c) => {
          onChange({ myCharts: [c, ...mine.filter((x) => x.id !== c.id)].slice(0, 120) });
          setOpen(c);
        }}
        onDelete={() => {
          onChange({ myCharts: mine.filter((x) => x.id !== open.id) });
          close();
        }}
        onBack={close}
        onImprov={onImprov}
        best={settings.challengeBest}
        acquired={ruleAcquired?.() ?? false}
        onDrill={onDrill}
        phrases={txPhrases}
        vocab={vocab ? { ...vocab, today: (open.lick ? vocab.pool.find((l) => l.id === open.lick) : null) ?? vocab.today } : undefined}
      />
      </ChartPrefsProvider>
    );
  return (
    <main className="panel-screen charts" data-charts="1">
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={tx.back}>
          <Icon k="back" />
        </button>
        <h1>{tx.title}</h1>
        {onMixer && (
          <button className="icon-btn" onClick={onMixer} aria-label={lang === 'he' ? 'מיקסר' : 'Mixer'} data-charts-mixer="1">
            <Icon k="faders" size={20} />
          </button>
        )}
        <ReportButton />
      </header>
      {/* SPEC-IMPROV-FOLD §4 (owner 2026-12-20): free play with the band, ungraded; one line says where graded improvisation lives */}
      <p className="field-hint" data-playalong-note="1">
        <Icon k="tip" size={16} />{' '}
        <span>{lang === 'he' ? 'נגינה חופשית. כאן אין ציון ושום דבר לא נספר לרמה. לאלתור עם ציון: תרגילים, או תפקיד אלתור של שיר.' : 'Free play. Nothing here is graded or counted toward your level. For graded improvisation, use Drills or a tune’s Improvise role.'}</span>
      </p>
      <section className="set-card">
        <div className="ch-head">
          <h2>{tx.mine}</h2>
          <button className="btn small" data-chart-new="1" onClick={() => setOpen({ id: newId(), title: tx.untitled, text: '', style: 'swing', bpm: 110 })}>
            + {tx.new}
          </button>
        </div>
        {mine.length ? (
          <ul className="ch-list">
            {mine.map((c) => (
              <li key={c.id}>
                <button className="ch-row" onClick={() => setOpen(c)} data-chart-open={c.id}>
                  <b>{c.title}</b>
                  <small dir="ltr">{c.text.slice(0, 40)}</small>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="field-hint">{tx.empty}</p>
        )}
      </section>
      <LeadSheetImport lang={lang} onAdd={addSheets} />
      <section className="set-card" data-standards="1">
        <h2>{lang === 'he' ? 'מהלכים של סטנדרטים' : 'Standards’ changes'}</h2>
        <p className="field-hint">{lang === 'he' ? `${STANDARDS.length} מהלכים מוכנים, רובם בצורה המלאה. כל סטנדרט אחר נכנס דרך ייבוא דף אקורדים (למשל רשימות של iReal Pro).` : `${STANDARDS.length} ready changes, most as the whole form. Any other standard comes in through Import a lead sheet (for example an iReal Pro playlist).`}</p>
        {(Object.keys(STANDARD_GROUPS) as StandardGroup[]).map((g) => (
        <details key={g} className="std-group" open={g === 'blues' || g === 'swing'}>
        <summary>{STANDARD_GROUPS[g][lang]} <small dir="ltr">({STANDARDS.filter((x) => x.group === g).length})</small></summary>
        <ul className="ch-list">
          {STANDARDS.filter((x) => x.group === g).map((t) => (
            <li key={t.id} className="ch-std">
              <button className="ch-row" onClick={() => setOpen({ id: newId(), title: `${t.title.en} — ${t.part[lang]}`, text: chartText(t), style: t.style, bpm: t.bpm, std: t.id })} data-standard={t.id}>
                <b dir="ltr">{t.title.en}</b>
                <small>
                  {t.part[lang]} · {'★'.repeat(t.level)}
                </small>
              </button>
              <ListenIcons id={t.id} lang={lang} />
            </li>
          ))}
        </ul>
        </details>
        ))}
      </section>
      <section className="set-card" data-real-music="1">
        <h2>{lang === 'he' ? 'שירים ולחנים' : 'Songs and tunes'}</h2>
        <p className="field-hint">{lang === 'he' ? 'לחנים מנחלת הכלל, ושירי פופ כמהלך אקורדים בלבד (בלי מילים ובלי מנגינה).' : 'Public-domain tunes, and pop songs as chord charts only (no lyrics, no melody).'}</p>
        {([['pd', PD_TUNES], ['pop', POP_STARTER]] as const).map(([g, list]) => (
          <details key={g} className="std-group">
            <summary>{g === 'pd' ? (lang === 'he' ? 'נחלת הכלל' : 'Public domain') : lang === 'he' ? 'פופ: אקורדים בלבד' : 'Pop: chords only'} <small dir="ltr">({list.length})</small></summary>
            <ul className="ch-list">
              {list.map((t) => (
                <li key={t.id} className="ch-std">
                  <button className="ch-row" onClick={() => setOpen(tuneChart(t.id, lang) as MyChart)} data-real-tune={t.id}>
                    <b dir="ltr">{t.title[lang]}</b>
                    <small dir="auto">{t.artist ?? (t.rights.kind === 'pd-composition' ? String(t.rights.published) : '')}</small>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>
      <section className="set-card">
        <h2>{tx.templates}</h2>
        <ul className="ch-list">
          {CHART_TEMPLATES.map((t) => (
            <li key={t.id}>
              <button className="ch-row" onClick={() => setOpen({ id: newId(), title: t.title[lang], text: t.text, style: t.style, bpm: t.bpm })} data-chart-template={t.id}>
                <b>{t.title[lang]}</b>
                <small>{STYLE_NAME[t.style][lang]}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function ChartPlayer({ lang, chart, saved, onSave, onDelete, onBack, onImprov, onDrill, best, capture, vocab, onCoach, phrases, acquired = false }: { acquired?: boolean; /** Owner 2026-12-21: the open transcript's Send to Encore (the learner's phrase book). */ phrases?: PhraseBook; /** A standard: open its coached take. */ onCoach?: () => void; vocab?: VocabCtx; best?: Record<string, number>; /** BASS_NICHE_PLAN J3b: the bass's low-register capture in the bass course (E1 = 41 Hz). */ capture?: { minHz: number; fftSize: number } | null; lang: 'en' | 'he'; chart: MyChart; saved: boolean; onSave: (c: MyChart) => void; onDelete: () => void; onBack: () => void; onImprov?: (score: number, bpm: number, chords: number, level?: string, challenge?: string, /** The take's channel: the lead sheet in view (page, known) or hidden (from memory). */ channel?: 'page-known' | 'unaided', /** The played notes of a chart-player take (beats from the chart's first beat), for the block writer. */ take?: { notes: { beat: number; midi: number; dur: number }[]; text: string; bars: number; midi: boolean }) => void; onDrill?: (kind: string, stride: boolean) => void }) {
  const tx = TX[lang];
  const ix = IMP[lang];
  const [headphones, setHeadphones] = useHeadphones();
  const [improv, setImprov] = useState<'idle' | 'on'>('idle');
  const [report, setReport] = useState<ImprovReport | null>(null);
  // Owner 2026-12-20 (open play, docs/mockups/improv-transcript.html frame "open"): a free take's line written out —
  // chord tones green, every other note ink, no red, no score; Listen back with the band
  const [openTx, setOpenTx] = useState<{ notes: CapturedNote[]; bpm: number; loops: number; g: ReturnType<typeof openGoal> } | null>(null);
  // Owner 2026-12-21: Play-along is the same screen as Drills › Improvisation — during the take the live lead sheet (the line
  // written as it is played, the cursor on the take's beat, the chord table a strip under it), then the open transcript.
  // `liveTx`: the take's form while it runs; `heard`: the notes so far (beats from the solo's first beat, MIDI)
  const [liveTx, setLiveTx] = useState<{ g: ReturnType<typeof openGoal>; loops: number; head: number } | null>(null);
  const [heard, setHeard] = useState<{ beat: number; midi: number; dur: number }[]>([]);
  const [txColours, setTxColours] = useTxColours();
  const rx = RX[lang];
  // Play-along is free play (owner 2026-12-21: no rules, no grade): a chart of one's own starts with no rule; an improvisation
  // level's chart keeps its scale rule
  const rules0: RuleSet = chart.rules ?? { note: chart.level ? 'scale' : null, interval: null, rhythm: null };
  const [rules, setRules] = useState<RuleSet>(rules0);
  const [scales, setScales] = useState<Record<number, ModeId>>(chart.scales ?? {});
  const [pickBar, setPickBar] = useState<number | null>(null);
  const [rulesRep, setRulesRep] = useState<RulesReport | null>(null);
  // phase 4: the licks of mine found in the last take (debrief + a mark on the bar), none while playing
  const [found, setFound] = useState<FoundUses | null>(null);
  // the mark on the bar during play (SPEC-LICKS-IN-IMPROV §4): the bars where a lick was found so far (MIDI takes)
  const [liveBars, setLiveBars] = useState<Set<number>>(new Set());
  // Practice this progression at the piano: a voicing (or a stride left hand), a comping rhythm, comp or LH + RH improv.
  const [pv, setPv] = useState<ChartVoicing>('rootless');
  const [pr, setPr] = useState<CompRhythm>('charleston');
  const [pm, setPm] = useState<ChartMode>('comp');
  const [title, setTitle] = useState(chart.title);
  const [text, setText] = useState(chart.text);
  const [style, setStyle] = useState<ChartStyle>(chart.style);
  const [bpm, setBpm] = useState(chart.bpm);
  const [melody, setMelody] = useState(chart.melody ?? []);
  const [head, setHead] = useState(!!chart.melody?.length);
  /** The head's notes for a backing whose chart starts at beat `from` (played once, on the lead piano). */
  const headEvents = (from: number) => (head ? melody.map((n) => ({ midi: n.m, start: (from + n.b) * (60 / bpm), duration: Math.max(0.08, n.d * (60 / bpm) * 0.95), velocity: 0.74 })) : []);
  const [drums, setDrums] = useState(true);
  // SPEC-EAR-AND-READING §3.3–3.4: the lead sheet can be turned off once the progression is known (from memory) — the
  // bars stay (the now-cue moves along them), the chords are hidden while playing
  const [hideSheet, setHideSheet] = useState(false);
  // SPEC-EAR-AND-READING §3.3, comping by ear: the band plays the chorus with the chords hidden, then the player comps
  // the next one (MIDI: the chords are heard as played). The chords can be revealed (the take is then from the page).
  const [comp, setComp] = useState<'off' | 'listen' | 'comp'>('off');
  const [revealed, setRevealed] = useState(false);
  const revealedRef = useRef(false);
  const [compRes, setCompRes] = useState<{ ok: number; total: number; rate: number; channel: 'ear-fresh' | 'page-known' } | null>(null);
  // SPEC-PRACTICE-IA-3 §8: a long lead sheet on a phone turns every 8 bars by the playhead
  const [phone] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 600px)').matches);
  const [playing, setPlaying] = useState(false);
  // SPEC-CHART-PLAYER §1.4: the one take clock (band, t0, cursor); the screen owns no timer. `clockMap`: the chart bar
  // the clock's beat 0 is (a loop's first bar) and the beats a pass (the cursor wraps on a repeat)
  const clock = useTakeClock();
  const clockBeat = useClockBeat(clock.beatSource, 1);
  const clockMap = useRef({ base: 0, loopBeats: 1 });
  const beat = clockBeat === null || clockBeat < 0 ? -1 : clockMap.current.base + (Math.floor(clockBeat) % Math.max(1, clockMap.current.loopBeats));
  // COURSE-FEEDBACK-UI slice 3: a loop of bars (lilac hatching). Play plays just those bars; Stop keeps the loop; the
  // clear button or a long press on the chart clears it. `pick`: choosing the loop (null = off, -1 = the first bar next).
  const [loop, setLoop] = useState<[number, number] | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const press = useRef<number | null>(null);
  const meter = style === 'waltz' ? 3 : 4;
  const parsed = useMemo(() => parseChart(text, meter), [text, meter]);
  // The rules panel's one gate (pickableFor, as Drills' rule picker): a level chart at its tier, a free chart at the top
  // level; textures and hand rules once the learner's stage is acquired; the blue third on a blues form.
  const openRules = useMemo(() => pickableForChart(chart.level, openGoal(parsed.chords, parsed.bars, meter, 1, 'swing').scales, acquired), [chart.level, parsed, meter, acquired]);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);
  const dirty = title !== chart.title || text !== chart.text || style !== chart.style || bpm !== chart.bpm || JSON.stringify(rules) !== JSON.stringify(rules0) || JSON.stringify(scales) !== JSON.stringify(chart.scales ?? {}) || !saved;

  const stop = () => {
    ctl.current?.abort();
    clock.stop();
    setPlaying(false);
  };
  // Listen back (0.56): the last take over the same band — MIDI notes replayed, or the microphone's sound itself.
  type Take = { events: NoteEvent[]; length: number; t0: number; notes?: PlayedNote[]; audio?: AudioBuffer; offset?: number };
  const lastTake = useRef<Take | null>(null);
  const [hasTake, setHasTake] = useState(false);
  const recorder = async () => {
    // iOS mutes the first microphone stream when a second one opens: no recording there (the pitch capture comes first)
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || typeof MediaRecorder === 'undefined') return null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const rec = new MediaRecorder(stream);
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      const started = new Promise<number>((r) => (rec.onstart = () => r(performance.now())));
      rec.start();
      const at = await started;
      return {
        at,
        stop: () =>
          new Promise<Blob>((r) => {
            rec.onstop = () => {
              stream.getTracks().forEach((t) => t.stop());
              r(new Blob(parts, { type: rec.mimeType }));
            };
            rec.stop();
          }),
      };
    } catch {
      return null;
    }
  };
  const listenBack = async () => {
    const tk = lastTake.current;
    if (!tk) return;
    stop();
    const c = new AbortController();
    ctl.current = c;
    await piano.unlock();
    setPlaying(true);
    const ctx = piano.context!;
    const events = tk.notes ? [...tk.events, ...tk.notes.map((n) => ({ midi: n.midi, start: tk.t0 + n.start, duration: Math.max(0.05, n.end - n.start), velocity: 0.78 }))] : tk.events;
    let src: AudioBufferSourceNode | null = null;
    if (tk.audio) {
      src = ctx.createBufferSource();
      src.buffer = tk.audio;
      const g = ctx.createGain();
      g.gain.value = 1.4;
      src.connect(g).connect(ctx.destination);
      // the backing starts 60 ms after this moment (piano.play); the recording began `offset` s after the backing
      src.start(Math.max(ctx.currentTime, ctx.currentTime + 0.06 + (tk.offset ?? 0)));
      c.signal.addEventListener('abort', () => src?.stop());
    }
    await piano.play(events, tk.length, c.signal).catch(() => {});
    src?.stop();
    setPlaying(false);
  };
  const play = async () => {
    stop();
    if (!parsed.chords.length) return;
    const c = new AbortController();
    ctl.current = c;
    await piano.unlock();
    setPlaying(true);
    const beatMs = 60000 / bpm;
    // A loop plays only its bars (no head); the chart lights the real bar.
    const src = loop ? sliceChart(parsed, loop[0], loop[1], meter) : parsed;
    const base = loop ? Math.min(loop[0], loop[1]) * meter : 0;
    const loopBeats = src.bars * meter;
    clockMap.current = { base, loopBeats };
    // Two passes per render keeps each scheduled block short; keep going until Stop.
    let first = true;
    while (!c.signal.aborted) {
      const loops = Math.max(1, Math.ceil(32 / loopBeats));
      const b = chartBacking(src, style, bpm, loops, meter, { countIn: first, drums });
      if (first && head && !loop) b.events.push(...headEvents(b.startBeat));
      first = false;
      const z = await clock.play({ bpm, events: b.events, length: b.length - 0.4, zeroBeat: b.startBeat, beats: loops * loopBeats + beatMs / 1000 });
      if (z === null) break;
    }
  };
  // Improvise (SPEC-0.48): one pass through the chart (two if it is short) with the microphone; the first bar is for
  // listening (and teaches the bleed gate the backing's sound when there are no headphones).
  const goImprov = async () => {
    stop();
    if (!parsed.chords.length) return;
    const c = new AbortController();
    ctl.current = c;
    await piano.unlock();
    setReport(null);
    setOpenTx(null);
    setFound(null);
    setLiveBars(new Set());
    setHeard([]);
    setImprov('on');
    setPlaying(true);
    const loops = parsed.bars * meter < 24 ? 2 : 1;
    const headBeats = head && melody.length ? parsed.bars * meter : 0;
    setLiveTx({ g: openGoal(parsed.chords, parsed.bars, meter, loops, style === 'swing' ? 'swing' : 'straight'), loops, head: headBeats });
    const b = chartBacking(parsed, style, bpm, loops + (headBeats ? 1 : 0), meter, { countIn: true, drums });
    if (headBeats) b.events.push(...headEvents(b.startBeat));
    const beatS = 60 / bpm;
    // with the head, the solo starts a chorus later; everything is timed from the solo's first beat
    const t0 = (b.startBeat + headBeats) * beatS;
    const listenFrom = t0 + meter * beatS;
    const loopBeats = parsed.bars * meter;
    clockMap.current = { base: 0, loopBeats };
    // the solo's beat 0 (perf ms) on the one clock: the band's beat 0 plus the head's chorus
    const soloZero = () => {
      const z = clock.zeroNow();
      return z === null ? null : z + headBeats * beatS * 1000;
    };
    let frames: SungFrame[] = [];
    const midiNotes: PlayedNote[] = [];
    const useMidi = keysByMidi(); // SPEC-INPUT-SOURCE: the one input decision
    let takeAudio: Blob | null = null; // My recordings: the take's own sound (mic)
    if (SIMULATED) {
      await new Promise((r) => setTimeout(r, 300));
    } else if (useMidi) {
      const open = new Map<number, number>();
      const vel = new Map<number, number>();
      // the live lead sheet's notes (beats from the solo's first beat; a note's length set at its release)
      const live: { beat: number; midi: number; dur: number }[] = [];
      const liveAt = new Map<number, number>();
      // the lick marks while playing: the notes so far, looked at once a second at most, on a note (no timer, no sound,
      // no popup)
      let lookedAt = 0;
      const lookLive = (at: number) => {
        if (!vocab?.pool.length || at - lookedAt < 1000) return;
        lookedAt = at;
        const r = takeUses({ pool: vocab.pool, notes: midiNotes.filter((n) => n.start >= meter * beatS - 0.05).map((n) => ({ beat: n.start / beatS, midi: Math.round(n.midi) })), spans: spansOfChart(parsed, meter, parsed.bars * loops), session: 'live', tol: vocab.tol, meter });
        if (r.uses.length) setLiveBars(new Set(r.uses.map((u) => Math.floor(u.beat / meter + 1e-6) % Math.max(1, parsed.bars))));
      };
      const off = midi.onNote((m, on, at, v) => {
        const z = soloZero();
        if (z === null) return;
        const t = (at - z) / 1000;
        lookLive(at);
        if (on) {
          open.set(m, t);
          vel.set(m, v);
          // (the first bar is for listening: written from bar 2, as the take is judged)
          if (t >= meter * beatS - 0.05) {
            liveAt.set(m, live.length);
            live.push({ beat: t / beatS, midi: m, dur: 0.5 });
            setHeard([...live]);
          }
        } else if (open.has(m)) {
          const k = liveAt.get(m);
          if (k !== undefined) {
            live[k] = { ...live[k], dur: Math.max(0.05, t / beatS - live[k].beat) };
            liveAt.delete(m);
            setHeard([...live]);
          }
          // the velocity rides along for the touch rules (ghost notes, accents)
          midiNotes.push({ midi: m, start: open.get(m)!, end: t, ...(vel.has(m) ? { vel: vel.get(m) } : {}) });
          open.delete(m);
        }
      });
      await clock.play({ bpm, events: b.events, length: b.length, zeroBeat: b.startBeat, beats: (loops * parsed.bars * meter + headBeats) });
      off();
      lastTake.current = { events: b.events, length: b.length, t0, notes: midiNotes };
      setHasTake(true);
    } else {
      const gate = headphones ? null : new BleedGate([...new Set(b.events.filter((e) => !e.perc).map((e) => e.midi))]);
      const buf: SungFrame[] = [];
      const rec = await recorder();
      const backingAt = piano.heardTime((piano.context?.currentTime ?? 0) + 0.06);
      void clock.play({ bpm, events: b.events, length: b.length, zeroBeat: b.startBeat, beats: (loops * parsed.bars * meter + headBeats) });
      const r = await new BrowserPitchCapture().sing({
        signal: c.signal,
        maxMs: b.length * 1000,
        silenceMs: 600_000,
        hopMs: 20,
        // My recordings (SPEC-PHRASE-STUDIO §6.1): where no second recorder runs (iOS), the capture's own stream records.
        record: !rec && recordingPrefs().keepAudio,
        ...(capture ?? {}),
        onFrame: (f) => {
          if (f.t < listenFrom) return gate?.calibrate(f);
          if (gate && f.t - listenFrom < 0.03) gate.finishCalibration();
          buf.push(gate ? gate.pass(f) : f);
        },
      });
      frames = r.kind === 'frames' ? buf : [];
      if (r.kind === 'frames' && r.audio) takeAudio = r.audio;
      if (rec) {
        const blob = await rec.stop();
        takeAudio = blob;
        try {
          const audio = await piano.context!.decodeAudioData(await blob.arrayBuffer());
          // the recording began this long after the backing was heard (a little input latency taken off)
          lastTake.current = { events: b.events, length: b.length, t0, audio, offset: (rec.at - backingAt) / 1000 - 0.04 };
          setHasTake(true);
        } catch {
          /* no playback for this take */
        }
      }
    }
    clock.stop();
    const aborted = c.signal.aborted && !SIMULATED;
    setPlaying(false);
    setImprov('idle');
    setLiveTx(null);
    if (aborted) return;
    const pcsAt = (bt: number) => {
      const ch = chordAtBeat(parsed, meter, bt);
      return ch ? ch.iv.map((x) => (ch.root + x) % 12) : [];
    };
    const shifted = frames.map((f) => ({ ...f, t: f.t - t0 }));
    // Notes for the rules: MIDI as played, or the microphone frames cut into notes. The listening bar does not count.
    const sung: PlayedNote[] = useMidi ? midiNotes : segmentNotes(shifted, { minSec: 0.07 }).map((n) => ({ start: n.start, end: n.end, midi: n.midi }));
    const judged = sung.filter((n) => n.start >= meter * beatS - 0.05);
    const rep = improvReportBy(useMidi ? framesFromNotes(midiNotes.filter((n) => n.start >= 0)) : shifted, pcsAt, bpm);
    setReport(rep);
    const anyRule = !!(rules.note || rules.interval || rules.rhythm || rules.shape || rules.vocab || rules.extra);
    // open play (no rule picked): the line written out in place of a score
    const openG = openGoal(parsed.chords, parsed.bars, meter, loops, style === 'swing' ? 'swing' : 'straight');
    setOpenTx(!anyRule && judged.length >= 3 ? { g: openG, notes: classifyNotes(openG, judged.map((n) => ({ beat: n.start / beatS, dur: Math.max(0.1, (n.end - n.start) / beatS), midi: Math.round(n.midi), ...(n.vel !== undefined ? { vel: n.vel } : {}) }))), bpm, loops } : null);
    const rr = anyRule ? checkRules(judged, parsed, meter, bpm, rules, scales, parsed.bars * loops, vocab ? { licks: vocab.pool, ...(vocab.today ? { today: vocab.today } : {}), ...(vocab.closed ? { closedKeys: vocab.closed } : {}), ...(vocab.tol ? { lickTol: vocab.tol } : {}) } : undefined) : null;
    setRulesRep(rr);
    // SPEC-LICKS-IN-IMPROV §3–4: the licks of mine in the take (any key, over the right chord, in time); booked, XP, marks
    setLiveBars(new Set());
    if (vocab?.pool.length && judged.length >= 3) {
      const notesB = judged.map((n) => ({ beat: n.start / beatS, midi: Math.round(n.midi), dur: Math.max(0.1, (n.end - n.start) / beatS) }));
      const r = takeUses({ pool: vocab.pool, closed: vocab.closed, notes: notesB, spans: spansOfChart(parsed, meter, parsed.bars * loops), session: `chart-${Date.now().toString(36)}`, tol: vocab.tol, meter });
      setFound({ ...r, notes: notesB, bpm });
      if (r.uses.length) vocab.onUses?.(r.uses, r.xp);
    } else setFound(null);
    const score = rr && rr.notes >= 4 ? rr.score : rep.score;
    // My recordings: the take's notes (and sound) with the chart, so the player can play it back with the band.
    keepChartTake({ kind: 'chart', title: title || chart.title, notes: sung, bpm, meter, chart: text, style, loops, source: useMidi ? 'midi' : 'mic', audio: takeAudio, score, ...(chart.std ? { itemId: `chart:${chart.std}` } : {}) });
    // SPEC-SKILLS-FIX §3.1: an improvisation level's take carries its notes, so the block writer can read it
    const take = chart.level ? { notes: judged.map((n) => ({ beat: n.start / beatS, midi: Math.round(n.midi), dur: Math.max(0.1, (n.end - n.start) / beatS) })), text, bars: parsed.bars * loops, midi: useMidi } : undefined;
    if ((rr?.notes ?? rep.notes) >= 3) onImprov?.(score, bpm, new Set(parsed.chords.map((x) => x.sym)).size, chart.level, rr && rr.notes >= 4 ? challengeOf(rules)?.id : undefined, hideSheet ? 'unaided' : 'page-known', take);
  };
  const goComp = async () => {
    stop();
    if (!parsed.chords.length || !keysByMidi()) return;
    const c = new AbortController();
    ctl.current = c;
    await piano.unlock();
    setCompRes(null);
    setReport(null);
    setRulesRep(null);
    setFound(null);
    setRevealed(false);
    revealedRef.current = false;
    setComp('listen');
    setPlaying(true);
    const loopBeats = parsed.bars * meter;
    const compLoops = loopBeats < 24 ? 2 : 1;
    const b = chartBacking(parsed, style, bpm, 1 + compLoops, meter, { countIn: true, drums });
    const beatS = 60 / bpm;
    clockMap.current = { base: 0, loopBeats };
    const onsets: { beat: number; midi: number }[] = [];
    const off = midi.onNote((m, on, at) => {
      const z = clock.zeroNow();
      if (on && z !== null) onsets.push({ beat: (at - z) / 1000 / beatS - loopBeats, midi: m });
    });
    await clock.play({ bpm, events: b.events, length: b.length, zeroBeat: b.startBeat, beats: (1 + compLoops) * loopBeats });
    off();
    const aborted = c.signal.aborted;
    setPlaying(false);
    setComp('off');
    if (aborted) return;
    const r = compOnTime(onsets.filter((n) => n.beat >= -0.6), spansOfChart(parsed, meter, parsed.bars * compLoops), meter);
    const channel = revealedRef.current ? 'page-known' : 'ear-fresh';
    setCompRes({ ok: r.ok, total: r.total, rate: r.rate, channel });
  };
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const cur = beat >= 0 ? chordAtBeat(parsed, meter, beat) : null;
  // comping by ear: the band's chorus is for listening, then the player comps (read off the one clock)
  const compNow = comp === 'listen' && clockBeat !== null && clockBeat >= parsed.bars * meter - 0.5 ? 'comp' : comp;
  // Reference recordings: the practice key follows the chart's transposition (its first root against the standard's).
  const stdRef = referenceOf(chart.std);
  const stdEntry = chart.std ? standardById(chart.std) : undefined;
  const stdText = stdEntry ? chartText(stdEntry) : undefined;
  const r0 = stdText ? firstRootPc(stdText) : null;
  const r1 = firstRootPc(text);
  const practiceKey = stdRef ? (r0 !== null && r1 !== null ? keyUp(stdRef.appKey, r1 - r0) : stdRef.appKey) : undefined;
  // the transcript's key (owner 2026-12-21: spelled by the chart's key, not C major): a standard's home moved with the
  // chart, else the key its chords sound in
  const home = useMemo(() => {
    if (chart.std && r0 !== null && r1 !== null) {
      const h = moved(refHome(`std:${chart.std}`, stdText), r1 - r0);
      return { key: h.key, minor: !!h.minor, fifths: fifthsOf(h) };
    }
    return chartKeyOf(parsed.chords, meter);
  }, [chart.std, r0, r1, stdText, parsed, meter]);
  const barChords = Array.from({ length: parsed.bars }, (_, i) => parsed.chords.filter((c) => c.bar === i));
  // the chart as a chart piece: the bar grid ScoreView draws and times (the parsed chart's chords a bar)
  const barSyms = barChords.map((cs) => cs.map((c) => c.sym).join(' '));
  const jamPiece = chartPieceOfBars(barSyms, meter);
  /** The take's chord table, one entry a bar, through its loops. */
  const txChart = (loops: number) => Array.from({ length: loops }, () => barSyms).flat();
  // the take's beat on the form (the head's chorus before the solo is not the take's)
  const soloBeat = liveTx && clockBeat !== null && clockBeat - liveTx.head >= 0 ? clockBeat - liveTx.head : -1;
  const encSrc = (o: NonNullable<typeof openTx>): EncoreSrc => ({ g: o.g, meter, title: title || chart.title, chart: txChart(o.loops), ...(chart.std ? { itemId: `chart:${chart.std}` } : {}), key: home.key, minor: home.minor, kind: 'chart' });
  // phase 4: where today's lick fits (marked before the take) and where my licks were found (after it)
  const lickCard = rules.vocab === 'todays-lick' || rules.vocab === 'lick-every-4' || rules.vocab === 'use-lick' || rules.vocab === 'lick-new-key' || rules.vocab === 'lick-varied' || rules.vocab === 'lick-three';
  const today = vocab?.today ?? null;
  const fits = today && rules.vocab === 'todays-lick' ? lickFits(today, spansOfChart(parsed, meter, parsed.bars)) : [];
  const fitBars = new Set(fits.map((f) => Math.floor(f.at / meter + 1e-6) % Math.max(1, parsed.bars)));
  const foundBars = playing ? liveBars : new Set((found ? found.uses : []).map((u) => Math.floor(u.beat / meter + 1e-6) % Math.max(1, parsed.bars)));
  return (
    <main className="panel-screen charts ch-play" data-chart-player="1">
      <header className="screen-head">
        <button className="icon-btn" onClick={() => (stop(), onBack())} aria-label={tx.back}>
          <Icon k="back" />
        </button>
        <input className="ch-title" value={title} onChange={(e) => setTitle(e.target.value.slice(0, 40))} aria-label={tx.name} />
        <ReportButton />
      </header>
      {stdRef && !liveTx && (
        <ListenOriginal
          id={chart.std}
          lang={lang}
          practiceKey={practiceKey}
          onPractiseIn={
            playing
              ? undefined
              : (pc) => {
                  const d = (((pc - (practiceKey?.pc ?? pc)) % 12) + 18) % 12 - 6;
                  if (!d) return;
                  setText((t) => transposeChart(t, d));
                  setMelody((ms) => ms.map((n) => ({ ...n, m: n.m + d })));
                }
          }
        />
      )}
      {onCoach && !liveTx && (
        <button type="button" className="btn small ghost ch-coach" onClick={() => (stop(), onCoach())} data-chart-coach="1">
          {lang === 'he' ? 'תרגול עם מאמן: התיבות הקשות' : 'Coached practice: the hard bars'}
        </button>
      )}
      {tuneIdOfChart(chart.id) && !liveTx && <OfficialEmbed id={tuneIdOfChart(chart.id)!} title={chart.title} lang={lang} />}
      {/* COURSE-FEEDBACK-UI §4.7: the shared chord chart — four bars a row, the bar being played lit (lemon strip and an
          underline across the bar), a pink corner tab on a bar that broke a rule; with "scale" rules each bar names its
          scale and opens the scale picker. Long charts scroll inside the grid; while playing, the rows around now. An
          improvisation take writes the line on the lead sheet instead (owner 2026-12-21: the same screen as Drills ›
          Improvisation). */}
      {liveTx ? (
        <LiveLeadSheet
          src={{ g: liveTx.g, meter, fifths: home.fifths, band: () => [] }}
          chart={txChart(liveTx.loops)}
          open
          bpm={bpm}
          heard={heard}
          beat={soloBeat}
          lang={lang}
          colours={txColours}
          onColours={setTxColours}
        />
      ) : (
      <div
        className="ch-grid"
        onPointerDown={() => {
          if (!loop) return;
          press.current = window.setTimeout(() => (setLoop(null), setPick(null)), 650);
        }}
        onPointerUp={() => press.current !== null && clearTimeout(press.current)}
        onPointerLeave={() => press.current !== null && clearTimeout(press.current)}
      >
        {/* SPEC-CHART-PLAYER §1.2: the one notation engine draws the chart (ScoreView layout 'chart'): the bar grid, the
            cursor on the clock's beat, the loop and the legend; this screen adds its cells' lines (rules, scales, licks) */}
        <ScoreView
          piece={jamPiece}
          cursorBeat={beat >= 0 ? beat : null}
          rangeFrom={loop ? Math.min(...loop) : undefined}
          rangeTo={loop ? Math.max(...loop) : undefined}
          pageBars={playing ? undefined : 'all'}
          cells={barChords.map((cs, i) => ({
            chord: (hideSheet && playing) || (compNow !== 'off' && !revealed) ? null : cs.map((c) => c.sym).join(' ') || null,
            ...(rulesRep && !playing && rulesRep.bars.some((_x, j) => j % parsed.bars === i) ? { tab: { kind: rulesRep.bars.some((x, j) => j % parsed.bars === i && x.breaks > 0) ? ('bad' as const) : ('ok' as const), rules: [] } } : {}),
            ...(foundBars.has(i) ? { lick: 'found' as const } : fitBars.has(i) && !playing ? { lick: 'fits' as const } : {}),
            ...(rules.note === 'scale' && cs[0] ? { note: scales[i] || cs.length === 1 ? MODE_NAMES[scales[i] ?? chordScales(cs[0].iv)[0]][lang].replace(/ \(.*\)$/, '') : rx.auto, noteSet: !!scales[i] } : {}),
          }))}
          lang={lang}
          onBar={
            pick !== null && !playing
              ? (i) => {
                  if (pick < 0) {
                    setLoop([i, i]);
                    setPick(i);
                  } else {
                    setLoop([Math.min(pick, i), Math.max(pick, i)]);
                    setPick(null);
                  }
                }
              : rules.note === 'scale' && !playing
                ? (i) => setPickBar(i)
                : undefined
          }
          attrs={{ 'data-chart-bars': parsed.bars, 'data-sheet-hidden': hideSheet && playing ? 1 : undefined, 'data-chart-page': playing && phone ? 1 : undefined, ...(cur ? { 'data-chart-now': cur.sym } : {}), ...(loop ? { 'data-chart-loop': `${Math.min(...loop) + 1}-${Math.max(...loop) + 1}` } : {}) }}
        />
      </div>
      )}
      {!liveTx && (
      <>
      <textarea className="ch-text" dir="ltr" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={tx.chords} aria-label={tx.chords} data-chart-text="1" />
      {parsed.errors.length > 0 && (
        <p className="field-hint ch-err">
          {tx.bad} <span dir="ltr">{parsed.errors.join(' ')}</span>
        </p>
      )}
      <RulesPanel lang={lang} rules={rules} onRules={setRules} disabled={playing} best={best} open={openRules} />
      {lickCard && vocab && (
        <p className="field-hint ch-today-lick" data-today-lick={today?.id ?? ''} data-lick-fits={fits.length}>
          {!vocab.pool.length
            ? lang === 'he'
              ? 'עוד אין ליקים שלכם: נגנו ליק אחד בליקים, והוא מצטרף לכאן.'
              : 'No licks of yours yet: play one in Licks and it joins here.'
            : rules.vocab === 'todays-lick' && today
              ? `${lang === 'he' ? 'הליק של היום' : "Today's lick"}: ${today.name[lang]}${fits.length ? ` · ${lang === 'he' ? 'מסומן איפה שהוא מתאים' : 'marked where it fits'}` : ` · ${lang === 'he' ? 'אין לו מקום במהלך הזה' : 'no place for it in this chart'}`}`
              : `${lang === 'he' ? 'הליקים שלכם' : 'Your licks'}: ${vocab.pool.length}`}
        </p>
      )}
      {pickBar !== null && (
        <div className="ch-scalepick" role="dialog" aria-label={`${rx.barScale} ${pickBar + 1}`} data-scale-pick={pickBar}>
          <div className="ch-sp-head">
            <b>
              {rx.barScale} {pickBar + 1}
            </b>
            <button className="icon-btn" onClick={() => setPickBar(null)} aria-label={lang === 'he' ? 'סגירה' : 'Close'}>
              <Icon k="close" />
            </button>
          </div>
          <div className="chips wrap">
            <button
              className={`chip ${!scales[pickBar] ? 'on' : ''}`}
              onClick={() => {
                const n = { ...scales };
                delete n[pickBar];
                setScales(n);
                setPickBar(null);
              }}
            >
              {rx.auto}
            </button>
            {BAR_SCALES.map((m) => (
              <button key={m} className={`chip ${scales[pickBar] === m ? 'on' : ''}`} onClick={() => (setScales({ ...scales, [pickBar]: m }), setPickBar(null))} data-scale={m}>
                {MODE_NAMES[m][lang].replace(/ \(.*\)$/, '')}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="chips ch-styles" role="radiogroup">
        {CHART_STYLES.map((st) => (
          <button key={st} role="radio" aria-checked={style === st} className={`chip ${style === st ? 'on' : ''}`} onClick={() => setStyle(st)} data-chart-style={st}>
            {STYLE_NAME[st][lang]}
          </button>
        ))}
      </div>
      {!chart.level && (
        <p className="field-hint ch-jam-note" data-chart-jam-note="1">
          {lang === 'he' ? 'ג׳אם: בטמפו שלכם, בלי מאמן, לא נספר להתקדמות.' : 'Jam: your own tempo, no coach, not counted toward progress.'}
        </p>
      )}
      <div className="ch-ctrls">
        {/* SPEC-CHART-PLAYER Q4: Jam keeps the player's own tempo (no coach, no credit); an improvisation level's chart is a
            credited stage and plays at the level's tempo (no free stepper) */}
        {chart.level ? (
          <span className="ch-step" data-chart-tempo={bpm}>
            <small>{tx.tempo}</small> <bdi dir="ltr">♩{bpm}</bdi>
          </span>
        ) : (
          <span className="ch-step ch-jam" dir="ltr" data-chart-jam="1">
            <small>{lang === 'he' ? 'ג׳אם' : 'Jam'}</small>
            <button className="icon-btn" onClick={() => setBpm((b) => Math.max(40, b - 4))} aria-label="−">
              <Icon k="minus" />
            </button>
            <b dir="ltr">{bpm}</b>
            <button className="icon-btn" onClick={() => setBpm((b) => Math.min(260, b + 4))} aria-label="+">
              <Icon k="plus" />
            </button>
          </span>
        )}
        <span className="ch-step">
          <small>{tx.key}</small>
          <button className="icon-btn" onClick={() => (setText((t) => transposeChart(t, -1)), setMelody((ms) => ms.map((n) => ({ ...n, m: n.m - 1 }))))} aria-label="♭" data-chart-down="1">
            ♭
          </button>
          <button className="icon-btn" onClick={() => (setText((t) => transposeChart(t, 1)), setMelody((ms) => ms.map((n) => ({ ...n, m: n.m + 1 }))))} aria-label="♯" data-chart-up="1">
            ♯
          </button>
        </span>
        <label className="ch-drums">
          <input type="checkbox" checked={drums} onChange={(e) => setDrums(e.target.checked)} /> {tx.drums}
        </label>
        {melody.length > 0 && (
          <label className="ch-drums" data-chart-head="1">
            <input type="checkbox" checked={head} onChange={(e) => setHead(e.target.checked)} /> {lang === 'he' ? 'מנגינה לפני הסולו' : 'Play the tune first'}
          </label>
        )}
      </div>
      </>
      )}
      {playing ? (
        <>
          {improv === 'on' && (
            <p className="vocal-cue" aria-live="assertive">
              {beat < meter ? ix.listen : ix.now}
            </p>
          )}
          {compNow !== 'off' && (
            <p className="vocal-cue" aria-live="assertive" data-chart-comp={compNow}>
              {compNow === 'listen' ? (lang === 'he' ? 'מקשיבים למהלך' : 'Listen to the changes') : lang === 'he' ? 'עכשיו מלווים' : 'Now comp'}
              {!revealed && (
                <button className="btn ghost small" onClick={() => (setRevealed(true), (revealedRef.current = true))} data-chart-comp-reveal="1">
                  {lang === 'he' ? 'להציג את האקורדים' : 'Show the chords'}
                </button>
              )}
            </p>
          )}
          <button className="k-take k-take-lg k-take-go k-block" onClick={stop} data-chart-stop="1">
            <Icon k="stop" /> {tx.stop}
          </button>
        </>
      ) : (
        <div className="ch-go">
          {/* The loop (slice 3): pick a bar, then the last bar of the range (or the same bar again); it stays across Stop. */}
          <div className="ch-loop" data-chart-loop-state={pick !== null ? 'pick' : loop ? 'on' : 'off'}>
            {loop && pick === null ? (
              <>
                <span className="chip on ch-loop-on">
                  {lang === 'he' ? 'לולאה' : 'Loop'} <bdi dir="ltr">{Math.min(...loop) + 1 === Math.max(...loop) + 1 ? Math.min(...loop) + 1 : `${Math.min(...loop) + 1}–${Math.max(...loop) + 1}`}</bdi>
                </span>
                <button className="icon-btn" onClick={() => setLoop(null)} aria-label={lang === 'he' ? 'לבטל את הלולאה' : 'Clear the loop'} data-chart-loop-clear="1">
                  <Icon k="close" />
                </button>
              </>
            ) : (
              <button className={`chip ${pick !== null ? 'on' : ''}`} onClick={() => (pick !== null ? setPick(null) : (setLoop(null), setPick(-1)))} aria-pressed={pick !== null} disabled={!parsed.chords.length} data-chart-loop-pick="1">
                {pick === null ? (lang === 'he' ? 'לולאה על תיבות' : 'Loop bars') : pick < 0 ? (lang === 'he' ? 'הקישו על התיבה הראשונה' : 'Tap the first bar') : lang === 'he' ? 'עכשיו התיבה האחרונה' : 'Now the last bar'}
              </button>
            )}
          </div>
          <button className="k-take k-take-lg k-take-go k-block" onClick={() => (setPick(null), void play())} disabled={!parsed.chords.length} data-chart-play="1">
            <Icon k="play" /> {tx.play}
          </button>
          <button className="btn ghost" onClick={() => void goImprov()} disabled={!parsed.chords.length} data-chart-improv="1" title={ix.hint}>
            <Icon k="mic" /> {ix.go}
          </button>
          {keysByMidi() && (
            <button className="btn ghost" onClick={() => void goComp()} disabled={!parsed.chords.length} data-chart-comp-go="1" title={lang === 'he' ? 'הלהקה מנגנת סבב אחד בלי דף האקורדים, ואז אתם מלווים' : 'The band plays a chorus with the chords hidden, then you comp'}>
              <Icon k="pads" /> {lang === 'he' ? 'ליווי מהשמיעה' : 'Comp by ear'}
            </button>
          )}
        </div>
      )}
      {!playing && (
        <label className="ch-drums">
          <input type="checkbox" checked={headphones} onChange={(e) => setHeadphones(e.target.checked)} /> <Icon k="phones" /> {ix.headphones}
        </label>
      )}
      {!playing && parsed.chords.length > 0 && (
        <label className="ch-drums" data-chart-hide-sheet={hideSheet ? 1 : 0}>
          <input type="checkbox" checked={hideSheet} onChange={(e) => setHideSheet(e.target.checked)} /> {lang === 'he' ? 'בלי דף האקורדים (מהזיכרון)' : 'Without the lead sheet (from memory)'}
        </label>
      )}
      {/* the open transcript has its own Listen back (MIDI); a microphone take keeps the recorded sound */}
      {hasTake && !playing && !(openTx && lastTake.current?.notes) && (
        <button className="btn ghost small ch-listen" onClick={() => void listenBack()} data-chart-listen="1">
          <Icon k="play" /> {lang === 'he' ? 'להאזין לסולו שלכם' : 'Listen to your solo'}
        </button>
      )}
      {hasTake && !playing && !openTx && (lastTake.current?.notes?.length ?? 0) >= 3 && (
        // Encore (SPEC-PHRASE-STUDIO §4.1): keep a phrase from this solo (guided improv when rules were on).
        <KeepButton lang={lang} wide onKeep={() => keepPhrase({ kind: rulesRep ? 'guided' : 'chart', instrument: 'piano', title: title || (lang === 'he' ? 'סולו' : 'Solo'), source: 'midi', notes: (lastTake.current?.notes ?? []).map((n) => ({ pitch: n.midi, on: n.start * 1000, off: n.end * 1000, vel: n.vel ?? 80 })), bpm, t0: 0, meter, chart: text })} />
      )}
      {compRes && !playing && (
        <div className="take-card" aria-live="polite" data-chart-comp-result={Math.round(compRes.rate * 100)}>
          <div className="take-score">
            {lang === 'he' ? 'אקורדים בזמן' : 'Chords on time'}: <b dir="ltr">{`${compRes.ok}/${compRes.total}`}</b>
          </div>
          <small className="field-hint">{compRes.channel === 'ear-fresh' ? (lang === 'he' ? 'מהשמיעה, בלי דף האקורדים' : 'By ear, without the lead sheet') : lang === 'he' ? 'האקורדים הוצגו' : 'The chords were shown'}</small>
        </div>
      )}
      {found && found.uses.length > 0 && !playing && <LicksFound found={found} pool={vocab?.pool ?? []} lang={lang} meter={meter} />}
      {rulesRep && !playing && (
        <div className="take-card ch-rules-result" aria-live="polite" data-rules-score={Math.round(rulesRep.score * 100)}>
          <div className="take-score">
            {rx.result}: <b>{pct(rulesRep.score)}</b>
          </div>
          <ul className="perf-report">
            {rulesRep.checks.map((c) => (
              <li key={c.rule}>
                {RULE_NAME[c.rule][lang]}: <b dir="ltr">{c.total ? `${c.ok}/${c.total}` : '—'}</b>
              </li>
            ))}
          </ul>
          {rulesRep.bars.some((x) => x.breaks) && <small className="field-hint">{rx.where}</small>}
          {(() => {
            const d = debrief(rulesRep, parsed, meter, rules, bpm);
            return (
              <div className="debrief" data-debrief={d.next.kind}>
                <p className="db-head">{d.headline[lang]}</p>
                {d.good && <p className="db-good">{d.good[lang]}</p>}
                {d.work && <p className="db-work">{d.work[lang]}</p>}
                {d.where && <p className="db-where">{d.where[lang]}</p>}
                <div className="db-next">
                  <small>{d.next.why[lang]}</small>
                  <button
                    className="btn small"
                    onClick={() => {
                      if (d.next.challenge) setRules(d.next.challenge.rules);
                      setBpm(d.next.bpm);
                      setRulesRep(null);
                      setReport(null);
                    }}
                    data-debrief-next="1"
                  >
                    {d.next.kind === 'harder' ? (lang === 'he' ? 'לאתגר הבא' : 'Next challenge') : d.next.kind === 'easier' ? (lang === 'he' ? 'צעד אחורה' : 'Step back') : lang === 'he' ? 'שוב' : 'Again'}
                    {d.next.bpm !== bpm ? <> · <bdi dir="ltr">{d.next.bpm} BPM</bdi></> : ''}
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
      {openTx && !playing && (
        <TakeTranscript
          src={{ g: openTx.g, meter, fifths: home.fifths, band: (beatS, b0) => chartBacking(parsed, style, openTx.bpm, openTx.loops, meter, { countIn: false, drums }).events.map((e) => ({ ...e, start: e.start - b0 * beatS + 0.06 })) }}
          notes={openTx.notes}
          bpm={openTx.bpm}
          lang={lang}
          mode="open"
          actions={phrases ? { onSend: encoreSender(encSrc(openTx), phrases) } : {}}
        />
      )}
      {report && !playing && !openTx && (
        <div className="take-card" aria-live="polite" data-chart-report={Math.round(report.score * 100)}>
          <div className="take-score">
            {ix.score}: <b>{pct(report.score)}</b>
          </div>
          <ul className="perf-report">
            <li>
              {ix.strong}: <b dir="ltr">{pct(report.strongChordTones)}</b>
            </li>
            <li>
              {ix.ending}: <b>{report.endsOnChordTone ? '✓' : '✗'}</b>
            </li>
            <li>
              {ix.rhythm}: <b dir="ltr">{report.rhythmicVariety}/4</b>
            </li>
            <li>
              {ix.range}: <b dir="ltr">{report.rangeSemis}</b>
            </li>
            <li>
              {ix.approach}: <b dir="ltr">{pct(report.chromaticApproaches)}</b>
            </li>
          </ul>
          {report.tips.slice(0, 2).map((k) => (
            <p key={k} className="take-tip">
              <Icon k="tip" /> {ix.tips[k]}
            </p>
          ))}
        </div>
      )}
      {onDrill && !playing && (
        <details className="ch-practice" data-chart-practice="1">
          <summary>{lang === 'he' ? 'לתרגל בפסנתר: וויסינג, קומפינג, סטרייד' : 'Practice at the piano: voicings, comping, stride'}</summary>
          <div className="ch-rules">
            <select value={pv} onChange={(e) => setPv(e.target.value as ChartVoicing)} aria-label="voicing" data-practice-voicing="1">
              <optgroup label={lang === 'he' ? 'וויסינג' : 'Voicings'}>
                {VOICINGS.map((v) => (
                  <option key={v} value={v}>
                    {VOICING_NAME[v][lang]}
                  </option>
                ))}
              </optgroup>
              <optgroup label={lang === 'he' ? 'סטרייד' : 'Stride'}>
                {STRIDES.map((v) => (
                  <option key={v} value={v}>
                    {VOICING_NAME[v][lang]}
                  </option>
                ))}
              </optgroup>
            </select>
            <select value={pr} onChange={(e) => setPr(e.target.value as CompRhythm)} disabled={pv.startsWith('stride')} aria-label="rhythm" data-practice-rhythm="1">
              {RHYTHMS.map((r) => (
                <option key={r} value={r}>
                  {RHYTHM_NAME[r][lang]}
                </option>
              ))}
            </select>
            <select value={pm} onChange={(e) => setPm(e.target.value as ChartMode)} aria-label="mode" data-practice-mode="1">
              <option value="comp">{lang === 'he' ? 'רק ליווי' : 'Comp only'}</option>
              <option value="improv">{lang === 'he' ? 'שמאל מלווה, ימין מאלתרת' : 'LH comps, RH improvises'}</option>
            </select>
          </div>
          <button className="btn" disabled={!parsed.chords.length || parsed.errors.length > 0} onClick={() => (stop(), onDrill(chartKind(`txt:${encodeURIComponent(`${title.trim()}\n${text}`)}`, pv, pv.startsWith('stride') ? 'whole' : pr, pm), pv.startsWith('stride')))} data-practice-go="1">
            {lang === 'he' ? 'להתחיל — הטמפו עולה כשנקי' : 'Start — the tempo climbs as it gets clean'}
          </button>
        </details>
      )}
      <div className="ch-save">
        {dirty && (
          <button className="btn ghost small" onClick={() => onSave({ ...chart, title: title.trim() || tx.untitled, text, style, bpm, rules, scales, ...(melody.length ? { melody } : {}) })} disabled={!parsed.chords.length} data-chart-save="1">
            {tx.save}
          </button>
        )}
        {saved && (
          <button className="btn ghost small" onClick={() => (stop(), onDelete())} data-chart-delete="1">
            {tx.del}
          </button>
        )}
      </div>
    </main>
  );
}
