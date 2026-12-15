// Dev-only (#/dev/credit?lang=he|en&part=piece|drills|workout&why=1): SPEC-CROSS-MODULE-CREDIT §4's off-plan note on a
// real SESSION-FRAME EXIT, for screenshots; `workout`: §3's day summary on the workout screen (the real editor, five
// blocks filled from outside and an off-plan line, built through the one credit function). `piece`: the piece coach's EXIT (pieceFrame) after a session on another piece than
// today's, the note with "Go to" today's piece; `drills`: a C major scales session on a D♭ day, "Go to D♭ major" and
// "Why?" (open with why=1). The note is the shared OffPlanNote (the one SessionOffNote renders). Not in the app's flow.
import { useEffect } from 'react';
import type { OffLine } from '../../engine/dayCredit';
import type { Piece } from '../../engine/piece/score';
import type { Chunk, PlanState } from '../../engine/piece/coach';
import { pieceSummary, sessionStartOf, type SummaryTake } from '../../engine/piece/summary';
import { pieceFrame } from '../../engine/sessionFrame/piece';
import { SessionFrame } from '../session/SessionFrame';
import { CrossCreditSummary, OffPlanNote } from '../CrossCredit';
import { addTake, creditDay, matchTake, type DayCreditDay, type DayPlan, type PlanBlock, type TakeFact } from '../../engine/dayCredit';
import { summaryOf } from '../crossCreditModel';
import { blockLabel, WorkoutEditor } from '../Workout';
import { CourseContext } from '../courseContext';
import { STRINGS } from '../../i18n/strings';
import type { Settings } from '../../storage/progress';
import type { PathView } from '../../engine/path';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const part = q.get('part') === 'drills' ? 'drills' : q.get('part') === 'workout' ? 'workout' : 'piece';
const why = q.get('why') === '1';

const ch = (id: string, from: number, to: number, best: number): Chunk => ({ id, kind: 'chunk', from, to, tempo: best || 40, status: 'open', best });
const plan = (chunks: Chunk[], o: Partial<PlanState> = {}): PlanState => ({ target: 112, backward: false, chunks, order: chunks.map((c) => c.id), day: '2026-12-14', done: false, log: [], ...o });
const T0 = Date.now() - 20 * 60_000;
let n = 0;
const take = (o: Partial<SummaryTake>): SummaryTake => ({ at: new Date(T0 + ++n * 60_000).toISOString(), durMs: 20_000, src: 'midi', kind: 'rep', chunk: 'c0', from: 0, to: 3, tempo: 60, clean: false, acc: 0.9, ...o });

function pieceExit() {
  const piece = { title: 'Für Elise', bars: Array.from({ length: 24 }, (_, i) => ({ number: String(i + 1), start: i * 3, beats: 3 })), notes: [] } as unknown as Piece;
  const start = plan([ch('c0', 0, 3, 56), ch('c1', 4, 7, 0), ch('c2', 8, 11, 0)]);
  const end = plan([ch('c0', 0, 3, 66), ch('c1', 4, 7, 50), ch('c2', 8, 11, 0)]);
  const s0 = sessionStartOf(start, 24, [{ from: 0, to: 3, bpm: 98 }]);
  const takes = [take({ acc: 0.82 }), take({ acc: 0.97, clean: true, tempo: 66 }), take({ chunk: 'c1', from: 4, to: 7, tempo: 50, acc: 0.96, clean: true })];
  const data = pieceSummary({ bars: 24, start: s0, end, takes, activeMs: 9 * 60_000 });
  return pieceFrame({ mode: 'exit', plan: end, piece, title: { en: 'Für Elise', he: 'Für Elise' }, now: new Date(), session: { id: 's-1', startedAt: takes[0].at, activeMs: 9 * 60_000, start: s0, takes }, summary: data, next: null });
}

const NAMES: Record<string, string> = { 'sp-minuet': 'Minuet in G', 'sp-elise': 'Für Elise' };
const LINES: Record<'piece' | 'drills', OffLine> = {
  piece: { reason: 'piece', planTarget: { kind: 'piece', piece: 'sp-minuet' }, ms: 9 * 60_000, f: { course: 'keys', module: 'piece', piece: 'sp-elise' } },
  drills: { reason: 'key', planTarget: { kind: 'key', root: 1, group: 'major' }, ms: 6 * 60_000, f: { course: 'keys', module: 'drills-key', item: 'scales:scale:0:RL:o2' } },
};

// §3 on the workout screen: a D♭ day of 40 minutes, five blocks filled from Drills, the piece coach and the studio
const DB = 'scales:scale:1:RL:o2';
const WBLOCKS: PlanBlock[] = [
  { id: 'warm', target: { kind: 'rubato' }, minutes: 4, items: ['arps:arp:1:RL:o2'] },
  { id: 'keys', target: { kind: 'keys' }, minutes: 12, items: [DB, 'scales:scale:5:RL:o2'] },
  { id: 'rep', target: { kind: 'improv', mode: 'repertoire', piece: 'sp-minuet' }, minutes: 10 },
  { id: 'im', target: { kind: 'improv', mode: 'improv' }, minutes: 6 },
  { id: 'str', target: { kind: 'strengthen' }, minutes: 4, items: ['triads:triad:6:RL:o1'] },
  { id: 'lk', target: { kind: 'game', game: 'licks' }, minutes: 4 },
];
function workoutScreen() {
  const t = STRINGS[lang];
  const plan: DayPlan = { course: 'keys', created: '2026-12-15T07:00:00Z', device: 'dev', rev: 0, total: 40, blocks: WBLOCKS, cells: [], week: { root: 1, group: 'major' }, at: 0 };
  const facts: TakeFact[] = [
    { course: 'keys', module: 'drills-key', sitting: 'd1', item: 'arps:arp:1:RL:o2', activeMs: 4.5 * 60_000, soundingMs: 3 * 60_000 },
    { course: 'keys', module: 'drills-key', sitting: 'd1', item: DB, activeMs: 7 * 60_000, soundingMs: 5 * 60_000 },
    { course: 'keys', module: 'piece', sitting: 'p1', piece: 'sp-minuet', activeMs: 11 * 60_000, soundingMs: 8 * 60_000 },
    { course: 'keys', module: 'improv', sitting: 'i1', mode: 'improv', activeMs: 6 * 60_000, soundingMs: 5 * 60_000 },
    { course: 'keys', module: 'drills-key', sitting: 'd1', item: 'triads:triad:6:RL:o1', activeMs: 2 * 60_000, soundingMs: 90_000 },
    { course: 'keys', module: 'drills-key', sitting: 'd2', item: 'scales:scale:0:RL:o2', activeMs: 6 * 60_000, soundingMs: 4 * 60_000 },
  ];
  let d: DayCreditDay = { log: {} };
  const t0 = Date.now() - 3 * 3600_000;
  facts.forEach((f, i) => (d = addTake(d, 'dev', f, matchTake(plan, f), t0 + i * 20 * 60_000)));
  const byId = new Map(WBLOCKS.map((b) => [b.id, b]));
  const sum = summaryOf(plan, creditDay(plan, d.log), lang, { name: (id) => blockLabel(t, byId.get(id)!.target, lang, id), goalSet: true, pieceName: (id) => NAMES[id] ?? id, full: true });
  const view = { units: [] } as unknown as PathView;
  return (
    <CourseContext.Provider value={{ active: 'keys', mine: ['keys'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false, setJazzFocus: () => {} }}>
      <WorkoutEditor t={t} lang={lang} blocks={WBLOCKS.map((b) => ({ id: b.id, target: b.target, minutes: b.minutes }))} suggested={[]} view={view} settings={{ uiLang: lang } as Settings} onSave={() => {}} onSaveDefault={() => {}} onClose={() => {}} addOptions={{ suggested: [], topics: [], games: [] }} dayDone={<CrossCreditSummary sum={sum} lang={lang} title={null} />} />
    </CourseContext.Provider>
  );
}

export function CreditGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, []);
  if (part === 'workout') return workoutScreen();
  const note = <OffPlanNote lines={[LINES[part]]} lang={lang} pieceName={(id) => NAMES[id] ?? id} onGo={() => {}} defaultOpen={why} />;
  if (part === 'drills')
    return (
      <main className="panel-screen" data-dev-credit="drills" style={{ padding: 14 }}>
        {note}
      </main>
    );
  return <SessionFrame mode="exit" frame={pieceExit()} lang={lang} onBack={() => {}} onDone={() => {}} streak={null} offPlan={note} />;
}
