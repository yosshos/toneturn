// My pieces (SPEC-PIECE, phase B): bring a score (MusicXML or MIDI), set a target tempo, and the coach runs the
// practice — chunk by chunk, tempo step by tempo step, joining as it goes. Pieces live on this device (IndexedDB).

import { useEffect, useMemo, useRef, useState } from 'react';
import { recordTakeAnalysis } from '../storage/analysis';
import { refreshProfile } from '../storage/profile';
import { unzipMxl } from '../engine/leadsheet';
import { parseMidi, parseMusicXml, type Piece } from '../engine/piece/score';
import { barMastery, CLEAN_ACC, initPlan, maintOf, planProgress, reviewDue, startDay, type CoachEvent, type PlanState, type RepResult, type Task } from '../engine/piece/coach';
import { barLabel, chunkDrill } from '../engine/piece/toDrill';
import { judgeTake, takeLine } from '../engine/piece/judge';
import { continuePieces as continueRows, type ContinueRow } from '../engine/piece/continue';
import type { PlayedNote, TakeMetrics } from '../engine/drills/types';
import { shadowDiag } from './diagSite';
import { emitDetail, pieceDetailOf, type PieceCtx } from '../engine/takeDetail';
import { defaultChannel } from '../engine/drills/channel';
import { tts } from './services';
import { indexedKV, memoryKV, type KV } from '../storage/kv';
import { localDay, type Settings } from '../storage/progress';
import { DrillTake, MarkLegend } from './DrillTake';
import { TouchLines } from './TouchLines';
import { ScoreView } from './ScoreView';
import { WaitMode } from './WaitMode';
import type { NoteMark } from '../engine/noteMarks';
import { DEFAULT_CAL } from './drillSettings';
import { inputLatency } from '../engine/latency';
import { midi } from '../speech/midi';
import { Icon } from './icons';
import { flexJudge, type FlexResult } from '../engine/piece/rubato';
import { flowFor, flowTask, initFlow, meet, memoryOpen, recordFlowRep, recordMemory, recordPre, STAGES, stageOf, startMemory, stopMemory, type FlowEvent, type FlowState, type FlowTask, type StageId } from '../engine/piece/stages';
import { excerptOf, fullPieceOf, LIBRARY, libraryItem, libraryPieceId, loadLibraryPiece } from '../content/classicalLibrary';
import { carryExcerpt } from '../engine/piece/excerpt';
import type { LibraryItem } from '../engine/library/schema';
import { HearButton } from './HearDrill';
import '../classical.css';

export interface StoredPiece {
  id: string;
  piece: Piece;
  plan: PlanState;
  addedAt: string;
  /** Practice minutes per local day. */
  minutes: Record<string, number>;
  /** The staged flow (piece/stages.ts); absent on a piece added before it (built from the plan on open). */
  flow?: FlowState;
  /** A classical-library item (content/classicalLibrary.ts): its id. */
  libId?: string;
}

const kv: KV = (() => {
  try {
    return typeof indexedDB !== 'undefined' ? indexedKV('toneturn-pieces', 'pieces') : memoryKV();
  } catch {
    return memoryKV();
  }
})();
export const loadPieces = async () => (await kv.get<StoredPiece[]>('all')) ?? [];
/** Learned pieces whose spaced review run is due on `day` (SPEC-PIECE §2.10; the workout adds a piece-review block). */
export const piecesDue = (ps: StoredPiece[], day: string) => ps.filter((sp) => reviewDue(sp.plan, day));
const savePieces = (ps: StoredPiece[]) => kv.set('all', ps);

/** A library piece on this device: the stored one, or a new plan (target = the record's tempo) with its staged flow. */
export async function openLibraryPiece(item: LibraryItem, lang: 'en' | 'he'): Promise<string> {
  const id = libraryPieceId(item.id);
  const ps = await loadPieces();
  if (ps.some((x) => x.id === id)) return id;
  const piece = await loadLibraryPiece(item, lang);
  const target = Math.round(item.tempo ?? piece.tempo ?? 100);
  let plan = initPlan(piece, { target }, localDay(new Date()));
  // a full piece whose opening the learner practised as the engraved excerpt: carry that progress (the excerpt's own
  // stored piece stays as it is)
  const exId = excerptOf(item.id);
  const ex = exId ? ps.find((x) => x.id === libraryPieceId(exId)) : undefined;
  if (ex) plan = carryExcerpt(plan, ex.plan, 0, ex.piece.bars.length);
  const sp: StoredPiece = { id, piece, plan, flow: initFlow(piece, plan, item.timing), addedAt: new Date().toISOString(), minutes: {}, libId: item.id };
  await savePieces([sp, ...ps]);
  return id;
}
/** The stage each library piece has reached on this device, and its memory mark. */
export function libraryProgress(ps: StoredPiece[]): Map<string, { stage: StageId | null; memory: boolean; done: boolean; excerpt?: boolean }> {
  const out = new Map<string, { stage: StageId | null; memory: boolean; done: boolean; excerpt?: boolean }>();
  for (const sp of ps) if (sp.libId) out.set(sp.libId, { stage: stageOf(sp.plan, sp.flow), memory: !!sp.flow?.memory.earned, done: sp.plan.done });
  // the library lists a full piece in place of its excerpt: until the full piece is started, its row shows how far the
  // excerpt (its opening bars) came — never 'learned', the full piece is longer
  for (const sp of ps) {
    const full = sp.libId ? fullPieceOf(sp.libId) : null;
    if (full && !out.has(full)) out.set(full, { stage: stageOf(sp.plan, sp.flow), memory: false, done: false, excerpt: true });
  }
  return out;
}
/** The library rows on My pieces when the whole library is a tap away: the pieces started on this device, then the
 *  essential pieces, by level — at most `max` (the full list, 100+ items, lives on the library screen). */
export function libraryPreview(items: LibraryItem[], prog: Map<string, unknown>, max = 8): LibraryItem[] {
  const byLevel = (a: LibraryItem, b: LibraryItem) => a.level - b.level || Number(b.essential) - Number(a.essential);
  const started = items.filter((x) => prog.has(x.id)).sort(byLevel);
  const ess = items.filter((x) => x.essential && !prog.has(x.id)).sort(byLevel);
  return [...started, ...ess].slice(0, Math.max(max, started.length));
}
/** The started pieces for "Continue" (engine/piece/continue.ts), titled in the UI language. */
export const continuePieces = (ps: StoredPiece[], lang: 'en' | 'he'): ContinueRow[] => continueRows(ps, (sp) => (sp.libId ? libraryItem(sp.libId)?.title[lang] : undefined) ?? sp.piece.title);
/** "Continue": the started pieces at the top of the library and My pieces, each with its progress bar. */
export function ContinueList({ rows, lang, onOpen }: { rows: ContinueRow[]; lang: 'en' | 'he'; onOpen: (id: string) => void }) {
  if (!rows.length) return null;
  const he = lang === 'he';
  return (
    <section className="pc-continue" data-piece-continue={rows.length}>
      <h2 className="cl-level">{he ? 'להמשיך' : 'Continue'}</h2>
      <ul className="cl-list">
        {rows.map((r) => (
          <li key={r.id}>
            <button className="cl-row" onClick={() => onOpen(r.id)} data-piece-continue-row={r.id}>
              <span className="cl-row-text">
                <b dir="auto">{r.title}</b>
                <span className="pc-cont-bar" aria-hidden="true">
                  <span style={{ width: `${Math.max(2, Math.round(r.pct * 100))}%` }} />
                </span>
                <small dir="auto">
                  {r.stage ? `${STAGE_NAME[r.stage][lang]} · ` : ''}
                  <bdi>
                    {r.bars}/{r.of}
                  </bdi>{' '}
                  {he ? 'תיבות' : 'bars'}
                </small>
              </span>
              <span className="cl-stage" dir="ltr">
                {Math.round(r.pct * 100)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The learner's current library piece: the one practised most recently and not yet learned. */
export function currentLibraryPiece(ps: StoredPiece[]): StoredPiece | null {
  const open = ps.filter((sp) => sp.libId && !sp.plan.done);
  const last = (sp: StoredPiece) => sp.plan.log[sp.plan.log.length - 1]?.at ?? sp.addedAt;
  return open.sort((a, b) => last(b).localeCompare(last(a)))[0] ?? null;
}

const TX = {
  en: {
    title: 'My pieces', add: 'Add a piece', formats: 'MusicXML (.musicxml, .xml, .mxl) or MIDI (.mid). From MuseScore: File → Export → MusicXML.', none: 'No pieces yet.', bad: 'This file could not be read:',
    setup: 'Set up', target: 'Target tempo', chunk: 'Bars per chunk', backward: 'Start from the end', start: 'Start practicing', back: 'Back', del: 'Delete', progress: 'learned',
    bars: 'bars', tempo: '♩ =', loop: 'Fix this bar', seam: 'The join', join: 'Put it together', warm: 'Warm-up', burst: 'One burst at full tempo', spot: 'The hard spot', chunk1: 'Next part', trouble: 'The bar that keeps tripping you',
    done: 'You can play the whole piece at the target tempo.', again: 'Again', minutes: 'min today',
    review: 'Review run', reviewDue: 'Review due', nextReview: 'Next review',
    library: 'Classical library', libraryHint: 'Public-domain pieces in our own engraving, learned stage by stage.', grade: 'Level',
  },
  he: {
    title: 'היצירות שלי', add: 'להוסיף יצירה', formats: 'MusicXML (‏.musicxml, ‏.xml, ‏.mxl) או MIDI (‏.mid). ממיוזסקור: קובץ ← ייצוא ← MusicXML.', none: 'עדיין אין יצירות.', bad: 'לא ניתן לקרוא את הקובץ:',
    setup: 'הגדרה', target: 'טמפו יעד', chunk: 'תיבות בכל קטע', backward: 'להתחיל מהסוף', start: 'להתחיל להתאמן', back: 'חזרה', del: 'מחיקה', progress: 'נלמד',
    bars: 'תיבות', tempo: '♩ =', loop: 'לתקן את התיבה הזו', seam: 'החיבור', join: 'לחבר הכול', warm: 'חימום', burst: 'פרץ אחד בטמפו המלא', spot: 'המקום הקשה', chunk1: 'החלק הבא', trouble: 'התיבה שחוזרת להכשיל',
    done: 'אתם מנגנים את כל היצירה בטמפו היעד.', again: 'שוב', minutes: 'דק׳ היום',
    review: 'ניגון חזרה', reviewDue: 'חזרה היום', nextReview: 'החזרה הבאה',
    library: 'ספרייה קלאסית', libraryHint: 'יצירות בנחלת הכלל, בתווים שכתבנו בעצמנו, שלב אחרי שלב.', grade: 'רמה',
  },
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Toni's brief for the next task (FIXES 2026-12-02 item 3): what to play, where and how fast — spoken when the task
 * changes (a new kind, passage or stage), as in the key session. Written for the ear: "tempo 60", not "♩ = 60".
 */
export function briefOf(ft: FlowTask, p: Piece, lang: 'en' | 'he'): string | null {
  const t = ft.task;
  if (!t) return null;
  const he = lang === 'he';
  const bars = barLabel(p, t.from, t.to, lang);
  const at = he ? `בטמפו ${t.tempo}` : `at tempo ${t.tempo}`;
  if (ft.memory) return ft.memory === 'start' ? (he ? `מהזיכרון, מ${bars}.` : `From memory, starting at ${bars}.`) : he ? 'מהזיכרון, כל היצירה.' : 'From memory, the whole piece.';
  switch (ft.pre) {
    case 'probe': return he ? `קריאה ראשונה של ${bars}, בלי טמפו — רק למצוא את הצלילים.` : `A first read-through of ${bars}, no tempo — just find the notes.`;
    case 'hands-R': return he ? `יד ימין לבד, ${bars}, בלי טמפו.` : `Right hand alone, ${bars}, no tempo.`;
    case 'hands-L': return he ? `יד שמאל לבד, ${bars}, בלי טמפו.` : `Left hand alone, ${bars}, no tempo.`;
    case 'rubato': return he ? `ידיים יחד, לאט ובלי טמפו: ${bars}.` : `Hands together, slowly, no tempo: ${bars}.`;
  }
  if (ft.stage === 'music') return he ? `${bars} ${at}. עכשיו גם המוזיקה: הדינמיקה, המגע והפדל הכתובים.` : `${cap(bars)} ${at}. Now the music too: the written dynamics, touch and pedal.`;
  switch (t.kind) {
    case 'loop': return he ? `${bars} לבד, ${at}.` : `${cap(bars)} on its own, ${at}.`;
    case 'seam': return he ? `החיבור: ${bars}, ${at}.` : `The join: ${bars}, ${at}.`;
    case 'join': return he ? `מחברים: ${bars} ברצף, ${at}.` : `Put it together: ${bars} in one go, ${at}.`;
    case 'warm': return he ? `חימום: ${bars}, ${at}.` : `Warm-up: ${bars}, ${at}.`;
    case 'burst': return he ? `פרץ אחד בטמפו המלא: ${bars}.` : `One burst at full tempo: ${bars}.`;
    case 'spot': return he ? `המקום הקשה: ${bars}, ${at}.` : `The hard spot: ${bars}, ${at}.`;
    case 'trouble': return he ? `התיבה שחוזרת להכשיל: ${bars}, ${at}.` : `The bar that keeps tripping you: ${bars}, ${at}.`;
    case 'review': return he ? `ניגון חזרה של כל היצירה, ${at}.` : `A review run of the whole piece, ${at}.`;
  }
  return he ? `${bars} ${at}. כל ניגון נקי — מהר יותר.` : `${cap(bars)} ${at}. Every clean take goes a little faster.`;
}
/** A line as Toni says it ("♩ = 60" → "tempo 60", no symbols). */
const spoken = (s: string, lang: 'en' | 'he') => s.replace(/♩\s*=\s*/g, lang === 'he' ? 'טמפו ' : 'tempo ').replace(/[✓—]/g, (c) => (c === '—' ? ',' : ''));

/** The coach's words for what just happened (one line, the most important event). */
export function coachLine(evs: CoachEvent[], lang: 'en' | 'he', p: Piece, plan: PlanState): string | null {
  const he = lang === 'he';
  const range = (id: string) => {
    const c = plan.chunks.find((x) => x.id === id);
    return c ? barLabel(p, c.from, c.to, lang) : '';
  };
  const pick = ['reviewRun', 'pieceDone', 'fullRun', 'join', 'seam', 'newChunk', 'chunkDone', 'rest', 'stepBack', 'slower', 'ease', 'loopDone', 'rotate', 'stepUp', 'burst'] as const;
  for (const k of pick) {
    const e = evs.find((x) => x.k === k);
    if (!e) continue;
    switch (e.k) {
      case 'reviewRun':
        if (!e.clean) return he ? 'הניגון נשבר — מחר עוד ניגון חזרה, והתיבות החלשות קודם.' : 'The run broke down — another review run tomorrow, weak bars first.';
        return he ? `ניגון חזרה נקי. החזרה הבאה בעוד ${e.days} ימים.` : `A clean review run. Next review in ${e.days} days.`;
      case 'pieceDone': return he ? 'היצירה נלמדה! שני ניגונים נקיים בטמפו, בשני ימים שונים.' : 'Piece learned: two clean full runs at tempo, on two different days.';
      case 'fullRun': return he ? 'ניגון מלא ונקי בטמפו היעד. עוד אחד ביום אחר — וסיימתם.' : 'A clean full run at target tempo. One more on another day and it is yours.';
      case 'join': return he ? `עכשיו מחברים: ${range(e.chunk)} ברצף.` : `Now put it together: ${range(e.chunk)} in one go.`;
      case 'seam': return he ? `עובדים על החיבור — סוף קטע אחד אל תחילת הבא.` : 'Work the join: the end of one part into the start of the next.';
      case 'newChunk': return he ? `מוסיפים קטע חדש: ${range(e.chunk)}.` : `Adding the next part: ${range(e.chunk)}.`;
      case 'chunkDone': return he ? `${range(e.chunk)} — בטמפו היעד ✓` : `${range(e.chunk)} — at target tempo ✓`;
      case 'stepBack': return he ? `${barLabel(p, e.bar, e.bar, lang)} לבד, לאט יותר (♩ = ${e.tempo}) — פעם אחת נקי וחוזרים לקטע.` : `${cap(barLabel(p, e.bar, e.bar, lang))} on its own, slower (♩ = ${e.tempo}) — once clean, back to the passage.`;
      case 'slower': return he ? `קצת יותר לאט, ♩ = ${e.tempo}, כדי שיישאר נקי.` : `A little slower, ♩ = ${e.tempo}, so it stays clean.`;
      case 'ease': return he ? `כמעט. קצת יותר לאט: ♩ = ${e.tempo}.` : `Nearly. A touch slower: ♩ = ${e.tempo}.`;
      case 'loopDone': return he ? 'מתוקן. חוזרים לקטע המלא.' : 'Fixed. Back to the whole passage.';
      case 'stepUp': return e.big ? (he ? `נקי ובביטחון — צעד גדול יותר: ♩ = ${e.tempo}.` : `Clean, with room to spare — a bigger step: ♩ = ${e.tempo}.`) : he ? `נקי — עולים ל־♩ = ${e.tempo}.` : `Clean — up to ♩ = ${e.tempo}.`;
      case 'burst': return he ? 'עכשיו פרץ קצר אחד בטמפו המלא — רק התיבה הראשונה.' : 'Now one short burst at full tempo — just the first bar.';
      case 'rest': return he ? 'הדיוק יורד — זה זמן טוב להפסקה קצרה.' : 'Accuracy is slipping — a good moment for a short break.';
      case 'rotate': return he ? `לרענן את האוזן: עכשיו ${range(e.chunk)}, ונחזור לכאן אחר כך.` : `Fresh ears: ${range(e.chunk)} now — we'll come back to this one.`;
    }
  }
  return null;
}

export function PiecesScreen({ settings, onBack, onMinutes, openId, onLibrary, onByHeart }: { settings: Settings; onBack: () => void; /** SPEC-BADGES B7: a clean whole-piece run from memory at the target tempo (the `piece:` badge facts). */ onByHeart?: (pieceId: string, bars: number, bpm: number) => void; /** The classical library screen. */ onLibrary?: () => void; onMinutes: (minutes: number, cleanReps: number) => void; /** Opened on one piece (Repertoire's piece page): its practice opens at once and Back returns there. */ openId?: string | null }) {
  const lang = settings.uiLang;
  const tx = TX[lang];
  const [pieces, setPieces] = useState<StoredPiece[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [setup, setSetup] = useState<{ piece: Piece; target: number; size: number; backward: boolean } | null>(null);
  const [open, setOpen] = useState<string | null>(openId ?? null);
  useEffect(() => {
    void loadPieces().then(setPieces);
  }, []);
  const libProg = useMemo(() => libraryProgress(pieces ?? []), [pieces]);
  const update = (sp: StoredPiece) =>
    setPieces((ps) => {
      const next = (ps ?? []).map((x) => (x.id === sp.id ? sp : x));
      void savePieces(next);
      return next;
    });
  const importFile = async (f: File) => {
    setErr(null);
    try {
      const name = f.name.replace(/\.[^.]+$/, '');
      const bytes = new Uint8Array(await f.arrayBuffer());
      const zip = bytes[0] === 0x50 && bytes[1] === 0x4b; // .mxl is a zip
      const piece = /\.(mid|midi)$/i.test(f.name) ? parseMidi(bytes, name) : parseMusicXml(zip ? await unzipMxl(bytes) : new TextDecoder().decode(bytes));
      if (piece.title === 'Untitled') piece.title = name;
      if (!piece.notes.length) throw new Error('no notes');
      setSetup({ piece, target: Math.round(piece.tempo ?? 100), size: 4, backward: false });
    } catch (e) {
      setErr(`${tx.bad} ${f.name} — ${(e as Error).message}`);
    }
  };
  const begin = () => {
    if (!setup) return;
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}`;
    const plan = initPlan(setup.piece, { target: setup.target, chunkBars: setup.size, backward: setup.backward }, localDay(new Date()));
    // the set-up page was the piece's first meeting (title, bars, target): the staged flow starts at the read-through
    const sp: StoredPiece = { id, piece: setup.piece, plan, flow: initFlow(setup.piece, plan, 'strict', true), addedAt: new Date().toISOString(), minutes: {} };
    const next = [sp, ...(pieces ?? [])];
    setPieces(next);
    void savePieces(next);
    setSetup(null);
    setOpen(id);
  };
  const cur = pieces?.find((p) => p.id === open);
  if (cur) return <PiecePractice settings={settings} sp={cur} onSave={update} onBack={() => (openId && open === openId ? onBack() : setOpen(null))} onMinutes={onMinutes} onByHeart={onByHeart} />;

  if (setup)
    return (
      <main className="panel-screen pieces" data-piece-setup="1">
        <header className="screen-head">
          <button className="icon-btn" onClick={() => setSetup(null)} aria-label={tx.back}>
            <Icon k="back" />
          </button>
          <h1>{tx.setup}</h1>
        </header>
        <section className="set-card">
          <h2 dir="auto">{setup.piece.title}</h2>
          <p className="field-hint">
            {setup.piece.composer ? `${setup.piece.composer} · ` : ''}
            {setup.piece.bars.length} {tx.bars}
          </p>
          <label className="pc-field">
            <span>{tx.target}</span>
            <span className="ch-step" dir="ltr">
              <button className="icon-btn" onClick={() => setSetup({ ...setup, target: Math.max(30, setup.target - 4) })} aria-label="−">
                <Icon k="minus" />
              </button>
              <b>{setup.target}</b>
              <button className="icon-btn" onClick={() => setSetup({ ...setup, target: Math.min(240, setup.target + 4) })} aria-label="+">
                <Icon k="plus" />
              </button>
            </span>
          </label>
          <div className="pc-field">
            <span>{tx.chunk}</span>
            <span className="chips">
              {[2, 4, 8].map((n) => (
                <button key={n} className={`chip ${setup.size === n ? 'on' : ''}`} onClick={() => setSetup({ ...setup, size: n })}>
                  {n}
                </button>
              ))}
            </span>
          </div>
          <label className="pc-field">
            <span>{tx.backward}</span>
            <input type="checkbox" checked={setup.backward} onChange={(e) => setSetup({ ...setup, backward: e.target.checked })} />
          </label>
          <button className="btn mega" onClick={begin} data-piece-start="1">
            {tx.start}
          </button>
        </section>
      </main>
    );

  return (
    <main className="panel-screen pieces" data-pieces="1">
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={tx.back}>
          <Icon k="back" />
        </button>
        <h1>{tx.title}</h1>
      </header>
      <ContinueList rows={continuePieces(pieces ?? [], lang)} lang={lang} onOpen={setOpen} />
      <label className="btn pc-add">
        + {tx.add}
        <input type="file" accept=".musicxml,.xml,.mxl,.mid,.midi,application/vnd.recordare.musicxml,application/vnd.recordare.musicxml+xml,audio/midi" hidden onChange={(e) => e.target.files?.[0] && void importFile(e.target.files[0])} data-piece-file="1" />
      </label>
      <p className="field-hint">{tx.formats}</p>
      {err && <p className="field-hint ch-err">{err}</p>}
      {pieces && !pieces.length && <p className="field-hint">{tx.none}</p>}
      <ul className="ch-list pc-list">
        {(pieces ?? []).map((sp) => {
          const pr = planProgress(sp.plan, sp.piece.bars.length);
          return (
            <li key={sp.id}>
              <button className="ch-row" onClick={() => setOpen(sp.id)} data-piece-open={sp.id}>
                <span className="pc-name">
                  <b dir="auto">{sp.piece.title}</b>
                  <span className="dt-bar" aria-hidden="true">
                    <span style={{ width: `${Math.round(pr * 100)}%` }} />
                  </span>
                </span>
                {reviewDue(sp.plan, localDay(new Date())) ? (
                  <small className="pc-due" data-piece-due={sp.id}>
                    {tx.reviewDue}
                  </small>
                ) : (
                  <small dir="ltr">
                    {Math.round(pr * 100)}% {tx.progress}
                  </small>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {/* The classical library (content/classicalLibrary.ts): its pieces open in the same coach, staged (piece/stages.ts). */}
      <h2 className="pc-lib-head">{tx.library}</h2>
      <p className="field-hint">{tx.libraryHint}</p>
      <ul className="ch-list pc-list" data-pd-library="1">
        {(onLibrary ? libraryPreview(LIBRARY, libProg) : [...LIBRARY].sort((a, b) => a.level - b.level || Number(b.essential) - Number(a.essential)))
          .map((it) => {
            const pr = libProg.get(it.id);
            return (
              <li key={it.id}>
                <button className="ch-row" onClick={() => void openLibraryPiece(it, lang).then((id) => loadPieces().then((ps) => (setPieces(ps), setOpen(id))))} data-pd-piece={it.id}>
                  <span className="pc-name">
                    <b dir="auto">{it.title[lang]}</b>
                    <small dir="auto">
                      {it.composer[lang]} · <bdi>{it.catalogue}</bdi>
                    </small>
                  </span>
                  <small>{pr?.stage ? STAGE_NAME[pr.stage][lang] : `${tx.grade} ${it.level}`}</small>
                </button>
              </li>
            );
          })}
      </ul>
      {onLibrary && (
        <button className="link" onClick={onLibrary} data-open-library="1">
          {lang === 'he' ? 'כל הספרייה: לפי רמה, מלחין וטכניקה' : 'The whole library: by level, composer and technique'}
        </button>
      )}
    </main>
  );
}

/** The result stays on the score this long (at least) before the next take starts by itself (as the key session). */
const REVIEW_MS = 1800;

/** A flexible piece's take, in one line: where it stopped, unevenness, or the tempo against the task's. */
export function flexWhy(fx: FlexResult, errorBar: number | null, p: Piece, lang: 'en' | 'he'): string {
  const he = lang === 'he';
  const where = errorBar !== null ? cap(barLabel(p, errorBar, errorBar, lang)) : null;
  if (fx.acc < CLEAN_ACC) return he ? `${where ? `${where}: ` : ''}חסרים צלילים — לאט יותר, כל צליל.` : `${where ? `${where}: ` : ''}notes were missing — slower, every note.`;
  switch (fx.why) {
    case 'hesitation': return he ? `${where ? `${where}: ` : ''}עצרתם — המשיכו לזרום, גם עם טעות.` : `${where ? `${where}: ` : ''}you stopped — keep it flowing, even through a slip.`;
    case 'jitter': return he ? 'הצלילים לא אחידים — תנו לפעמה לשאת אתכם.' : 'The notes were uneven — let the pulse carry you.';
    case 'slow': return he ? `לאט מהמשימה (♩ = ${fx.meanBpm}).` : `Slower than the task (♩ = ${fx.meanBpm}).`;
    case 'fast': return he ? `מהר מהמשימה (♩ = ${fx.meanBpm}).` : `Faster than the task (♩ = ${fx.meanBpm}).`;
  }
  return he ? 'עוד לא נקי.' : 'Not clean yet.';
}

const FLOW_KINDS = new Set<string>(['probe', 'handDone', 'rubatoDone', 'prePass', 'preMiss', 'musicOn', 'musicDone', 'musicFirst', 'memoryStart', 'memoryRun', 'memoryEarned', 'memoryWarm', 'memoryRetry']);

export const STAGE_NAME: Record<StageId, { en: string; he: string }> = {
  meet: { en: 'Meet the piece', he: 'היכרות עם היצירה' },
  probe: { en: 'Read-through', he: 'קריאה ראשונה' },
  hands: { en: 'Hands separate', he: 'ידיים בנפרד' },
  rubato: { en: 'Slowly, no tempo', he: 'לאט, בלי טמפו' },
  ladder: { en: 'Tempo ladder', he: 'סולם הטמפו' },
  joins: { en: 'Joins', he: 'חיבורים' },
  music: { en: 'The music', he: 'המוזיקה' },
  runs: { en: 'Full runs', he: 'ניגונים מלאים' },
  memory: { en: 'From memory', he: 'מהזיכרון' },
  review: { en: 'Review', he: 'חזרה' },
};

/** The flow's words for what just happened (one line; null when the coach's own line says it). */
export function flowLine(evs: FlowEvent[], lang: 'en' | 'he'): string | null {
  const he = lang === 'he';
  const order: FlowEvent['k'][] = ['memoryEarned', 'memoryWarm', 'memoryRetry', 'memoryRun', 'memoryStart', 'musicFirst', 'musicDone', 'rubatoDone', 'handDone', 'probe', 'musicOn', 'prePass', 'preMiss'];
  for (const k of order) {
    const e = evs.find((x) => x.k === k);
    if (!e) continue;
    switch (e.k) {
      case 'memoryEarned': return he ? 'סימון הזיכרון הושג: שלוש התחלות אקראיות וניגון מלא, בקר.' : 'Memory mark earned: three random starts and a full run, cold.';
      case 'memoryWarm': return he ? 'נקי מהזיכרון. הסימון דורש התחלה קרה: 8 שעות אחרי התרגול האחרון.' : 'Clean from memory. The mark needs a cold start: 8 hours after your last practice.';
      case 'memoryRetry': return he ? 'היצירה צריכה את התווים עוד קצת. נסו את הזיכרון ביום אחר.' : 'This one needs the score a little longer. Try from memory another day.';
      case 'memoryRun': return e.clean ? null : he ? 'הניגון המלא נשבר.' : 'The full run broke down.';
      case 'memoryStart': return e.clean ? (he ? `מהזיכרון: נקי (${e.n} מתוך 3).` : `From memory: clean (${e.n} of 3).`) : he ? 'עוד לא מהזיכרון — נקודת ההתחלה הבאה.' : 'Not from memory yet — the next starting point.';
      case 'musicFirst': return he ? 'ניגון נקי בטמפו — הוא ייחשב כשגם הדינמיקה והמגע יעברו.' : 'A clean run at tempo — it counts once the dynamics and touch pass too.';
      case 'musicDone': return he ? 'המוזיקה שם: הדינמיקה והמגע עברו פעמיים.' : 'The music is there: dynamics and touch passed twice.';
      case 'rubatoDone': return he ? 'נקי בלי טמפו — סולם הטמפו נפתח.' : 'Clean without tempo — the tempo ladder opens.';
      case 'handDone': return e.hand === 'R' ? (he ? 'יד ימין נקייה. עכשיו יד שמאל.' : 'Right hand clean. Now the left hand.') : he ? 'יד שמאל נקייה. עכשיו שתי הידיים, לאט, בלי טמפו.' : 'Left hand clean. Now hands together, slowly, no tempo.';
      case 'probe': return e.hands ? (he ? `קריאה ראשונה: ${Math.round(e.acc * 100)}%. קודם כל יד לחוד.` : `First read-through: ${Math.round(e.acc * 100)}%. Each hand on its own first.`) : he ? `קריאה ראשונה: ${Math.round(e.acc * 100)}%. עכשיו לאט, ידיים יחד, בלי טמפו.` : `First read-through: ${Math.round(e.acc * 100)}%. Now slowly, hands together, no tempo.`;
      case 'musicOn': return he ? 'מכאן גם המוזיקה נמדדת: דינמיקה, ארטיקולציה, פדל.' : 'From here the music counts too: dynamics, articulation, pedal.';
      case 'prePass': return he ? `נקי (${e.n} מתוך ${e.of}).` : `Clean (${e.n} of ${e.of}).`;
      case 'preMiss': return he ? 'עוד לא נקי — שוב, לאט ככל שצריך.' : 'Not clean yet — again, as slowly as you need.';
    }
  }
  return null;
}

/**
 * SPEC-BADGES B7 (R03, D14): a memory take that counts as "by heart" — the whole-piece run (bar 0 to the last bar) of the
 * From-memory session (score hidden, stages.ts memoryTask: the `join` from bar 0 to the plan's last bar), clean, at or
 * above the piece's target tempo. A cue start, a shown-score take or a slower run never counts. Pure.
 */
export function byHeartRun(ft: Pick<FlowTask, 'memory'>, task: Pick<Task, 'from' | 'to' | 'tempo' | 'kind'> | null | undefined, clean: boolean, target: number): { bars: number; bpm: number } | null {
  if (ft.memory !== 'run' || !task || !clean || task.kind !== 'join' || task.from !== 0 || task.to < 0 || task.tempo < target) return null;
  return { bars: task.to + 1, bpm: Math.round(task.tempo) };
}

/** The ten stages as a strip: done, now, ahead (memory is a mark of its own). */
function StageStrip({ now, reached, memory, lang }: { now: StageId; reached: StageId | null; memory: boolean; lang: 'en' | 'he' }) {
  const ri = reached ? STAGES.indexOf(reached) : -1;
  const ni = STAGES.indexOf(now);
  return (
    <div className="cl-stages" data-stage={now} aria-label={`${lang === 'he' ? 'שלב' : 'Stage'} ${ni + 1}/${STAGES.length}: ${STAGE_NAME[now][lang]}`}>
      <ol dir="ltr" aria-hidden="true">
        {STAGES.map((st, i) => (
          <li key={st} className={`${i === ni ? 'now' : ''} ${i < Math.max(ni, ri) || (st === 'memory' && memory) ? 'done' : ''} ${st === 'memory' ? 'mark' : ''}`} title={STAGE_NAME[st][lang]} />
        ))}
      </ol>
      <span>
        <small dir="ltr">
          {ni + 1}/{STAGES.length}
        </small>{' '}
        <b>{STAGE_NAME[now][lang]}</b>
      </span>
    </div>
  );
}

function PiecePractice({ settings, sp, onSave, onBack, onMinutes, onByHeart }: { settings: Settings; sp: StoredPiece; onSave: (sp: StoredPiece) => void; onBack: () => void; onMinutes: (minutes: number, cleanReps: number) => void; onByHeart?: (pieceId: string, bars: number, bpm: number) => void }) {
  const lang = settings.uiLang;
  const he = lang === 'he';
  const tx = TX[lang];
  const p = sp.piece;
  const lib = sp.libId ? libraryItem(sp.libId) : undefined;
  const [plan, setPlan] = useState<PlanState>(() => startDay(sp.plan, localDay(new Date())));
  const [flow, setFlow] = useState<FlowState>(() => flowFor(p, sp.plan, sp.flow, lib?.timing ?? 'strict'));
  const [line, setLine] = useState<string | null>(null);
  /** What the last take did against the score (one line; null on a clean take). */
  const [issue, setIssue] = useState<string | null>(null);
  const [last, setLast] = useState<TakeMetrics | null>(null);
  const [lastTask, setLastTask] = useState<Task | null>(null);
  /** A new take / task (keys the take, scrolls the score back to the start of the passage). */
  const [gen, setGen] = useState(0);
  /** The next take starts by itself (hands-free): the same kind of task as the one just played. */
  const [auto, setAuto] = useState(false);
  /** Toni is speaking / the result is on screen before the next take ("Next" skips it). */
  const [waiting, setWaiting] = useState(false);
  const pending = useRef<{ pl: PlanState; fl: FlowState; auto: boolean } | null>(null);
  const speech = useRef<AbortController | null>(null);
  const timer = useRef<number | null>(null);
  const t0 = useRef(Date.now());
  const clean = useRef(0);
  // score cursor: beat steps from the take, glided between beats at the take's tempo
  const [cursor, setCursor] = useState<number | null>(null);
  const [marks, setMarks] = useState<Map<number, NoteMark> | undefined>(undefined);
  const beatAt = useRef<{ beat: number; t: number } | null>(null);
  const ft = flowTask(plan, flow, p);
  const task = ft.task;
  const hasMidi = midi.devices.length > 0;
  const flexible = flow.timing === 'flexible';
  // stages 1–3 are untimed: wait mode on MIDI; on the microphone a slow take with the click (measured, timing not judged)
  const untimed = !!ft.pre;
  const hand = ft.pre === 'hands-R' ? 'R' : ft.pre === 'hands-L' ? 'L' : undefined;
  const slow = Math.max(30, Math.round(plan.target * 0.4));
  const bpm = task ? (untimed ? slow : task.tempo) : plan.target;
  useEffect(() => {
    const id = setInterval(() => {
      const b = beatAt.current;
      if (!b || !task) return;
      setCursor(b.beat + Math.min(0.98, Math.max(0, (performance.now() - b.t) / (60000 / bpm))));
    }, 50);
    return () => clearInterval(id);
  });
  useEffect(() => {
    // Toni opens with the brief of the task waiting (the meet page has none)
    if (ft.stage !== 'meet') void say([briefOf(ft, p, lang)]);
    return () => {
      speech.current?.abort();
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const drill = useMemo(() => (task ? chunkDrill(p, sp.id, task.from, task.to, bpm, { ...(hand ? { hand } : {}), flexible: flexible && !untimed }) : null), [p, sp.id, task?.from, task?.to, bpm, hand, flexible, untimed]); // eslint-disable-line react-hooks/exhaustive-deps
  const whole = useMemo(() => chunkDrill(p, sp.id, 0, p.bars.length - 1, plan.target), [p, sp.id, plan.target]);
  const mastery = useMemo(() => barMastery(plan, p.bars.length), [plan, p.bars.length]);
  const cal = { ...DEFAULT_CAL, ...(settings.drillCal ?? {}), latencyMs: inputLatency(settings, hasMidi ? 'midi' : 'mic') };
  const save = (pl: PlanState, fl: FlowState) => onSave({ ...sp, plan: pl, flow: fl });
  const leave = () => {
    const min = Math.round((Date.now() - t0.current) / 60000);
    const day = localDay(new Date());
    const cur = pending.current ?? { pl: plan, fl: flow };
    speech.current?.abort();
    onSave({ ...sp, plan: cur.pl, flow: cur.fl, minutes: { ...sp.minutes, [day]: (sp.minutes[day] ?? 0) + min } });
    if (min >= 1) onMinutes(min, clean.current);
    onBack();
  };
  /** Toni says these lines one after another (the talk switch decides whether they are heard). */
  const say = (lines: (string | null)[]): Promise<void> => {
    speech.current?.abort();
    const ac = new AbortController();
    speech.current = ac;
    return lines
      .filter((x): x is string => !!x)
      .reduce<Promise<void>>((pr, x) => pr.then(() => (ac.signal.aborted ? undefined : tts.speak(spoken(x, lang), lang, ac.signal))), Promise.resolve())
      .catch(() => {});
  };
  /** Show the next task: a new take, the score back at its start; Toni's brief when the task changed. */
  const apply = (pl: PlanState, fl: FlowState, flowOn: boolean) => {
    pending.current = null;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setWaiting(false);
    setPlan(pl);
    setFlow(fl);
    setAuto(flowOn);
    setGen((g) => g + 1);
    beatAt.current = null;
    setCursor(null);
  };
  /** Same kind of task (the take flows on by itself); a new kind gets its brief and waits for Play (owner rule). */
  const sameKind = (a: FlowTask, b: FlowTask) => !!a.task && !!b.task && a.stage === b.stage && a.pre === b.pre && a.memory === b.memory && a.task.kind === b.task.kind;
  const changed = (a: FlowTask, b: FlowTask) => !b.task || !a.task || !sameKind(a, b) || a.task.chunk !== b.task.chunk || a.task.from !== b.task.from || a.task.to !== b.task.to;
  const after = (pl: PlanState, fl: FlowState, ln: string | null, o: { issue?: string | null; take?: boolean; rest?: boolean } = {}) => {
    setLine(ln);
    setIssue(o.issue ?? null);
    save(pl, fl);
    beatAt.current = null;
    setCursor(null);
    const nft = flowTask(pl, fl, p);
    const brief = changed(ft, nft) ? briefOf(nft, p, lang) : null;
    if (!o.take) {
      apply(pl, fl, false);
      void say([ln, brief]);
      return;
    }
    // the result stays on the score while Toni says it (and the next task when it changed), then the next take
    const flowOn = sameKind(ft, nft) && !o.rest;
    pending.current = { pl, fl, auto: flowOn };
    setWaiting(true);
    const started = performance.now();
    void say([o.issue ?? null, ln, brief]).then(() => {
      if (!pending.current || pending.current.pl !== pl) return;
      timer.current = window.setTimeout(() => pending.current && apply(pending.current.pl, pending.current.fl, pending.current.auto), Math.max(0, REVIEW_MS - (performance.now() - started)) + 300);
    });
  };
  const next = () => {
    speech.current?.abort();
    if (pending.current) apply(pending.current.pl, pending.current.fl, pending.current.auto);
  };
  /** Stages 1–3: one untimed pass. */
  const onPre = (acc: number, stopped: boolean) => {
    if (!task || !ft.pre) return;
    const r = recordPre(plan, flow, task.chunk, ft.pre, { acc, stopped });
    if (acc >= CLEAN_ACC && !stopped) clean.current++;
    after(r.plan, r.flow, flowLine(r.events, lang), { take: true });
  };
  const colour = (m: TakeMetrics, from: number) => {
    const mk = new Map<number, NoteMark>();
    const s0 = p.bars[from]?.start ?? 0;
    for (const nr of m.perNote) {
      const abs = nr.exp.beat + s0;
      const idx = p.notes.findIndex((n) => n.midi === nr.exp.pitch && Math.abs(n.start - abs) < 1e-3);
      if (idx >= 0) mk.set(idx, nr.ok ? 'ok' : nr.played ? 'wrong' : 'missed');
    }
    setMarks(mk);
  };
  /** The take's detail row for the server (engine/takeDetail.ts): fire and forget. */
  const noteDetail = (m: TakeMetrics, played: PlayedNote[], res: PieceCtx['res'], clean: boolean, why: string | null, tempo: number) => {
    if (!task) return;
    try {
      emitDetail(pieceDetailOf({ pieceId: sp.id, ...(sp.libId ? { libId: sp.libId } : {}), chunk: task.chunk, from: task.from, to: task.to, stage: ft.stage, task: task.kind, pre: ft.pre ?? null, memory: ft.memory ?? null, ...(hand ? { hand } : {}), tempo, target: plan.target, flexible, res, clean, why }, m, played, drill));
    } catch {
      /* never in the way of the take */
    }
  };
  const onTake = (m: TakeMetrics, played: PlayedNote[] = []) => {
    if (!task || !drill) return;
    setLast(m);
    setLastTask(task);
    colour(m, task.from);
    if (untimed) {
      const stopped = m.hesitations > 1;
      noteDetail(m, played, { acc: m.accuracy, timingOk: true, stopped, errorBar: null }, m.accuracy >= CLEAN_ACC && !stopped, m.why?.en ?? null, bpm);
      return onPre(m.accuracy, stopped);
    }
    // notes first, then time against a fair, tempo-relative tolerance; the music layer never blocks a ladder take (judge.ts)
    const j = judgeTake(p, task.from, m, task.tempo, plan.target, { mic: !hasMidi });
    let res: RepResult = j;
    let why = takeLine(p, task.from, m, j, lang);
    let whyEn = lang === 'en' ? why : takeLine(p, task.from, m, j, 'en');
    // a flexible piece: accuracy and timing on the player's own smooth tempo, not the click's grid (rubato.ts)
    if (flexible && played.length) {
      const t0b = p.bars[task.from]?.start ?? 0;
      const bounds = p.bars.map((b, i) => (b.boundary && i > task.from && i <= task.to ? b.start - t0b : -1)).filter((x) => x >= 0);
      const fx = flexJudge(drill.notes.map((n) => ({ beat: n.beat, pitch: n.pitch })), played, task.tempo, { boundaries: bounds, end: drill.beats });
      const miss = drill.notes.map((n, i) => (fx.match[i] === null ? n.beat + t0b : -1)).filter((x) => x >= 0);
      const barOf = (at: number) => p.bars.findIndex((b) => at >= b.start - 1e-6 && at < b.start + b.beats - 1e-6);
      const bad = new Map<number, number>();
      for (const at of miss) {
        const bar = barOf(at);
        if (bar >= 0) bad.set(bar, (bad.get(bar) ?? 0) + 1);
      }
      const hesBar = fx.hesitations.length ? barOf(fx.hesitations[0] + t0b) : -1;
      const errorBar = bad.size ? [...bad.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0] : hesBar >= 0 ? hesBar : null;
      const ok = fx.acc >= CLEAN_ACC && fx.ok;
      res = { acc: fx.acc, timingOk: fx.ok, stopped: false, errorBar, margin: ok ? Math.min(Math.max(0, (fx.acc - CLEAN_ACC) / (1 - CLEAN_ACC)), fx.jitter <= fx.jitterMax / 2 ? 1 : 0.5) : 0 };
      why = ok ? null : flexWhy(fx, errorBar, p, lang);
      whyEn = ok ? null : lang === 'en' ? why : flexWhy(fx, errorBar, p, 'en');
    }
    if (ft.memory) {
      const ok = res.acc >= CLEAN_ACC && res.timingOk && !res.stopped;
      noteDetail(m, played, res, ok, whyEn, task.tempo);
      if (ok) clean.current++;
      // SPEC-BADGES B7 (R03): the whole piece clean from memory, score hidden, at or above the target tempo
      const byHeart = byHeartRun(ft, task, ok, plan.target);
      if (byHeart) onByHeart?.(sp.libId ?? sp.id, byHeart.bars, byHeart.bpm);
      const r = recordMemory(flow, ft.memory, ok, localDay(new Date()));
      return after(plan, r.flow, flowLine(r.events, lang), { take: true, issue: why });
    }
    // SPEC-DIAGNOSTIC-FEEDBACK Phase 1a (shadow): the chunk take's diagnosis and a DiagTrace
    shadowDiag({ site: 'piece', drill, m, played, clickBpm: task.tempo, timed: true, channel: defaultChannel(drill, undefined) });
    void recordTakeAnalysis(drill, m, task.tempo).then(() => refreshProfile()).catch(() => {});
    // the music layer is graded on MIDI (the microphone can't measure dynamics, pedal or articulation reliably)
    const lines = m.touch?.lines ?? [];
    const worst = lines.find((l) => !l.ok)?.id;
    const touch = hasMidi ? { ok: lines.every((l) => l.ok), ...(worst ? { worst } : {}) } : { ok: true };
    const r = recordFlowRep(plan, flow, task, res, new Date(), touch);
    noteDetail(m, played, res, r.plan.log.length > plan.log.length ? !!r.plan.log[r.plan.log.length - 1]?.clean : res.acc >= CLEAN_ACC && res.timingOk && !res.stopped, whyEn, task.tempo);
    if (r.plan.log[r.plan.log.length - 1]?.clean) clean.current++;
    const isFlow = (e: CoachEvent | FlowEvent): e is FlowEvent => FLOW_KINDS.has(e.k);
    const flowEvs = r.events.filter(isFlow);
    const coachEvs = r.events.filter((e): e is CoachEvent => !isFlow(e));
    after(r.plan, r.flow, flowLine(flowEvs, lang) ?? coachLine(coachEvs, lang, p, r.plan), { take: true, issue: why, rest: coachEvs.some((e) => e.k === 'rest') });
  };
  const kindLabel = (t: Task) => (t.kind === 'review' ? tx.review : t.kind === 'trouble' ? tx.trouble : t.kind === 'loop' ? tx.loop : t.kind === 'seam' ? tx.seam : t.kind === 'join' ? tx.join : t.kind === 'warm' ? tx.warm : t.kind === 'burst' ? tx.burst : t.kind === 'spot' ? tx.spot : tx.chunk1);
  const preLabel = ft.pre === 'probe' ? (he ? 'קריאה ראשונה, בלי טמפו' : 'Read it through, no tempo') : ft.pre === 'hands-R' ? (he ? 'יד ימין לבד, בלי טמפו' : 'Right hand alone, no tempo') : ft.pre === 'hands-L' ? (he ? 'יד שמאל לבד, בלי טמפו' : 'Left hand alone, no tempo') : ft.pre === 'rubato' ? (he ? 'ידיים יחד, לאט, בלי טמפו' : 'Hands together, slowly, no tempo') : null;
  const memLabel = ft.memory === 'start' ? (he ? 'מהזיכרון, מנקודה אקראית' : 'From memory, a random start') : ft.memory === 'run' ? (he ? 'מהזיכרון, כל היצירה' : 'From memory, the whole piece') : null;
  const focus = task ? flow.chunks[plan.chunks.find((c) => plan.order.includes(c.id) && task.from >= c.from && task.from <= c.to)?.id ?? '']?.music?.focus : undefined;
  const reached = stageOf(plan, flow);
  const strip = <StageStrip now={ft.stage === 'review' && !task ? 'review' : ft.stage} reached={reached} memory={!!flow.memory.earned} lang={lang} />;
  const head = (
    <header className="screen-head">
      <button className="icon-btn" onClick={leave} aria-label={tx.back}>
        <Icon k="back" />
      </button>
      <h1 dir="auto">{p.title}</h1>
    </header>
  );

  // Stage 0: meet the piece — the map, the target, a listen; one tap opens the work
  if (ft.stage === 'meet') {
    const segs = plan.order.map((id) => plan.chunks.find((c) => c.id === id)!).sort((a, b) => a.from - b.from);
    return (
      <main className="panel-screen pieces pc-practice cl-meet" data-piece-practice={sp.id} data-piece-meet="1">
        {head}
        {strip}
        <section className="set-card">
          <p className="field-hint" dir="auto">
            {p.composer ? `${p.composer} · ` : ''}
            {lib ? <bdi>{lib.catalogue}</bdi> : null}
            {lib ? ` · ${he ? 'רמה' : 'Level'} ${lib.level}` : ''} · {p.bars.length} {tx.bars} · <span dir="ltr">{tx.tempo} {plan.target}</span>
          </p>
          {lib?.excerpt && <p className="field-hint" dir="auto">{lib.excerpt[lang]}</p>}
          <h2 className="cl-sub">{he ? 'המפה' : 'The map'}</h2>
          <ol className="cl-map" data-piece-map={segs.length}>
            {segs.map((c) => (
              <li key={c.id} className={c.kind === 'spot' ? 'spot' : ''} style={{ ['--w' as string]: c.to - c.from + 1 }}>
                <span dir="ltr">{barLabel(p, c.from, c.to, lang)}</span>
                {c.kind === 'spot' && <small>{tx.spot}</small>}
              </li>
            ))}
          </ol>
          <p className="field-hint">{flow.timing === 'flexible' ? (he ? 'יצירה גמישה: הזמן נמדד לפי הטמפו שלכם, עם רובטו.' : 'A flexible piece: timing follows your own tempo, rubato allowed.') : he ? 'הזמן נמדד לפי הקליק.' : 'Timing follows the click.'}</p>
          <div className="cl-meet-go">
            <HearButton drill={whole} bpm={plan.target} lang={lang} />
            <button className="btn primary" onClick={() => after(plan, meet(flow), null)} data-piece-meet-start="1">
              {he ? 'להתחיל' : 'Start'}
            </button>
          </div>
        </section>
        <ScoreView piece={p} cursorBeat={null} activeBar={null} rangeFrom={segs[0]?.from ?? 0} rangeTo={segs[0]?.to ?? 0} />
      </main>
    );
  }
  const memoryBtn = memoryOpen(plan) && !flow.memory.session && (
    <button className="btn ghost small cl-memory" onClick={() => after(plan, startMemory(p, plan, flow, new Date()), null)} data-memory-start="1">
      {flow.memory.earned ? (he ? 'שוב מהזיכרון' : 'From memory again') : he ? 'לנסות מהזיכרון' : 'Try from memory'}
    </button>
  );
  return (
    <main className="panel-screen pieces pc-practice" data-piece-practice={sp.id} data-flow-stage={ft.stage}>
      {head}
      {strip}
      <div className="pc-heat" dir="ltr" aria-label={`${Math.round(planProgress(plan, p.bars.length) * 100)}% ${tx.progress}`}>
        {mastery.map((x, i) => (
          <span key={i} className={task && i >= task.from && i <= task.to ? 'now' : ''} style={{ ['--m' as string]: x }} title={p.bars[i].number} />
        ))}
      </div>
      {!task || !drill ? (
        <section className="set-card">
          {line && <p className="pc-coach">{line}</p>}
          <p>{tx.done}</p>
          {flow.memory.earned && (
            <p className="field-hint" data-memory-earned={flow.memory.earned}>
              {he ? 'סימון זיכרון' : 'Memory mark'}: <span dir="ltr">{flow.memory.earned}</span>
            </p>
          )}
          {maintOf(plan) && (
            <p className="field-hint" data-next-review={maintOf(plan)!.due}>
              {tx.nextReview}: <span dir="ltr">{maintOf(plan)!.due}</span>
            </p>
          )}
          {memoryBtn}
        </section>
      ) : (
        <>
          <div className="pc-task">
            <b>{memLabel ?? preLabel ?? kindLabel(task)}</b>
            <span dir="ltr">
              {barLabel(p, task.from, task.to, lang)} · {tx.tempo} {untimed && hasMidi ? task.tempo : bpm}
              <small> / {plan.target}</small>
            </span>
          </div>
          {line && (
            <p className="pc-coach" aria-live="polite">
              {line}
            </p>
          )}
          {ft.stage === 'music' && (
            <p className="field-hint cl-focus" data-music-focus={focus ?? ''}>
              {hasMidi ? (he ? 'עכשיו גם המוזיקה: הדינמיקה, הארטיקולציה והפדל הכתובים.' : 'Now the music too: the written dynamics, articulation and pedal.') : he ? 'המוזיקה נמדדת עם מקלדת MIDI; במיקרופון נמדדים הצלילים והזמן.' : 'The music layer is graded with a MIDI keyboard; the microphone grades notes and time.'}
            </p>
          )}
          {issue && (
            <p className="pc-issue" data-piece-issue="1" dir="auto">
              {issue}
            </p>
          )}
          {/* the touch lines belong to the music layer: shown only once it is on (owner: "melody above, 0 of 4" mid-ladder) */}
          {ft.stage === 'music' && last && lastTask && lastTask.from === task.from && lastTask.to === task.to && !untimed && <TouchLines t={last.touch} lang={lang} max={1} missesOnly />}
          {ft.memory ? (
            <p className="cl-hidden" data-score-hidden="1">
              {he ? 'התווים מוסתרים. נגנו מהזיכרון.' : 'The score is hidden. Play from memory.'}
            </p>
          ) : (
            <ScoreView
              piece={p}
              cursorBeat={cursor === null ? null : cursor + (p.bars[task.from]?.start ?? 0)}
              activeBar={cursor === null ? null : Math.min(task.to, p.bars.findIndex((b) => b.start + b.beats > cursor + (p.bars[task.from]?.start ?? 0)))}
              rangeFrom={task.from}
              rangeTo={task.to}
              marks={last && lastTask && lastTask.from === task.from && lastTask.to === task.to ? marks : undefined}
              focusKey={gen}
            />
          )}
          {last && !ft.memory && <MarkLegend lang={lang} />}
          {untimed && hasMidi ? (
            <WaitMode
              key={`w-${task.chunk}-${ft.pre}-${gen}`}
              piece={p}
              from={task.from}
              to={task.to}
              {...(hand ? { hand } : {})}
              lang={lang}
              onCursor={(b) => setCursor(b)}
              onMarks={setMarks}
              onDone={(acc, stops) => {
                setCursor(null);
                onPre(acc, (stops ?? 0) > 0);
              }}
            />
          ) : (
            <div className={waiting ? 'pc-take wait' : 'pc-take'} aria-busy={waiting}>
              <DrillTake
                key={`${task.chunk}-${task.kind}-${bpm}-${ft.pre ?? ''}-${ft.memory ?? ''}-${gen}`}
                drill={drill}
                bpm={bpm}
                lang={lang}
                cal={cal}
                hear={!ft.memory}
                autoStart={auto}
                onBeat={(b) => (beatAt.current = b >= 0 ? { beat: b, t: performance.now() } : null)}
                onDone={(m, pl) => onTake(m, pl)}
              />
            </div>
          )}
          {waiting && (
            <button className="btn ghost small pc-next" onClick={next} data-piece-next="1">
              {he ? 'הלאה' : 'Next'} <Icon k="fwd" size={14} />
            </button>
          )}
          {ft.memory ? (
            <button className="link" onClick={() => after(plan, stopMemory(flow), null)} data-memory-stop="1">
              {he ? 'לחזור לתווים' : 'Back to the score'}
            </button>
          ) : (
            memoryBtn
          )}
        </>
      )}
    </main>
  );
}
