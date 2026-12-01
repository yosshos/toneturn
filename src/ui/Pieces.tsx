// My pieces (SPEC-PIECE, phase B): bring a score (MusicXML or MIDI), set a target tempo, and the coach runs the
// practice — chunk by chunk, tempo step by tempo step, joining as it goes. Pieces live on this device (IndexedDB).

import { useEffect, useMemo, useRef, useState } from 'react';
import { recordTakeAnalysis } from '../storage/analysis';
import { refreshProfile } from '../storage/profile';
import { unzipMxl } from '../engine/leadsheet';
import { parseMidi, parseMusicXml, type Piece } from '../engine/piece/score';
import { barMastery, initPlan, maintOf, planProgress, reviewDue, startDay, type CoachEvent, type PlanState, type Task } from '../engine/piece/coach';
import { barLabel, chunkDrill, repFromTake } from '../engine/piece/toDrill';
import type { PlayedNote, TakeMetrics } from '../engine/drills/types';
import { withDiag } from '../engine/diagnose';
import { shadowDiag } from './diagSite';
import { DiagLine } from './DiagLine';
import { lineShown } from '../engine/diagnose/cases';
import { defaultChannel } from '../engine/drills/channel';
import { indexedKV, memoryKV, type KV } from '../storage/kv';
import { localDay, type Settings } from '../storage/progress';
import { DrillTake, MarkLegend } from './DrillTake';
import { TouchLines } from './TouchLines';
import { ScoreView } from './ScoreView';
import { WaitMode } from './WaitMode';
import type { NoteMark } from '../engine/noteMarks';
import { DEFAULT_CAL } from './Drills';
import { inputLatency } from '../engine/latency';
import { midi } from '../speech/midi';
import { Icon } from './icons';
import { flexJudge } from '../engine/piece/rubato';
import { flowFor, flowTask, initFlow, meet, memoryOpen, recordFlowRep, recordMemory, recordPre, STAGES, stageOf, startMemory, stopMemory, type FlowEvent, type FlowState, type StageId } from '../engine/piece/stages';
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

/** The coach's words for what just happened (one line, the most important event). */
export function coachLine(evs: CoachEvent[], lang: 'en' | 'he', p: Piece, plan: PlanState): string | null {
  const he = lang === 'he';
  const range = (id: string) => {
    const c = plan.chunks.find((x) => x.id === id);
    return c ? barLabel(p, c.from, c.to, lang) : '';
  };
  const pick = ['reviewRun', 'pieceDone', 'fullRun', 'join', 'seam', 'newChunk', 'chunkDone', 'stepBack', 'slower', 'loopDone', 'stepUp', 'burst', 'rest', 'rotate'] as const;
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
      case 'stepBack': return he ? `נעצור רגע על ${barLabel(p, e.bar, e.bar, lang)}, לאט יותר (${e.tempo}), עד שתי פעמים נקי.` : `Let's fix ${barLabel(p, e.bar, e.bar, lang)} slower (${e.tempo}) — two clean times.`;
      case 'slower': return he ? `מורידים קצת את הטמפו ל־${e.tempo} — כדי לנגן נכון.` : `Easing the tempo to ${e.tempo} so it stays clean.`;
      case 'loopDone': return he ? 'מתוקן. חוזרים לקטע המלא.' : 'Fixed. Back to the whole part.';
      case 'stepUp': return he ? `שלוש פעמים נקי — עולים ל־${e.tempo}.` : `Three clean in a row — up to ${e.tempo}.`;
      case 'burst': return he ? 'עכשיו פרץ קצר אחד בטמפו המלא — רק התיבה הראשונה.' : 'Now one short burst at full tempo — just the first bar.';
      case 'rest': return he ? 'הדיוק יורד — זה זמן טוב להפסקה קצרה.' : 'Accuracy is slipping — a good moment for a short break.';
      case 'rotate': return he ? `מתחלפים: ${range(e.chunk)}.` : `Switching to ${range(e.chunk)}.`;
    }
  }
  return null;
}

export function PiecesScreen({ settings, onBack, onMinutes, openId, onLibrary }: { settings: Settings; onBack: () => void; /** The classical library screen. */ onLibrary?: () => void; onMinutes: (minutes: number, cleanReps: number) => void; /** Opened on one piece (Repertoire's piece page): its practice opens at once and Back returns there. */ openId?: string | null }) {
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
  if (cur) return <PiecePractice settings={settings} sp={cur} onSave={update} onBack={() => (openId && open === openId ? onBack() : setOpen(null))} onMinutes={onMinutes} />;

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
      case 'musicDone': return he ? 'המוזיקה שם: הדינמיקה והמגע עברו פעמיים ברצף.' : 'The music is there: dynamics and touch passed twice in a row.';
      case 'rubatoDone': return he ? 'פעמיים נקי בלי טמפו — סולם הטמפו נפתח.' : 'Clean twice without tempo — the tempo ladder opens.';
      case 'handDone': return e.hand === 'R' ? (he ? 'יד ימין נקייה פעמיים. עכשיו יד שמאל.' : 'Right hand clean twice. Now the left hand.') : he ? 'יד שמאל נקייה פעמיים. עכשיו שתי הידיים, לאט, בלי טמפו.' : 'Left hand clean twice. Now hands together, slowly, no tempo.';
      case 'probe': return e.hands ? (he ? `קריאה ראשונה: ${Math.round(e.acc * 100)}%. קודם כל יד לחוד.` : `First read-through: ${Math.round(e.acc * 100)}%. Each hand on its own first.`) : he ? `קריאה ראשונה: ${Math.round(e.acc * 100)}%. עכשיו לאט, ידיים יחד, בלי טמפו.` : `First read-through: ${Math.round(e.acc * 100)}%. Now slowly, hands together, no tempo.`;
      case 'musicOn': return he ? 'מכאן גם המוזיקה נמדדת: דינמיקה, ארטיקולציה, פדל.' : 'From here the music counts too: dynamics, articulation, pedal.';
      case 'prePass': return he ? `נקי (${e.n} מתוך ${e.of}).` : `Clean (${e.n} of ${e.of}).`;
      case 'preMiss': return he ? 'עוד לא נקי — שוב, לאט ככל שצריך.' : 'Not clean yet — again, as slowly as you need.';
    }
  }
  return null;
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

function PiecePractice({ settings, sp, onSave, onBack, onMinutes }: { settings: Settings; sp: StoredPiece; onSave: (sp: StoredPiece) => void; onBack: () => void; onMinutes: (minutes: number, cleanReps: number) => void }) {
  const lang = settings.uiLang;
  const he = lang === 'he';
  const tx = TX[lang];
  const p = sp.piece;
  const lib = sp.libId ? libraryItem(sp.libId) : undefined;
  const [plan, setPlan] = useState<PlanState>(() => startDay(sp.plan, localDay(new Date())));
  const [flow, setFlow] = useState<FlowState>(() => flowFor(p, sp.plan, sp.flow, lib?.timing ?? 'strict'));
  const [line, setLine] = useState<string | null>(null);
  const [last, setLast] = useState<TakeMetrics | null>(null);
  const [lastTask, setLastTask] = useState<Task | null>(null);
  const [runs, setRuns] = useState(0);
  const t0 = useRef(Date.now());
  const clean = useRef(0);
  // score cursor: beat steps from the take, smoothed between beats
  const [cursor, setCursor] = useState<number | null>(null);
  const [marks, setMarks] = useState<Map<number, NoteMark> | undefined>(undefined);
  const beatAt = useRef<{ beat: number; t: number } | null>(null);
  const ft = flowTask(plan, flow, p);
  const task = ft.task;
  useEffect(() => {
    const id = setInterval(() => {
      const b = beatAt.current;
      if (!b || !task) return;
      setCursor(b.beat);
    }, 50);
    return () => clearInterval(id);
  });
  const hasMidi = midi.devices.length > 0;
  const flexible = flow.timing === 'flexible';
  // stages 1–3 are untimed: wait mode on MIDI; on the microphone a slow take with the click (measured, timing not judged)
  const untimed = !!ft.pre;
  const hand = ft.pre === 'hands-R' ? 'R' : ft.pre === 'hands-L' ? 'L' : undefined;
  const slow = Math.max(30, Math.round(plan.target * 0.4));
  const bpm = task ? (untimed ? slow : task.tempo) : plan.target;
  const drill = useMemo(() => (task ? chunkDrill(p, sp.id, task.from, task.to, bpm, { ...(hand ? { hand } : {}), flexible: flexible && !untimed }) : null), [p, sp.id, task?.from, task?.to, bpm, hand, flexible, untimed]); // eslint-disable-line react-hooks/exhaustive-deps
  const whole = useMemo(() => chunkDrill(p, sp.id, 0, p.bars.length - 1, plan.target), [p, sp.id, plan.target]);
  const mastery = useMemo(() => barMastery(plan, p.bars.length), [plan, p.bars.length]);
  const cal = { ...DEFAULT_CAL, ...(settings.drillCal ?? {}), latencyMs: inputLatency(settings, hasMidi ? 'midi' : 'mic') };
  const save = (pl: PlanState, fl: FlowState) => onSave({ ...sp, plan: pl, flow: fl });
  const leave = () => {
    const min = Math.round((Date.now() - t0.current) / 60000);
    const day = localDay(new Date());
    onSave({ ...sp, plan, flow, minutes: { ...sp.minutes, [day]: (sp.minutes[day] ?? 0) + min } });
    if (min >= 1) onMinutes(min, clean.current);
    onBack();
  };
  const after = (pl: PlanState, fl: FlowState, ln: string | null) => {
    setPlan(pl);
    setFlow(fl);
    setLine(ln);
    save(pl, fl);
    setRuns((n) => n + 1);
    beatAt.current = null;
    setCursor(null);
  };
  /** Stages 1–3: one untimed pass. */
  const onPre = (acc: number, stopped: boolean) => {
    if (!task || !ft.pre) return;
    const r = recordPre(plan, flow, task.chunk, ft.pre, { acc, stopped });
    if (acc >= 0.95 && !stopped) clean.current++;
    after(r.plan, r.flow, flowLine(r.events, lang));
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
  const onTake = (m: TakeMetrics, played: PlayedNote[] = []) => {
    if (!task || !drill) return;
    setLast(m);
    setLastTask(task);
    colour(m, task.from);
    if (untimed) return onPre(m.accuracy, m.hesitations > 1);
    // a flexible piece: accuracy and timing on the player's own smooth tempo, not the click's grid (rubato.ts)
    let res = repFromTake(p, task.from, m);
    if (flexible && played.length) {
      const t0b = p.bars[task.from]?.start ?? 0;
      const bounds = p.bars.map((b, i) => (b.boundary && i > task.from && i <= task.to ? b.start - t0b : -1)).filter((x) => x >= 0);
      const fx = flexJudge(drill.notes.map((n) => ({ beat: n.beat, pitch: n.pitch })), played, task.tempo, { boundaries: bounds, end: drill.beats });
      const miss = drill.notes.map((n, i) => (fx.match[i] === null ? n.beat + t0b : -1)).filter((x) => x >= 0);
      const bad = new Map<number, number>();
      for (const at of miss) {
        const bar = p.bars.findIndex((b) => at >= b.start - 1e-6 && at < b.start + b.beats - 1e-6);
        if (bar >= 0) bad.set(bar, (bad.get(bar) ?? 0) + 1);
      }
      const hesBar = fx.hesitations.length ? p.bars.findIndex((b) => fx.hesitations[0] + t0b >= b.start - 1e-6 && fx.hesitations[0] + t0b < b.start + b.beats - 1e-6) : -1;
      const errorBar = bad.size ? [...bad.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0] : hesBar >= 0 ? hesBar : null;
      res = { acc: fx.acc, timingOk: fx.ok, stopped: false, errorBar };
    }
    if (ft.memory) {
      const ok = res.acc >= 0.95 && res.timingOk && !res.stopped;
      if (ok) clean.current++;
      const r = recordMemory(flow, ft.memory, ok, localDay(new Date()));
      return after(plan, r.flow, flowLine(r.events, lang));
    }
    // SPEC-DIAGNOSTIC-FEEDBACK Phase 1a (shadow): the chunk take's diagnosis on `m.diag` and a DiagTrace
    const dg = shadowDiag({ site: 'piece', drill, m, played, clickBpm: task.tempo, timed: true, channel: defaultChannel(drill, undefined) });
    void recordTakeAnalysis(drill, m, task.tempo).then(() => refreshProfile()).catch(() => {});
    setLast(withDiag(m, dg));
    // the music layer is graded on MIDI (the microphone can't measure dynamics, pedal or articulation reliably)
    const lines = m.touch?.lines ?? [];
    const worst = lines.find((l) => !l.ok)?.id;
    const touch = hasMidi ? { ok: lines.every((l) => l.ok), ...(worst ? { worst } : {}) } : { ok: true };
    const r = recordFlowRep(plan, flow, task, res, new Date(), touch);
    if (r.plan.log[r.plan.log.length - 1]?.clean) clean.current++;
    const isFlow = (e: CoachEvent | FlowEvent): e is FlowEvent => FLOW_KINDS.has(e.k);
    const flowEvs = r.events.filter(isFlow);
    const coachEvs = r.events.filter((e): e is CoachEvent => !isFlow(e));
    after(r.plan, r.flow, flowLine(flowEvs, lang) ?? coachLine(coachEvs, lang, p, r.plan));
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
          {!untimed && !ft.memory && last?.diag && lineShown(last.diag) && <DiagLine line={last.diag.line} lang={lang} />}
          {last && lastTask && lastTask.from === task.from && lastTask.to === task.to && !untimed && <TouchLines t={last.touch} lang={lang} max={1} missesOnly />}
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
            />
          )}
          {last && !ft.memory && <MarkLegend lang={lang} />}
          {untimed && hasMidi ? (
            <WaitMode
              key={`w-${task.chunk}-${ft.pre}-${runs}`}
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
            <DrillTake
              key={`${task.chunk}-${task.kind}-${bpm}-${ft.pre ?? ''}-${ft.memory ?? ''}-${runs}`}
              drill={drill}
              bpm={bpm}
              lang={lang}
              cal={cal}
              hear={!ft.memory}
              onBeat={(b) => (beatAt.current = b >= 0 ? { beat: b, t: performance.now() } : null)}
              onDone={(m, pl) => onTake(m, pl)}
            />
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
