// My pieces (SPEC-PIECE, phase B): bring a score (MusicXML or MIDI), set a target tempo, and the coach runs the
// practice — chunk by chunk, tempo step by tempo step, joining as it goes. Pieces live on this device (IndexedDB).

import { bidiLine, keepRanges, ltrRuns } from '../engine/drills/isoLatin';
import { pieceInstOf, pieceInstOfInstrument } from '../engine/registry';
import { BOUNDARY_DEFAULTS } from '../engine/registry/owner';
import { pieceStageOf, stageLineOf } from './pieceStage';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TitleText } from './BidiText';
import { titleLen } from './titleFit';
import { chalLabel, chalLine, overTargetLine, ownAfterLine, ownReachedLine, ownResolve } from '../engine/challenge';
import { setCaptureContext } from '../speech/practiceCapture';
import { recordTakeAnalysis } from '../storage/analysis';
import { refreshProfile } from '../storage/profile';
import type { Piece } from '../engine/piece/score';
import { bothHandsFeedback, bothHandsLine } from '../engine/drills/bothHandsCore';
import { alongHandOf } from '../engine/drills/otherHand';
import { clearMarksNow } from './MarksClear';
import { pickedPiece, ScoreUpload, type ScorePick } from './ScoreUpload';
import { barMastery, floorOf, writtenMap, repClean, maintOf, planProgress, reviewDue, skipSpotFree, startDay, promoteLearned, keepPiece, keptInRepertoire, addLayer, layersOpen, layersOf, hasOrn, withTouchLayer, type CoachEvent, type PlanState, type Task } from '../engine/piece/coach';
import { MarksLegend, MarksStatus, PieceMark, markOf } from './PieceMarks';
import { whatNextPieces } from '../engine/piece/whatNext';
import { SyllabusSource } from './SyllabusTag';
import { pieceStageSummary as coachStageSummary } from '../engine/piece/stageSummary';
const LRI = '\u2066';
const PDI = '\u2069';
import { PieceDone, PieceNextCard, type PieceDoneNext } from './PieceDone';
import { LearnedLine, VariantHistory, VariantOfferCard, VariantTake } from './PieceVariants';
import { pieceVariantOffer, playedVariants, variantDrill, type VariantOffer, type VariantPiece } from '../engine/piece/pieceVariants';
import { newItem } from '../engine/drills/ladder';
import { applyDrillTake } from '../engine/drills/exerciseGroup';
import { DEFAULT_DRILL_SETTINGS } from '../engine/drills/types';
import type { ItemState } from '../engine/drills/types';
import type { PianoSubId } from '../engine/subAreas';
import { runOk, CLEAN_ACC } from '../engine/piece/coach';
import { styleWeight } from '../engine/trackRecord';
import { adoptBalanced, balancedDefer, balancedGate, drainRateEvents, isBalanced, pieceOwnTask, planStopBreak, withPace } from '../engine/piece/balanced';
import { OwnNote, OwnTempo, ownAnchor, useOwnSteps } from './OwnTempo';
import type { BpsGate } from '../engine/piece/bps';
import { libraryTarget } from '../engine/piece/libraryTarget';
import { bookWithEvents, paceOf, type RateBook } from '../engine/mastery/learnerRate';
import { pieceSyncKey } from '../engine/piece/pieceMerge';
import { PHRASES, SPOT_LINES } from '../engine/drills/coachPhrases';
import { barLabel, chunkDrill } from '../engine/piece/toDrill';
import { missedBar } from '../engine/piece/judge';
import { readingTierOfDrill } from '../engine/measure/readingTier';
import { hasJump, passOf, repeatStyleFor, withoutRepeats } from '../engine/piece/repeats';
import { myPieces, standingOf, type ContinueRow, type MyPieceRow } from '../engine/piece/continue';
import { compareStanding, sortByStanding, type PieceStanding } from '../engine/library/browse';
import type { Drill, PlayedNote, TakeMetrics } from '../engine/drills/types';
import { shadowDiag } from './diagSite';
import { noteHandLoad } from '../storage/handLoadLog';
import { emitDetail, pieceDetailOf, waitDetailOf, type PieceCtx, type WaitLog } from '../engine/takeDetail';
import { repeatKey, untimedCapMs } from '../engine/xp';
import { bookTake as bookXpTake, passageBand } from '../storage/xpShadow';
import { defaultChannel } from '../engine/drills/channel';
import { tts } from './services';
import { planWithPrior, priorLine } from '../engine/takes/piecePrior';
import type { LearnerProfile } from '../engine/takes/profile';
import { loadLearnerProfile } from './learnerProfile';
import { courseOfPiece } from '../engine/takes/read';
import { isImport, loadPieces, savePieces, type StoredPiece } from '../storage/pieceStore';
import { scoreRecords, requestPersist } from '../storage/myScores';
import { activityStore } from '../storage/activity';
import { BLOCK_LAST_MS, blockOver, expireBlock, holdTake, pauseActivity, resumeActivity } from './activity';
import { pieceSessionId } from '../engine/activity';
import { noteSubject } from '../storage/sessionSubjects';
import { normCourse } from '../engine/courses';
import { endSitting, noteAudience, pieceTakeFact, recordTake } from './dayCreditStore';
import { SessionOffNote } from './CrossCredit';
import { localDay, type Settings } from '../storage/progress';
import { AlongLegend, DrillTake, MarkLegend } from './DrillTake';
import { stopRunningTake, type StopHost } from './useStops';
import { partOf } from '../engine/stoppedTake';
import { useTakeFrame } from './takeFrame';
import { TouchLines } from './TouchLines';
import { ScoreView } from './ScoreView';
import { WaitMode, type WaitBoth } from './WaitMode';
import { PassageBar } from './PassageBar';
import { noteNameIn, waitMissLine, type WaitMiss } from '../engine/piece/waitTake';
import { scoreTake, takeSig } from '../engine/piece/scoreMarks';
import { barAt, carriedBeat } from '../engine/piece/scoreCursor';
import { restHolds, restStep, type RestState } from '../engine/piece/feedback';
import { spokenMs, toniSays, useToniReady } from './takeVoice';
import { DOWN_LINES, downWhy, earnedLine, takeTransition, type TransitionIn } from '../engine/piece/transition';
import { traceSpeech } from '../speech/tts';
import type { TakeVerdict } from '../speech/spokenTake';
import { lineOnScreen, usePainted } from './painted';
import { activeMinutes, addTake, preLeftTake, dayMinutes, cleanTake, creditDay, pieceStreak, pieceSummary, playableOf, practiseBars, slowFirstBars, pushStat, resumable, sessionStartOf, statOf, streakLine, type PieceSession, type PieceSummaryData, type SummaryTake } from '../engine/piece/summary';
import { SessionFrame } from './session/SessionFrame';
import { pieceFrame, pieceGoalSpecs, pieceNewSession } from '../engine/sessionFrame/piece';
import { frameHeadline, type Frame } from '../engine/sessionFrame/model';
import { BetweenTakes, speechCeilingMs, untilRead, type LineOnScreen } from '../engine/piece/between';
import type { NoteMark } from '../engine/noteMarks';
import { DEFAULT_CAL } from './drillSettings';
import { inputLatency } from '../engine/latency';
import { useHasMidi } from './useHasMidi';
import { Icon } from './icons';
import { recordHold } from '../speech/evidenceRing';
import { HELD_EVIDENCE_MS, keepHeldEvidence, setPieceEvidence } from '../cloud/evidence';
import { LineIcon } from './LineIcon';
import { piecePartErrors, pieceTake, preferNoRepeats, type PieceTakeIn } from '../engine/piece/take';
import { analyzeTake } from '../engine/drills/analyze';
import { fadeTouch, grossLine, musicStageLine, secondMarkOpen, touchFeedback, touchMissLine, touchVerdict, watchLine, type TouchSaid } from '../engine/piece/touchLayer';
import { MUSIC_FROM } from '../engine/piece/stages';
import { layerGo } from './PieceDone';
import type { TouchLine } from '../engine/drills/types';
import { pieceKeyOf, repCtxOf } from '../engine/repertoireArea';
import { repStateOf } from '../engine/piece/repState';
import { creditCardOf, type CreditCard } from '../engine/piece/creditCard';
import { markCreditTold } from '../engine/piece/creditSeen';
import { PieceCredit } from './PieceCredit';
import { afterRunLine, catalogueText, courseOfInstrument, ladderOf, levelWord, pieceLevelNote, repPageLines, softLine, useCounting, type Counting } from './RepShelf';
import { InlineLevel } from './pieceNeed';
import { timingOf } from '../engine/piece/teacherMarks';
import { progressStores } from './courseProgress';
import { isEtudeLib } from '../engine/etudes';
import { Button, Chip, IconButton, Reason, ResultStrip, Row, Rows, Segmented, TakeLine, TakeToggle, TF, TF_KEEP, Where, BetaPill } from './kit';
import { leftOver, ON_WITH_WORKOUT, pieceWords, takeWords, type NextAsk, type ResultWords } from '../engine/resultWords';
import { twoHandsOn } from '../engine/registry';
import { StartClock } from '../engine/startClock';
import { pieceInTrack } from '../engine/tracks';
import type { TrackId } from '../engine/styles';
import { ExitLevelUp } from './session/ExitLevelUp';
import { PIANO, pieceInstrument, type PieceInstrument, type PieceInstrumentId } from '../engine/piece/instrument';
import { guitarInputPref } from '../speech/guitarInput';
import { PieceTab } from './PieceTab';
import { flowFor, flowTask, heardOnMeet, listenCostsRead, initFlow, meet, memoryOpen, practiseFirst, recordPre, recordPreBoth, recordSpotPre, repeatOf, seedRepeatTempo, STAGES, stageOf, startMemory, stopMemory, withNextUp, type FlowEvent, type FlowState, type FlowTask, type PreStage, type StageId } from '../engine/piece/stages';
import { ComposerPortrait } from './ComposerPortrait';
import { surname } from './composerName';
import { excerptOf, fullPieceOf, libraryFor, libraryIdOf, libraryItem, libraryPieceId, loadLibraryPiece } from '../content/classicalLibrary';
import { carryExcerpt } from '../engine/piece/excerpt';
import { TECHNIQUE_NAME, type LibraryItem } from '../engine/library/schema';
import { linkLines, type DrillReach } from '../engine/piece/drillLink';
import { linksOfPiece } from './pieceLinks';
import { keyName as chordKeyName } from '../engine/songChords';
import { BarCompareButton, HearButton } from './HearDrill';
import { PieceListen } from './PieceListen';
import { withLibraryOrnaments } from '../engine/ornaments';
import { heardBar, listenNoteDue, listenNoteLine, listenNoteShown, recordListen, twoHands } from '../engine/piece/listen';
import { HANDS_NONE, handsNote, handsOffer, handsOfferBars, handsPick, type HandsState, type PartHand } from '../engine/piece/handsApart';
import '../classical.css';
import { isTypingTarget } from './typingTarget';
import { ReportButton } from './ReportProblem';

export { currentLibraryPiece, loadPieces, piecesDue, type StoredPiece } from '../storage/pieceStore';
import { hideFromInProgress } from '../storage/pieceStore';
import { clearPendingScore, DELETE_ASK, DeleteAskText, deleteStoredPiece, pendingScore, pieceMark, PieceCharTag, tagPieceClass } from './ownPieces';
export { DELETE_ASK, DeleteAskText, deleteStoredPiece, pieceMark, PieceCharTag, tagPieceClass } from './ownPieces';
/** A session closed (owner 2026-12-07): remembered, so a copy synced from another device never reopens it. */
const closeSession = (xs: readonly string[] | undefined, id: string): string[] => [...(xs ?? []).filter((x) => x !== id), id].slice(-40);

/** A library piece on this device: the stored one, or a new plan (target = the record's tempo) with its staged flow. */
export async function openLibraryPiece(item: LibraryItem, lang: 'en' | 'he'): Promise<string> {
  const id = libraryPieceId(item.id);
  const ps = await loadPieces();
  if (ps.some((x) => x.id === id)) return id;
  const piece = await loadLibraryPiece(item, lang);
  // the record's tempo, a real marking, else derived from the notes and the level (piece/libraryTarget.ts)
  const target = libraryTarget(item, piece);
  // AUDIT-UNIFY step 7: the start near what the learner's other pieces, technique and reading say (before any free pass)
  const course = courseOfPiece(item.instrument);
  let plan = planWithPrior(piece, { target }, localDay(new Date()), await loadLearnerProfile(course), course, `lib:${item.id}`);
  // a full piece whose opening the learner practised as the engraved excerpt: carry that progress (the excerpt's own
  // stored piece stays as it is)
  const exId = excerptOf(item.id);
  const ex = exId ? ps.find((x) => x.id === libraryPieceId(exId)) : undefined;
  if (ex) plan = carryExcerpt(plan, ex.plan, 0, ex.piece.bars.length);
  const sp: StoredPiece = { id, piece, plan, flow: initFlow(piece, plan, item.timing), addedAt: new Date().toISOString(), minutes: {}, libId: item.id, ...(item.instrument !== 'piano' ? { instrument: item.instrument } : {}) };
  await savePieces([sp, ...ps]);
  return id;
}
/** A piece the "Toward Level N" shelf names (a library piece by its id, or a stored piece by its key) on this device:
 *  its stored id, staged first when it is new here. */
export function openShelfPiece(libId: string | null, key: string | null, lang: 'en' | 'he'): Promise<string | null> {
  const it = libId ? libraryItem(libId) : key?.startsWith('lib:') ? libraryItem(key.slice(4)) : undefined;
  return it ? openLibraryPiece(it, lang) : Promise.resolve(key);
}
/** The stage each library piece has reached on this device, and its memory mark. */
export function libraryProgress(ps: StoredPiece[]): Map<string, { stage: StageId | null; memory: boolean; done: boolean; full?: boolean; excerpt?: boolean }> {
  const out = new Map<string, { stage: StageId | null; memory: boolean; done: boolean; full?: boolean; excerpt?: boolean }>();
  for (const sp of ps) if (sp.libId) out.set(sp.libId, { stage: stageOf(sp.plan, sp.flow), memory: !!sp.flow?.memory.earned, done: sp.plan.done, ...(sp.plan.full ? { full: true } : {}) });
  // the library lists a full piece in place of its excerpt: until the full piece is started, its row shows how far the
  // excerpt (its opening bars) came — never 'learned', the full piece is longer
  for (const sp of ps) {
    const full = sp.libId ? fullPieceOf(sp.libId) : null;
    if (full && !out.has(full)) out.set(full, { stage: stageOf(sp.plan, sp.flow), memory: false, done: false, excerpt: true });
  }
  return out;
}
/** Where each library piece stands on this device (the one status order, engine/library/standing.ts): by library id, the
 *  stored piece's own standing; a full piece whose excerpt (its opening bars) was begun reads "in progress" until it is
 *  started itself — never learned, the full piece is longer (as `libraryProgress`). The sort key of every list of library
 *  pieces: My pieces, the classical library, the repertoire tiers. */
export function libraryStandings(ps: readonly StoredPiece[]): Map<string, PieceStanding> {
  const out = new Map<string, PieceStanding>();
  const keep = (id: string, st: PieceStanding) => {
    const cur = out.get(id);
    if (!cur || compareStanding(st, cur) < 0) out.set(id, st);
  };
  for (const sp of ps) if (sp.libId) keep(sp.libId, standingOf(sp));
  for (const sp of ps) {
    const full = sp.libId ? fullPieceOf(sp.libId) : null;
    const st = standingOf(sp);
    if (full && !out.has(full) && st.status !== 'rest') out.set(full, { status: 'progress', at: st.at });
  }
  return out;
}
/** The library rows on My pieces when the whole library is a tap away: the pieces started on this device, then the
 *  essential pieces, by level — at most `max` (the full list, 100+ items, lives on the library screen) — then in the one
 *  status order (learned, in progress, the rest; the library's order inside each). */
export function libraryPreview(items: LibraryItem[], prog: Map<string, unknown>, max = 8, standings?: Map<string, PieceStanding>): LibraryItem[] {
  const byLevel = (a: LibraryItem, b: LibraryItem) => a.level - b.level || Number(b.essential) - Number(a.essential);
  const started = items.filter((x) => prog.has(x.id)).sort(byLevel);
  const ess = items.filter((x) => x.essential && !prog.has(x.id)).sort(byLevel);
  const pick = [...started, ...ess].slice(0, Math.max(max, started.length));
  return standings ? sortByStanding(pick, (x) => standings.get(x.id)) : pick;
}
/** A "My pieces" row's extra words (owner 2026-12-20, docs/mock-repertoire-etudes.html frame `mine`): the composer and its
 *  portrait key, the catalogue number, or "Étude". */
export type MyPieceCardRow = MyPieceRow & { composer?: string; /** The library composer (its portrait). */ ck?: string; /** A library piece's catalogue number ("Op. 36 No. 1"). */ cat?: string; /** A piano library étude: the second line says "Étude" (owner 2026-12-19). */ etude?: boolean };
/** A Continue row's words. No discouraging zeros (owner 2026-11-29): a piece just started reads "Started", never "0%"
 *  nor "0/24 bars" — the share shows once it rounds to 1 % or more, the bars once one is clean. */
export function continueWords(r: Pick<ContinueRow, 'pct' | 'bars' | 'of'>, lang: 'en' | 'he'): { mark: string; bars: string } {
  const he = lang === 'he';
  const pc = Math.round(r.pct * 100);
  const word = he ? 'תיבות' : 'bars';
  return { mark: pc > 0 ? `${pc}%` : he ? 'התחלתם' : 'Started', bars: r.bars > 0 ? `${r.bars}/${r.of} ${word}` : `${r.of} ${word}` };
}
/** "Last practised": today / yesterday / N days ago (by local day). */
export function practisedAgo(iso: string, lang: 'en' | 'he', today = localDay(new Date())): string {
  const he = lang === 'he';
  const d = Math.max(0, Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${localDay(new Date(iso))}T12:00:00Z`)) / 86_400_000));
  if (d === 0) return he ? 'היום' : 'Today';
  if (d === 1) return he ? 'אתמול' : 'Yesterday';
  return he ? `לפני ${countNoun(d, 'ימים', 'he')}` : `${countNoun(d, 'days', 'en')} ago`;
}
/** The stage line of a piece under way (engine/piece/stageSummary.ts): new parts opening, or the whole piece to tempo. */
export function continueStageLine(sp: Pick<StoredPiece, 'piece' | 'plan'>, lang: 'en' | 'he'): string | null {
  try {
    const s = coachStageSummary(sp.piece, sp.plan);
    const he = lang === 'he';
    if (s.stage === 'parts') return he ? `חלקים ${LRI}${s.opened}/${s.parts}${PDI}` : `Parts ${s.opened}/${s.parts}`;
    if (s.stage === 'tempo') return he ? `טמפו ${s.cur ? `${tempoMark(s.cur, 'he')} ← ` : ''}${tempoMark(s.target, 'he')}` : `Tempo ${s.cur ? `♩${s.cur} → ` : ''}♩${s.target}`;
    return null;
  } catch {
    return null;
  }
}
/** The "My pieces" rows of these stored pieces (the one source: engine/piece/continue.ts myPieces — under way first, then
 *  learned, the newest practice first in each), titled in the UI language, with composer and catalogue. */
export function myPieceCards(ps: StoredPiece[], lang: 'en' | 'he'): MyPieceCardRow[] {
  const by = new Map(ps.map((sp) => [sp.id, sp]));
  return myPieces(ps, (sp) => (sp.libId ? libraryItem(sp.libId)?.title[lang] : undefined) ?? sp.piece.title).map((r) => {
    const sp = by.get(r.id)!;
    const it = sp.libId ? libraryItem(sp.libId) : undefined;
    const composer = (it ? it.composer[lang] : sp.piece.composer)?.replace(/\s*\(.*\)\s*$/, '');
    // owner 2026-12-19 (docs/mock-repertoire-etudes.html): "Composer · catalogue", or "Composer · Étude" for an étude
    const etude = isEtudeLib(sp.libId);
    const cat = it && !etude ? catalogueText(it, lang) : '';
    return { ...r, ...(composer ? { composer } : {}), ...(it ? { ck: it.composerKey } : {}), ...(cat ? { cat } : {}), ...(etude ? { etude: true } : {}) };
  });
}
/** Owner 2026-12-20: the stored pieces of one Repertoire tab — the track rule of every piece (tracks.ts pieceInTrack: a
 *  library piece by its period, an own piece in both); no track = all of them. */
export const piecesInTrack = (ps: readonly StoredPiece[], track: TrackId | null | undefined): StoredPiece[] => ps.filter((sp) => pieceInTrack({ period: sp.libId ? libraryItem(sp.libId)?.period : undefined }, track));
/** The pieces under way only (the Continue rows; the library opens on the level of the first). */
export const continuePieces = (ps: StoredPiece[], lang: 'en' | 'he'): ContinueRow[] => myPieceCards(ps, lang).filter((r) => !r.learned);
/** Rows shown in each of My pieces' two lists before "Show all N" (owner 2026-12-20). */
export const MY_PIECES_MAX = 3;

/**
 * The rows of "My pieces" (owner 2026-12-20): those in progress (the newest practice first; each its share and when it was last
 * practised, and a × that takes it off: its progress stays, and it is back once practised), then the learned ones. Repertoire's
 * tabs show them as its two columns (RepFrame.tsx), the Pieces screen as one block (MyPiecesList). A row opens the piece.
 */
export function useMyPieceRows({ rows, lang, onOpen, counting, icon }: { rows: MyPieceCardRow[]; lang: 'en' | 'he'; onOpen: (id: string) => void; /** Tests pass it; else read from the stored pieces (RepShelf countingPieces). */ counting?: ReadonlyMap<string, Counting>; /** The row's picture where it is no composer's portrait (a tune's key). */ icon?: (r: MyPieceCardRow) => ReactNode }) {
  const stored = useCounting();
  const counts = counting ?? stored;
  // taken off "In progress" here: gone at once (the store keeps the time; the list reads it on its next load)
  const [gone, setGone] = useState<readonly string[]>([]);
  const prog = rows.filter((r) => !r.learned && !gone.includes(r.id));
  const learned = rows.filter((r) => r.learned);
  const he = lang === 'he';
  // "62% · today": the time after the share reads lower case in English (the line's second part)
  const ago = (r: MyPieceCardRow) => {
    const a = practisedAgo(r.at, lang);
    return he ? a : a.charAt(0).toLowerCase() + a.slice(1);
  };
  // owner 2026-12-22: a piece under way that already fills a green slot says so, with its target
  const countsLine = (r: MyPieceCardRow) => {
    const c = r.learned ? undefined : counts.get(r.id);
    if (!c) return null;
    return (
      <span className="mp-counts" data-piece-mine-counts={c.target}>
        {he ? (r.etude ? 'נספר ל' : 'נספרת ל') : 'Counts for '}
        <InlineLevel n={c.target} lang={lang} />
        {he ? ' · יעד ' : ' · target '}
        <bdi dir="ltr">♩{c.bpm}</bdi>
      </span>
    );
  };
  const who = (r: MyPieceCardRow) =>
    r.composer ? (
      <span dir="auto" {...(r.etude ? { 'data-piece-mine-etude': 1 } : {})}>
        <bdi>{r.ck ? surname(r.composer) : r.composer}</bdi>
        {r.etude ? <> · {he ? 'אטיוד' : 'Étude'}</> : r.cat ? <> · <bdi dir="ltr" className="lb-nw">{r.cat}</bdi></> : null}
      </span>
    ) : undefined;
  const hint = (r: MyPieceCardRow) => {
    const a = who(r);
    const b = countsLine(r);
    return b ? (
      <>
        {a}
        {b}
      </>
    ) : (
      a
    );
  };
  const row = (r: MyPieceCardRow) => (
    <Row
      key={r.id}
      className="mp-open"
      icon={icon ? icon(r) : <ComposerPortrait k={r.ck ?? ''} size={40} />}
      name={
        <span dir="auto">
          <TitleText text={r.title} />
        </span>
      }
      hint={hint(r)}
      end={
        r.learned ? (
          <span className="mp-end mp-ok" data-continue-mark>
            <PieceMark k={r.full ? 'full' : 'learned'} lang={lang} />
            {' · '}
            {ago(r)}
          </span>
        ) : (
          <span className="mp-end" data-continue-mark>
            {/* a standard has no share to show (owner 2026-12-20): its day only */}
            {!r.std && (
              <>
                <bdi dir="ltr">{continueWords(r, lang).mark}</bdi>
                {' · '}
              </>
            )}
            {ago(r)}
          </span>
        )
      }
      chevron={false}
      onClick={() => onOpen(r.id)}
      data-piece-mine-row={r.id}
      data-piece-mine-state={r.learned ? (r.full ? 'full' : 'learned') : 'progress'}
    />
  );
  /** A piece in progress: its row with the × beside it (a standard has none). */
  const going = (r: MyPieceCardRow) =>
    r.std ? (
      row(r)
    ) : (
      <div key={r.id} className="mp-row">
        {row(r)}
        <IconButton
          className="mp-x"
          icon={<LineIcon k="x" size={16} />}
          label={he ? 'להסיר מ״בעבודה״' : 'Remove from In progress'}
          onClick={() => {
            setGone((g) => [...g, r.id]);
            void hideFromInProgress(r.id);
          }}
          data-piece-mine-hide={r.id}
        />
      </div>
    );
  return { prog, learned, going, row, ago };
}
/** What the × does, in words (every mark has its words). */
export const HIDE_NOTE = { en: '× removes a piece from In progress; its progress is kept and it comes back when you practice it.', he: '× מסיר יצירה מ״בעבודה״; ההתקדמות נשמרת והיא חוזרת כשמתרגלים אותה.' };

/** "My pieces" as one block (the Pieces screen): In progress, then Learned, MY_PIECES_MAX rows each, then "Show all N". No piece
 *  begun, no block. */
export function MyPiecesList(p: Parameters<typeof useMyPieceRows>[0]) {
  const { lang } = p;
  const he = lang === 'he';
  const [all, setAll] = useState<{ progress: boolean; learned: boolean }>({ progress: false, learned: false });
  const { prog, learned, going, row } = useMyPieceRows(p);
  if (!prog.length && !learned.length) return null;
  const list = (k: 'progress' | 'learned', xs: MyPieceCardRow[]) => {
    const open = all[k];
    const shown = open ? xs : xs.slice(0, MY_PIECES_MAX);
    return (
      <>
        <div className="mp-sub" data-piece-mine-list={k}>
          {k === 'progress' ? (he ? 'בעבודה' : 'In progress') : he ? 'נלמדו' : 'Learned'}
          <small>{xs.length}</small>
        </div>
        <Rows className="mp-rows">
          {shown.map(k === 'progress' ? going : row)}
        </Rows>
        {xs.length > MY_PIECES_MAX && (
          <Button size="sm" variant="ghost" className="mp-more" onClick={() => setAll((x) => ({ ...x, [k]: !open }))} aria-expanded={open} data-piece-mine-all={`${k}:${xs.length}`}>
            {open ? (he ? 'פחות' : 'Show fewer') : he ? `הצגת כל ה־${xs.length}` : `Show all ${xs.length}`}
          </Button>
        )}
      </>
    );
  };
  return (
    <section className="mp" data-piece-mine={prog.length + learned.length} aria-labelledby="mp-h">
      <h2 className="mp-h" id="mp-h">
        {he ? 'היצירות שלי' : 'My pieces'}
      </h2>
      {prog.length > 0 && list('progress', prog)}
      {learned.length > 0 && list('learned', learned)}
      {/* every mark has its words: the ×, the learned marks (the percent is the share learned) */}
      {prog.some((r) => !r.std) && <p className="k-note mp-note">{HIDE_NOTE[lang]}</p>}
      {learned.length > 0 && <MarksLegend lang={lang} className="pc-marks-legend" />}
    </section>
  );
}

const TX = {
  en: {
    title: 'Pieces', add: 'Your score', none: 'No pieces started yet.', mine: 'Your own scores and recordings:', mineGo: 'My song',
    setup: 'Set up', target: 'Target tempo', chunk: 'Bars per chunk', backward: 'Start from the end', start: 'Start practicing', back: 'Back', del: 'Delete', progress: 'learned',
    bars: 'bars', tempo: '♩ =', loop: 'Fix this bar', seam: 'The join', join: 'Put it together', warm: 'Warm-up', burst: 'One burst at full tempo', spot: 'The hard spot', chunk1: 'Next part', trouble: 'The bar that keeps tripping you',
    done: 'You can play the whole piece at the target tempo.', again: 'Again', minutes: 'min today',
    review: 'Review run', chosen: 'Your choice', reviewDue: 'Review due', nextReview: 'Next review', orn: 'Add the ornaments', ornGo: 'Add the ornaments',
    library: 'Library', libraryHint: 'Public-domain pieces in our own engraving, learned stage by stage.', grade: 'Level',
    guitarLibrary: 'Guitar library', guitarHint: 'Public-domain guitar pieces, learned stage by stage; the microphone listens to the notes and the time.', libraryEmpty: 'The pieces arrive once their scores are checked and imported.',
  },
  he: {
    title: 'יצירות', add: 'התווים שלכם', none: 'עוד לא התחלתם יצירה.', mine: 'התווים וההקלטות שלכם:', mineGo: 'השיר שלי',
    setup: 'הגדרה', target: 'טמפו יעד', chunk: 'תיבות בכל קטע', backward: 'להתחיל מהסוף', start: 'להתחיל להתאמן', back: 'חזרה', del: 'מחיקה', progress: 'נלמד',
    bars: 'תיבות', tempo: '♩ =', loop: 'לתקן את התיבה הזו', seam: 'החיבור', join: 'לחבר הכול', warm: 'חימום', burst: 'פרץ אחד בטמפו המלא', spot: 'המקום הקשה', chunk1: 'החלק הבא', trouble: 'התיבה שחוזרת להכשיל',
    done: 'אתם מנגנים את כל היצירה בטמפו היעד.', again: 'שוב', minutes: 'דק׳ היום',
    review: 'ניגון חזרה', chosen: 'הבחירה שלכם', reviewDue: 'חזרה היום', nextReview: 'החזרה הבאה', orn: 'מוסיפים קישוטים', ornGo: 'להוסיף את הקישוטים',
    library: 'ספרייה', libraryHint: 'יצירות בנחלת הכלל, בתווים שכתבנו בעצמנו, שלב אחרי שלב.', grade: 'רמה',
    guitarLibrary: 'ספרייה לגיטרה', guitarHint: 'יצירות לגיטרה בנחלת הכלל, שלב אחרי שלב; המיקרופון מקשיב לצלילים ולזמן.', libraryEmpty: 'היצירות יגיעו אחרי שהתווים שלהן ייבדקו וייובאו.',
  },
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Right hand alone" / "The melody alone" (the instrument's parts, piece/instrument.ts). */
const partAlone = (inst: PieceInstrument, h: 'R' | 'L', lang: 'en' | 'he') => (inst.id === 'piano' ? (lang === 'he' ? (h === 'R' ? 'יד ימין לבד' : 'יד שמאל לבד') : h === 'R' ? 'Right hand alone' : 'Left hand alone') : lang === 'he' ? `${inst.parts[h].he} לבד` : `${cap(inst.parts[h].en)} alone`);
/** "Hands together" / "Melody and bass together". */
const together = (inst: PieceInstrument, lang: 'en' | 'he') => (inst.id === 'piano' ? (lang === 'he' ? 'ידיים יחד' : 'Hands together') : lang === 'he' ? `${inst.parts.R.he} ו${inst.parts.L.he} יחד` : `${cap(inst.parts.R.en)} and ${inst.parts.L.en} together`);
/** A stage's name on this instrument (the parts stage is named after its parts). */
export const stageName = (st: StageId, lang: 'en' | 'he', inst: PieceInstrument = PIANO) => (st === 'hands' ? inst.partsStage[lang] : STAGE_NAME[st][lang]);

/**
 * Toni's brief for the next task (FIXES 2026-12-02 item 3): what to play, where and how fast — spoken when the task
 * changes (a new kind, passage or stage), as in the key session. Written for the ear: "tempo 60", not "♩ = 60".
 */
export function briefOf(ft: FlowTask, p: Piece, lang: 'en' | 'he', inst: PieceInstrument = PIANO, level?: number | null, terse = false): string | null {
  const t = ft.task;
  if (!t) return null;
  const he = lang === 'he';
  const bars = barLabel(p, t.from, t.to, lang);
  const at = he ? `בטמפו ${t.tempo}` : `at tempo ${t.tempo}`;
  if (ft.memory) return ft.memory === 'start' ? (he ? `מהזיכרון, מ${bars}.` : `From memory, starting at ${bars}.`) : he ? 'מהזיכרון, כל היצירה.' : 'From memory, the whole piece.';
  // SPEC-PIECE-TOUCH §3, §6 rule 2–4: the untimed stages announce the motion marks they watch (named only when grossly off)
  const watch = inst.musicGraded('midi') && ft.pre && ft.pre !== 'probe' ? watchLine(p, t.from, t.to, lang) : null;
  const w = watch ? ` ${watch}` : '';
  switch (ft.pre) {
    case 'probe': return he ? `קריאה ראשונה של ${bars}, בלי טמפו — רק למצוא את הצלילים.` : `A first read-through of ${bars}, no tempo — just find the notes.`;
    case 'hands-R': return he ? `${partAlone(inst, 'R', lang)}, ${bars}, בלי טמפו.${w}` : `${partAlone(inst, 'R', lang)}, ${bars}, no tempo.${w}`;
    case 'hands-L': return he ? `${partAlone(inst, 'L', lang)}, ${bars}, בלי טמפו.${w}` : `${partAlone(inst, 'L', lang)}, ${bars}, no tempo.${w}`;
    case 'rubato': return he ? `${together(inst, lang)}, לאט ובלי טמפו: ${bars}.${w}` : `${together(inst, lang)}, slowly, no tempo: ${bars}.${w}`;
  }
  // SPEC-WARMUP §2.7 (owner 2026-12-21: the session opened with no warm-up in sight): the declared warm-up take says so
  // (`terse`, the toast: the bars are on the task line — the tempos only)
  if (t.bps?.warmTo && !t.bps.chal) {
    if (terse) return he ? `חימום בטמפו ${t.tempo}, ואחריו ${t.bps.warmTo}.` : `Warm-up at tempo ${t.tempo}, then ${t.bps.warmTo}.`;
    return he ? `חימום: ${bars} ${at}, ואחריו עולים לטמפו ${t.bps.warmTo}.` : `Warm-up: ${bars} ${at}, then up to tempo ${t.bps.warmTo}.`;
  }
  // §6 rule 5: below Level 4 the music stage says its touch counts for "Fully learned", not "Learned"
  const below = inst.musicGraded('midi') ? musicStageLine(level, lang) : null;
  if (ft.stage === 'music' && ft.musicNew) return below ? (he ? `${bars} ${at}. ${below}` : `${cap(bars)} ${at}. ${below}`) : inst.id === 'piano' ? (he ? `${bars} ${at}. עכשיו גם המוזיקה: הדינמיקה, המגע והפדל הכתובים.` : `${cap(bars)} ${at}. Now the music too: the written dynamics, touch and pedal.`) : he ? `${bars} ${at}. עכשיו גם המוזיקה: ${inst.musicWords.he}.` : `${cap(bars)} ${at}. Now the music too: ${inst.musicWords.en}.`;
  switch (t.kind) {
    case 'seam': return he ? `החיבור: ${bars}, ${at}.` : `The join: ${bars}, ${at}.`;
    case 'join': return he ? `מחברים: ${bars} ברצף, ${at}.` : `Put it together: ${bars} in one go, ${at}.`;
    case 'spot': return he ? `המקום הקשה: ${bars}, ${at}.` : `The hard spot: ${bars}, ${at}.`;
    case 'trouble': if (t.bps?.fix) return he ? `איפה שזה נשבר: ${bars}, ${at}.` : `Where it broke: ${bars}, ${at}.`;
      return he ? `התיבה שחוזרת להכשיל: ${bars}, ${at}.` : `The bar that keeps tripping you: ${bars}, ${at}.`;
    case 'review': return he ? `ניגון חזרה של כל היצירה, ${at}.` : `A review run of the whole piece, ${at}.`;
  }
  // (`terse`: the line after a take is one sentence — the standing reminder stays on the brief card)
  if (terse) return he ? `${bars} ${at}.` : `${cap(bars)} ${at}.`;
  return he ? `${bars} ${at}. כל ניגון נקי — מהר יותר.` : `${cap(bars)} ${at}. Every clean take goes a little faster.`;
}
/** What a take (or a plan change) hands to the line after it (afterWords). */
export interface AfterTake {
  /** What the take measured (the graded notes, its accuracy, the pass bar) — the line names it with the verdict. */
  measure?: { total: number; acc: number; bar: number };
  /** The strip's own facts: the graded notes, the notes to fix by bar (0-based), the grader's word, and whether the time was judged. `worst`: the bar it names (engine/piece/judge.ts missedBar: the button and the next task name the same one). */
  strip?: { total: number; bars: Record<number, number>; graded?: TakeMetrics['verdict']; timed: boolean; worst?: number | null };
  /** The strip's words, when they are not read from the bars (a take made of stops). */
  words?: ResultWords;
  /** The passage the coach moved on from without a clean take (it comes back later). */
  back?: { from: number; to: number } | null;
  issue?: string | null;
  recovery?: string | null;
  take?: boolean;
  rest?: boolean;
  wrong?: number;
  clean?: boolean;
  bars?: { from: number; to: number } | null;
  /** The coach line names the next task's bars and tempo itself (a trouble-spot move): no brief beside it. */
  own?: boolean;
  /** The coach line says itself why the next take is slower (namesDown). */
  downNamed?: boolean;
  /** The flow line announces the next step itself (NEXT_STEP_EVENTS): the brief of that step is said instead of it. */
  stepLine?: boolean;
}
/** Same kind of task (the short "Next:" line names the new passage; a new kind says its brief). */
const sameKind = (a: FlowTask, b: FlowTask) => !!a.task && !!b.task && a.stage === b.stage && a.pre === b.pre && a.memory === b.memory && a.task.kind === b.task.kind;
const changed = (a: FlowTask, b: FlowTask) => !b.task || !a.task || !sameKind(a, b) || a.task.chunk !== b.task.chunk || a.task.from !== b.task.from || a.task.to !== b.task.to;
/** The words of the line after a take of `ft` when `nft` is next (engine/piece/transition.ts composes them). Pure. */
export function afterWords(ft: FlowTask, nft: FlowTask, ln0: string | null, o: AfterTake, x: { p: Piece; lang: 'en' | 'he'; inst?: PieceInstrument; level?: number | null }): { tin: TransitionIn; /** What Continue says after a rest question: the next passage, or the slower tempo, with its reason. */ onContinue: string | null; ahead: { from: number; to: number } | null; flowOn: boolean } {
  const { p, lang, inst = PIANO, level: lvl } = x;
  const task = ft.task;
  const brief = changed(ft, nft) && !(o.own && ln0) ? briefOf(nft, p, lang, inst, lvl, true) : null;
  const flowOn = sameKind(ft, nft);
  const ahead = brief && nft.task && (nft.task.from !== task?.from || nft.task.to !== task?.to) ? { from: nft.task.from, to: nft.task.to } : null;
  // review 2 S3: the same kind moving to a new passage says only the count and "Next: bars 5–8, ♩ = 60." — the
  // coach's own line ("Adding the next part: bars 5–8") and the long brief would name the bars two more times
  // (review 3 S1: not from memory: a memory start keeps its "(2 of 3)" line and its own brief)
  const short = flowOn && ahead && !nft.memory ? nextLine(nft, p, lang) : null;
  const next = o.take && !o.rest ? short : null;
  // ...and a coach line naming bars the brief names next is dropped (bars never twice in one breath; review 3 S2: by
  // the coach event's bars, not by matching text)
  const t1 = nft.task;
  const twice = !!(brief && t1 && o.bars && o.bars.from <= t1.to && o.bars.to >= t1.from);
  // Owner 2026-12-17: the next step is said ONCE, in ONE sentence with what the take earned (engine/piece/transition.ts);
  // owner 2026-12-05: never silent after a take — "X wrong notes — again." or "Passed." at the least. The line on
  // screen is the line Toni says. Owner 2026-12-23: a slower next take says why (downWhy).
  const down = o.take ? downWhy(ft, nft, !!o.clean) : null;
  const go = short ?? brief ?? (down === 'miss' ? slowerLine(t1!.tempo, lang) : o.rest && changed(ft, nft) ? nextLine(nft, p, lang) : null);
  const onContinue = go && down && down !== 'miss' ? `${go} ${DOWN_LINES[down][lang]}` : go;
  const tin: TransitionIn = { lang, take: !!o.take, rest: !!o.rest, wrong: o.wrong ?? 0, clean: !!o.clean, issue: o.issue ?? null, recovery: o.recovery ?? null, coachLine: ln0, same: !o.rest && !changed(ft, nft), flowOn, brief, ahead: !!ahead, short: next, twice, stepLine: !!o.stepLine, ...(o.measure ? { measure: o.measure } : {}), back: o.back ? barLabel(p, o.back.from, o.back.to, lang) : null, down, downNamed: !!o.downNamed };
  return { tin, onContinue, ahead, flowOn };
}
/**
 * The next passage in a few words (review 2 S3), said with the take's feedback when the same kind of take moves on:
 * "Passed — now bars 5–8, ♩ = 60." — the bars once, the tempo, nothing else.
 */
export function nextLine(ft: FlowTask, p: Piece, lang: 'en' | 'he'): string | null {
  const t = ft.task;
  if (!t) return null;
  const he = lang === 'he';
  const bars = barLabel(p, t.from, t.to, lang);
  const pace = ft.pre ? (he ? 'בלי טמפו' : 'no tempo') : tempoMark(t.tempo, lang, ' = ');
  return he ? `עכשיו ${bars}, ${pace}.` : `Now ${bars}, ${pace}.`;
}
/**
 * SPEC-SESSION-SUMMARY §2.5: the next session in one line, from the task the coach will serve tomorrow (so it can never
 * contradict what happens): "Next time: a warm-up, then bars 9–12, ♩ = 58."
 */
export function nextTimeLine(pl: PlanState, fl: FlowState, p: Piece, lang: 'en' | 'he'): string | null {
  const he = lang === 'he';
  const ft = flowTask(pl, fl, p);
  if (!ft.task) return null;
  const main = ft;
  const t = main.task ?? ft.task;
  // Hebrew: the tempo is an isolated left-to-right run ("♩ = 58" never splits across the line's direction)
  const tempo = he ? `\u2066♩ = ${t.tempo}\u2069` : `♩ = ${t.tempo}`;
  const where = `${barLabel(p, t.from, t.to, lang)}, ${main.pre ? (he ? 'בלי טמפו' : 'no tempo') : tempo}`;
  if (main.memory) return he ? 'בפעם הבאה: מהזיכרון.' : 'Next time: from memory.';
  const line = t.kind === 'review' ? (he ? `בפעם הבאה: ניגון חזרה של כל היצירה, ${tempo}.` : `Next time: a review run of the whole piece, ♩ = ${t.tempo}.`) : he ? `בפעם הבאה: ${where}.` : `Next time: ${where}.`;
  // Hebrew: bar ranges and the tempo as left-to-right runs (the summary card renders them as <bdi dir="ltr">)
  return he ? ltrRuns(line) : line;
}

// (F3 'allOpen' first: it is said once a piece, so no other line may take its place)
// (owner 2026-12-13, In May: the whole piece clean over the target first — before a challenge's outcome or its next move)
// (owner 2026-12-13: the learner's own tempo is answered — 'own' was missing here, so its line was never said)
const COACH_PICK = ['allOpen', 'pieceFull', 'pieceDone', 'fullRun', 'fullMiss', 'ornStep', 'challenge', 'chalDone', 'own', 'reviewRun', 'fix', 'park', 'zoomOut', 'spotFree', 'spotTimed', 'newChunk', 'rest', 'warmDone', 'slower', 'hold', 'rotate', 'stepUp'] as const;
/** Moves whose line names the next bars and tempo itself (no brief beside it: bars never twice). */
const SPOT_OWN = new Set<CoachEvent['k']>(['spotFree', 'zoomOut', 'park', 'fix']);
/** The coach's events, most important first (coachLine says the first). */
export const coachPick = (evs: CoachEvent[]): CoachEvent[] => COACH_PICK.map((k) => evs.find((x) => x.k === k)).filter((e): e is CoachEvent => !!e);
/** The coach's line says itself why the next take is slower: a run set by its weak bars, the whole piece now that every bar is
 *  in, a missed challenge or own faster take, new material (coachLine's words for each). */
export const namesDown = (evs: CoachEvent[]): boolean => {
  const e = coachPick(evs)[0];
  if (!e) return false;
  return e.k === 'allOpen' || e.k === 'newChunk' || (e.k === 'zoomOut' && !!e.prev && !!e.weak) || ((e.k === 'chalDone' || e.k === 'own') && !e.clean);
};
/**
 * The bars coachLine names (review 3 S2: by event, not by matching text, so the same in every language), or null.
 * Beside a brief that names overlapping bars the coach line is dropped (bars never twice in one breath).
 */
export function coachBars(evs: CoachEvent[], plan: PlanState): { from: number; to: number } | null {
  const e = coachPick(evs)[0];
  if (!e) return null;
  if (e.k === 'spotFree') return { from: e.from, to: e.to };
  if (e.k === 'zoomOut' || e.k === 'fix') return { from: e.from, to: e.to };
  if (e.k === 'park') return { from: Math.min(e.from, e.nextFrom), to: Math.max(e.to, e.nextTo) };
  if (e.k === 'newChunk' || e.k === 'rotate') {
    const c = plan.chunks.find((x) => x.id === e.chunk);
    return c ? { from: c.from, to: c.to } : null;
  }
  return null;
}
/**
 * Owner 2026-12-13 (In May: the whole piece clean at ♩112, target ♩96, and nothing was said): a clean whole-piece run at
 * or over the target, in one line — the tempo against the target, and what is left (one more run in another session).
 */
export function fullRunLine(e: { tempo: number; target: number; again?: boolean }, lang: 'en' | 'he'): string {
  const he = lang === 'he';
  const over = e.tempo > e.target;
  // owner 2026-12-13, the one-performance rule: this run learns the piece (no "one more in another session")
  const at = he ? (over ? `ב־${tempoMark(e.tempo, 'he')}, מעל היעד ${tempoMark(e.target, 'he')}` : `ביעד, ${tempoMark(e.target, 'he')}`) : over ? `at ♩${e.tempo}, above the ♩${e.target} target` : `at the ♩${e.target} target`;
  return he ? `כל היצירה נקייה ${at}. היצירה נלמדה.` : `The whole piece clean ${at}. The piece is learned.`;
}
/**
 * Owner 2026-12-14 (never a bare not-yet): a whole-piece run at or above the target that did not learn the piece, in one
 * line — what was measured against what a learned run needs (notes right, steady time, no stop).
 */
export function fullMissLine(e: { tempo: number; why: 'notes' | 'timing' | 'stop'; acc: number; need: number }, lang: 'en' | 'he'): string {
  if (lang === 'he') {
    const head = `כל היצירה ב־${tempoMark(e.tempo, 'he')}`;
    return e.why === 'notes' ? `${head}: ${e.acc}% מהתווים, נדרשים ${e.need}%.` : e.why === 'timing' ? `${head}: ${e.acc}% מהתווים, אבל הקצב לא נשמר. נדרש קצב יציב.` : `${head}: הייתה עצירה. נדרשת ריצה אחת בלי עצירה.`;
  }
  const head = `Whole run at ♩${e.tempo}`;
  return e.why === 'notes' ? `${head}: ${e.acc}% of notes, ${e.need}% needed.` : e.why === 'timing' ? `${head}: ${e.acc}% of notes, but the time slipped. Steady time needed.` : `${head}: it stopped. One run without a stop is needed.`;
}
/** Owner 2026-12-13: fully learned, in one line — the run with every ornament clean, at the tempo against the target. */
export function fullLine(e: { tempo: number; target: number; both?: boolean }, lang: 'en' | 'he'): string {
  const he = lang === 'he';
  const at = he ? (e.tempo > e.target ? `ב־${tempoMark(e.tempo, 'he')}` : `ביעד, ${tempoMark(e.target, 'he')}`) : e.tempo > e.target ? `at ♩${e.tempo}` : `at the ♩${e.target} target`;
  if (e.both) return he ? `כל היצירה נקייה ${at}, עם כל הקישוטים. נלמדה, ובמלואה.` : `The whole piece clean ${at}, every ornament in. Learned, and fully learned.`;
  return he ? `כל היצירה נקייה ${at}, עם כל הקישוטים. היצירה נלמדה במלואה.` : `The whole piece clean ${at}, every ornament in. Fully learned.`;
}
/** The one-time celebration of the piece learned (owner 2026-12-13, the one-performance rule: the run that learns it is
 *  the piece's first clean whole run at or above the target): the tempo it played and the target, or null. */
export function pieceCele(evs: CoachEvent[], lang: 'en' | 'he'): { k: 'learned' | 'full'; both?: boolean; title: string; line: string; tempo: number; target: number } | null {
  const he = lang === 'he';
  // owner 2026-12-13 (ornaments: two marks): fully learned — the first clean whole run at the target with every ornament
  // clean; its own one-time celebration (both marks at once when that run also learned the piece)
  const f2 = evs.find((e): e is Extract<CoachEvent, { k: 'pieceFull' }> => e.k === 'pieceFull');
  if (f2) return { k: 'full', ...(f2.both ? { both: true } : {}), title: he ? 'היצירה נלמדה במלואה' : 'Fully learned', line: fullLine(f2, lang), tempo: f2.tempo, target: f2.target };
  const d = evs.find((e): e is Extract<CoachEvent, { k: 'pieceDone' }> => e.k === 'pieceDone');
  if (!d) return null;
  const f = evs.find((e): e is Extract<CoachEvent, { k: 'fullRun' }> => e.k === 'fullRun');
  const tempo = d.tempo ?? f?.tempo ?? 0;
  const target = d.target ?? f?.target ?? tempo;
  return { k: 'learned', title: he ? 'היצירה נלמדה' : 'Piece learned', line: fullRunLine({ tempo, target }, lang), tempo, target };
}
/** The same bars again, slower (one short line, S-102). */
const slowerLine = (bpm: number, lang: 'en' | 'he'): string => (lang === 'he' ? `קצת יותר לאט: ${tempoMark(bpm, 'he', ' = ')}.` : `A little slower: ♩ = ${bpm}.`);
/** The coach's words for what just happened (one line, the most important event). */
export function coachLine(evs: CoachEvent[], lang: 'en' | 'he', p: Piece, plan: PlanState, wrong = 0): string | null {
  const he = lang === 'he';
  const range = (id: string) => {
    const c = plan.chunks.find((x) => x.id === id);
    return c ? barLabel(p, c.from, c.to, lang) : '';
  };
  const lbl = (a: number, b: number) => ({ en: barLabel(p, a, b, 'en'), he: barLabel(p, a, b, 'he') });
  for (const e of coachPick(evs)) {
    switch (e.k) {
      case 'reviewRun':
        if (!e.clean) return he ? 'הניגון נשבר — מחר עוד ניגון חזרה, והתיבות החלשות קודם.' : 'The run broke down — another review run tomorrow, weak bars first.';
        return he ? `ניגון חזרה נקי. החזרה הבאה בעוד ${countNoun(e.days, 'ימים', 'he')}.` : `A clean review run. Next review in ${countNoun(e.days, 'days', 'en')}.`;
      case 'pieceDone': return e.tempo ? fullRunLine({ tempo: e.tempo, target: e.target ?? e.tempo }, lang) : he ? 'היצירה נלמדה: ריצה נקייה אחת של כל היצירה בטמפו.' : 'Piece learned: one clean run of the whole piece at tempo.';
      case 'fullRun': return fullRunLine(e, lang);
      case 'fullMiss': return fullMissLine(e, lang);
      case 'pieceFull': return fullLine(e, lang);
      // owner 2026-12-13: the add-ornaments step opens (its bars, untimed first)
      // (SPEC-PIECE-TOUCH: the same step adds the touch — a piece without ornaments has no untimed pass in it)
      case 'ornStep': return !hasOrn(plan) ? (he ? ltrRuns(`מוסיפים את המגע: ${barLabel(p, e.from, e.to, 'he')}.`) : `Adding the touch: ${barLabel(p, e.from, e.to, 'en')}.`) : he ? ltrRuns(`מוסיפים את הקישוטים: ${barLabel(p, e.from, e.to, 'he')}. קודם בלי קליק.`) : `Adding the ornaments: ${barLabel(p, e.from, e.to, 'en')}. Without the click first.`;
      case 'newChunk': return he ? `מוסיפים קטע חדש: ${range(e.chunk)}.` : `Adding the next part: ${range(e.chunk)}.`;
      case 'slower': return slowerLine(e.tempo, lang);
      case 'hold': return he ? `כמעט. שוב באותו טמפו: ${tempoMark(e.tempo, 'he', ' = ')}.` : `Nearly. Again at the same tempo: ♩ = ${e.tempo}.`;
      // review 4 S1: a take that counts with a pink note is "passed", never "clean"
      case 'stepUp': if (wrong > 0) return he ? `עבר — עולים ל־${tempoMark(e.tempo, 'he', ' = ')}.` : `Passed — up to ♩ = ${e.tempo}.`;
        return e.big ? (he ? `אחיד מאוד: צעד גדול יותר, ${tempoMark(e.tempo, 'he', ' = ')}.` : `Very even: a bigger step, ♩ = ${e.tempo}.`) : he ? `נקי — עולים ל־${tempoMark(e.tempo, 'he', ' = ')}.` : `Clean — up to ♩ = ${e.tempo}.`;
      // the untimed pass (coachPhrases SPOT_LINES)
      case 'spotFree': return SPOT_LINES.free(lbl(e.from, e.to), Math.floor(e.acc * 100 + 1e-9))[lang];
      case 'spotTimed': return SPOT_LINES.timed(e.tempo)[lang];
      case 'warmDone': return he ? `החימום נגמר. עכשיו ${tempoMark(e.tempo, 'he', ' = ')}.` : `Warm-up done. Now ♩ = ${e.tempo}.`;
      // 2026-12-08: the balanced scheduler (piece/bps.ts) — a run around the work, a spot left for later
      // F3 (owner 2026-12-12): once a piece, when the last part opens
      case 'allOpen':
        // (owner 2026-12-21: the tempo named is the one of the take that follows, never a promise about a later one)
        return he
          ? `כל התיבות נלמדו. עכשיו כל היצירה ברצף, ${tempoMark(e.tempo, 'he', ' = ')}${e.tempo < e.target ? `, והקצב עולה עד ${tempoMark(e.target, 'he')}` : ''}.`
          : `Every bar is in. Now the whole piece at ♩${e.tempo}${e.tempo < e.target ? `, rising to ♩${e.target}` : ''}.`;
      case 'zoomOut':
        // owner 2026-12-13 (the Minuet: "a run at ♩110" after bars 9–12 clean at ♩140, no reason given): the session's
        // declared warm-up run (F6) says it is one, and where the runs go back to
        if (e.warmTo) {
          const what = e.from === 0 && e.to >= p.bars.length - 1 ? (he ? 'כל היצירה' : 'the whole piece') : barLabel(p, e.from, e.to, lang);
          return he ? `חימום אחרי ההפסקה: ${what} ב־${tempoMark(e.tempo, 'he')}, ואחר כך חזרה ל־${tempoMark(e.warmTo, 'he')}.` : `Warm-up after the break: ${what} at ♩${e.tempo}, then back to ♩${e.warmTo}.`;
        }
        // F1 (owner 2026-12-12): a run much slower than the passage just played says why — its weakest bars set it
        if (e.prev && e.weak) {
          const num = (b: number) => p.bars[b]?.number || String(b + 1);
          const w = e.weak[0] === e.weak[1] ? num(e.weak[0]) : `${num(e.weak[0])}–${num(e.weak[1])}`;
          const what = e.whole ? (he ? 'כל היצירה' : 'the whole piece') : barLabel(p, e.from, e.to, lang);
          const one = e.prev.from === e.prev.to;
          if (he) return ltrRuns(`עכשיו ${what} ב־${tempoMark(e.tempo, 'he')}. את הקצב קובעות התיבות החלשות (${w}); ${barLabel(p, e.prev.from, e.prev.to, 'he')} לבד ${one ? 'הגיעה' : 'הגיעו'} ל־${tempoMark(e.prev.tempo, 'he')}.`);
          return `Now ${what} at ♩${e.tempo}. Its weakest bars (${w}) set the tempo; ${barLabel(p, e.prev.from, e.prev.to, 'en')} alone reached ♩${e.prev.tempo}.`;
        }
        return he ? `עכשיו ריצה: ${barLabel(p, e.from, e.to, lang)}, ${tempoMark(e.tempo, 'he', ' = ')}.` : `Now a run: ${barLabel(p, e.from, e.to, lang)}, ♩ = ${e.tempo}.`;
      // owner 2026-12-08 / 2026-12-23: the bars that broke in the run come next, then the run again
      case 'fix': return he ? `עכשיו ${barLabel(p, e.from, e.to, lang)}, איפה שזה נשבר, ${tempoMark(e.tempo, 'he', ' = ')}. אחר כך שוב הריצה.` : `Now ${barLabel(p, e.from, e.to, lang)}, where it broke, ♩ = ${e.tempo}. Then the run again.`;
      case 'park': return he ? `${barLabel(p, e.from, e.to, lang)} נחות לעכשיו — נחזור אליהן. עכשיו ${barLabel(p, e.nextFrom, e.nextTo, lang)}.` : `${cap(barLabel(p, e.from, e.to, lang))} rest for now — we'll come back. Now ${barLabel(p, e.nextFrom, e.nextTo, lang)}.`;
      // owner 2026-12-10: the announced challenge (../engine/challenge.ts) — before it, and its outcome (a miss costs nothing)
      // (the drills' words; the reason line below carries the chip "Challenge: ♩N" — never the number twice)
      // 2026-12-11 screenshot review: a follow-up's chip shows its tempo and "that was close" beside it — this line says
      // only the move (no second "close")
      case 'challenge': return e.follow ? (he ? 'עוד ניסיון, קצת לאט יותר.' : 'One more try, a little slower.') : PHRASES.challenge[lang];
      case 'chalDone':
        // a localized miss (§3.6.4): the bars that broke are the next visit; the rest held at the challenge's tempo
        if (!e.clean && e.spot) return he ? `רוב הקטע החזיק. ${barLabel(p, e.spot[0], e.spot[1], lang)} עכשיו, בקצב שלהן.` : `Most of it held. ${cap(barLabel(p, e.spot[0], e.spot[1], lang))} now, at their own tempo.`;
        // owner 2026-12-13: above the target a passed challenge is a bonus, never the level (the next ask is the target)
        if (e.clean && e.tempo > plan.target) return (he ? 'האתגר עבר. ' : 'Challenge passed. ') + overTargetLine(e.tempo, plan.target, lang);
        // (the next ask on other bars, or lower: the level line is not said beside a lower ask — the brief names the next take)
        if (e.clean && e.back < e.tempo) return he ? `האתגר עבר — ${tempoMark(e.tempo, 'he', ' = ')} נקי.` : `Challenge passed — clean at ♩ = ${e.tempo}.`;
        return e.clean
          ? he ? `האתגר עבר — ${tempoMark(e.tempo, 'he', ' = ')} נקי. זו הרמה שלכם עכשיו.` : `Challenge passed — clean at ♩ = ${e.tempo}. That's your level now.`
          : he ? `מהיר מדי בינתיים — שום דבר לא ירד. חוזרים ל־${tempoMark(e.back, 'he', ' = ')}.` : `Too fast for now — nothing lost. Back to ♩ = ${e.back}.`;
      // SPEC-PRACTICE-LOOP §3.7: a take at the learner's own tempo (faster: a self-announced challenge; slower: practice)
      case 'own':
        if (e.kind === 'fast' && e.clean && e.reached && e.ask !== undefined && e.tempo > e.ask) {
          // the next take elsewhere (a run): named after the acknowledgement (no brief beside a line that names bars)
          const z = evs.find((x) => x.k === 'zoomOut');
          const zl = z ? coachLine([z], lang, p, plan, wrong) : null;
          return ownReachedLine(e.tempo, e.ask, e.same ? e.back : e.tempo, lang, plan.target) + (zl ? ` ${zl}` : '');
        }
        if (e.kind === 'fast') return ownAfterLine(e.clean, e.tempo, e.back, lang);
        return e.clean ? (he ? 'נקי, בקצב שלכם.' : 'Clean, at your tempo.') : he ? 'שוב, בקצב שלכם.' : 'Again, at your tempo.';
      case 'rest': return he ? 'הדיוק יורד — זה זמן טוב להפסקה קצרה.' : 'Accuracy is slipping — a good moment for a short break.';
      case 'rotate': return he ? `לרענן את האוזן: עכשיו ${range(e.chunk)}, ונחזור לכאן אחר כך.` : `Fresh ears: ${range(e.chunk)} now — we'll come back to this one.`;
    }
  }
  return null;
}

/**
 * 2026-12-08 (balanced-piece-practice §5 Q9): the one reason line of a balanced task — why these bars now. Short; no numbers
 * about the learner.
 */
export function whyLine(task: Task, p: Piece, lang: 'en' | 'he'): string | null {
  const b = task.bps;
  if (!b) return null;
  const he = lang === 'he';
  // SPEC-PRACTICE-LOOP §5.3: a copy of earlier material is named with its originals, the first time this session
  const label = barLabel(p, task.from, task.to, lang);
  const orig = b.copyOf ? barLabel(p, b.copyOf[0], b.copyOf[1], lang) : null;
  const bars = orig && orig !== label ? `${label} (${he ? 'כמו' : 'same as'} ${orig})` : label;
  const around = b.around ? barLabel(p, b.around[0], b.around[1], lang) : null;
  // F6 (owner 2026-12-12, "80 % warm-up, then last tempo"): the session's first whole run is declared as the warm-up
  if (b.warmTo && !b.chal) {
    const whole = task.from === 0 && task.to === p.bars.length - 1;
    const what = whole ? (he ? 'כל היצירה' : 'the whole piece') : label;
    // (a passage's warm-up take, SPEC-WARMUP §2.7, is a take, not a run)
    if (!b.zoom) return he ? `חימום: ${what}. אחריו עולים ל־${tempoMark(b.warmTo, 'he')}.` : `Warm-up: ${what}. Then up to ♩${b.warmTo}.`;
    return he ? `ריצת חימום: ${what}. אחריה חוזרים ל־${tempoMark(b.warmTo, 'he')}.` : `Warm-up run: ${what}. Then back to ♩${b.warmTo}.`;
  }
  // owner 2026-12-13 (ornaments: two marks): the add-ornaments step — only the bars with ornaments, untimed first
  if (b.orn) {
    const whole = task.from === 0 && task.to === p.bars.length - 1;
    if (whole) return he ? 'כל היצירה עם כל הקישוטים, בטמפו.' : 'The whole piece with every ornament, at tempo.';
    return task.spot === 'free' ? (he ? `${bars} עם הקישוטים, קודם בלי קליק.` : `${cap(bars)} with the ornaments, without the click first.`) : he ? `${bars} עם הקישוטים, ועולים בטמפו.` : `${cap(bars)} with the ornaments, climbing in tempo.`;
  }
  switch (b.why) {
    // SPEC-PRACTICE-LOOP P5: the bars the learner chose ("Practise these bars"), a visit of the one scheduler
    // (the header says "Your choice" and the range line names the bars: the reason line says what happens around them)
    case 'chosen': {
      const same = orig && orig !== label ? (he ? ` (כמו ${orig})` : ` (same as ${orig})`) : '';
      return he ? `התיבות שבחרתם${same}, ואז חזרה לתוכנית.` : `The bars you picked${same}, then back to the plan.`;
    }
    // the review state (§1.2): a learned piece's spaced review run (the header says "Review run", the range line "Whole
    // piece": the reason line says why — one message each, 2026-12-11 screenshot review)
    // the bars that broke (after a missed run, or a challenge missed in one place)
    case 'spot': return b.fix ? (he ? `${bars}: כאן הריצה נשברה.` : `${cap(bars)}: where the run broke.`) : he ? `${bars}: כאן זה נשבר.` : `${cap(bars)}: where it broke.`;
    case 'review': return he ? 'היצירה כבר נלמדה. ניגון אחד שומר אותה טרייה.' : 'Already learned: one run keeps it fresh.';
    case 'cold': return he ? `הכי חלש היום: ${bars}. הניגון הראשון כאן הוא הקר.` : `Weakest today: ${bars}. The first take here is the cold one.`;
    case 'weakest': return he ? `הכי חלש עכשיו: ${bars}.` : `Weakest now: ${bars}.`;
    case 'carried': return he ? `${bars} עוד מאחור — ביקור בכל אימון עד שישתוו לשאר.` : `${cap(bars)} still lag behind the rest — a visit every session until they catch up.`;
    case 'tomorrow': return he ? `${bars} ראשונות, כמו שתכננו — שינה עוזרת.` : `${cap(bars)} first, as planned — sleep helps.`;
    case 'new': return he ? `חומר חדש: ${bars}.` : `New material: ${bars}.`;
    case 'narrow': return he ? `${bars} — החצי הקשה יותר.` : `${cap(bars)} — the harder half.`;
    case 'untimed': return he ? `${bars} קודם בלי קליק.` : `${cap(bars)} without the click first.`;
    case 'safeRun': return he ? `ריצה בטוחה: ${bars}.` : `A safe run: ${bars}.`;
    case 'end': return he ? `לסיום, ריצה בטוחה: ${bars}.` : `To finish, a safe run: ${bars}.`;
    case 'challenge': return `${chalLine(task.tempo, !!b.chal?.follow, lang)} · ${bars}`;
    default: return around ? (he ? `ריצה של ${bars} סביב ${around}.` : `A run of ${bars} around ${around}.`) : he ? `ריצה: ${bars}.` : `A run: ${bars}.`;
  }
}

/** The title rule lives with the other bidi helpers (isoLatin.ts) so every card and header shares it. */
export { latinRuns } from '../engine/drills/isoLatin';
import { tempoMark } from '../engine/drills/isoLatin';
import { countNoun } from '../engine/plural';
import { pieceSlowStartBpm } from '../engine/tempo/start';

/** The piece header's title size step (shared with the drill run's header: titleFit.ts, kit.css .fit-title). */
export { titleLen } from './titleFit';


/**
 * Owner 2026-12-09 ("it isn't clear when the fixing ends"): what opens the next part, or raises the run tempo, and where he
 * stands — one short line under the reason line. Printed bar numbers (a played-out repeat shows its written number).
 * `why` is the current task's reason: while it already is the new material ("New material: bars 5–8"), "New bars: now"
 * would say the same thing twice (review 2026-12-10), so there is no gate line.
 */
export function gateLine(g: BpsGate | null, p: Piece, lang: 'en' | 'he', why?: string): string | null {
  if (!g) return null;
  if (g.k === 'openNow' && why === 'new') return null;
  const he = lang === 'he';
  const num = (b: number) => p.bars[b]?.number || String(b + 1);
  // a tempo and a bar range read left to right inside the Hebrew line (Unicode isolates)
  // (isolated in English too, as the line always was: one string shape for both)
  const q = (n: number) => tempoMark(n, 'he');
  const phaseOf = (cur: number, of: number) => (he ? `כל התיבות נלמדו · כל היצירה ${q(cur)} מתוך ${q(of)}` : `All bars in · whole piece ${q(cur)} of ${q(of)}`);
  // ("New bars", not "Next part": the task line above already names its passage "Next part")
  switch (g.k) {
    case 'bar': return he ? `תיבות חדשות: תיבה ${num(g.bar)} ב־${q(g.need)} (עכשיו ${g.now})` : `New bars when bar ${num(g.bar)} hits ${q(g.need)} (now ${g.now})`;
    case 'runs': return he ? `תיבות חדשות אחרי ${g.need} ריצות נקיות (יש ${g.done})` : `New bars after ${g.need} clean runs (${g.done} so far)`;
    case 'level': {
      const ns = Array.from({ length: g.to - g.from + 1 }, (_, i) => Number(num(g.from + i))).filter(Number.isFinite);
      const span = `⁦${ns.length ? `${Math.min(...ns)}–${Math.max(...ns)}` : `${g.from + 1}–${g.to + 1}`}⁩`;
      return he ? `תיבות חדשות: ${span} ב־${q(g.need)} (עכשיו ${g.now})` : `New bars when ${span} hit ${q(g.need)} (now ${g.now})`;
    }
    case 'nextSession': return he ? 'תיבות חדשות ייפתחו באימון הבא' : 'New bars open next session';
    case 'earn': {
      // the session's share of new parts is used; one more is earned (owner 2026-12-10): every open bar at the need and
      // the last clean runs of the whole open part — both named, as the engine checks both
      const span = `⁦${num(g.from)}–${num(g.to)}⁩`;
      const runs = he ? `${g.runs} ריצות נקיות של ${span} (יש ${g.done})` : `${g.runs} clean runs of ${span} (${g.done} so far)`;
      if (g.bar === null) return he ? `עוד תיבות חדשות היום אחרי ${runs}` : `More new bars today after ${runs}`;
      return he ? `עוד תיבות חדשות היום: תיבה ${num(g.bar)} ב־${q(g.need)} (עכשיו ${g.now}) ו־${runs}` : `More new bars today: bar ${num(g.bar)} at ${q(g.need)} (now ${g.now}) and ${runs}`;
    }
    case 'openNow': return he ? 'תיבות חדשות: עכשיו' : 'New bars: now';
    // F4 (owner 2026-12-12): every part open — the phase and the distance first, then the condition (one line)
    case 'tempoRuns': {
      const c = he ? `הקצב עולה אחרי ${g.need} ריצות נקיות (יש ${g.done})` : `Tempo up after ${g.need} clean runs (${g.done} so far)`;
      return g.cur && g.of ? `${phaseOf(g.cur, g.of)} · ${he ? c : c.charAt(0).toLowerCase() + c.slice(1)}` : c;
    }
    case 'tempoNext': {
      const c = he ? `הקצב עולה: הריצה הבאה ב־${q(g.bpm)}` : `Tempo up: the next run at ${q(g.bpm)}`;
      return g.cur && g.of ? `${phaseOf(g.cur, g.of)} · ${he ? c : c.charAt(0).toLowerCase() + c.slice(1)}` : c;
    }
    // SPEC-PRACTICE-LOOP §3.6.5: a whole-run challenge (or its follow-up) is the next take — the line names it
    case 'chalRun': {
      const what = g.all ? (he ? 'כל היצירה' : 'the whole piece') : he ? `תיבות ⁦${num(g.from ?? 0)}–${num(g.to)}⁩` : `bars ${num(g.from ?? 0)}–${num(g.to)}`;
      if (g.follow) return he ? `שוב קצת לאט יותר: ${what} ב־${q(g.bpm)}` : `Again a little slower: ${what} at ${q(g.bpm)}`;
      return he ? `האתגר הבא: ${what} ב־${q(g.bpm)}` : `Challenge next: ${what} at ${q(g.bpm)}`;
    }
  }
}

/** SPEC-LEVELS-BY-COMBINATION §6.4: what the variant offer reads of the learner (the keys course only). */
export interface VariantIn {
  /** Working level per sub-area (courseProgress keySubGates). */
  W: Partial<Record<PianoSubId, number>>;
  items: Record<string, ItemState>;
  midi: boolean;
  mic: boolean;
}

export function PiecesScreen({ settings, onBack, onMinutes, reward, openId, onLibrary, onMySong, onByHeart, onPieceRun, onRates, onDrill, linkReach, variantIn, onVariantTake }: { /** §6.4 the learner's sub-area levels and records (a learned piece's variant offer). */ variantIn?: VariantIn; /** §6.7 a variant take's `pv:` record, as written (the host saves it like any drill item). */ onVariantTake?: (st: ItemState, m: TakeMetrics) => void; settings: Settings; /** The learner's reach (drillLink.drillReach): a passage link never opens a stage past it. */ linkReach?: DrillReach; /** SPEC-REPERTOIRE-READING §2.9 (c): a passage's drill, one tap (the level, the passage's key and mode). */ onDrill?: (levelId: string, key: number, minor: boolean) => void; /** The learner-rate book changed (Settings.learnerRates, synced: never-lose-progress). */ onRates?: (f: (book: RateBook | undefined) => RateBook | undefined) => void; onBack: () => void; /** SPEC-SESSION-SUMMARY §9.3 (P06): a piece's day run that beat its record (3 days or more). */ onPieceRun?: (pieceId: string, days: number, at: string, title: { en: string; he: string }) => void; /** SPEC-BADGES B7: a clean whole-piece run from memory at the target tempo (the `piece:` badge facts). */ onByHeart?: (pieceId: string, bars: number, bpm: number) => void; /** The classical library screen. */ onLibrary?: () => void; /** SPEC-MYSONG-IMPORT P2: My song, the one home of the learner's own scores and recordings (its import button). */ onMySong?: () => void; /** `at`: when the minutes were practised (the session's last take) — they, their XP and the streak day land on that day. */ onMinutes: (minutes: number, cleanReps: number, at?: Date, /** The session's first take (ISO): its activity record's and row's id. */ sessionStart?: string) => void; /** S-146: the XP and the day streak the session books (shown on the summary). */ reward?: (minutes: number, cleanReps: number) => { xp: number; streak: number }; /** Opened on one piece (Repertoire's piece page): its practice opens at once and Back returns there. */ openId?: string | null }) {
  const lang = settings.uiLang;
  const tx = TX[lang];
  // the course's instrument: new pieces get its adapter; its library is listed (piece/instrument.ts)
  const instId: PieceInstrumentId = settings.activeCourse === 'guitar' ? 'guitar' : 'piano';
  const inst = pieceInstrument(instId);
  const lib = useMemo(() => libraryFor(instId), [instId]);
  const [pieces, setPieces] = useState<StoredPiece[] | null>(null);
  // the learner profile (AUDIT-UNIFY step 7): a new piece's start prior
  const [profile, setProfile] = useState<LearnerProfile | null>(null);
  useEffect(() => {
    void loadLearnerProfile(courseOfPiece(instId)).then(setProfile);
  }, [instId]);
  // owner 2026-12-08: the upload page is the shared ScoreUpload (the teacher's too); 'new' opens it straight away.
  // SPEC-MYSONG-IMPORT P2: reached from My song's one import button, with the file already picked (kept for a reload)
  const fresh = openId === 'new';
  const [picked] = useState(() => (fresh ? pendingScore() : null));
  const [setup, setSetup] = useState<{ pick: ScorePick | null; size: number; backward: boolean } | null>(fresh ? { pick: null, size: 4, backward: false } : null);
  const [open, setOpen] = useState<string | null>(fresh ? null : (openId ?? null));
  // SPEC-MYSONG-IMPORT P1: the piece whose delete is being asked (the inline ask, as My song's)
  const [ask, setAsk] = useState<string | null>(null);
  const remove = (sp: StoredPiece) => {
    setAsk(null);
    // the score, the plan and the sessions go here; the sync sends the tombstone so the other devices drop it too
    void deleteStoredPiece(sp.id).then(() => loadPieces().then(setPieces));
  };
  useEffect(() => {
    void loadPieces().then(async (ps) => {
      setPieces(ps);
      // owner 2026-12-13: library scores now carry their ornament signs; a piece stored before gets them once (the same
      // notes only — plan, flow and progress untouched)
      const upd: StoredPiece[] = [];
      for (const sp of ps) {
        const it = sp.libId && !sp.piece.ornaments ? libraryItem(sp.libId) : undefined;
        if (!it) continue;
        const fresh = await loadLibraryPiece(it, lang).catch(() => null);
        const next = fresh ? withLibraryOrnaments(sp.piece, fresh) : null;
        if (next) upd.push({ ...sp, piece: next });
      }
      if (upd.length) {
        await savePieces(upd);
        setPieces(await loadPieces());
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const libProg = useMemo(() => libraryProgress(pieces ?? []), [pieces]);
  const libStand = useMemo(() => libraryStandings(pieces ?? []), [pieces]);
  const update = (sp: StoredPiece) =>
    setPieces((ps) => {
      const next = (ps ?? []).map((x) => (x.id === sp.id ? sp : x));
      void savePieces(next);
      return next;
    });
  const begin = () => {
    const pick = setup?.pick;
    if (!setup || !pick) return;
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}`;
    // a bar range becomes the piece's practice range: the section is the piece (its bars keep their printed numbers)
    const piece = pickedPiece(pick);
    const plan = planWithPrior(piece, { target: pick.target, chunkBars: setup.size, backward: setup.backward }, localDay(new Date()), profile, courseOfPiece(instId), `own:${id}`);
    // the set-up page was the piece's first meeting (title, bars, target): the staged flow starts at the read-through
    const sp: StoredPiece = { id, piece, plan, flow: initFlow(piece, plan, 'strict', true), addedAt: new Date().toISOString(), minutes: {}, origin: 'import', ...(pick.instrument !== PIANO.id ? { instrument: pick.instrument } : {}) };
    const next = [sp, ...(pieces ?? [])];
    setPieces(next);
    void savePieces(next);
    // §4.1 the file as picked (backup, "import a fixed file"); §4.5 ask the browser to keep the learner's files
    if (pick.source) void scoreRecords().putOriginal({ id, ...pick.source }).catch(() => undefined);
    void requestPersist();
    clearPendingScore();
    setSetup(null);
    setOpen(id);
  };
  const cur = pieces?.find((p) => p.id === open);
  // (keyed by the piece: the what-next panel opens another piece straight from this one, with its own fresh state)
  if (cur) return <PiecePractice key={cur.id} settings={settings} sp={cur} pieceName={(id) => { const x = pieces?.find((q) => q.id === id); return (x?.libId ? libraryItem(x.libId)?.title[lang] : undefined) ?? x?.piece.title ?? id; }} onSave={update} onBack={() => (openId && (open === openId || fresh) ? onBack() : setOpen(null))} onMinutes={onMinutes} reward={reward} onByHeart={onByHeart} onPieceRun={onPieceRun} onRates={onRates} onDrill={onDrill} linkReach={linkReach} variantIn={variantIn} onVariantTake={onVariantTake} onOpenLib={(libId) => void openShelfPiece(libId, null, lang).then((id) => (id ? loadPieces().then((ps) => (setPieces(ps), setOpen(id))) : undefined))} />;

  if (setup)
    return (
      <main className="panel-screen pieces" data-piece-setup="1">
        <header className="screen-head">
          <button className="icon-btn" onClick={() => (clearPendingScore(), fresh ? onBack() : setSetup(null))} aria-label={tx.back}>
            <Icon k="back" />
          </button>
          <h1>{tx.add}</h1>
          <ReportButton />
        </header>
        <section className="set-card">
          {/* the same upload the teacher has (ui/ScoreUpload.tsx); chunk size and direction are the learner's own */}
          <ScoreUpload lang={lang} value={setup.pick} onChange={(pick) => setSetup({ ...setup, pick })} instrument={instId} initial={picked}>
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
            <button className="btn primary" onClick={begin} data-piece-start="1">
              {tx.start}
            </button>
          </ScoreUpload>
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
        <ReportButton />
      </header>
      {/* owner 2026-12-13 / 2026-12-18: My pieces is the first block, under the header */}
      <MyPiecesList rows={myPieceCards((pieces ?? []).filter((sp) => pieceInstOf(sp) === instId), lang)} lang={lang} onOpen={setOpen} />
      {/* owner 2026-12-20: no level shelf here — this page sits under Repertoire, whose tabs show the level and its sub-areas */}
      {/* SPEC-MYSONG-IMPORT P2 (owner answer 4): the learner's own scores live in My song, with its one import button */}
      {onMySong && (
        <div className="pc-mine" data-pieces-mysong="1">
          <span className="field-hint">{tx.mine}</span>
          <button className="btn ghost small" onClick={onMySong} data-piece-add="1">
            {tx.mineGo}
          </button>
        </div>
      )}
      {pieces && !pieces.some((sp) => !isImport(sp) && pieceInstrument(sp.instrument).id === instId) && <p className="field-hint">{tx.none}</p>}
      <ul className="ch-list pc-list">
        {sortByStanding((pieces ?? []).filter((sp) => !isImport(sp) && pieceInstOf(sp) === instId), standingOf).map((sp) => {
          const pr = planProgress(sp.plan, sp.piece.bars.length);
          if (ask === sp.id)
            return (
              <li key={sp.id}>
                <div className="pc-ask" role="group" data-piece-ask={sp.id}>
                  <DeleteAskText lang={lang} name={sp.piece.title} />
                  <span className="pc-ask-btns">
                    <button className="btn ghost small" onClick={() => setAsk(null)} data-piece-keep="1">
                      {DELETE_ASK[lang].keep}
                    </button>
                    <button className="btn small danger" onClick={() => remove(sp)} data-piece-confirm-del="1">
                      {tx.del}
                    </button>
                  </span>
                </div>
              </li>
            );
          return (
            <li key={sp.id}>
              <div className="pc-row">
                <button className="ch-row" onClick={() => setOpen(sp.id)} data-piece-open={sp.id}>
                  <span className="pc-name">
                    <b dir="auto">
                      <TitleText text={sp.piece.title} />
                    </b>
                    <span className="dt-bar" aria-hidden="true">
                      <span style={{ width: `${Math.round(pr * 100)}%` }} />
                    </span>
                  </span>
                  {reviewDue(sp.plan, localDay(new Date())) ? (
                    <small className="pc-due" data-piece-due={sp.id}>
                      {tx.reviewDue}
                    </small>
                  ) : (
                    <small dir="auto" data-piece-mark={sp.id}>
                      {markOf(sp.plan) ? <PieceMark k={markOf(sp.plan)!} lang={lang} /> : pieceMark(pr, sp.plan.log.length > 0 || Object.keys(sp.flow?.chunks ?? {}).length > 0, lang)}
                    </small>
                  )}
                </button>
                <button className="icon-btn small pc-del" onClick={() => setAsk(sp.id)} aria-label={`${tx.del}: ${sp.piece.title}`} title={tx.del} data-piece-del={sp.id}>
                  <Icon k="trash" size={18} />
                </button>
              </div>
              {!sp.libId && <PieceCharTag sp={sp} lang={lang} onSet={(c) => update(tagPieceClass(sp, c, 'learner', new Date().toISOString()))} />}
            </li>
          );
        })}
      </ul>
      {/* owner 2026-12-13 (ornaments: two marks): the marks' legend, once a piece here carries one */}
      {(pieces ?? []).some((sp) => !isImport(sp) && pieceInstOf(sp) === instId && markOf(sp.plan)) && <MarksLegend lang={lang} className="pc-marks-legend" />}
      {/* The classical library (content/classicalLibrary.ts): its pieces open in the same coach, staged (piece/stages.ts). */}
      <h2 className="pc-lib-head">
        {inst.id === 'guitar' ? tx.guitarLibrary : tx.library}
        <BetaPill lang={lang} when={!!inst.beta} data-library-beta="1" />
      </h2>
      <p className="field-hint">{inst.id === 'guitar' ? tx.guitarHint : tx.libraryHint}</p>
      {!lib.length && <p className="field-hint" data-library-empty="1">{tx.libraryEmpty}</p>}
      <ul className="ch-list pc-list" data-pd-library="1">
        {(onLibrary ? libraryPreview(lib, libProg, 8, libStand) : sortByStanding([...lib].sort((a, b) => a.level - b.level || Number(b.essential) - Number(a.essential)), (x) => libStand.get(x.id)))
          .map((it) => {
            const pr = libProg.get(it.id);
            return (
              <li key={it.id}>
                <button className="ch-row" onClick={() => void openLibraryPiece(it, lang).then((id) => loadPieces().then((ps) => (setPieces(ps), setOpen(id))))} data-pd-piece={it.id}>
                  <span className="pc-name">
                    <b dir="auto">
                      <TitleText text={it.title[lang]} />
                    </b>
                    <small dir="auto">
                      {it.composer[lang]} · <bdi dir="ltr">{catalogueText(it, lang)}</bdi>
                    </small>
                  </span>
                  <small>{pr?.done ? <PieceMark k={pr.full ? 'full' : 'learned'} lang={lang} /> : pr?.stage ? STAGE_NAME[pr.stage][lang] : `${tx.grade} ${it.level}`}</small>
                </button>
              </li>
            );
          })}
      </ul>
      {onLibrary && lib.length > 0 && (
        <button className="link" onClick={onLibrary} data-open-library="1">
          {lang === 'he' ? 'כל הספרייה: לפי רמה, מלחין וטכניקה' : 'The whole library: by level, composer and technique'}
        </button>
      )}
    </main>
  );
}

/** The result stays on the score this long (at least) before the next take's count-in starts by itself. */
const NEXT_MS = 900;

/** §6 "≈ Level 4 (estimated) · Why?": an upload's model-only level and, on tap, what makes it hard. */
function EstLevel({ est, lang }: { est: { level: number; why: string[] }; lang: 'en' | 'he' }) {
  const [open, setOpen] = useState(false);
  const he = lang === 'he';
  return (
    <div className="pc-rep-est" data-piece-est={est.level}>
      <p dir="auto">
        ≈ {levelWord(est.level, lang)} {he ? '(הערכה)' : '(estimated)'}
        {est.why.length > 0 && (
          <>
            {' · '}
            <button type="button" className="link" aria-expanded={open} onClick={() => setOpen((x) => !x)} data-piece-est-why="1">
              {he ? 'למה?' : 'Why?'}
            </button>
          </>
        )}
      </p>
      {open && (
        <ul data-piece-est-list={est.why.length}>
          {est.why.map((w) => (
            <li key={w} dir="auto">
              {w}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A flexible piece's take, in one line (now with the one take path, piece/take.ts). */
export { flexWhy } from '../engine/piece/take';

const FLOW_KINDS = new Set<string>(['newFirst', 'probe', 'handDone', 'handsBoth', 'rubatoDone', 'prePass', 'preMiss', 'musicOn', 'musicDone', 'musicFirst', 'memoryStart', 'memoryRun', 'memoryEarned', 'memoryWarm', 'memoryRetry']);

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
/** The line of a `newFirst` (stages.ts withNextUp): the bars, and the untimed stage they need first. */
export function newFirstLine(e: { from: number; to: number; pre: PreStage }, p: Piece, lang: 'en' | 'he', inst: PieceInstrument = PIANO): string {
  const he = lang === 'he';
  const bars = barLabel(p, e.from, e.to, lang);
  if (e.pre === 'probe') return he ? ltrRuns(`${bars} חדשות: קודם קריאה ראשונה, בלי טמפו.`) : `${cap(bars)} are new: first a read-through, no tempo.`;
  if (e.pre === 'rubato') return he ? ltrRuns(`${bars}: קודם לאט, ${together(inst, lang)}, בלי טמפו — ואז עם קליק.`) : `${cap(bars)}: slowly first, ${together(inst, lang).toLowerCase()}, no tempo — then with the click.`;
  const hand = partAlone(inst, e.pre === 'hands-R' ? 'R' : 'L', lang);
  return he ? ltrRuns(`${bars}: קודם ${hand}, בלי טמפו.`) : `${cap(bars)}: first ${hand.toLowerCase()}, no tempo.`;
}
/** Flow events whose line announces the next step itself (the hand, the stage, the passage): beside the brief of that
 *  step the line is not said (owner 2026-12-17: the next step once, in one sentence with the take's feedback). */
export const NEXT_STEP_EVENTS: ReadonlySet<string> = new Set(['handDone', 'probe', 'rubatoDone', 'newFirst', 'freeStart', 'musicOn']);
export const announcesNext = (evs: readonly { k: string }[]): boolean => evs.some((e) => NEXT_STEP_EVENTS.has(e.k));
export function flowLine(evs: FlowEvent[], lang: 'en' | 'he', inst: PieceInstrument = PIANO, wrong = 0, p?: Piece): string | null {
  const he = lang === 'he';
  const other = inst.id !== 'piano';
  // owner 2026-12-18: a hand-separate pass played with both hands, both clean: that one line, whatever else the take moved
  const hb = evs.find((x): x is Extract<FlowEvent, { k: 'handsBoth' }> => x.k === 'handsBoth');
  if (hb && !evs.some((x) => x.k === 'newFirst')) return bothHandsLine({ asked: hb.asked, clean: true, misses: { R: 0, L: 0 } }, lang);
  const order: FlowEvent['k'][] = ['memoryEarned', 'memoryWarm', 'memoryRetry', 'memoryRun', 'memoryStart', 'musicFirst', 'musicDone', 'handsBoth', 'rubatoDone', 'handDone', 'probe', 'musicOn', 'prePass', 'preMiss'];
  // owner 2026-12-09: a clean free pass set the timed start — said with the fastest tempo played free, when the ladder opens (a tempo and its arrow read left to right inside the Hebrew line)
  const fs = evs.find((x): x is Extract<FlowEvent, { k: 'freeStart' }> => x.k === 'freeStart');
  // the bars are named: the line stays up while the next take may be another passage (screenshot review 2026-12-09)
  if (fs && evs.some((x) => x.k === 'rubatoDone') && p && fs.from !== undefined && fs.to !== undefined) {
    const bars = barLabel(p, fs.from, fs.to, lang);
    return he ? `${bars}: ניגנתם חופשי ב־⁦♩${fs.free}⁩; ממשיכים עם קליק מ־⁦♩${fs.tempo}⁩.` : `${cap(bars)}: you played them at ♩${fs.free} free; timed from ♩${fs.tempo}.`;
  }
  if (fs && evs.some((x) => x.k === 'rubatoDone'))
    return he ? `ניגנתם את זה חופשי ב־⁦♩${fs.free}⁩; ממשיכים עם קליק מ־⁦♩${fs.tempo}⁩.` : `You played it at ♩${fs.free} free; timed from ♩${fs.tempo}.`;
  // owner 2026-12-13 (Melody in F): the next take is new material's untimed stage on other bars — the line names those
  // bars and says why (never "now with tempo" over bars never read)
  const nf = evs.find((x): x is Extract<FlowEvent, { k: 'newFirst' }> => x.k === 'newFirst');
  if (nf && p) return newFirstLine(nf, p, lang, inst);
  for (const k of order) {
    const e = evs.find((x) => x.k === k);
    if (!e) continue;
    switch (e.k) {
      case 'memoryEarned': return he ? 'סימון הזיכרון הושג: שלוש התחלות אקראיות וניגון מלא, בקר.' : 'Memory mark earned: three random starts and a full run, cold.';
      case 'memoryWarm': return he ? 'נקי מהזיכרון. הסימון דורש התחלה קרה: 8 שעות אחרי התרגול האחרון.' : 'Clean from memory. The mark needs a cold start: 8 hours after your last practice.';
      case 'memoryRetry': return he ? 'היצירה צריכה את התווים עוד קצת. נסו את הזיכרון בסשן אחר.' : 'This one needs the score a little longer. Try from memory in another session.';
      case 'memoryRun': return e.clean ? null : he ? 'הניגון המלא נשבר.' : 'The full run broke down.';
      case 'memoryStart': return e.clean ? (wrong > 0 ? (he ? `מהזיכרון: עבר (${e.n} מתוך 3).` : `From memory: passed (${e.n} of 3).`) : he ? `מהזיכרון: נקי (${e.n} מתוך 3).` : `From memory: clean (${e.n} of 3).`) : he ? 'עוד לא מהזיכרון — נקודת ההתחלה הבאה.' : 'Not from memory yet — the next starting point.';
      case 'musicFirst': if (other) return null;
        return he ? 'ניגון נקי בטמפו — הוא ייחשב כשגם הדינמיקה והמגע יעברו.' : 'A clean run at tempo — it counts once the dynamics and touch pass too.';
      case 'musicDone': if (other) return he ? 'שלב המוזיקה הושלם.' : 'The music stage is done.';
        return he ? 'המוזיקה שם: הדינמיקה והמגע עברו פעמיים.' : 'The music is there: dynamics and touch passed twice.';
      case 'handsBoth': return bothHandsLine({ asked: e.asked, clean: true, misses: { R: 0, L: 0 } }, lang);
      case 'rubatoDone': return he ? 'נקי בלי טמפו — סולם הטמפו נפתח.' : 'Clean without tempo — the tempo ladder opens.';
      case 'handDone':
        if (other) return e.hand === 'R' ? (he ? `${inst.parts.R.he} נקייה. עכשיו ${inst.parts.L.he}.` : `${cap(inst.parts.R.en)} clean. Now the ${inst.parts.L.en}.`) : he ? `${inst.parts.L.he} נקי. עכשיו ${together(inst, lang)}, לאט, בלי טמפו.` : `${cap(inst.parts.L.en)} clean. Now ${together(inst, lang).toLowerCase()}, slowly, no tempo.`;
        return e.hand === 'R' ? (he ? 'יד ימין נקייה. עכשיו יד שמאל.' : 'Right hand clean. Now the left hand.') : he ? 'יד שמאל נקייה. עכשיו שתי הידיים, לאט, בלי טמפו.' : 'Left hand clean. Now hands together, slowly, no tempo.';
      case 'probe':
        if (other) return e.hands ? (he ? `קריאה ראשונה: ${Math.round(e.acc * 100)}%. קודם ${inst.parts.R.he} ו${inst.parts.L.he}, כל אחד לחוד.` : `First read-through: ${Math.round(e.acc * 100)}%. The ${inst.parts.R.en} and the ${inst.parts.L.en} on their own first.`) : he ? `קריאה ראשונה: ${Math.round(e.acc * 100)}%. עכשיו לאט, בלי טמפו.` : `First read-through: ${Math.round(e.acc * 100)}%. Now slowly, no tempo.`;
        return e.hands ? (he ? `קריאה ראשונה: ${Math.round(e.acc * 100)}%. קודם כל יד לחוד.` : `First read-through: ${Math.round(e.acc * 100)}%. Each hand on its own first.`) : he ? `קריאה ראשונה: ${Math.round(e.acc * 100)}%. עכשיו לאט, ידיים יחד, בלי טמפו.` : `First read-through: ${Math.round(e.acc * 100)}%. Now slowly, hands together, no tempo.`;
      case 'musicOn': if (other) return he ? `שלב המוזיקה: ${inst.musicWords.he}.` : `The music stage: ${inst.musicWords.en}.`;
        return he ? 'מכאן גם המוזיקה נמדדת: דינמיקה, ארטיקולציה, פדל.' : 'From here the music counts too: dynamics, articulation, pedal.';
      // review 2 N1: a pass that counts with a wrong key in it is not called clean ("1 wrong note. Clean" contradicted itself)
      case 'prePass': return wrong > 0 ? (he ? `עבר (${e.n} מתוך ${e.of}).` : `Passed (${e.n} of ${e.of}).`) : he ? `נקי (${e.n} מתוך ${e.of}).` : `Clean (${e.n} of ${e.of}).`;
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

/**
 * The piece's stage as one short label: its name and "n/10" (owner 2026-12-09: ten dots over a progress strip read as
 * two meters, a barcode on top; the take screen keeps ONE strip, the share of the piece, under this line). `named`
 * false: the take's own label already says the stage ("Hands together, slowly, no tempo"), so the line says
 * "Stage 4/10" instead of repeating it.
 */
function StageStrip({ now, lang, inst, named = true }: { now: StageId; lang: 'en' | 'he'; inst: PieceInstrument; named?: boolean }) {
  const ni = STAGES.indexOf(now);
  return (
    <div className="cl-stages" data-stage={now} title={stageName(now, lang, inst)}>
      <b>{named ? stageName(now, lang, inst) : lang === 'he' ? 'שלב' : 'Stage'}</b>{' '}
      <small dir="ltr">
        {ni + 1}/{STAGES.length}
      </small>
    </div>
  );
}

function PiecePractice({ settings, sp, onSave, onBack, onMinutes, onByHeart, onPieceRun, onRates, onDrill, linkReach, onOpenLib, pieceName, variantIn, onVariantTake }: { variantIn?: VariantIn; onVariantTake?: (st: ItemState, m: TakeMetrics) => void; settings: Settings; /** A stored piece's title by its id (the off-plan note names today's piece). */ pieceName?: (id: string) => string; linkReach?: DrillReach; /** Owner 2026-12-13: open a library piece (the what-next panel's picks), this session closed first. */ onOpenLib?: (libId: string) => void; onDrill?: (levelId: string, key: number, minor: boolean) => void; onRates?: (f: (book: RateBook | undefined) => RateBook | undefined) => void; sp: StoredPiece; onSave: (sp: StoredPiece) => void; onBack: () => void; /** `at`: when the minutes were practised (the session's last take) — they, their XP and the streak day land on that day. */ onMinutes: (minutes: number, cleanReps: number, at?: Date, /** The session's first take (ISO): its activity record's and row's id. */ sessionStart?: string) => void; reward?: (minutes: number, cleanReps: number) => { xp: number; streak: number }; onByHeart?: (pieceId: string, bars: number, bpm: number) => void; onPieceRun?: (pieceId: string, days: number, at: string, title: { en: string; he: string }) => void }) {
  const lang = settings.uiLang;
  const he = lang === 'he';
  const tx = TX[lang];
  /** The piece as written out (the plan's bars); `p` below is the piece the current take plays (P7: a full run may leave
   *  the repeats out). */
  const pFull = sp.piece;
  const lib = sp.libId ? libraryItem(sp.libId) : undefined;
  const frameTitle = lib ? { en: lib.title.en, he: lib.title.he } : { en: pFull.title, he: pFull.title };
  // owner 2026-12-12: the piece's last stage (ui/pieceStage.ts, from the coach's pieceStageSummary) —
  // its line on entry, and the whole-piece tempo tile at the exit (start → now / target)
  const stageNow = pieceStageOf(sp);
  // the instrument adapter (piece/instrument.ts): input + grading, notation, its parts' names — the coach is shared
  const inst = pieceInstrument(sp.instrument ?? lib?.instrument);
  // SPEC-PIECE-TOUCH §4: the piece's level (the library's L*, else the model estimate) and its voicing tag — which touch
  // lines it grades, for "learned" and for "fully learned"
  const voicing = !!lib?.technique.includes('voicing');
  const lvl = useMemo(() => repCtxOf(sp).level, [sp.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // 2026-12-08: the Balanced Piece Spiral schedules the plan (adopted as it is), at the learner's pace for pieces on this
  // instrument (learnerRate: a rate shown on earlier pieces speeds this one; never a standard)
  const rateArea = `piece:${inst.id}`;
  /** Owner 2026-12-13: a plan stored with a clean whole run at the target, learned now by the one-performance rule — its
   *  celebration (set by the plan's initializer, read by `doneNow`'s). */
  const promoted = useRef<{ tempo: number; target: number; mark?: 'learned' | 'full'; both?: boolean } | null>(null);
  const [plan, setPlan] = useState<PlanState>(() => {
    const now = new Date();
    const day = localDay(now);
    const { pace } = paceOf(settings.learnerRates, rateArea, day);
    // `now`: a second session the same day (≥ 2 h after the last take) is a new session (owner 2026-12-09)
    // a library piece's plan is already on the library's current target (storage/pieceStore.ts loadPieces, owner 2026-12-22)
    // SPEC-PIECE-TOUCH §4, §8: the touch layer of the piece's level (and its one-time migration) before the log's promotions
    const touched = withTouchLayer(adoptBalanced(sp.plan, sp.piece, `piece:${pieceSyncKey(sp)}`), sp.piece, { level: lvl, voicing, flow: flowFor(pFull, sp.plan, sp.flow, lib?.timing ?? 'strict') });
    const pr = promoteLearned(touched);
    const d = pr.events.find((e): e is Extract<CoachEvent, { k: 'pieceDone' }> => e.k === 'pieceDone');
    const f = pr.events.find((e): e is Extract<CoachEvent, { k: 'pieceFull' }> => e.k === 'pieceFull');
    if (f) promoted.current = { tempo: f.tempo, target: f.target, mark: 'full', ...(f.both || d ? { both: true } : {}) };
    else if (d) promoted.current = { tempo: d.tempo ?? pr.state.target, target: d.target ?? pr.state.target };
    return seedRepeatTempo(withPace(startDay(pr.state, day, { pace, now }), pace), sp.piece);
  });
  /** Owner 2026-12-13: the piece was learned in this visit (the run's tempo and the target): the one-time celebration and
   *  the what-next panel, until the learner leaves or opens the summary. */
  const [doneNow, setDoneNow] = useState<{ tempo: number; target: number; mark?: 'learned' | 'full'; both?: boolean } | null>(() => promoted.current);
  // a promoted plan is stored learned at once (the rule changed, the evidence did not)
  useEffect(() => {
    if (promoted.current) onSave({ ...sp, plan });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // the pace moved today (the asymmetric step) is kept in the synced book once
  useEffect(() => {
    onRates?.((b) => paceOf(b, rateArea, localDay(new Date())).book);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [flow, setFlow] = useState<FlowState>(() => flowFor(pFull, sp.plan, sp.flow, lib?.timing ?? 'strict'));
  const [line, setLine] = useState<string | null>(null);
  // owner 2026-12-21 (rule B): the card the take that just credited the piece earned (what it counts at, why, what earns its full level)
  const [credit, setCredit] = useState<CreditCard | null>(null);
  /** Owner 2026-12-22: the credit card of the run that learned the piece: the learned screen shows it (PieceDone), never the take screen. */
  const [doneCredit, setDoneCredit] = useState<CreditCard | null>(null);
  const creditNext = useRef<CreditCard | null>(null);
  /** The line on the result strip while no take is judged (a brief, a plan change), and what its reading time is counted from. */
  const [toast, setToastText] = useState<string | null>(null);
  /** The last take on the result strip (owner-approved 2026-12-23): its words, what else the coach said, what is asked next. */
  const [result, setResult] = useState<{ w: ResultWords; note: string | null; ask: NextAsk | null; /** The bars of the next take (the offer of one hand names these). */ next: { from: number; to: number } | null } | null>(null);
  const clock = useRef<StartClock | null>(null);
  /** The line's reading time (owner 2026-12-23): from its painting until it can be read, no other line and no count-in takes its place. */
  const [read, setRead] = useState<LineOnScreen | null>(null);
  const setToast = (text: string | null): LineOnScreen => {
    const r = lineOnScreen(text);
    setToastText(text);
    setRead(r);
    return r;
  };
  /** What the last take did against the score (one line; null on a clean take). */
  const [issue, setIssue] = useState<string | null>(null);
  const [last, setLast] = useState<TakeMetrics | null>(null);
  const [lastTask, setLastTask] = useState<Task | null>(null);
  /** SPEC-PIECE-TOUCH §6: the last take's one touch line (both languages; null: nothing to say), and what this visit said. */
  const [touchLn, setTouchLn] = useState<TouchLine | null>(null);
  const touchSaid = useRef<TouchSaid | null>(null);
  /** A new take / task (keys the take, scrolls the score back to the start of the passage). */
  const [gen, setGen] = useState(0);
  /** The next take starts by itself (hands-free): the same kind of task as the one just played. */
  const [auto, setAuto] = useState(false);
  /** Toni is speaking / the result is on screen before the next take ("Next" skips it). */
  const [waiting, setWaiting] = useState(false);
  /** Toni is speaking (owner 2026-12-03: a note on the keys must not start a count-in under his voice). */
  const [talking, setTalking] = useState(false);
  /** Owner 2026-12-03: while Toni briefs the next passage the score is already there (its range, scrolled to its start). */
  const [preview, setPreview] = useState<{ from: number; to: number } | null>(null);
  /** Owner 2026-12-23 ("Clean, up to ♩34" over a task line that still said 33): the next take, from the moment its line is
   *  shown until it starts. The task line and the tempo control show this take, so one number is said and shown. */
  const [up, setUp] = useState<{ ft: FlowTask; pl: PlanState } | null>(null);
  /** Counts the takes' ends: the score scrolls to the start of the next passage (preview, or the same one again) at each, while Toni speaks. */
  const [peek, setPeek] = useState(0);
  /** The take frame's Listen button: pauses the take, then the paused screen's Listen plays the task's bars. */
  const [listenGo, setListenGo] = useState(0);
  // owner 2026-12-13 (on-demand Listen): another range on the staff while it plays, the take held, the one-time line
  const [listenRange, setListenRange] = useState<{ from: number; to: number } | null>(null);
  const [listening, setListening] = useState(false);
  const [listenLine, setListenLine] = useState<string | null>(null);
  /** The listen's playhead (the piece's absolute beat, from the audio clock every frame); null when none plays. */
  const listenBeat = useRef<number | null>(null);
  const pending = useRef<{ pl: PlanState; fl: FlowState; auto: boolean; brief?: string | null; ahead?: { from: number; to: number } | null } | null>(null);
  /** The wait pass's marks as they are now (the pass's end reads them in the same event, before React renders). */
  const waitMarks = useRef<Map<number, NoteMark>>(new Map());
  const speech = useRef<AbortController | null>(null);
  const timer = useRef<number | null>(null);
  // SPEC-SESSION-SUMMARY §6: the session (and the piece's days, pace history, run record) live in the stored piece and
  // are saved with every take. A session whose last take is under 30 minutes old carries on; an older one is summed up
  // once on opening ("Your last session"), its minutes booked then.
  const [stale] = useState<PieceSession | null>(() => (sp.session?.takes.length && !resumable(sp.session, new Date()) ? sp.session : null));
  const extra = useRef<Pick<StoredPiece, 'session' | 'sessions' | 'days' | 'bestRun' | 'nudgedOn' | 'closed'>>({ session: sp.session && !stale ? sp.session : undefined, sessions: sp.sessions, days: sp.days, bestRun: sp.bestRun, nudgedOn: sp.nudgedOn, closed: sp.closed });
  /** The coach's state when this screen opened: a new session's "before" (and its goals: SPEC-SESSION-FRAME §4.4). */
  const opened = useRef(plan);
  const openedFlow = useRef(flow);
  /** Paused time since the last take (left out of the active minutes). */
  const pausedMs = useRef(0);
  const pausedAt = useRef<number | null>(null);
  /** The last session is summed up (and its minutes booked) once, whatever re-runs the opening effect. */
  const staleShown = useRef(false);
  /** A take was recorded on this screen and its session is not closed yet (closed on the way out, whatever the way). */
  const tookHere = useRef(false);
  const closeRef = useRef<() => void>(() => {});
  // score cursor: beat steps from the take, glided between beats at the take's tempo
  const [cursor, setCursor] = useState<number | null>(null);
  const [marks, setMarks] = useState<Map<number, NoteMark> | undefined>(undefined);
  /** 2026-12-10: the bar a missed timed take broke on, with the take's tempo — "Listen to bar N" (in memory only). */
  const [missBar, setMissBar] = useState<{ bar: number; bpm: number } | null>(null);
  /** Owner 2026-12-03: the notes light up as they are played (green right, orange early, purple late, pink wrong). */
  const [live, setLive] = useState<Map<number, NoteMark> | undefined>(undefined);
  /** Owner 2026-12-03 (as in Piano Marvel): the note played where a written one was wrong — after the take / live. */
  const [played, setPlayed] = useState<Map<number, number[]> | undefined>(undefined);
  const [playedLive, setPlayedLive] = useState<Map<number, number[]> | undefined>(undefined);
  /** The live marks last handed to the score (takeSig): a tick that changes nothing is not rendered. */
  const liveSig = useRef('');
  /** A take is running (count-in on until it ends): the last take's marks step aside for the live ones. */
  const [running, setRunning] = useState(false);
  const runningRef = useRef(false);
  runningRef.current = running;
  useEffect(() => {
    setRunning(false);
    setLive(undefined);
    setPlayedLive(undefined);
  }, [gen]);
  const beatAt = useRef<{ beat: number; t: number } | null>(null);
  const tintRef = useRef<(beat: number | null) => void>(() => {});
  const ft0 = flowTask(plan, flow, pFull);
  // SPEC-PRACTICE-LOOP §3.7: the learner's own tempo (the one control, the one resolver) on the scheduler's timed takes;
  // never on an untimed pass or a memory take
  const timedOf = (f: FlowTask, pl: PlanState): Task | null => (f.task && !f.pre && !f.memory && isBalanced(pl) ? f.task : null);
  const ownNow = timedOf(ft0, plan);
  // (between two takes the control is the announced take's: a tap then is a choice for it)
  const shown = up ?? { ft: ft0, pl: plan };
  const ownBase = up ? timedOf(up.ft, up.pl) : ownNow;
  // owner 2026-12-13 (the Minuet: ♩126 by hand on a run, then the coach's ♩140 on bars 8–9 ran at ♩168): the choice is
  // anchored to the coach's ask it was made on (its bars and ♩) — it holds for that take and its repeats at the same step,
  // and drops when the coach names a new step, so every take the coach announces starts at exactly the announced tempo
  const [ownSteps, setOwnSteps] = useOwnSteps(`piece:${sp.id}`, ownAnchor(ownBase), running);
  // owner 2026-12-11: a tap while a take runs applies to the NEXT take — the running take keeps the marks it started with
  const stepsAtTake = useRef(ownSteps);
  if (!running && !up) stepsAtTake.current = ownSteps;
  const own = ownNow ? pieceOwnTask(plan, ownNow, stepsAtTake.current) : null;
  // the control's view: the learner's current choice (shown at once, "next ♩88" while a take runs); a held stage (the
  // an untimed pass, a memory take) still shows the control with its reason — never hidden or locked
  const ownCtl = ownBase ? pieceOwnTask(shown.pl, ownBase, ownSteps).plan : shown.ft.task && isBalanced(shown.pl) ? ownResolve({ coach: shown.ft.task.tempo, steps: ownSteps, target: plan.target, plain: false, hold: shown.ft.pre ? 'untimed' : 'review' }) : null;
  const ownCoach = ownBase?.tempo ?? shown.ft.task?.tempo ?? 0;
  const ftO: FlowTask = own && own.task !== ownNow ? { ...ft0, task: own.task } : ft0;
  // SPEC-REPERTOIRE-READING §2.8 (P7): a full run with or without the repeats both count — the learner's choice, on a run
  // of the whole piece only (not a probe, a hands-separate pass or a memory step); the click, the cursor and the judge
  // follow the piece without them, and the take is recorded as the full run it is (take.ts noRep)
  const nr = useMemo(() => withoutRepeats(pFull), [pFull]);
  const [noRep, setNoRep] = useState(false);
  const fullRun = !!ft0.task && !ft0.pre && !ft0.memory && ft0.task.from === 0 && ft0.task.to >= pFull.bars.length - 1;
  const nrOn = noRep && fullRun && !!nr;
  const p = nrOn ? nr!.piece : pFull;
  const ft: FlowTask = nrOn ? { ...ftO, task: { ...ftO.task!, from: 0, to: nr!.piece.bars.length - 1 } } : ftO;
  const task = ft.task;
  // owner 2026-12-18: the stage line names the passage the score shows (the preview while Toni speaks, else the live task)
  const liveBars = preview ?? (task ? { from: task.from, to: task.to } : null);
  const stageLine = stageLineOf(stageNow, liveBars, p, lang, !!liveBars && liveBars.from === 0 && liveBars.to >= p.bars.length - 1 && (!!preview || (!ft.pre && !ft.memory)));
  // SPEC-SESSION-FRAME D1: ENTRY before the practice screen at a new session only (≥ 2 h since the last take) — after
  // the last session's summary when there is one (its Carry on opens it), never over the meet page or a piece
  // learned on opening; within a session Back → open goes straight to practice
  const [entry, setEntry] = useState<boolean>(() => !stale && flow.met && !promoted.current && !!ft0.task && pieceNewSession(plan, sp.session?.takes[sp.session.takes.length - 1]?.at, new Date()));
  const entryFrame = useMemo(() => (entry ? pieceFrame({ mode: 'entry', plan, piece: pFull, title: frameTitle, now: new Date(), stats: extra.current.sessions, flow }) : null), [entry, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  // §2.7 / §6 the piece's repertoire line, and §6.1 (3) the soft line when it fills nothing new
  const repLines = useMemo(() => repPageLines({ ...sp, plan }, lang), [sp, plan, lang]);
  // §6 / §2.10 an upload's estimated level with its reasons, and the teacher's marks (the meet page)
  const levelNote = useMemo(() => pieceLevelNote({ ...sp, plan }, lang), [sp.id, plan.rep?.teacher, plan.target, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const soft = useMemo(() => {
    const course = courseOfInstrument(sp.instrument ?? lib?.instrument);
    if (!course || !sp.libId) return null;
    const all = progressStores().pieces ?? [];
    const pieces = [...all.filter((x) => pieceKeyOf(x) !== pieceKeyOf(sp)), { ...sp, plan }];
    return softLine(ladderOf(course, pieces), pieceKeyOf(sp), sp.libId, lang);
  }, [sp.id, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  // owner 2026-12-13: the what-next panel's 2–3 library pieces (engine/piece/whatNext.ts over the Repertoire ladder's shelf
  // — the existing selection — and the style focus); never a learned piece, this piece or its excerpt / full twin
  const nextPicks = useMemo((): PieceDoneNext[] => {
    if (!doneNow && !plan.done) return [];
    const course = courseOfInstrument(sp.instrument ?? lib?.instrument);
    const libInst = lib?.instrument ?? pieceInstOfInstrument(inst.id);
    if (!libInst) return [];
    const all = progressStores().pieces ?? [];
    const pieces = [...all.filter((x) => pieceKeyOf(x) !== pieceKeyOf(sp)), { ...sp, plan }];
    const ladder = course ? ladderOf(course, pieces) : null;
    const learned = new Set<string>();
    for (const x of pieces) if (x.libId && x.plan.done) learned.add(x.libId);
    for (const x of ladder?.pieces ?? []) if (x.libId && x.state.state !== 'learning') learned.add(x.libId);
    if (sp.libId) for (const t of [excerptOf(sp.libId), fullPieceOf(sp.libId)]) if (t) learned.add(t);
    const shelf = (ladder?.shelf?.picks ?? []).flatMap((x) => {
      const id = libraryIdOf(x.exId.replace(/^rep:/, ''));
      return id ? [{ id, fills: x.fills }] : [];
    });
    const own = lib ? null : repStateOf(plan, repCtxOf({ ...sp, plan })).tierHW;
    const picks = whatNextPieces({ just: lib ?? null, level: Math.max(ladder?.level ?? -1, own ?? -1) >= 0 ? Math.max(ladder?.level ?? -1, own ?? -1) : null, library: libraryFor(libInst), learned, shelf, weight: course ? (st) => styleWeight(settings, course, st) : undefined });
    return picks.flatMap((n) => {
      const it = libraryItem(n.id);
      return it ? [{ id: n.id, title: it.title, composer: it.composer, composerKey: it.composerKey, level: n.level, why: n.why }] : [];
    });
  }, [doneNow, plan.done]); // eslint-disable-line react-hooks/exhaustive-deps
  // SPEC-LEVELS-BY-COMBINATION §6.4–§6.7: a learned piece's variants (the keys course): the offer, the history, the take.
  // The take writes only its own pv: record (the host saves it); the plan, the bar progress and the maintenance stay as they are.
  const [pvLocal, setPvLocal] = useState<Record<string, ItemState>>({});
  const [variant, setVariant] = useState<VariantOffer | null>(null);
  const [pvLast, setPvLast] = useState<TakeMetrics | null>(null);
  const vp = useMemo((): VariantPiece | null => (variantIn && inst.variants && plan.done ? { key: sp.libId ?? sp.id, piece: pFull, ...(lib?.style ? { style: lib.style } : {}), timing: lib?.timing ?? 'strict', ...(lib?.technique ? { technique: lib.technique } : {}), learned: plan.done, target: plan.target, learnedBpm: plan.target } : null), [!!variantIn, inst.variants, plan.done, plan.target, sp.libId, sp.id, pFull]); // eslint-disable-line react-hooks/exhaustive-deps
  const pvItems = useMemo(() => ({ ...(variantIn?.items ?? {}), ...pvLocal }), [variantIn?.items, pvLocal]);
  const pvLearner = useMemo(() => (variantIn ? { W: variantIn.W, items: pvItems, mic: variantIn.mic, midi: variantIn.midi, now: Date.now() } : null), [variantIn, pvItems]);
  const pvOffers = useMemo(() => (vp && pvLearner ? pieceVariantOffer(vp, pvLearner) : []), [vp, pvLearner]);
  const pvPlayed = useMemo(() => (vp ? playedVariants(pvItems, vp.key, plan.target) : []), [vp, pvItems, plan.target]);
  const pvDrill = useMemo(() => (variant && vp ? variantDrill(vp, variant) : null), [variant, vp]);
  /** The learned run's date (the status line): the first whole clean run at the target. */
  const learnedAt = useMemo(() => (plan.done ? plan.log.find((x) => x.from === 0 && (x.to ?? -1) >= pFull.bars.length - 1 && runOk(x) && x.tempo >= plan.target)?.at : undefined), [plan.done, plan.log, plan.target, pFull.bars.length]);
  const variantTake = (m: TakeMetrics) => {
    if (!variant || !pvDrill || !vp || !pvLearner) return;
    const st0 = pvItems[variant.recordId] ?? newItem(pvDrill);
    const st = applyDrillTake(pvItems, st0, m, variant.bpm, new Date().toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: variant.ceil }).state;
    setPvLocal((x) => ({ ...x, [st.itemId]: st }));
    setPvLast(m);
    onVariantTake?.(st, m);
    // the next take's tempo from the variant's own record (VL §5.2: the same climb as any combination)
    const next = pieceVariantOffer(vp, { ...pvLearner, items: { ...pvItems, [st.itemId]: st } }, 20).find((o) => o.recordId === variant.recordId);
    if (next && next.bpm !== variant.bpm) setVariant(next);
  };
  const hasMidi = useHasMidi();
  const src = inst.srcOf(hasMidi, guitarInputPref());
  /** The untimed stages wait for each note (a MIDI keyboard); otherwise a slow take with the click. */
  const wait = inst.waitMode(src);
  // §2.8 / §2.10: an upload follows the teacher's style when they set one; a library piece keeps its own flag
  const flexible = timingOf(flow.timing, !!sp.libId, plan.rep?.teacher) === 'flexible';
  // stages 1–3 are untimed: wait mode on MIDI; on the microphone a slow take with the click (measured, timing not judged)
  const untimed = !!ft.pre;
  // Hands apart (hostile review 6): the coach's untimed hand stage, or — in a timed take — the hand the player chose, or took from the
  // coach's offer after two failed takes of one part (engine/piece/handsApart.ts). A chosen hand is practice: it never enters the plan.
  const [hs, setHs] = useState<HandsState>(HANDS_NONE);
  const preHand = ft.pre === 'hands-R' ? 'R' : ft.pre === 'hands-L' ? 'L' : undefined;
  const chosenHand: PartHand | undefined = !ft.pre && !ft.memory && hs.pick && inst.hands && task && twoHands(p, task.from, task.to) ? hs.pick : undefined;
  const hand = preHand ?? chosenHand;
  // (never under the passage's musical floor: owner 2026-12-09)
  const slow = pieceSlowStartBpm(plan.target, floorOf(plan, task ?? undefined));
  const bpm = task ? (untimed ? slow : task.tempo) : plan.target;
  // Owner 2026-12-03 (the cursor froze, no scroll): this interval was re-created on every render, so when the screen
  // re-rendered more often than every 50 ms it never fired and the cursor stood still. One interval per tempo now.
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;
  const hasTask = !!task;
  // SPEC-PRACTICE-CAPTURE §1: the piece, stage and hand ride on every data-capture take of this screen (wait mode and
  // the timed DrillTake); nothing happens here unless the capture's switch is on
  useEffect(() => {
    setCaptureContext(task ? { pieceId: sp.id, ...(sp.libId ? { libId: sp.libId } : {}), stage: ft.stage, ...(ft.pre ? { pre: ft.pre } : {}), ...(hand ? { hand } : {}), from: task.from, to: task.to, bpm } : null);
    return () => setCaptureContext(null);
  }, [sp.id, sp.libId, ft.stage, ft.pre, hand, task?.from, task?.to, bpm]); // eslint-disable-line react-hooks/exhaustive-deps
  // the score reads the take's beat every frame (a glide, not 20 steps a second); the state above only moves the bar tint
  const fromStart = useRef(0);
  fromStart.current = task ? (p.bars[task.from]?.start ?? 0) : 0;
  const cursorSource = useMemo(
    () => () => {
      if (listenBeat.current !== null) return listenBeat.current;
      const b = carriedBeat(beatAt.current, performance.now(), bpmRef.current);
      return b === null ? null : b + fromStart.current;
    },
    [],
  );
  // Owner 2026-12-04 ("in the no-tempo stage the cursor is not in sync with what I play, it lags behind"): wait mode
  // moved the cursor through React state (a render of this whole screen, then the score redrawn for the new mark, then
  // a 120 ms CSS slide). Now the note that completes a chord writes the next onset here, and the score's frame loop
  // puts the cursor on it at the next frame — no clock, no render in between.
  const waitBeat = useRef<number | null>(null);
  const waitSource = useMemo(() => () => waitBeat.current, []);
  /** The bar the bar tint was last set for: the state changes once a bar, not 20 times a second. */
  const tintBar = useRef(-1);
  const tint = (beat: number | null) => {
    const bar = beat === null ? -1 : barAt(p.bars, beat + fromStart.current);
    if (bar === tintBar.current && beat !== null) return;
    tintBar.current = bar;
    setCursor(beat);
  };
  tintRef.current = tint;
  const passageSource = useMemo(
    () => () => {
      const b = cursorSource();
      return b === null ? null : b - fromStart.current;
    },
    [cursorSource],
  );
  const memFrom = ft.memory && task ? task.from : -1;
  const memTo = ft.memory && task ? task.to : -1;
  const passageBars = useMemo(
    () => (memFrom < 0 ? [] : p.bars.slice(memFrom, memTo + 1).map((b, i) => ({ label: b.number ?? String(memFrom + i + 1), beats: b.beats }))),
    [p, memFrom, memTo],
  );
  useEffect(() => {
    if (!hasTask) return;
    const id = setInterval(() => {
      const b = beatAt.current;
      if (!b) return;
      tintRef.current(b.beat);
    }, 50);
    return () => clearInterval(id);
  }, [hasTask]);
  useEffect(() => {
    // Toni opens with the brief of the task waiting (the meet page has none); a last session shown first speaks instead
    if (stale && !staleShown.current) {
      staleShown.current = true;
      showStale(stale);
    }
    // (ENTRY is the brief gate: Toni says the brief on Start, A10)
    else if (ft.stage !== 'meet' && !entry) sayBrief(ft);
    return () => {
      between.current?.stop();
      speech.current?.abort();
      if (timer.current) window.clearTimeout(timer.current);
      // left without Back (the menu, another route): the session is closed and its minutes booked now
      if (heldTake.current || (tookHere.current && extra.current.session?.takes.length)) closeRef.current();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // owner 2026-12-05: every take counts in — one bar, two below ♩ = 60 (a slow bar is long to find the tempo in)
  const drill = useMemo(() => (task ? inst.drill(chunkDrill(p, sp.id, task.from, task.to, bpm, hand ? { hand } : {})) : null), [p, sp.id, task?.from, task?.to, bpm, hand]); // eslint-disable-line react-hooks/exhaustive-deps
  const whole = useMemo(() => inst.drill(chunkDrill(p, sp.id, 0, p.bars.length - 1, plan.target)), [p, sp.id, plan.target]); // eslint-disable-line react-hooks/exhaustive-deps
  // the score as drawn on this instrument (guitar: one treble staff an octave above the sound; marks keep their indexes)
  const view = useMemo(() => inst.view(p), [p]); // eslint-disable-line react-hooks/exhaustive-deps
  // owner 2026-12-19: a hand-separate passage shows the other hand greyed (the one rule for every one-hand step; the piano's hands only — a guitar's parts are no hands)
  const alongHand: 'R' | 'L' | null = inst.hands && drill ? alongHandOf(drill) : null;
  // ... and its notes carry the marks too once the keyboard heard that hand (WaitMode's second judge)
  const alongGraded = !!alongHand && !!marks && [...marks.keys()].some((i) => p.notes[i]?.hand === alongHand);
  const mastery = useMemo(() => barMastery(plan, p.bars.length), [plan, p.bars.length]);
  /** The share of the piece's written bars that is playable (a played-out repeat counts once; owner 2026-12-09). */
  const playable = useMemo(() => playableOf(mastery, writtenMap(plan, p.bars.length)), [mastery, plan, p.bars.length]);
  /** 2026-12-09: what opens the next part or raises the run tempo (one line under the reason line). */
  // ...from the plan the take just saved: while the result waits on screen the shown plan is still the one before the
  // take (owner In May 2026-12-09: "New bars when 1–4 hit ♩60 (now 45)" right after a free pass had opened them)
  const [saved, setSaved] = useState<PlanState | null>(null);
  useEffect(() => setSaved(null), [plan]);
  const gate = useMemo(() => gateLine(balancedGate(saved ?? plan), p, lang, task?.bps?.why), [saved, plan, p, lang, task?.bps?.why]);
  /** "After one run" is on offer before a balanced visit's first take. */
  const canDefer = useMemo(() => isBalanced(plan) && !!task?.bps && !task.bps.zoom && balancedDefer(plan).ok, [plan, task]);
  const cal = { ...DEFAULT_CAL, ...(settings.drillCal ?? {}), latencyMs: inputLatency(settings, src) };
  /** Every save carries the session, the days and the run record (never lost on a reload). */
  // (and the minutes per day, from the credited days: right after every take — 2026-12-08)
  // (2026-12-08: the plan's learner-rate events go to this device's rate record on the way)
  const save = (pl0: PlanState, fl: FlowState) => {
    const { state: pl, events } = drainRateEvents(pl0);
    if (events.length) onRates?.((b) => bookWithEvents(b, rateArea, events));
    onSave({ ...sp, plan: pl, flow: fl, ...extra.current, minutes: dayMinutes(sp.minutes, extra.current.days) });
  };
  /** The rest prompt (a question that holds everything) and the end-of-session summary. */
  const [rest, setRest] = useState<RestState>('closed');
  const [summary, setSummary] = useState<{ data: PieceSummaryData; frame: Frame; streak: string | null; stale?: boolean } | null>(null);
  /** Owner 2026-12-05: Pause — nothing plays, speaks or starts until Resume (or End session). */
  const [paused, setPaused] = useState(false);
  // a pause is no active time for the workout's block (the 15 s input grace included)
  useEffect(() => {
    if (!paused) return;
    pauseActivity();
    return () => resumeActivity();
  }, [paused]);
  /** Owner 2026-12-20: the whole take screen is the take frame (html[data-taking], takeFrame.ts useTakeFrame) — the count-in, a
   *  take, the gap with Toni's line, a Pause, the rest question: one compact line + the score, the same top and height all the
   *  way, so nothing jumps between two takes or on Resume. Only the exit / entry / learned screens and a variant take leave it. */
  const frameOn = !!task && !!drill && !summary && !doneNow && !entry && !variant && rest !== 'ended';
  useTakeFrame(frameOn);
  /** Paused inside the frame: the paused screen keeps it — `slotH` is the height of the take / wait block that Resume / End
   *  session replace, so the score keeps its top and height through Pause, Listen and Resume (owner 2026-12-18). */
  const [pausedFrame, setPausedFrame] = useState<{ slotH: number } | null>(null);
  /** SPEC-STOPPED-TAKES: the take the stops made on this Pause, as it is recorded once the session goes on or ends. */
  const heldTake = useRef<(() => void) | null>(null);
  const pausing = useRef(false);
  const takeHeld = () => {
    const f = heldTake.current;
    heldTake.current = null;
    f?.();
  };
  /** End session from the paused screen: the summary is no take. */
  const dropFrame = () => setPausedFrame(null);
  /** Between two takes (engine/piece/between.ts): the one line, said once, then the next take by itself. */
  const between = useRef<BetweenTakes | null>(null);
  const goRef = useRef<() => void>(() => {});
  /** What the take whose line is said earned (speech/spokenTake.ts: the verdict is always said). */
  const takeSaid = useRef<TakeVerdict>({});
  /** The take whose line is said is the workout block's last one: its line says how it went, then the hand-over (activity.ts blockOver). */
  const lastOfBlock = useRef(false);
  const sayRef = useRef<(lines: (string | null)[], signal?: AbortSignal, o?: { read?: LineOnScreen; take?: TakeVerdict }) => Promise<void>>(() => Promise.resolve());
  if (!between.current)
    between.current = new BetweenTakes({
      speak: (lines, signal) => sayRef.current(lines, signal, { take: takeSaid.current }),
      onCut: () => traceSpeech('speech-cut'),
      // `speak` above already runs under speechWithCap (never-started / started cap): this class's own cap is only the ceiling behind it
      capMs: speechCeilingMs,
      // the workout block's time is up: no next take, the next block (as the hands-free loop; the step reached is saved already)
      go: () => (lastOfBlock.current || blockOver() ? expireBlock() : goRef.current()),
      // owner 2026-12-21: never start the next take under one that is running (a stale timer after a pause / resume, a take that began by key)
      busy: () => runningRef.current,
      onHeld: () => traceSpeech('go-held'),
      gapMs: NEXT_MS,
      onPhase: (ph) => ph === 'gap' && clock.current?.lineOver(performance.now()),
    });
  const title = lib?.title[lang] ?? p.title;
  /**
   * One take into the session (SPEC-SESSION-SUMMARY §6, §9): its active time, its local day (fixed now), the day run
   * and — when the run beats the piece's record (3 days or more) — the P06 badge fact. Saved with the take (after()).
   */
  const record = (t: Omit<SummaryTake, 'at' | 'src'>, src0: 'midi' | 'mic') => {
    const now = new Date();
    const take: SummaryTake = { ...t, at: now.toISOString(), src: src0 };
    const x = extra.current;
    const { session, inc } = addTake(x.session, take, () => sessionStartOf(opened.current, p.bars.length, pieceGoalSpecs(opened.current, openedFlow.current, pFull)), pausedMs.current);
    pausedMs.current = 0;
    // SPEC-CROSS-MODULE-CREDIT §2.3: each take reaches the one credit function (today's Repertoire block, or the off-plan
    // note at the session's end); a timed take is judged against its own passage at its tempo
    void recordTake(pieceTakeFact({ course: normCourse(settings.activeCourse) ?? BOUNDARY_DEFAULTS.soundCourseDefault, piece: sp.id, activeMs: inc, durMs: take.durMs, ...(take.tempo > 0 ? { expectedMs: takeMs(take.from, take.to, take.tempo) } : {}) }), now.getTime()).catch(() => {});
    const today = localDay(now);
    const days = creditDay(x.days, today, inc, cleanTake(take));
    const st = pieceStreak(days, today);
    let bestRun = x.bestRun;
    if (st.counted && st.run > (bestRun ?? 0)) {
      bestRun = st.run;
      // the badge shows the piece's title (the library's, or the uploaded score's), never its id (review N5)
      if (st.run >= 3) onPieceRun?.(sp.libId ?? sp.id, st.run, take.at, lib ? { en: lib.title.en, he: lib.title.he } : { en: p.title, he: p.title });
    }
    extra.current = { ...x, session, days, bestRun };
    tookHere.current = true;
    // owner 2026-12-07: the session's activity record grows with every take (no Back needed, nothing waits for the
    // next opening on this device): the phone's Progress shows it within seconds
    // Session history names the session by the piece (storage/sessionSubjects.ts)
    noteSubject(pieceSessionId(settings.activeCourse, session.startedAt), lib ? { en: lib.title.en, he: lib.title.he } : { en: p.title, he: p.title });
    activityStore.noteSession({ id: pieceSessionId(settings.activeCourse, session.startedAt), lessonId: 'log:piece', course: normCourse(settings.activeCourse), startedAt: session.startedAt, lastAt: take.at, durationMs: session.activeMs, takes: session.takes.length, clean: session.takes.filter(cleanTake).length });
  };
  /** How long a timed take lasted: the passage's beats at its tempo. */
  const takeMs = (from: number, to: number, tempo: number) => (p.bars.slice(from, to + 1).reduce((a, b) => a + b.beats, 0) * 60000) / Math.max(20, tempo);
  /** The summary of a session against the coach's state at its end — SPEC-SESSION-FRAME's EXIT (`isStale`: the last
   *  session, summed up on opening: Done reads "Carry on"). */
  const summarise = (pl: PlanState, fl: FlowState, s: PieceSession, isStale = false) => {
    const data = pieceSummary({ bars: p.bars.length, start: s.start, end: pl, takes: s.takes, activeMs: s.activeMs, history: extra.current.sessions });
    const today = localDay(new Date());
    const st = pieceStreak(extra.current.days, today);
    // the Next line: the task the coach will serve next time (so it can never contradict what happens)
    const nextFt = isStale || pl.done ? null : flowTask(seedRepeatTempo(startDay(pl, localDay(new Date(Date.now() + 86400000))), p), fl, p);
    const frame = pieceFrame({ mode: 'exit', plan: pl, piece: pFull, title: frameTitle, now: new Date(), stats: extra.current.sessions, session: s, summary: data, next: nextFt });
    if (import.meta.env.DEV && frame.replayFallback) console.warn('[session frame] the log does not replay to planProgress: the last point uses planProgress', sp.id);
    return { data, frame, streak: isStale ? null : streakLine(st, title, lang), ...(isStale ? { stale: true } : {}) };
  };
  /** What Toni says over the EXIT: its headline. */
  const sayExit = (f: Frame) => void say([f.today ? frameHeadline(f.today, lang, { target: f.target }).join(', ') : null]);
  /** The last session (over 30 minutes old) on opening: shown once, its minutes booked once, then practice goes on. */
  const showStale = (s: PieceSession) => {
    const sum = summarise(sp.plan, sp.flow ?? flow, s, true);
    const at = new Date(s.takes[s.takes.length - 1].at);
    const day = localDay(at);
    extra.current = { ...extra.current, session: undefined, sessions: pushStat(extra.current.sessions, { ...statOf(sum.data, day), sid: s.id }), closed: closeSession(extra.current.closed, s.id) };
    onSave({ ...sp, plan, flow, ...extra.current, minutes: dayMinutes(sp.minutes, extra.current.days) });
    // booked on the day it was practised: opening a piece never keeps today's streak alive (review S1)
    if (sum.data.minutes >= 1) onMinutes(sum.data.minutes, sum.data.clean, at, s.startedAt);
    setSummary(sum);
    sayExit(sum.frame);
  };
  /** The end-of-session summary (End session, Back after a take, Stop here, the piece learned). */
  const endSession = () => {
    takeHeld();
    between.current?.stop();
    setPaused(false);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    // the next take never starts under the summary (review N1): its plan is kept for leave()
    const pc = pending.current;
    if (pc) {
      setPlan(pc.pl);
      setFlow(pc.fl);
    }
    pending.current = null;
    setRest('ended');
    const s = extra.current.session;
    if (!s?.takes.length) return leave();
    const cur = pc ?? { pl: plan, fl: flow };
    const sum = summarise(cur.pl, cur.fl, s);
    setSummary(sum);
    sayExit(sum.frame);
  };
  const hasTakes = () => !!extra.current.session?.takes.length;
  /** Back: the summary first when this session played anything (progress is never dropped); Back (or Done) on it leaves. */
  useEffect(() => (summary ? dropFrame() : undefined), [summary]); // eslint-disable-line react-hooks/exhaustive-deps
  const back = () => (dropFrame(), takeHeld(), summary || !hasTakes() ? leave() : endSession());
  /** Leave: the session's active minutes are booked once (the same number the summary showed) and it is closed. */
  const leave = () => {
    closeOut();
    onBack();
  };
  /** The session closed and its minutes booked once — on Back / Done, and when the screen goes away another way (the
   *  menu, another route: 2026-12-08, 17 minutes left unbooked until the piece was opened again). */
  const closeOut = () => {
    // (on the Pause of a third stop: its take is the session's too, whatever way the screen goes)
    takeHeld();
    between.current?.stop();
    const cur = pending.current ?? { pl: plan, fl: flow };
    speech.current?.abort();
    const s = extra.current.session;
    const lastAt = s?.takes.length ? new Date(s.takes[s.takes.length - 1].at) : new Date();
    const day = localDay(lastAt);
    const min = s ? activeMinutes(s.activeMs, s.takes.length) : 0;
    const cleanN = s ? s.takes.filter(cleanTake).length : 0;
    if (s?.takes.length) {
      const data = pieceSummary({ bars: p.bars.length, start: s.start, end: cur.pl, takes: s.takes, activeMs: s.activeMs });
      extra.current = { ...extra.current, sessions: pushStat(extra.current.sessions, { ...statOf(data, day), sid: s.id }), closed: closeSession(extra.current.closed, s.id) };
    }
    extra.current = { ...extra.current, session: undefined };
    tookHere.current = false;
    // the off-plan note was shown once; the next session is a new sitting (§4)
    endSitting('piece');
    onSave({ ...sp, plan: cur.pl, flow: cur.fl, ...extra.current, minutes: dayMinutes(sp.minutes, extra.current.days) });
    if (min >= 1) onMinutes(min, cleanN, lastAt, s?.startedAt);
  };
  closeRef.current = closeOut;
  /** "Practise these bars": the weak bars go to the coach's trouble queue and practice carries on at once (§2.4, Q5). */
  const practise = () => {
    if (!summary) return;
    // the chosen bars first (no warm-up or memory session in between), untimed first where they stopped (review S3, N1)
    const w = summary.data.weak;
    const { plan: pl, flow: fl } = practiseFirst(plan, flow, practiseBars(w), slowFirstBars(w, extra.current.session?.takes ?? []));
    setSummary(null);
    setRest('closed');
    save(pl, fl);
    apply(pl, fl, true);
    sayBrief(flowTask(pl, fl, p));
  };
  /** Owner 2026-12-13 (ornaments: two marks), SPEC-PIECE-TOUCH §3: "Add the ornaments" / "Add the touch" on a learned
   *  piece — the one add-a-layer step on the bars still to add, then the whole run with every layer (coach.ts addLayer),
   *  toward "Fully learned". */
  const addOrn = () => {
    const base = pending.current?.pl ?? plan;
    const fl = pending.current?.fl ?? flow;
    const ap = addLayer(base, layersOf(base).includes('orn') ? 'orn' : 'touch');
    if (ap === base) return;
    setDoneNow(null);
    setSummary(null);
    setRest('closed');
    save(ap, fl);
    apply(ap, fl, true);
    sayBrief(flowTask(ap, fl, p));
  };
  /** Owner 2026-12-13: "Keep it in my repertoire" — the learned piece joins the light maintenance list (coach.ts keepPiece). */
  const keep = () => {
    const base = pending.current?.pl ?? plan;
    const kp = keepPiece(base, localDay(new Date()));
    if (kp === base) return;
    if (pending.current) pending.current = { ...pending.current, pl: kp };
    setPlan(kp);
    save(kp, pending.current?.fl ?? flow);
  };
  /** 2026-12-08 (balanced): "after one run" — a run around the coming bars first, then them (one small choice). */
  const defer = () => {
    const d = balancedDefer(plan);
    if (!d.ok) return;
    between.current?.stop();
    after(d.state, flow, null);
  };
  /** The trouble spot's untimed offer skipped (one tap): the loop in time, its brief said. */
  const skipFree = () => {
    const r = skipSpotFree(plan);
    between.current?.stop();
    after(r.state, flow, null);
  };
  /** Done on the last session shown at opening: practice goes on (the session is already booked). */
  const carryOn = () => {
    setSummary(null);
    // SPEC-SESSION-FRAME D1: the last session summed up, a new session starts with its ENTRY (today's plan); within the
    // 2 h of the last take, practice goes on
    if (ft.stage !== 'meet' && task && pieceNewSession(plan, stale?.takes[stale.takes.length - 1]?.at, new Date())) setEntry(true);
    else if (ft.stage !== 'meet') sayBrief(ft);
  };
  /** ENTRY's Start (or a MIDI note after 2.5 s): the practice screen, its first task's brief counted as given — Toni says
   *  it once, it is not shown again (A10). */
  const startEntry = () => {
    if (!entry) return;
    setEntry(false);
    if (ft.stage !== 'meet') sayBrief(ft);
  };
  // the piece learned (or nothing left to play) after a take this session: the summary, with "Piece learned" on top
  useEffect(() => {
    if (!task && ft.stage !== 'meet' && !summary && hasTakes() && !pending.current) endSession();
  }, [task]); // eslint-disable-line react-hooks/exhaustive-deps
  /**
   * Toni's line for the task that opens (the session's start, "Practise these bars", an added layer): said, and shown as the
   * toast over the score for as long as he talks — a line that is only read (Hebrew is never spoken, the talk switch off, the
   * voice still loading) is never lost, and every start has its line, the same one the take lines have (owner 2026-12-21).
   */
  const sayBrief = (f: FlowTask) => {
    const b = briefOf(f, p, lang, inst, lvl);
    const r = b ? setToast(((x) => (lang === 'he' ? ltrRuns(x) : x))(briefOf(f, p, lang, inst, lvl, true) ?? b)) : undefined;
    void say([b], undefined, { read: r });
  };
  /** Toni says these lines one after another (the talk switch decides whether they are heard); `signal` stops them too. */
  const say = (lines: (string | null)[], signal?: AbortSignal, o: { take?: TakeVerdict; /** The toast of these lines: Toni is not done before it was read. */ read?: LineOnScreen } = {}): Promise<void> => {
    speech.current?.abort();
    const stop = new AbortController();
    speech.current = stop;
    if (signal?.aborted) stop.abort();
    else signal?.addEventListener('abort', () => stop.abort(), { once: true });
    setTalking(true);
    // Owner 2026-12-17: ONE utterance, the one shared take speaker (speech/takeSpeech.ts) — never "line, pause, line"
    // owner-blocking bug 2026-12-17: an abort settles the line at once, even when the speech under it never does (a stalled
    // audio output) — `talking` (a hold on the next take) never outlives the abort
    // ONE way to say a line (ui/takeVoice.ts): every line — a brief, the first line of a session, a result — has the same cap, so a
    // speech that never settles frees `talking` (the hold on the take), not only between takes; a line cut at the cap still
    // gets its reading time
    return toniSays(lang, { feedback: lines }, stop.signal, o.take)
      .catch(() => {})
      .then(() => (o.read ? untilRead(o.read, stop.signal) : undefined))
      .finally(() => {
        if (speech.current === stop) setTalking(false);
      });
  };
  sayRef.current = say;
  // owner-blocking bug 2026-12-17 (the feedback came 5-7 s late), settled 2026-12-23: every phrase Toni may say after a take
  // is decoded before the take ends, the numbers around its tempo too, and the output stays awake (nothing here waits)
  useToniReady(lang, task?.tempo);
  // (while Toni's line holds the next take, a key, the pedal or a tap on the strip skips it: ui/kit/result.tsx, one listener)
  // The note that ends the line also counts for the take waiting for notes: a wait pass hears it itself (WaitMode
  // listens to every note), a timed take that waits for a note starts on it (goNote, DrillTake startOn)
  const [goNote, setGoNote] = useState(0);
  // owner 2026-12-18: the take's one-time timing check stands at the TOP of the exercise (a slot above the task line), never below the score
  const [gateHost, setGateHost] = useState<HTMLElement | null>(null);
  // Evidence of a stalled take (cloud/evidence.ts; owner 2026-12-17): the local state of this piece, on demand, for Report a problem
  // (its technical details) — and the same kept as a trace when the take stays held for 20 s (the upload path of the calibration traces)
  const evidenceNow = () => ({
    id: sp.libId ?? 'own',
    stage: ft.stage,
    pre: ft.pre ?? null,
    memory: ft.memory ?? null,
    task: task ? { chunk: task.chunk, kind: task.kind, from: task.from, to: task.to, tempo: task.tempo, spot: task.spot ?? null } : null,
    flags: { talking, waiting, paused, running, listening, rest, entry, summary: !!summary, auto, untimed, wait, hasMidi, src, hand: hand ?? null, canDefer },
    flowChunk: task ? (flow.chunks[task.chunk] ?? null) : null,
    plan: { target: plan.target, day: plan.day, done: plan.done, chunks: plan.chunks.length, ownSteps: ownSteps ?? null },
    session: { takes: sp.session?.takes.length ?? 0, startedAt: sp.session?.startedAt ?? null, closed: sp.closed?.length ?? 0, stale: !!stale },
  });
  const evidenceRef = useRef(evidenceNow);
  evidenceRef.current = evidenceNow;
  useEffect(() => {
    setPieceEvidence(() => evidenceRef.current());
    return () => setPieceEvidence(null);
  }, []);
  useEffect(() => {
    recordHold('piece', { talking, waiting, paused, running, listening, rest, entry, summary: !!summary, auto, untimed, wait });
  }, [talking, waiting, paused, running, listening, rest, entry, summary, auto, untimed, wait]);
  usePainted(read, !paused && !summary && !entry && (waiting || (talking && !!toast)) && !running);
  // a take in progress, and Toni's feedback after it, are one take for the workout: when the block's time runs out the
  // hand-over waits for both (SPEC-WORKOUT §5 — never cut a take; owner 2026-12-20: the piece coach had no hold at all)
  useEffect(() => (running || talking ? holdTake() : undefined), [running, talking]);
  // held: Toni's line or the gap holds the next take, nothing paused or asked — for 20 s it is a stall
  const heldNow = (talking || waiting) && !paused && !summary && !entry && !running && rest === 'closed';
  useEffect(() => {
    if (!heldNow) return;
    const t = window.setTimeout(() => void keepHeldEvidence('take-held'), HELD_EVIDENCE_MS);
    return () => window.clearTimeout(t);
  }, [heldNow]);
  /** Show the next task: a new take, the score back at its start; Toni's brief when the task changed. */
  const apply = (pl: PlanState, fl: FlowState, flowOn: boolean) => {
    pending.current = null;
    // another passage or kind: the last take's marks go (review N3: a timed take's marks showed in the next wait pass)
    if (changed(ft, flowTask(pl, fl, p))) {
      setMarks(undefined);
      setPlayed(undefined);
    }
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setWaiting(false);
    setPreview(null);
    setUp(null);
    setPlan(pl);
    setFlow(fl);
    setAuto(flowOn);
    setGen((g) => g + 1);
    beatAt.current = null;
    waitBeat.current = null;
    tint(null);
  };
  /**
   * The next take (between.ts calls it after the line, on Resume, on Continue, on Next). Owner 2026-12-05: hands-free —
   * every next take starts by itself (a timed take with its count-in; the wait stage waits for the first note), a new
   * kind of task too (its brief was said first). With nothing waiting (Resume after a pause mid-take or mid-brief) the
   * same task starts again.
   */
  goRef.current = () => {
    const pc = pending.current;
    if (pc) return apply(pc.pl, pc.fl, true);
    setWaiting(false);
    setAuto(true);
    setGen((g) => g + 1);
    beatAt.current = null;
    waitBeat.current = null;
    tint(null);
  };
  /** What is asked next, for the strip: the hand or the kind, the bars, the tempo or no click. */
  const askOf = (f: FlowTask): NextAsk | null => {
    const t = f.task;
    if (!t) return null;
    const words = (l: 'en' | 'he') => {
      const bars = t.from === 0 && t.to >= p.bars.length - 1 ? (l === 'he' ? 'כל היצירה' : 'the whole piece') : barLabel(p, t.from, t.to, l);
      const h = f.pre === 'hands-R' ? 'R' : f.pre === 'hands-L' ? 'L' : null;
      const head = f.memory ? (l === 'he' ? 'מהזיכרון' : 'From memory') : h ? partAlone(inst, h, l) : null;
      return head ? `${head} · ${bars}` : cap(bars);
    };
    return { what: { en: words('en'), he: words('he') }, bpm: f.pre ? null : t.tempo, unit: '♩', noClick: !!f.pre };
  };
  const stripOf = (tin: TransitionIn, parts: readonly string[], nft: FlowTask, o: AfterTake) => {
    // (the bar named: the take's own pick when it has one, else the bar with the most notes to fix, the lowest on a tie)
    const sb = o.strip?.bars ?? {};
    const wb = o.strip?.worst ?? missedBar({ barErrors: sb });
    const at = wb !== null && (sb[wb] ?? 0) > 0 ? { bar: { en: barLabel(p, wb, wb, 'en'), he: barLabel(p, wb, wb, 'he') }, n: sb[wb] } : null;
    const w = o.words ?? pieceWords({ clean: tin.clean, graded: o.strip?.graded, wrong: tin.wrong, total: o.strip?.total ?? 0, timed: !!o.strip?.timed, worst: at, issue: tin.issue, recovery: tin.recovery });
    // (what the coach said beyond the strip's own words: its step, why the next take is slower)
    const why = tin.down && !tin.last && tin.down !== 'miss' && !tin.downNamed ? DOWN_LINES[tin.down][lang] : null;
    const more = [tin.coachLine && parts.includes(tin.coachLine) ? tin.coachLine : null, why].filter((x): x is string => !!x).map((x) => leftOver(x, lang, [w.line?.[lang]])).filter((x): x is string => !!x);
    return { w, note: more.length ? more.join('. ') : null, ask: tin.last ? ON_WITH_WORKOUT : tin.rest ? null : askOf(nft), next: nft.task && !tin.last && !tin.rest ? { from: nft.task.from, to: nft.task.to } : null };
  };
  const after = (pl0: PlanState, fl: FlowState, ln0: string | null, o0: AfterTake = {}) => {
    // the workout's block is over with this take: nothing of the piece comes next, so nothing of it is announced (no rest question either)
    const last = !!o0.take && blockOver(BLOCK_LAST_MS);
    lastOfBlock.current = last;
    const o: AfterTake = last ? { ...o0, rest: false } : o0;
    // owner 2026-12-04 (round-1 N5): a repeat going to the ladder starts at the tempo its learned copy reached
    const pl = seedRepeatTempo(pl0, p);
    // Owner 2026-12-04: after a take ONE short line — the count of wrong notes (the staff marks which), or the one
    // issue, or the coach's result — then straight on; no second phrase after a pause, no review after every take.
    const nft = flowTask(pl, fl, p);
    const words = afterWords(ft, nft, ln0, o, { p, lang, inst, level: lvl });
    const { onContinue, ahead, flowOn } = words;
    const tin: TransitionIn = last ? { ...words.tin, last: true, coachLine: earnedLine(words.tin.coachLine) } : words.tin;
    // (a line only read — Hebrew, the talk switch off, no voice yet — has its whole earned part in the toast: nothing is lost)
    const tr0 = takeTransition(tin);
    // (2026-12-23: Toni says the verdict, the move and the tempo; what else the coach's step tells — bars, a reason — is in the toast)
    const verdict: TakeVerdict = o.take ? ({ clean: !!o.clean, ...(!o.clean && (o.words?.verdict ?? o.strip?.graded) === 'almost' ? { almost: true } : {}), ...(last ? { last: true } : { again: tin.same }) }) : {};
    const voiced = tts.speaksTake(tr0.line ? [tr0.line] : [], lang, verdict) && tr0.parts.slice(1).every((x) => tts.saysWhole(x));
    const tr = voiced ? tr0 : takeTransition({ ...tin, voiced: false });
    const ln = tr.line;
    setLine(ln);
    setCredit(creditNext.current);
    creditNext.current = null;
    const strip = o.take ? stripOf(tin, tr.parts, nft, o) : null;
    // (read as long as what the strip shows takes to read)
    const onScreen = setToast(strip ? [strip.w.line?.[lang], strip.w.count?.[lang], strip.note].filter(Boolean).join('. ') || tr.toast : tr.toast);
    setResult(strip);
    setIssue(o.take ? null : (o.issue ?? null));
    save(pl, fl);
    setSaved(pl);
    beatAt.current = null;
    waitBeat.current = null;
    tint(null);
    if (!o.take) {
      between.current?.stop();
      apply(pl, fl, false);
      void say([takeTransition({ lang, take: false, rest: false, wrong: 0, clean: false, issue: null, recovery: null, coachLine: ln, same: false, flowOn, brief: tin.brief, ahead: false, short: null, twice: false, stepLine: false }).line], undefined, { read: onScreen });
      return;
    }
    // the result stays on the score while Toni says its one line, then the next take (hands-free)
    pending.current = { pl, fl, auto: true, brief: onContinue, ahead };
    // (a rest question announces nothing; the same passage at the same tempo is "again", its number no news)
    const nt = nft.task;
    takeSaid.current = o.rest || last || !nt ? verdict : { ...verdict, next: { again: tin.same, ...(tin.same && !!nft.pre === !!ft.pre && (nft.pre || nt.tempo === ft.task?.tempo) ? {} : { bpm: nft.pre ? null : nt.tempo, ...(tin.same && !ft.pre && ft.task ? { from: ft.task.tempo } : {}) }) } };
    traceSpeech('take-end');
    setWaiting(true);
    // owner 2026-12-18: at the take's end the score already shows where the next take starts (its passage, scrolled to its first
    // bar) — during Toni's line and a rest question, not only when the count-in begins; the same passage again scrolls back too
    // (owner 2026-12-23: a take with mistakes that is left for other bars keeps its marked notes in view until its line was read;
    // the score turns to the next bars a breath before their count-in)
    const turn = () => {
      if (nft.task) setPreview({ from: nft.task.from, to: nft.task.to });
      if (nft.task) setUp({ ft: nft, pl });
      setPeek((n) => n + 1);
    };
    const moved = !!nft.task && (nft.task.from !== task?.from || nft.task.to !== task?.to); // (also where the coach's own line names the bars)
    const marksFirst = !o.clean && (!!ahead || moved) && !o.rest && !last;
    if (!marksFirst && !last) turn();
    // a rest recommendation is a question: nothing plays or moves on until it is answered (Continue / Stop here);
    // review 2 N4: the count in the same line ("2 wrong notes. Take a break?")
    if (o.rest) {
      setRest((r) => restStep(r, 'rest'));
      between.current?.after([tr.restLine ?? ''].filter((x) => !!x), { rest: true });
      return;
    }
    clock.current = new StartClock({ takeEndedAt: performance.now(), gapMs: NEXT_MS, read: onScreen, lineMs: spokenMs(lang, [ln ?? ''], verdict), turn: marksFirst });
    // a new kind: its brief in the same breath; the same kind on a new passage: the short "Next:" is already in the line
    between.current?.after([ln ?? ''].filter((x) => !!x), { read: onScreen, ...(marksFirst ? { turn } : {}) });
  };
  // the run read against the version without repeats (onTake above): handled once the screen is that version's
  const redoNr = useRef<{ m: TakeMetrics; played: PlayedNote[]; frames?: readonly unknown[] } | null>(null);
  useEffect(() => {
    const r = redoNr.current;
    if (!r || !nrOn) return;
    redoNr.current = null;
    onTake(r.m, r.played, r.frames);
  });
  /** The rest prompt answered: Continue → the next take (its brief first when it has one); Stop here → the summary. */
  const answerRest = (a: 'continue' | 'stop') => {
    speech.current?.abort();
    setRest((r) => restStep(r, a));
    if (a === 'stop') return endSession();
    const pc = pending.current;
    if (!pc) return;
    // review 2 S1: the brief first, then the count-in — the count-in never cuts Toni off
    if (pc.ahead) setPreview(pc.ahead);
    takeSaid.current = {};
    between.current?.continueRest(pc.brief ? [pc.brief] : undefined);
  };
  const next = () => {
    speech.current?.abort();
    between.current?.skip();
  };
  /** Pause (owner 2026-12-05): at once, in every phase — the count-in, a take (what it counts as: SPEC-STOPPED-TAKES), Toni's line,
   *  the gap before the next take. Resume starts the take again with its count-in (the wait stage waits for a note). */
  const pause = () => {
    if (paused || summary || entry || rest !== 'closed') return;
    // SPEC-STOPPED-TAKES: a running take is judged up to here first (its third stop in a row is a take: it waits for Resume)
    pausing.current = true;
    stopRunningTake('pause');
    pausing.current = false;
    pausedAt.current = Date.now();
    between.current?.pause();
    speech.current?.abort();
    setTalking(false);
    setRunning(false);
    // owner 2026-12-18: Pause shows the clean score, so the learner can look at it and fix
    clearMarksNow();
    // owner 2026-12-21: and Resume keeps it clean. The staff's own "cleared" set is only a view over what this screen holds, and
    // it forgets on the take's restart (focusKey) — so the marks held here go too
    setMarks(undefined);
    setPlayed(undefined);
    setLive(undefined);
    setPlayedLive(undefined);
    waitMarks.current = new Map();
    if (frameOn && typeof document !== 'undefined') {
      const slot = document.querySelector('.pc-practice.pc-fit > .pc-take, .pc-practice.pc-fit > .wait-mode');
      setPausedFrame({ slotH: slot ? Math.round(slot.getBoundingClientRect().height) : 0 });
    }
    setPaused(true);
  };
  const resume = () => {
    if (!paused) return;
    // paused time is never practice time (the summary's active minutes)
    if (pausedAt.current !== null) pausedMs.current += Date.now() - pausedAt.current;
    pausedAt.current = null;
    setPaused(false);
    setPausedFrame(null);
    // (the take its stops made: its result and its line now, then the next take as after any)
    if (heldTake.current) return takeHeld();
    between.current?.resume();
  };
  // Space / Esc pause (Space resumes): computer keys only, so MIDI notes are never taken — and a focused button keeps
  // its own Space (no double toggle)
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || summary || entry || rest !== 'closed' || !task) return;
    const el = e.target as HTMLElement | null;
    if (el?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    if (e.key === ' ' && el?.closest?.('button, a, [role="button"]')) return;
    // the untimed wait pass is always live (it waits for the next note): it pauses too
    const busy = running || waiting || talking || (untimed && wait);
    if (e.key === 'Escape' && !paused && busy) pause();
    else if (e.key === ' ' && paused) resume();
    else if (e.key === ' ' && busy && !paused) pause();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => !isTypingTarget(e) && keyRef.current(e);
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
  /** Stages 1–3: one untimed pass. */
  const onPre = (acc: number, stopped: boolean, miss?: WaitMiss, log?: WaitLog, both?: WaitBoth) => {
    if (!task || !ft.pre) return;
    setMissBar(null);
    // 2026-12-08: the trouble spot's untimed pass goes to the coach's spot (practice, never toward the tempo)
    const sr = task.spot === 'free' ? recordSpotPre(plan, flow, { acc, stopped }) : null;
    // SPEC-REPERTOIRE-READING §3.1 (P5): a passage's read-through after "Read it first" is a fresh reading attempt, at the
    // passage's reading tier (measure/readingTier.ts; recordPre keeps it only when the flow reads first and nothing was heard)
    const readOpt = ft.pre === 'probe' && flow.read && !flow.heard ? { read: { tier: readingTierOfDrill(inst.drill(chunkDrill(p, sp.id, task.from, task.to, plan.target)), inst.id === 'guitar' ? 'guitar' : 'piano'), at: new Date().toISOString() } } : {};
    // owner 2026-12-18: a hand-separate pass whose keyboard heard both hands is graded on both (waitBoth, the one judge replayed);
    // both clean = one take passes this hand, the other hand and (hands done) the hands together: the flow skips those steps
    const bothOn = !!both && !sr && task.kind !== 'trouble' && (ft.pre === 'hands-R' || ft.pre === 'hands-L');
    const r = sr ?? (bothOn && both!.clean && (ft.pre === 'hands-R' || ft.pre === 'hands-L') ? recordPreBoth(plan, flow, task.chunk, ft.pre, { acc, stopped, bpm: log?.bpm ?? null, ...(log ? { ms: log.durMs } : {}) }, { bpm: both!.togetherBpm }, readOpt) : recordPre(plan, flow, task.chunk, ft.pre, { acc, stopped, bpm: log?.bpm ?? null, ...(log ? { ms: log.durMs } : {}) }, task.kind === 'trouble' ? { bar: task.to } : readOpt));
    const ok0 = repClean({ acc, timingOk: true, stopped });
    // a miss in the other hand: named (takeSpeech's one line carries the next step: the hand the flow asks next)
    const otherOf = ft.pre === 'hands-R' ? 'L' : 'R';
    const bothMiss = bothOn && !both!.clean && (ok0 || both!.misses[otherOf] > 0) ? bothHandsFeedback(both!, lang) : null;
    const ok = ok0;
    // owner 2026-12-03: a miss names what happened (the wrong note vs the written one, or where the stop was)
    const issue = bothMiss ?? (ok || !miss ? null : waitMissLine(miss, lang, noteNameIn(p.fifths, p.sharps)));
    // ...and the pass reaches the server (wait mode sent nothing: "what happened in bars 9–12?" had no answer)
    if (log) {
      try {
        emitDetail(waitDetailOf({ pieceId: sp.id, ...(sp.libId ? { libId: sp.libId } : {}), chunk: task.chunk, from: task.from, to: task.to, stage: ft.stage, task: task.kind, pre: ft.pre, ...(hand ? { hand } : {}), tempo: slow, target: plan.target, flexible, res: { acc, timingOk: true, stopped }, clean: ok, why: issue }, log));
      } catch {
        /* never in the way of the take */
      }
    }
    // the bars of the pink notes, by index (review N2: a bar without a printed number never matched by name)
    // review 2 N3: the count said is the pink notes on the staff, not the wrong key presses (two on one note = one)
    const wrongBars: Record<number, number> = {};
    let wrong = 0;
    for (const [i, mk] of waitMarks.current) {
      if (mk !== 'wrong' && mk !== 'missed') continue;
      wrong++;
      const b = p.notes[i]?.bar;
      if (b !== undefined) wrongBars[b] = (wrongBars[b] ?? 0) + 1;
    }
    const strip = { total: p.notes.filter((n) => n.bar >= task.from && n.bar <= task.to && (!hand || n.hand === hand)).length, bars: wrongBars, timed: false };
    record({ durMs: log?.durMs ?? takeMs(task.from, task.to, slow), kind: 'pre', chunk: task.chunk, from: task.from, to: task.to, tempo: 0, clean: ok, acc, wrongBars, ...(log?.stopBars?.length ? { stopBars: log.stopBars } : {}) }, 'midi');
    // a missed untimed pass has no step to name ("not clean yet — again" only repeats the count's "again")
    if (sr) return after(sr.plan, sr.flow, coachLine(sr.events, lang, p, sr.plan, wrong), { take: true, issue, wrong, clean: ok, strip });
    // (announced = marked: the next bars named when the next take is new material elsewhere — stages.ts withNextUp)
    const evs = withNextUp(r.plan, r.flow, p, r.events as FlowEvent[], task) as FlowEvent[];
    after(r.plan, r.flow, ok && !bothMiss ? flowLine(evs, lang, inst, wrong, p) : null, { take: true, issue, wrong, clean: ok && !bothMiss, strip, stepLine: announcesNext(evs) && !evs.some((e) => e.k === 'handsBoth') });
  };
  /**
   * A wait pass begun and left before its end (coordinator 2026-12-13: the owner's Applicatio passes were graded on
   * screen and never recorded). Still a take, never clean: the session's take (minutes, streak, the activity record),
   * its detail row, the save — the coach's state (stage, passes, tempo) is not moved by a pass that did not end.
   */
  const onPreLeft = (acc: number, log: WaitLog) => {
    if (!task || !ft.pre) return;
    try {
      emitDetail(waitDetailOf({ pieceId: sp.id, ...(sp.libId ? { libId: sp.libId } : {}), chunk: task.chunk, from: task.from, to: task.to, stage: ft.stage, task: task.kind, pre: ft.pre, ...(hand ? { hand } : {}), tempo: slow, target: plan.target, flexible, res: { acc, timingOk: true, stopped: true }, clean: false, why: 'left before the end' }, log));
    } catch {
      /* never in the way */
    }
    record(preLeftTake(p, task, log, waitMarks.current), 'midi');
    save(plan, flow);
  };
  // owner 2026-12-03 ("check the wrong-note marks again"): the right note off the beat is early / late, not wrong
  const colour = (m: TakeMetrics, from: number): { wrong: number; wrongBars: Record<number, number>; wrongHands: { R: number; L: number } } => {
    const t = scoreTake(p, from, m.perNote, m.extras, untimed);
    setMarks(t.marks);
    setPlayed(t.played);
    // the pink notes on the staff: the count said after the take, and their bars for the session's summary
    const wrongBars: Record<number, number> = {};
    const wrongHands = { R: 0, L: 0 };
    let wrong = 0;
    for (const [i, mk] of t.marks) {
      if (mk !== 'wrong' && mk !== 'missed') continue;
      wrong++;
      const b = p.notes[i]?.bar;
      if (b !== undefined) wrongBars[b] = (wrongBars[b] ?? 0) + 1;
      const h = p.notes[i]?.hand;
      if (h) wrongHands[h]++;
    }
    return { wrong, wrongBars, wrongHands };
  };
  /** Sounding pitch → where the score writes it (guitar: an octave up). */
  // the marks on the staff now (before any clearing): a wait pass's, the last timed take's, the running take's live ones
  const sameTask = !!(last && lastTask && task && lastTask.from === task.from && lastTask.to === task.to);
  const rawMarks = untimed && wait ? marks : !running && sameTask ? marks : undefined;
  const rawPlayed = untimed && wait ? played : running ? playedLive : !untimed && sameTask ? played : undefined;
  const rawLive = untimed ? undefined : live;
  const toWritten = (pl: Map<number, number[]> | undefined) => (pl && inst.notation.written ? new Map([...pl].map(([k, v]) => [k, v.map((x) => x + inst.notation.written)])) : pl);
  /**
   * SPEC-PIECE-TOUCH §6: the one touch line of a take — a gross articulation miss in stages 2–4, else (a MIDI take from the
   * music stage's tempo on) the worst failed line of the piece's level measured against its target, or the pass of a line
   * this visit named; faded: the same line once a visit unless its count moved (§6.4).
   */
  const touchLineOf = (out: ReturnType<typeof pieceTake>, t: Task): TouchLine | null => {
    const visit = `${t.from}-${t.to}`;
    let l: TouchLine | null = null;
    if (out.gross) {
      const en = grossLine(out.m.touch, 'en');
      const hw = grossLine(out.m.touch, 'he');
      if (en && hw) l = { id: en.id, ok: false, text: { en: en.text, he: hw.text } };
    } else if (out.kind === 'rep' && inst.musicGraded(out.src) && t.tempo >= MUSIC_FROM * plan.target) {
      const tv = touchVerdict(out.m.touch, lvl, voicing);
      const named = touchSaid.current?.visit === visit ? touchSaid.current.said.filter((k) => k.includes(':miss')).map((k) => k.split(':')[0]) : [];
      const w = tv.worst ?? tv.lines.find((x) => x.ok && named.includes(x.id)) ?? null;
      if (w) l = { ...w, text: { en: touchFeedback(w, p, t.from, 'en', lvl), he: touchFeedback(w, p, t.from, 'he', lvl) } };
    }
    const f = fadeTouch(touchSaid.current, visit, l);
    touchSaid.current = f.said;
    return f.show ? l : null;
  };
  /** The take's detail row for the server (engine/takeDetail.ts): fire and forget. */
  const noteDetail = (m: TakeMetrics, played: PlayedNote[], res: PieceCtx['res'], clean: boolean, why: string | null, tempo: number, ax?: Record<string, unknown> | null) => {
    // (a take made of stops: each stop has its own row, marked)
    if (!task || m.stopped) return;
    try {
      const det = pieceDetailOf({ pieceId: sp.id, ...(sp.libId ? { libId: sp.libId } : {}), chunk: task.chunk, from: task.from, to: task.to, stage: ft.stage, task: task.kind, pre: ft.pre ?? null, memory: ft.memory ?? null, ...(hand ? { hand } : {}), tempo, target: plan.target, flexible, res, clean, why, ...(ax ? { ax } : {}), hl: drill ? noteHandLoad({ drill, m, bpm: tempo, piece: { target: plan.target, met: ft.pre !== 'probe' } }) : null }, m, played, drill);
      // SPEC-XP §1.8 (shadow, Q6): the piece take through the one XP writer — piece × passage (Q2), the play length,
      // the untimed cap on the untimed passes; stamped on this detail row as d.xp2
      if (det) {
        const key = repeatKey({ kind: 'piece', pieceId: sp.id, fromBar: task.from });
        const graded = drill?.notes.length ?? 0;
        const stage = ft.pre ? 'rubato' : undefined;
        bookXpTake({ playMs: Number(det.d.dur) || 0, verdict: det.verdict, acc: res.acc, graded, ended: !res.stopped && why !== 'left before the end', band: passageBand(key, tempo, clean, stage), key, module: 'piece', detailId: det.id, ...(stage ? { capMs: untimedCapMs(graded) } : {}) });
      }
      emitDetail(det);
    } catch {
      /* never in the way of the take */
    }
  };
  /** What one take of the task is judged on. */
  const takeInOf = (d: Drill, m0: TakeMetrics, played0: PlayedNote[], frames?: readonly unknown[]): PieceTakeIn => {
    // SPEC-REPERTOIRE-READING §2.4: the piece's label (library) or model estimate (an upload); the music layer gates from
    // Level 4 only (W6) and the plan's repertoire cache follows every take
    const repCtx = repCtxOf({ ...sp, plan });
    // §2.8 the judge: the learner's hand span, the record's edition variants, voicing only where the piece is tagged
    return { p, plan, flow, ft, drill: d, m: m0, played: played0, frames, cal, inst, src, bpm, flexible, lang, now: new Date(), day: localDay(new Date()), level: repCtx.level, repCtx, handSpan: settings.handSpan ?? null, variants: lib?.variants ?? null, voicing: !!lib?.technique.includes('voicing'), noRep: nrOn ? { map: nr!.map, to: pFull.bars.length - 1 } : null };
  };
  /** SPEC-STOPPED-TAKES: a take stopped after errors ends the runs of clean takes over its bars; the same take comes again. */
  const stops: StopHost = {
    kind: 'practice',
    judge: (m, d, pl) => (task ? piecePartErrors(takeInOf(d, m, pl)) : null),
    onStop: (s) => {
      if (s.effect !== 'break' || !task || chosenHand) return;
      const pl = planStopBreak(plan, task.from, task.to, new Date().toISOString());
      setPlan(pl);
      save(pl, flow);
    },
  };
  const onTake = (m0: TakeMetrics, played0: PlayedNote[] = [], frames?: readonly unknown[]) => {
    if (!task || !drill) return;
    // ONE take path for every instrument (piece/take.ts): the adapter grades, the shared judge and coach decide
    const takeIn = takeInOf(partOf(drill, m0), m0, played0, frames);
    const repCtx = takeIn.repCtx!;
    const out = pieceTake(takeIn);
    // owner 2026-12-18 (a whole run played without the repeats got no feedback): graded against the piece with its repeats played out
    // it is "not played" or very poor — read it against the version without them, and when that reads it better, the run is that
    // version's (the same path as the "without repeats" chip, take.ts preferNoRepeats). Pass rules untouched.
    if (!nrOn && fullRun && nr && played0.length && !m0.stopped) {
      const altDrill = inst.drill(chunkDrill(nr.piece, sp.id, 0, nr.piece.bars.length - 1, bpm, {}));
      const altM = { ...analyzeTake(altDrill, bpm, played0, cal, { mic: m0.src === 'mic' }), ...(m0.src ? { src: m0.src } : {}) };
      if (preferNoRepeats(out, altM)) {
        redoNr.current = { m: altM, played: played0, frames };
        setNoRep(true); // the next render reads the run as the full run without repeats; its take is handled there (the effect below)
        return;
      }
    }
    if (out.kind === 'void') {
      // 2026-12-08: a take hardly played (a stray start) is not a take: nothing recorded, and the next one waits for the
      // player (a note or Play starts it; no count-in by itself)
      const voidLn = he ? 'לא נוגן — מתחילים כשתנגנו.' : 'Not played — it starts when you play.';
      setLine(voidLn);
      const onScreen = setToast(voidLn);
      setResult(null);
      setIssue(null);
      setAuto(false);
      setGen((g) => g + 1);
      // owner 2026-12-18: every take gets Toni's line, a void one too (never text alone)
      void say([voidLn], undefined, { read: onScreen });
      return;
    }
    const m = out.m;
    const played = out.played;
    // "Listen to bar N": a missed timed take's worst bar (its errors by bar), heard as written and as played
    const worst = missedBar(out.res);
    setMissBar(!out.clean && out.kind !== 'pre' && worst !== null ? { bar: worst, bpm: task.tempo } : null);
    setLast(m);
    setLastTask(task);
    // hostile review finding 1: a clean take whose dynamics or touch the graders measured as missed says so on the result line (the verdict
    // and the limits are theirs and unchanged); the once-a-visit touch line below it would only repeat it
    const touchMiss = !m0.stopped && out.clean && out.kind === 'rep' && inst.musicGraded(out.src) && task.tempo >= MUSIC_FROM * plan.target ? touchMissLine(out.m.touch, lvl, voicing, p, task.from) : null;
    const tl = m0.stopped ? null : touchLineOf(out, task);
    setTouchLn(touchMiss ? null : tl);
    const w = colour(m, task.from);
    record({ durMs: takeMs(task.from, task.to, bpm), kind: out.kind, chunk: task.chunk, from: task.from, to: task.to, tempo: out.kind === 'pre' ? 0 : task.tempo, clean: out.clean, acc: out.res.acc, wrongBars: w.wrongBars, issue: out.issue ?? null }, out.src);
    // owner 2026-12-21: the line after a take names what it measured against the bar (CLEAN_ACC: the one pass rule, read here)
    const nTot = Object.values(out.res.barNotes ?? {}).reduce((a, b) => a + b, 0);
    // (SPEC-STOPPED-TAKES: a take made of stops says that, in the drills' own words, and not a count of its last try's bars)
    const said: AfterTake = m0.stopped ? { take: true, wrong: 0, clean: false, issue: out.why, words: takeWords(m) } : { take: true, wrong: out.res.errors?.n ?? w.wrong, clean: out.clean, ...(touchMiss ? { words: { verdict: 'clean' as const, line: touchMiss, count: null } } : {}), strip: { total: nTot || drill.notes.length, bars: out.kind !== 'pre' && worst !== null ? out.res.barErrors! : w.wrongBars, ...(out.kind !== 'pre' && worst !== null ? { worst } : {}), graded: m.verdict, timed: out.kind !== 'pre' && m.timingSD !== null && !m.latUncal }, ...(nTot > 0 ? { measure: { total: nTot, acc: out.res.acc, bar: CLEAN_ACC } } : {}) };
    // Hands apart (hostile review 6): a timed take of the part feeds the offer; a take of ONE hand (chosen, or taken from the offer) is
    // practice — graded and shown like any take, but the plan and the flow stay exactly as they were (no pass, no tempo, no count)
    if (out.kind === 'rep' && !ft.pre && !ft.memory && inst.hands) {
      const hn = handsNote(hs, { part: `${task.from}-${task.to}`, clean: out.clean && !m0.stopped, hand: chosenHand ?? null, errs: w.wrongHands });
      setHs(hn.state);
      if (chosenHand) {
        noteDetail(m, played, out.res, out.clean, out.whyEn, task.tempo);
        const alone = partAlone(inst, chosenHand, lang);
        const twice = hn.back ? (he ? `${alone}: נקי פעמיים. חוזרים לשתי הידיים.` : `${alone}: clean twice. Both hands again.`) : null;
        const more = !twice && out.clean && !m0.stopped && hs.viaOffer ? (he ? `${alone}: נקי. עוד פעם אחת, ואז שתי הידיים.` : `${alone}: clean. One more, then both hands.`) : null;
        return after(plan, flow, twice ?? more, said);
      }
    }
    if (out.kind === 'pre') {
      noteDetail(m, played, out.res, out.clean, out.whyEn, bpm);
      // review 3 N3: a counted pass with a pink note is not "clean" here either
      return after(out.plan, out.flow, flowLine(out.events as FlowEvent[], lang, inst, w.wrong, p), { ...said, stepLine: announcesNext(out.events) });
    }
    if (out.kind === 'memory') {
      noteDetail(m, played, out.res, out.clean, out.whyEn, task.tempo);
      // SPEC-BADGES B7 (R03): the whole piece clean from memory, score hidden, at or above the target tempo
      const byHeart = byHeartRun(ft, task, out.clean, plan.target);
      if (byHeart) onByHeart?.(sp.libId ?? sp.id, byHeart.bars, byHeart.bpm);
      return after(out.plan, out.flow, flowLine(out.events as FlowEvent[], lang, inst, w.wrong, p), { ...said, issue: out.why, recovery: out.recovery?.[lang] ?? null });
    }
    // SPEC-DIAGNOSTIC-FEEDBACK Phase 1a (shadow): the chunk take's diagnosis and a DiagTrace
    if (!m0.stopped) shadowDiag({ site: 'piece', drill, m, played, clickBpm: task.tempo, timed: true, channel: defaultChannel(drill, undefined) });
    if (!m0.stopped) void recordTakeAnalysis(drill, m, task.tempo).then(() => refreshProfile()).catch(() => {});
    // SPEC-PIECE-TOUCH §4 / §7: the touch shadow (the staccato by both rules, the phrase shape) rides on the detail row
    noteDetail(m, played, out.res, out.clean, out.whyEn, task.tempo, out.shadow ? { m: out.shadow } : null);
    const isFlow = (e: CoachEvent | FlowEvent): e is FlowEvent => FLOW_KINDS.has(e.k);
    const flowEvs = out.events.filter(isFlow);
    const coachEvs = out.events.filter((e): e is CoachEvent => !isFlow(e));
    const fl0 = flowLine(flowEvs, lang, inst, w.wrong, p);
    const c = pieceCele(coachEvs, lang);
    if (c) setDoneNow({ tempo: c.tempo, target: c.target, mark: c.k, ...(c.both ? { both: true } : {}) });
    // §6 "After a run": the take that made the piece learned (or raised its level) says so, in place of the coach's line
    const stBefore = repStateOf(plan, repCtx);
    const stAfter = repStateOf(out.plan, repCtx);
    const learnedLn = afterRunLine(stBefore, stAfter, plan.target, lang);
    // the card, at once: the take that made the piece learned or raised its credited level says what it counts at and why
    creditNext.current = creditCardOf(stBefore, stAfter, repCtx, plan.target);
    if (creditNext.current) markCreditTold(sp.id, creditNext.current.at);
    // the run that learned the piece: its card goes to the learned screen, not to the take screen behind it
    if (c) {
      setDoneCredit(creditNext.current);
      creditNext.current = null;
    }
    // owner 2026-12-13 (ornaments: two marks): a played ornament is checked from the first take — on a clean take, the
    // first one that was not clean (or moved the beat) is named, unless a bigger moment has the line
    const topK = coachPick(coachEvs)[0]?.k;
    const ornNote = out.clean && out.ornWhy && !(topK && ['allOpen', 'pieceFull', 'pieceDone', 'fullRun', 'ornStep', 'challenge', 'chalDone'].includes(topK)) ? out.ornWhy : null;
    after(out.plan, out.flow, learnedLn ?? fl0 ?? ornNote ?? ((cl) => (touchMiss && cl === PHRASES.challenge[lang] ? null : cl))(coachLine(coachEvs, lang, p, out.plan, w.wrong)), { ...said, back: (() => { const pk = coachEvs.find((e) => e.k === 'park'); return pk && pk.k === 'park' ? { from: pk.from, to: pk.to } : coachEvs.some((e) => e.k === 'rotate') ? { from: task.from, to: task.to } : null; })(), issue: out.why, recovery: out.recovery?.[lang] ?? null, rest: coachEvs.some((e) => e.k === 'rest'), bars: fl0 ? null : coachBars(coachEvs, out.plan), own: !fl0 && coachEvs.some((e) => SPOT_OWN.has(e.k)), downNamed: !fl0 && namesDown(coachEvs), stepLine: announcesNext(flowEvs) });
  };
  // (SPEC-PRACTICE-LOOP P5: the learner's chosen bars are named as such, never "Next part" — 2026-12-11 review)
  const kindLabel = (t: Task) => (t.bps?.orn ? (hasOrn(plan) ? tx.orn : he ? 'מוסיפים את המגע' : 'Adding the touch') : t.bps?.why === 'chosen' ? tx.chosen : t.bps?.fix ? (he ? 'איפה שזה נשבר' : 'Where it broke') : t.kind === 'review' || t.bps?.why === 'review' ? tx.review : t.kind === 'trouble' ? tx.trouble : t.kind === 'seam' ? tx.seam : t.kind === 'join' ? tx.join : t.kind === 'spot' ? tx.spot : tx.chunk1);
  // the task line: this take's, or the announced next one's while its line is on screen
  const hft = up?.ft ?? ft;
  const htask = hft.task ?? task;
  const hbpm = up && htask && !hft.pre ? (ownBase ? (ownCtl?.bpm ?? htask.tempo) : htask.tempo) : bpm;
  const preLabel = hft.pre === 'probe' ? (he ? 'קריאה ראשונה, בלי טמפו' : 'Read it through, no tempo') : hft.pre === 'hands-R' || hft.pre === 'hands-L' ? `${partAlone(inst, hft.pre === 'hands-R' ? 'R' : 'L', lang)}, ${he ? 'בלי טמפו' : 'no tempo'}` : hft.pre === 'rubato' ? `${together(inst, lang)}, ${he ? 'לאט, בלי טמפו' : 'slowly, no tempo'}` : null;
  const memLabel = hft.memory === 'start' ? (he ? 'מהזיכרון, מנקודה אקראית' : 'From memory, a random start') : hft.memory === 'run' ? (he ? 'מהזיכרון, כל היצירה' : 'From memory, the whole piece') : null;
  const focus = task ? flow.chunks[plan.chunks.find((c) => plan.order.includes(c.id) && task.from >= c.from && task.from <= c.to)?.id ?? '']?.music?.focus : undefined;
  // (a learned piece stays at its last stage while it adds its ornaments: the step's untimed take is no step back)
  const strip = <StageStrip now={plan.done || (ft.stage === 'review' && !task) ? 'review' : ft.stage} lang={lang} inst={inst} named={!(task && (memLabel ?? preLabel))} />;
  const head = (
    <header className="screen-head">
      <button className="icon-btn" onClick={back} aria-label={tx.back}>
        <Icon k="back" />
      </button>
      {lib && (
        <span className="pc-portrait">
          <ComposerPortrait k={lib.composerKey} size={32} />
        </span>
      )}
      {/* §6.7: the title in two lines at most (20 px), the composer, catalogue and level in a 13 px line under it */}
      <div className="pc-title">
        <h1 dir="auto" className="fit-title" data-title-len={titleLen(p.title)}>
          <TitleText text={p.title} />
        </h1>
        {(p.composer || lib?.catalogue) && (
          // no level here (the state line under the strip says the credited level). The composer and the catalogue are
          // two flex items (kit.css .pc-meta): an LTR catalogue inside one Hebrew run kept losing its start ("V Anh.
          // 114") to the bidi order and the clip; now the catalogue is always whole and only the composer may ellipsize
          <div className="pc-meta" dir={he ? 'rtl' : 'ltr'} data-piece-meta="1">
            <span className="pc-meta-row">
              {p.composer && (
                <span className="pc-composer" title={p.composer} data-truncate="end">
                  {p.composer}
                </span>
              )}
              {lib?.catalogue && catalogueText(lib, lang) && (
                <span className="pc-cat" data-piece-cat="1">
                  <bdi dir="ltr">{catalogueText(lib, lang)}</bdi>
                </span>
              )}
            </span>
          </div>
        )}
      </div>
      <BetaPill lang={lang} when={!!inst.beta} data-piece-beta="1" />
      <ReportButton />
    </header>
  );

  const repLine = (
    <p className="pc-rep" data-piece-rep={repLines.kind} dir="auto">
      {repLines.state}
    </p>
  );
  // AUDIT-UNIFY step 7: where a new piece starts and why (the profile prior), until its first take or a measured free pass
  const startLine = plan.prior && !plan.log.length && !plan.chunks.some((c) => c.free) ? priorLine(plan.prior, lang) : null;
  // Stage 0: meet the piece — the map, the target, a listen; one tap opens the work
  if (ft.stage === 'meet') {
    const drillLinks = onDrill ? linkLines(linksOfPiece(sp, linkReach)) : [];
    const segs = plan.order.map((id) => plan.chunks.find((c) => c.id === id)!).sort((a, b) => a.from - b.from);
    return (
      <main className="panel-screen pieces pc-practice cl-meet" data-piece-practice={sp.id} data-piece-meet="1">
        {head}
        {strip}
        {repLine}
        {/* owner 2026-12-14: a piece an exam board lists — the tag opens to the source as given */}
        {lib && <SyllabusSource id={lib.id} own={lib.levelSource} lang={lang} />}
        {levelNote.teacher && (
          <p className="pc-rep-teacher" data-piece-teacher="1" dir="auto">
            {levelNote.teacher}
          </p>
        )}
        {levelNote.est && <EstLevel est={levelNote.est} lang={lang} />}
        {soft ? (
          <p className="pc-rep-soft" data-piece-soft="1" dir="auto">
            {soft}
          </p>
        ) : (
          repLines.need && (
            <p className="pc-rep-need" data-piece-rep-need="1" dir="auto">
              {repLines.need}
            </p>
          )
        )}
        <section className="set-card">
          <p className="field-hint" dir="auto">
            {p.bars.length} {tx.bars} · {tx.tempo} <bdi dir="ltr">{plan.target}</bdi>
          </p>
          {startLine && (
            <p className="field-hint" data-piece-prior={plan.prior!.basis} dir="auto">
              {startLine}
            </p>
          )}
          {/* owner 2026-12-07: a section of the teacher's score — the target tempo is the teacher's */}
          {sp.assigned && (
            <p className="field-hint" data-piece-assigned={sp.assigned.id}>
              {he ? 'קטע שהמורה הטיל/ה, בטמפו היעד של המורה' : "Assigned by your teacher, at your teacher's target tempo"}
              {sp.assigned.className ? <> · <bdi>{sp.assigned.className}</bdi></> : null}
            </p>
          )}
          {lib?.excerpt && <p className="field-hint" dir="auto">{lib.excerpt[lang]}</p>}
          {/* library-ui spec: a piece not yet compared note by note with an early print stays listed; only its page says so */}
          {lib?.editionCheck === 'unverified-edition' && (
            <p className="field-hint" data-piece-edition-note={lib.id}>
              {he ? 'התווים האלה עוד לא הושוו תו אחר תו למהדורה מודפסת מוקדמת.' : 'These notes are not yet compared note by note with an early printed edition.'}
            </p>
          )}
          {/* a CC BY edition's credit line, wherever the piece is shown (the credits page lists them all) */}
          {lib?.attribution && (
            <p className="field-hint cl-credit" dir="ltr" data-piece-credit={lib.id}>
              {lib.attribution}
            </p>
          )}
          {/* SPEC-REPERTOIRE-READING §2.9 (c), P4: the piece's technique passages, each = a drill, one tap into it (the
              passage's key); at most 3, trouble passages first */}
          {onDrill && drillLinks.length > 0 && (
            <>
              <h2 className="cl-sub">{he ? 'טכניקה ביצירה' : 'Technique in this piece'}</h2>
              <ul className="pc-links" data-piece-links={drillLinks.length}>
                {drillLinks.map((l) => {
                  const bars = barLabel(p, l.from, l.to, lang);
                  return (
                    <li key={`${l.levelId}|${l.key}|${l.minor}`}>
                      <button type="button" className="pc-link" onClick={() => onDrill(l.levelId, l.key, l.minor)} data-piece-link={l.levelId} data-piece-link-tag={l.tag} data-piece-link-tier={l.tier} data-piece-link-key={l.key} data-piece-link-trouble={l.trouble ? '1' : undefined}>
                        <span className="pc-link-text">
                          <span className="pc-link-what">
                            {TECHNIQUE_NAME[l.tag][lang]} {he ? 'ב־' : 'in '}
                            <bdi dir="ltr">{chordKeyName(l.key, l.minor)}</bdi>
                          </span>
                          <span className="pc-link-bars">
                            {bars.charAt(0).toUpperCase() + bars.slice(1)} · {levelWord(l.tier, lang)}
                          </span>
                        </span>
                        <LineIcon k="chev" size={16} className="c2-chev" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <h2 className="cl-sub">{he ? 'המפה' : 'The map'}</h2>
          {/* the map as a proportional strip (no text in the segments: labels never fit a long piece), one caption below */}
          <ol className="cl-map" data-piece-map={segs.length} aria-label={he ? 'מפת הקטעים' : 'The parts of the piece'}>
            {segs.map((c) => (
              <li key={c.id} className={c.kind === 'spot' ? 'spot' : ''} style={{ ['--w' as string]: c.to - c.from + 1 }} title={`${barLabel(p, c.from, c.to, lang)}${c.kind === 'spot' ? ` · ${tx.spot}` : ''}`}>
                <span className="sr-only">{barLabel(p, c.from, c.to, lang)}{c.kind === 'spot' ? ` · ${tx.spot}` : ''}</span>
              </li>
            ))}
          </ol>
          <p className="field-hint cl-map-cap" data-piece-map-cap="1">
            {he ? `${segs.length} קטעים` : `${segs.length} parts`}
            {segs.filter((c) => c.kind === 'spot').map((c) => <span key={c.id}> · {tx.spot}: <bdi dir="ltr">{barLabel(p, c.from, c.to, lang)}</bdi></span>)}
          </p>
          <p className="field-hint">{flexible ? (he ? 'יצירה גמישה: הזמן נמדד לפי הטמפו שלכם, עם רובטו.' : 'A flexible piece: timing follows your own tempo, rubato allowed.') : he ? 'הזמן נמדד לפי הקליק.' : 'Timing follows the click.'}</p>
          {/* SPEC-REPERTOIRE-READING §3.1 / §6 (P5): "Read it first" comes first — the first read-through of each passage
              counts for reading; listening first stays allowed and costs only that credit */}
          <div className="cl-meet-go">
            <HearButton drill={whole} bpm={plan.target} lang={lang} first={!flow.heard} onPlay={() => {
                if (flow.heard) return;
                const fl = heardOnMeet(flow);
                setFlow(fl);
                save(plan, fl);
              }} />
            <button className="btn primary" onClick={() => after(plan, meet(flow, !flow.heard), null)} data-piece-meet-start="1" data-piece-read-first={flow.heard ? undefined : '1'}>
              {flow.heard ? (he ? 'להתחיל' : 'Start') : he ? 'לקרוא קודם' : 'Read it first'}
            </button>
          </div>
          <p className="field-hint cl-read-note" data-piece-read-note={flow.heard ? 'heard' : 'read'} dir="auto">
            {flow.heard ? (he ? 'אחרי האזנה, הקריאה הראשונה כבר לא נספרת כקריאה מהדף.' : 'After listening, the first read no longer counts as sight-reading.') : he ? 'קריאה ראשונה נספרת לקריאה מהדף.' : 'Your first read counts for sight-reading.'}
          </p>
        </section>
        <ScoreView piece={view} octaveClef={inst.notation.octaveClef} cursorBeat={null} activeBar={null} rangeFrom={segs[0]?.from ?? 0} rangeTo={segs[0]?.to ?? 0} />
      </main>
    );
  }
  const memoryBtn = memoryOpen(plan) && !flow.memory.session && (
    <Button size="sm" variant="ghost" className="cl-memory" onClick={() => after(plan, startMemory(p, plan, flow, new Date()), null)} data-memory-start="1">
      {flow.memory.earned ? (he ? 'שוב מהזיכרון' : 'From memory again') : he ? 'לנסות מהזיכרון' : 'Try from memory'}
    </Button>
  );
  // SPEC-LEVELS-BY-COMBINATION §6.4: the learned page's offer line and the Variants row (never during a coach run: only
  // on the learned page and the learned celebration, never between takes)
  const pvVariants = vp ? (
    <>
      <VariantOfferCard offers={pvOffers} pieceKey={vp.key} lang={lang} onPlay={(o) => (setPvLast(null), setVariant(o))} />
      <VariantHistory played={pvPlayed} lang={lang} />
    </>
  ) : null;
  // §6.4 the variant take: its own screen (the section, its marks and legend, the shared take, the report)
  if (variant && pvDrill && vp)
    return <VariantTake lang={lang} title={lib ? lib.title[lang] : pFull.title} piece={pFull} drill={pvDrill} offer={variant} cal={cal} onBack={() => (setVariant(null), setPvLast(null))} onTake={variantTake} last={pvLast} />;
  // owner 2026-12-13 (the one-performance rule): the piece just learned — the celebration and what comes next
  const donePanel = doneNow && (
    <>
    <PieceDone
      lang={lang}
      title={lib ? lib.title[lang] : p.title}
      composer={lib ? lib.composer[lang] : p.composer}
      tempo={doneNow.tempo}
      target={doneNow.target}
      mark={doneNow.mark ?? 'learned'}
      both={!!doneNow.both}
      credit={doneCredit}
      marks={layersOf(pending.current?.pl ?? plan).length ? (pending.current?.pl ?? plan) : null}
      layers={layersOf(pending.current?.pl ?? plan)}
      open={secondMarkOpen(pending.current?.pl ?? plan, pFull, lang, hasMidi)}
      onLayer={layersOpen(pending.current?.pl ?? plan) ? addOrn : undefined}
      next={nextPicks}
      variants={pvVariants}
      kept={keptInRepertoire(pending.current?.pl ?? plan)}
      onOpen={(libId) => {
        closeOut();
        if (onOpenLib) onOpenLib(libId);
        else onBack();
      }}
      onKeep={keep}
      // SPEC-SESSION-FRAME: the celebration first, then the session's EXIT (its Done leaves); nothing played: leave
      onContinue={hasTakes() ? () => (setDoneNow(null), summary ? undefined : endSession()) : leave}
    />
    {/* the level this piece raised, once: the shared session-end moment (also on the session's exit frame) */}
    <ExitLevelUp lang={lang} />
    </>
  );
  // SPEC-SESSION-FRAME: EXIT (the session's debrief, or the last session on opening) and ENTRY (a new session's plan) are
  // whole screens; the piece learned shows its celebration first (PieceDone), then EXIT
  if (summary && !doneNow) {
    const pb = !summary.stale && !plan.done ? practiseBars(summary.data.weak) : [];
    const b0 = pb.length ? barLabel(p, pb[0], pb[0], 'en').replace(/^bar /, '') : '';
    return (
      <SessionFrame
        mode="exit"
        frame={summary.frame}
        lang={lang}
        stale={summary.stale}
        streak={summary.streak}
        onBack={summary.stale ? carryOn : leave}
        onDone={summary.stale ? carryOn : leave}
        practise={pb.length ? { label: { en: `Practice bar ${b0}`, he: `לתרגל את תיבה ${b0}` }, go: practise } : null}
        offPlan={summary.stale ? null : <SessionOffNote module="piece" lang={lang} show={noteAudience()} pieceName={(id) => (id === sp.id ? frameTitle[lang] : pieceName?.(id) ?? id)} />}
      />
    );
  }
  if (entry && entryFrame && !doneNow && !summary) return <SessionFrame mode="entry" frame={entryFrame} lang={lang} onBack={leave} onStart={startEntry} />;
  /** The bar the last take missed most, as written against as played (a Listen button): beside the toast while the result waits
   *  (owner 2026-12-20: it moved from its own line under the score's header into the toast, so nothing pushes the score down). */
  const barCmp =
    missBar && !running && marks
      ? (() => {
          // the bar as written, then what the take played in it (the wrong notes as played, the missed ones left out)
          const written = inst.drill(chunkDrill(p, sp.id, missBar.bar, missBar.bar, missBar.bpm));
          const idx = p.notes.map((n, i) => [n, i] as const).filter(([n]) => n.bar === missBar.bar).map(([, i]) => i);
          const mineNotes = written.notes.flatMap((n, k) => {
            const mk = marks.get(idx[k]);
            if (mk === 'missed') return [];
            const pl = mk === 'wrong' ? played?.get(idx[k]) : undefined;
            return pl?.length ? pl.map((x) => ({ ...n, pitch: x + (inst.notation.written ?? 0) })) : [n];
          });
          const mine = { ...written, itemId: `${written.itemId}:mine`, notes: mineNotes };
          return <BarCompareButton written={written} mine={mine} bpm={missBar.bpm} lang={he ? 'he' : 'en'} label={barLabel(p, missBar.bar, missBar.bar, he ? 'he' : 'en').replace(/^./, (c) => c.toUpperCase())} />;
        })()
      : null;
  /** Hands apart (hostile review 6): after two failed takes of one part the strip OFFERS one hand alone, the hand with the wrong notes
   *  first. Nothing switches by itself: the bars and the tempo stay the coach's, and a take of the hand never enters the plan. */
  const handsBothHere = !!inst.hands && !!task && !ft.pre && !ft.memory && twoHands(p, task.from, task.to);
  const handsAsk = handsBothHere && waiting && !running && !chosenHand && result ? handsOffer(hs, { hands: !!inst.hands, both: handsBothHere }) : null;
  // (the bars the next take is on: the strip's own "Next", not the failed take's, when the coach narrowed them)
  const offerBars = task ? handsOfferBars(task, result?.next ?? null) : null;
  const handsBtn = handsAsk && task && offerBars ? (
    <Button size="sm" variant="ghost" onClick={() => setHs(handsPick(hs, handsAsk.hand, true))} data-piece-hands-offer={handsAsk.hand}>
      {bidiLine(`${partAlone(inst, handsAsk.hand, he ? 'he' : 'en')}, ${barLabel(p, offerBars.from, offerBars.to, he ? 'he' : 'en')}`, he ? 'he' : 'en')}
    </Button>
  ) : null;
  /** The player's own choice, always there on a passage written for two hands: both, right or left (the Listen sheet's control, shorter words). */
  const handsPickBar = handsBothHere ? (
    <Segmented
      size="sm"
      label={he ? 'ידיים' : 'Hands'}
      value={hs.pick ?? 'both'}
      onChange={(v) => !running && setHs(handsPick(hs, v === 'both' ? null : (v as PartHand), false))}
      options={[
        { id: 'both', label: he ? 'שתיים' : 'Both', disabled: running },
        { id: 'R', label: he ? 'ימין' : 'Right', disabled: running },
        { id: 'L', label: he ? 'שמאל' : 'Left', disabled: running },
      ]}
      data-piece-hands-pick={hs.pick ?? 'both'}
    />
  ) : null;
  /** The one Pause / Resume button (owner 2026-12-21): ONE button, ONE place, it toggles Pause <-> Resume (icon + label, the kit
   *  Button) — it never moves to another spot of the screen on Pause. It is the first line of the screen (the compact pill in
   *  the take frame's top corner). */
  // (the kit's TakeToggle: the one Pause / Resume of every take frame, design harvest 2026-12-21)
  const stripOn = !paused && rest === 'closed' && !running && (waiting || (talking && !!toast));
  const toggleBtn = paused ? (
    <TakeToggle paused lang={he ? 'he' : 'en'} onToggle={resume} className="pc-toggle pc-resume" data-piece-toggle="paused" data-piece-resume="1" autoFocus />
  ) : (
    <TakeToggle paused={false} lang={he ? 'he' : 'en'} onToggle={pause} className="pc-toggle pc-pause" data-piece-toggle="running" data-piece-pause="1" />
  );
  /** End session (the summary after any take; with no take yet there is nothing to sum up: leave) — only while paused. */
  const endBtn = (
    <Button size="md" variant="ghost" className="pc-end" onClick={back} data-piece-end="1">
      {he ? 'לסיים את התרגול' : 'End session'}
    </Button>
  );
  /** Paused inside the take frame (not listening): the tempo stepper sits on the top line, in the tempo readout's place. */
  const topStep = paused && !!pausedFrame && !listening && !(untimed && wait) && !!ownCtl && ownCoach > 0;
  const pauseBar = (
    <div className={`pc-pausebar ${TF_KEEP}${paused ? ' on' : ''}`} data-piece-pausebar={paused ? 'paused' : 'running'}>
      {toggleBtn}
      {/* paused inside the take frame, End session takes the slot the take / wait block leaves (below), the toggle stays put */}
      {paused && !pausedFrame && endBtn}
    </div>
  );
  return (
    <main className={`panel-screen pieces pc-practice${task && drill && !summary && !doneNow ? ` pc-fit ${TF}` : ''}`} data-piece-practice={sp.id} data-flow-stage={ft.stage}>
      {head}
      {/* §2.7 the repertoire line beside the stage strip (no extra height on an exercise screen) */}
      <div className="pc-striprow">
        {strip}
        <p className="pc-rep pc-rep-in" data-piece-rep={repLines.kind} dir="auto" title={repLines.state}>
          {repLines.short}
        </p>
      </div>
      {/* the summary draws its own before → now map; one share of the piece everywhere (playable bars, §5) */}
      {/* 2026-12-09 (owner review: a cell per bar read as a barcode on a 55-bar piece; then dots over a strip with an
          underline and a pink mark still read as one): ONE thin proportional strip — the share of playable bars in a
          light tone and the passage of this take in the accent, inside the bar; nothing above or under it */}
      {!summary && !doneNow && (
        <Where className="pc-prog" done={playable} now={task && !(task.from === 0 && task.to >= p.bars.length - 1) ? { from: task.from / Math.max(1, p.bars.length), to: (task.to + 1) / Math.max(1, p.bars.length) } : null} label={`${Math.round(playable * 100)}% ${tx.progress}`} data-piece-prog={Math.round(playable * 100)} />
      )}
      {/* owner 2026-12-18: the line follows the live task (what the score shows now: the next passage while Toni speaks) — "Last stage"
          only over a real whole-piece run; a take of bars 25–28 reads "Whole piece ♩101 of ♩120 · now bars 25–28" */}
      {!summary && !doneNow && !running && stageLine && (
        <p className="pc-stage-last field-hint" dir="auto" data-piece-last-stage={stageLine.stage} data-stage-line={stageLine.kind}>
          {stageLine.kind === 'last' ? (he ? 'שלב אחרון: כל היצירה בטמפו, ' : 'Last stage: the whole piece to tempo, ') : he ? 'כל היצירה ' : 'Whole piece '}
          <bdi dir="ltr">{`♩${stageLine.tempo}`}</bdi>
          {he ? ' מתוך ' : ' of '}
          <bdi dir="ltr">{`♩${stageLine.target}`}</bdi>
          {stageLine.remaining && <> · {stageLine.remaining}</>}
          {stageLine.bars && (
            <>
              {' · '}
              {he ? 'עכשיו ' : 'now '}
              {'text' in stageLine.bars ? stageLine.bars.text : <>{stageLine.bars.word} <bdi dir="ltr">{stageLine.bars.range}</bdi></>}
            </>
          )}
        </p>
      )}
      {donePanel ? (
        donePanel
      ) : !task || !drill ? (
        <div className={vp ? 'pv-learned-cols' : undefined} data-pv-learned-page={vp ? '1' : undefined}>
        <div className={vp ? 'pv-col-main' : undefined}>
        {vp && <LearnedLine tempo={plan.target} at={learnedAt} lang={lang} />}
        {pvVariants}
        <section className="set-card">
          {line && <p className="pc-coach">{line}</p>}
          {!vp && <p>{tx.done}</p>}
          {/* owner 2026-12-13 (ornaments: two marks), SPEC-PIECE-TOUCH §5: both marks of a piece with a second-mark layer,
              what is still open, their legend, and the way on */}
          {plan.done && layersOf(plan).length > 0 && (
            <>
              <MarksStatus plan={plan} lang={lang} open={secondMarkOpen(plan, pFull, lang, hasMidi)} />
              <MarksLegend lang={lang} />
              {layersOpen(plan) && (
                <Button size="sm" variant="tonal" onClick={addOrn} data-piece-add-orn="1" data-piece-add-layer={layersOf(plan).join(' ')}>
                  {layerGo(layersOf(plan), lang)}
                </Button>
              )}
            </>
          )}
          {flow.memory.earned && (
            <p className="field-hint" data-memory-earned={flow.memory.earned}>
              {he ? 'סימון זיכרון' : 'Memory mark'}: <span dir="ltr">{flow.memory.earned}</span>
            </p>
          )}
          {keptInRepertoire(plan) ? (
            <p className="field-hint" data-next-review={maintOf(plan)!.due}>
              {tx.nextReview}: <span dir="ltr">{maintOf(plan)!.due}</span>
            </p>
          ) : (
            plan.done && (
              // owner 2026-12-13: a learned piece left out of the repertoire can join its light maintenance list later
              <Button size="sm" variant="ghost" onClick={keep} data-piece-keep="1">
                {he ? 'לשמור ברפרטואר שלי' : 'Keep it in my repertoire'}
              </Button>
            )
          )}
          {memoryBtn}
        </section>
        </div>
        {vp && nextPicks.length > 0 && (
          <div className="pv-col-side">
            <PieceNextCard next={nextPicks} lang={lang} onOpen={(libId) => (closeOut(), onOpenLib ? onOpenLib(libId) : onBack())} />
          </div>
        )}
        </div>
      ) : (
        <>
          {/* owner 2026-12-05: every take starts by itself, so a clear way out — a big Pause inside the exercise
              (Space / Esc too); paused: Resume (count-in again) or End session (the summary, never the main menu) */}
          {rest === 'closed' && pauseBar}
          {!paused && <div ref={setGateHost} className={`pc-gate-slot ${TF_KEEP}`} data-gate-slot="1" />}
          <TakeLine className={`pc-task ${TF_KEEP}`} what={memLabel ?? preLabel ?? kindLabel(htask!)}>
            {/* 2026-12-10: the line takes the language's direction (an LTR span read "96 / 115 = ♩ • ⁨17–16⁩ תיבות" in
                Hebrew: the numbers after a Hebrew word ran right to left); the range and the tempo are isolated runs */}
            <span dir={he ? 'rtl' : 'ltr'}>
              {/* owner 2026-12-04/05: a played-out repeat is named in playing order ("bars 13–16, then back to 1–5",
                  "bars 1–4, 2nd time"), never a silent jump back to the start */}
              {/* 2026-12-09 one line (the round and review runs named every repeat in three lines): the whole piece is
                  "Whole piece"; a passage keeps its playing-order label, clipped to one line, full text as the title */}
              <span data-piece-range="1" data-piece-repeat={repeatOf(plan, p, htask!.chunk) || hasJump(p, htask!.from, htask!.to) || passOf(p, htask!.from) > 1 ? '1' : undefined} title={barLabel(p, htask!.from, htask!.to, lang)}>
                {htask!.from === 0 && htask!.to >= p.bars.length - 1 ? (he ? 'כל היצירה' : 'Whole piece') : he ? ltrRuns(barLabel(p, htask!.from, htask!.to, lang)) : barLabel(p, htask!.from, htask!.to, lang)}
              </span>
              {/* 2026-12-09: a wait-mode pass has no tempo (its label says "no tempo"): no "♩ = 56" beside it */}
              {!((up ? !!hft.pre : untimed) && wait) && (
                <>
                  {' '}
                  <span className="pc-sep">·</span>{' '}
                  <bdi dir="ltr" className={topStep ? 'pc-top-tempo' : undefined}>
                    {/* owner 2026-12-21: paused, the tempo stepper takes the readout's place on this line (it floated over bar 1) */}
                    {topStep ? <OwnTempo lang={lang} plan={ownCtl!} coach={ownCoach} steps={ownSteps} onSteps={setOwnSteps} running={running} className="pc-own pc-own-top" /> : `${tx.tempo} ${hbpm}`}
                    {/* coordinator 2026-12-08: inside the trouble spot the number climbed to is the spot's own target (the
                        piece's working tempo), not the piece's final goal */}
                    <small data-piece-goal="piece"> / {plan.target}</small>
                  </bdi>
                </>
              )}
            </span>
            {fullRun && nr && !paused && !up && (
              <Chip on={noRep} onClick={() => !running && setNoRep((x) => !x)} data-piece-norep={noRep ? '1' : '0'}>
                {he ? 'בלי חזרות' : 'No repeats'}
              </Chip>
            )}
            {/* 2026-12-08: the trouble spot's untimed pass is an offer — one tap goes straight to the loop in time; playing
                starts the untimed pass (hands-free) */}
            {task.spot === 'free' && !paused && !up && (
              <Button size="sm" variant="ghost" className="pc-spot-skip" onClick={skipFree} data-spot-skip="1">
                {he ? 'לנגן בקצב' : 'Play in time'}
              </Button>
            )}
          </TakeLine>
          {/* one row: the learner's own tempo and Listen (2026-12-13: the take screen keeps its height) */}
          <div className={`pl-line${paused && pausedFrame ? ` pl-over ${TF_KEEP}${listening ? '' : ' pl-paused'}` : ''}`}>
            {/* SPEC-PRACTICE-LOOP §3.7: the learner's own tempo — always there (owner 2026-12-11): a tap during a take shows
              "next ♩88" and applies to the next take; a held stage says why */}
            {ownCtl && ownCoach > 0 && !topStep && <OwnTempo lang={lang} plan={ownCtl} coach={ownCoach} steps={ownSteps} onSteps={setOwnSteps} running={running} className="pc-own" />}
            {!(paused && pausedFrame) && handsPickBar}
            {/* owner 2026-12-13: Listen to the task's bars (or any range / the whole piece, from the bar picker), at the
              task's tempo or slower, a hand or both, once or looped — always there between takes */}
            {!ft.memory && (
              <PieceListen
                startKey={listenGo}
                piece={p}
                pieceId={sp.id}
                from={task.from}
                to={task.to}
                bpm={untimed && wait ? slow : bpm}
                lang={lang}
                heard={(b) => heardBar(flow, b)}
                busy={running}
                onPlaying={setListening}
                onRange={setListenRange}
                onBeat={(b) => {
                  listenBeat.current = b;
                  tint(b === null ? null : b - fromStart.current);
                }}
                onListen={(a, z) => {
                  // SPEC-REPERTOIRE-READING §3.1: a heard passage's next take is practice, not a reading attempt (and never
                  // by ear: the score is on screen); piece progress is untouched (piece/listen.ts)
                  let fl = recordListen(plan, flow, a, z);
                  if (listenNoteDue(fl)) {
                    setListenLine(listenNoteLine(barLabel(p, a, z, lang), lang, a === z));
                    fl = listenNoteShown(fl);
                  }
                  setFlow(fl);
                  save(plan, fl);
                }}
              />
            )}
          </div>
          {listenLine && !running ? (
            <p className="field-hint pl-note" data-piece-listen-note="1" dir="auto">
              {he ? ltrRuns(listenLine) : listenLine}
            </p>
          ) : (
            !ft.memory &&
            !paused &&
            listenCostsRead(plan, flow, task.from, task.to) && (
              // SPEC-REPERTOIRE-READING §3.1: Listen before a passage's first read-through costs its reading credit
              <p className="field-hint pl-note" data-piece-listen-cost="1" dir="auto">
                {he ? 'האזנה קודם: הקטע לא ייספר לקריאה' : 'Listening first: this passage won’t count for reading'}
              </p>
            )
          )}

          {startLine && !line && !paused && (
            <p className="field-hint" data-piece-prior={plan.prior!.basis} dir="auto">
              {startLine}
            </p>
          )}
          {/* 2026-12-08 (balanced): one reason line, and one small choice — these bars now, or after one run */}
          {task.bps && !paused && (
            <Reason
              className="pc-why"
              data-piece-why={task.bps.why}
              action={
                canDefer && (
                  <Button size="sm" variant="ghost" className="pc-defer" onClick={defer} data-piece-defer="1">
                    {he ? 'אחרי ניגון אחד' : 'After one run'}
                  </Button>
                )
              }
            >
                {/* owner 2026-12-10: the challenge is announced before its count-in, as the drills' tempo bar does */}
                {task.bps.chal ? (
                  <>
                    <span className="pc-chal" data-piece-challenge={task.tempo} {...(task.bps.chal.follow ? { 'data-piece-follow': task.bps.chal.follow } : {})}>
                      {/* 2026-12-11 screenshot review: the chip is the tempo ("Challenge: ♩82"), a follow-up too — the
                          words beside it and the coach line say the rest, once ("שוב קצת לאט יותר: ♩82" repeated both) */}
                      <bdi>{chalLabel(task.tempo, lang)}</bdi>
                    </span>{' '}
                    {/* (the bars are on the line above; the chip's words say what is at stake: one try, nothing lost) */}
                    {/* 2026-12-10 design pass: short enough that no word wraps alone at 320; a follow-up says it was close */}
                    {task.bps.chal.follow ? (he ? 'היה קרוב' : 'that was close') : he ? 'בלי מה להפסיד' : 'nothing to lose'}
                  </>
                ) : (
                  // (Hebrew: each bar range and tempo an isolated left-to-right run, as the task row above — 2026-12-11
                  // screenshot review: "(כמו תיבות 1–2)" read "2–1" in the right-to-left line)
                  bidiLine(whyLine(task, p, lang) ?? '', lang)
                )}
            </Reason>
          )}
          {/* while a challenge is the take, the gate line would repeat it (chalRun) or contradict it (tempoNext): one message */}
          {task.bps && !paused && gate && !task.bps.chal && (
            <p className="field-hint pc-gate" data-piece-gate="1" dir="auto">
              {keepRanges(gate)}
            </p>
          )}
          {ft.stage === 'music' && ft.musicNew && (
            <p className="field-hint cl-focus" data-music-focus={focus ?? ''}>
              {inst.id !== 'piano' ? (he ? `עכשיו גם המוזיקה: ${inst.musicWords.he}. המיקרופון מודד את הצלילים והזמן.` : `Now the music too: ${inst.musicWords.en}. The microphone grades the notes and the time.`) : hasMidi ? (musicStageLine(lvl, lang) ?? (he ? 'עכשיו גם המוזיקה: הדינמיקה, הארטיקולציה והפדל הכתובים.' : 'Now the music too: the written dynamics, articulation and pedal.')) : he ? 'המוזיקה נמדדת עם מקלדת MIDI; במיקרופון נמדדים הצלילים והזמן.' : 'The music layer is graded with a MIDI keyboard; the microphone grades notes and time.'}
            </p>
          )}
          {issue && (
            <p className="pc-issue" data-piece-issue="1" dir="auto">
              {issue}
            </p>
          )}
          {/* SPEC-PIECE-TOUCH §6: one touch line — the graded lines of the piece's level only, measured against the target with
              the bars, at most once a visit (the staff's strip marks stay without words between); a gross articulation miss
              named in stages 2–4 */}
          {touchLn && !running && lastTask && lastTask.from === task.from && lastTask.to === task.to && <TouchLines t={{ lines: [touchLn], marks: [] }} lang={lang} max={1} />}
          {ft.memory ? (
            <div className="cl-hidden" data-score-hidden="1">
              <p>{he ? 'התווים מוסתרים. נגנו מהזיכרון.' : 'The score is hidden. Play from memory.'}</p>
              {/* owner 2026-12-03: the whole passage, bar by bar, and where the take is in it */}
              <PassageBar bars={passageBars} source={passageSource} lang={he ? 'he' : 'en'} />
            </div>
          ) : (
            <ScoreView
              piece={view}
              octaveClef={inst.notation.octaveClef}
              cursorBeat={cursor === null ? null : cursor + (p.bars[task.from]?.start ?? 0)}
              activeBar={cursor === null ? null : Math.min(task.to, p.bars.findIndex((b) => b.start + b.beats > cursor + (p.bars[task.from]?.start ?? 0)))}
              part={{ from: preview?.from ?? task.from, to: preview?.to ?? task.to }}
              rangeFrom={listenRange?.from ?? preview?.from ?? task.from}
              rangeTo={listenRange?.to ?? preview?.to ?? task.to}
              marks={rawMarks}
              focusKey={gen}
              scrollKey={peek}
              toolsAlways
              toolsExtra={
                <Button size="sm" variant="ghost" className="pc-listen-take" onClick={() => (pause(), setListenGo((n) => n + 1))} icon={<Icon k="speaker" size={14} />} data-piece-listen-take="1">
                  {he ? 'להקשיב' : 'Listen'}
                </Button>
              }
              live={rawLive}
              played={toWritten(rawPlayed)}
              cursorSource={untimed && wait ? waitSource : cursorSource}
              fitNext
              repeats={repeatStyleFor(lib?.level)}
              lang={lang}
              {...(alongHand ? { greyHand: alongHand } : {})}
            />
          )}
          {/* owner 2026-12-21 (rule B): the card of the take that credited the piece, under the staff for the hold (Toni's line) — in the take
              frame's keep-list (TF_KEEP: the frame is held through the hold, and hides what it does not keep), never over the staff */}
          {credit && waiting && !running && !paused && <PieceCredit card={credit} lang={lang} />}
          {inst.notation.tab && !ft.memory && <PieceTab piece={p} from={task.from} to={task.to} lang={lang} />}
          {alongHand && !ft.memory ? <AlongLegend other={alongHand} lang={lang} graded={alongGraded} /> : null}
          {(last || (untimed && wait)) && !ft.memory && <MarkLegend lang={he ? 'he' : 'en'} />}
          {paused ? (
            // paused: no take is mounted, so nothing can count in, listen or start on a note
            pausedFrame ? (
              // inside the take frame: Resume / End session take the slot of the take / wait block (its measured height), so nothing moves
              <div className={`pc-paused pc-paused-slot ${TF_KEEP}`} data-piece-paused="1" aria-live="polite" style={{ minHeight: pausedFrame.slotH }}>
                {/* owner 2026-12-21: a locked tempo button or a miss hint says why here, in words (the stepper is on the top line) */}
                {topStep && ownCtl && <OwnNote lang={lang} plan={ownCtl} coach={ownCoach} steps={ownSteps} />}
                {/* hostile review 6b: the hands of the next take are chosen here, in Pause (the take frame hides the row they sit in) */}
                {handsPickBar}
                {endBtn}
                <span className="sr-only">{he ? 'בהשהיה' : 'Paused'}</span>
              </div>
            ) : (
              <p className={`pc-paused field-hint ${TF_KEEP}`} data-piece-paused="1" aria-live="polite">
                {he ? 'בהשהיה. להמשיך: רווח, או הכפתור למעלה.' : 'Paused. Resume with Space or the button above.'}
              </p>
            )
          ) : untimed && wait ? (
            <WaitMode
              key={`w-${task.chunk}-${ft.pre}-${gen}`}
              piece={p}
              from={task.from}
              to={task.to}
              {...(hand ? { hand } : {})}
              quiet={!line}
              lang={lang}
              onCursor={(b) => {
                waitBeat.current = b === null ? null : b + fromStart.current;
                tint(b);
              }}
              bpm={slow}
              onMarks={(mk, pl) => {
                waitMarks.current = mk;
                setMarks(mk);
                setPlayed(pl);
              }}
              onDone={(acc, stops, miss, log, both) => {
                waitBeat.current = null;
                tint(null);
                onPre(acc, (stops ?? 0) > 0, miss, log, both);
              }}
              onLeft={(acc, _stops, _miss, log) => onPreLeft(acc, log)}
            />
          ) : (
            <div className={`pc-take ${TF_KEEP}${waiting ? ' wait' : ''}`} aria-busy={waiting}>
              <DrillTake
                stops={stops}
                key={`${task.chunk}-${task.kind}-${bpm}-${ft.pre ?? ''}-${ft.memory ?? ''}-${gen}`}
                drill={drill}
                bpm={bpm}
                lang={lang}
                cal={cal}
                gateHost={gateHost}
                // owner 2026-12-13: the piece coach's own Listen (PieceListen, above the staff) replaces the take's
                hear={false}
                tempoShown
                autoStart={auto}
                hold={waiting || talking || paused || listening || restHolds(rest)}
                startOn={goNote}
                onCount={(on) => {
                  if (on) setRunning(true);
                  // Play pressed while Toni speaks (a brief): the take wins, Toni stops
                  if (on && speech.current) {
                    speech.current.abort();
                    setTalking(false);
                  }
                }}
                onBeat={(b) => {
                  // the take's end (−1): the bar tint keeps the last place (no jump back to the bar's start)
                  if (b < 0 && beatAt.current) setCursor(beatAt.current.beat);
                  beatAt.current = b >= 0 ? { beat: b, t: performance.now() } : null;
                }}
                liveMarks={!ft.memory && !untimed}
                onLive={(l) => {
                  const t = l && l.perNote.length ? scoreTake(p, task.from, l.perNote, l.extras) : null;
                  // owner 2026-12-21 (lag on a long piece): a tick whose marks and played heads are those already shown renders nothing
                  const sig = t ? takeSig(t) : '';
                  if (sig === liveSig.current) return;
                  liveSig.current = sig;
                  setLive(t?.marks);
                  setPlayedLive(t?.played);
                }}
                onDone={(m, pl, fr) => {
                  setRunning(false);
                  if (pausing.current) heldTake.current = () => onTake(m, pl, fr);
                  else onTake(m, pl, fr);
                }}
              />
            </div>
          )}
          {/* owner-approved 2026-12-23: the one result strip, over the take / wait block's place (its height, so the score never moves) */}
          {stripOn && (
            <div className={`pc-res ${TF_KEEP}`} data-piece-result={result && waiting ? 'take' : 'brief'}>
              <ResultStrip
                lang={he ? 'he' : 'en'}
                verdict={result && waiting ? result.w.verdict : 'void'}
                line={result && waiting ? result.w.line?.[he ? 'he' : 'en'] : toast}
                count={result && waiting ? result.w.count?.[he ? 'he' : 'en'] : null}
                note={result && waiting ? result.note : null}
                next={{ ask: result && waiting ? result.ask : null, how: waiting || auto ? 'auto' : 'wait', input: !hasMidi ? 'mic' : twoHandsOn(inst.id) ? 'keys' : 'strings', onGo: () => (next(), setGoNote((n) => n + 1)), label: he ? 'להתחיל' : 'Start', clock: (now) => (waiting ? (clock.current?.left(now) ?? null) : null) }}
              >
                {waiting && barCmp}
                {handsBtn}
              </ResultStrip>
            </div>
          )}
          {rest === 'open' && (
            // owner 2026-12-04: a rest is a question — nothing plays or moves on until it is answered
            <div className={`pc-rest-back ${TF_KEEP}`} data-rest-prompt="1">
              <div className="pc-rest" role="dialog" aria-modal="true" aria-labelledby="pc-rest-q">
                <p id="pc-rest-q">{he ? 'הפסקה קצרה?' : 'Take a break?'}</p>
                <div className="pc-rest-go">
                  <button className="btn ghost small" onClick={() => answerRest('stop')} data-rest-stop="1">
                    {he ? 'לעצור כאן' : 'Stop here'}
                  </button>
                  <button className="btn primary small" onClick={() => answerRest('continue')} data-rest-continue="1" autoFocus>
                    {he ? 'להמשיך' : 'Continue'}
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* paused: only Resume / End session (nothing else starts under the Paused screen) */}
          {paused ? null : ft.memory ? (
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
