// Dev-only (#/dev/credit?lang=he|en&part=piece|drills&why=1): SPEC-CROSS-MODULE-CREDIT §4's off-plan note on a real
// SESSION-FRAME EXIT, for screenshots. `piece`: the piece coach's EXIT (pieceFrame) after a session on another piece than
// today's, the note with "Go to" today's piece; `drills`: a C major scales session on a D♭ day, "Go to D♭ major" and
// "Why?" (open with why=1). The note is the shared OffPlanNote (the one SessionOffNote renders). Not in the app's flow.
import { useEffect } from 'react';
import type { OffLine } from '../../engine/dayCredit';
import type { Piece } from '../../engine/piece/score';
import type { Chunk, PlanState } from '../../engine/piece/coach';
import { pieceSummary, sessionStartOf, type SummaryTake } from '../../engine/piece/summary';
import { pieceFrame } from '../../engine/sessionFrame/piece';
import { SessionFrame } from '../session/SessionFrame';
import { OffPlanNote } from '../CrossCredit';

const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
const lang = (q.get('lang') === 'en' ? 'en' : 'he') as 'he' | 'en';
const part = q.get('part') === 'drills' ? 'drills' : 'piece';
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

export function CreditGallery() {
  useEffect(() => {
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, []);
  const note = <OffPlanNote lines={[LINES[part]]} lang={lang} pieceName={(id) => NAMES[id] ?? id} onGo={() => {}} defaultOpen={why} />;
  if (part === 'drills')
    return (
      <main className="panel-screen" data-dev-credit="drills" style={{ padding: 14 }}>
        {note}
      </main>
    );
  return <SessionFrame mode="exit" frame={pieceExit()} lang={lang} onBack={() => {}} onDone={() => {}} streak={null} offPlan={note} />;
}
