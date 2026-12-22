// The Repertoire ladder on screen (docs/SPEC-REPERTOIRE-READING.md §6, §6.1, §2.7, §4.2): the "Toward Level N" shelf at
// the top of the classical library, the "Fills" line on a piece card, the piece page's state line, and Today's refresh
// card. Every figure comes from the one engine (progressView `repertoireArea`, engine/repLadder.ts); nothing is
// computed here. Design kit only; one short line per fact; no emoji; never a zero or a falling level.

import { useEffect, useState, type ReactNode } from 'react';
import { TitleText } from './BidiText';
import { libraryItem, libraryIdOf } from '../content/classicalLibrary';
import { posInLevel } from '../engine/library/levelStep';
import { COURSE_IDS, type CourseId } from '../engine/courses';
import { isPlacedLevel } from '../engine/workingLevel';
import { pieceShelf, piecesRowOf, repertoireArea, standardsLevel, type PieceSub } from '../engine/progressView';
import { tunesTracks } from '../engine/tunes/tunesTrack';
import { tunePassId, tuneStates } from '../engine/tunes/rank';
import { tuneIdOf } from '../engine/tunes/roles';
import { tuneStoreKey } from '../engine/tunes/takeStore';
import { standardById } from '../engine/standardsLib';
import { myStandards, type MyPieceRow } from '../engine/piece/continue';
import type { TrackId } from '../engine/styles';
import { repResults, withLearnedStandards, type RepBest, type RepCourse } from '../engine/repertoire';
import { pieceInstOfCourse, pieceKeyOf, repCtxOf, type RepPieceLike } from '../engine/repertoireArea';
import { reasonSegs, segsText } from '../engine/piece/creditCard';
import { creditedTier, DELTA, repStateOf, type CharClass, type RepState } from '../engine/piece/repState';
import { estimateWhy, type FreeK } from '../engine/piece/pieceDifficulty';
import { teacherLine } from '../engine/piece/teacherMarks';
import type { Piece } from '../engine/piece/score';
import { nextTierTempo, pieceNeedOf, refreshList, shelfOf, type Fill, type LadderPiece, type Shelf } from '../engine/repLadder';
import { CLS, needKindText, PieceCountLine, TUNE_FILL } from './pieceNeed';
import { AxisName } from './AxisName';
import { hasTracks } from '../engine/styles';
import { ETUDE_PART_NAME } from '../engine/etudes';
import { progressStores } from './courseProgress';
import { loadPieces, onPiecesSaved, type StoredPiece } from '../storage/pieceStore';
import { Button, Card, GroupLabel, IconButton, Pill, Row, RowIcon, Rows, Sheet, Num } from './kit';
import { LineIcon } from './LineIcon';
import { ComposerPortrait } from './ComposerPortrait';
import type { PieceInstrumentId } from '../engine/piece/instrument';
import type { Period } from '../engine/library/schema';
import { MAJOR_KEY_NAMES } from '../engine/keyNames';
import { countNoun } from '../engine/plural';
import { levelLabel } from '../engine/levelLabel';

type Lang = 'en' | 'he';

/** The classical library's remembered view (sessionStorage, per instrument): composer, search, filters. */
export const LIBRARY_VIEW_KEY = 'toneturn.library.view';

/** The course whose pieces are this piece instrument's (the registry's piece source; a stored piece without one is piano). */
export const courseOfInstrument = (inst: PieceInstrumentId | string | undefined): CourseId | null => COURSE_IDS.find((c) => pieceInstOfCourse(c) === (inst || 'piano')) ?? null;

const KEY_NAMES = MAJOR_KEY_NAMES;
export const keyName = (pc: number | null | undefined): string | null => (pc === null || pc === undefined ? null : KEY_NAMES[((pc % 12) + 12) % 12]);

/** SPEC-AREA-MEASURE §3.12: a piece with no class reads "Untagged" (it fills no class until tagged). */
/** A library piece's catalogue line beside its title. In English a catalogue that only repeats the title ("Wall Street
 *  Rag (1909)" under "Wall Street Rag", ignoring case and punctuation) shows just the year; in Hebrew the original
 *  title is kept (the card's title is the translation). */
export function catalogueText(it: { catalogue: string; title: { en: string; he: string }; published?: number }, lang: Lang): string {
  if (lang !== 'en') return it.catalogue;
  const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const m = /^(.*?)\s*\((\d{4})\)\s*$/.exec(it.catalogue);
  const head = m ? m[1] : it.catalogue;
  if (!norm(head) || norm(head) !== norm(it.title.en)) return it.catalogue;
  return m ? m[2] : it.published ? String(it.published) : '';
}
/** A library period's name (the library's period filter, the cards' style label). */
export const PERIOD: Record<Period, { en: string; he: string }> = {
  renaissance: { en: 'Renaissance', he: 'רנסנס' },
  baroque: { en: 'Baroque', he: 'בארוק' },
  classical: { en: 'Classical era', he: 'התקופה הקלאסית' },
  romantic: { en: 'Romantic', he: 'רומנטי' },
  impressionist: { en: 'Impressionist', he: 'אימפרסיוניסטי' },
  modern: { en: 'Early modern', he: 'מודרני מוקדם' },
  'jazz-roots': { en: 'Jazz roots', he: 'שורשי הג׳אז' },
};
/** A card's character label. Class C ("another style") names the record's own period when it has one ("Jazz roots" on
 *  a rag, owner 2026-12-09), never the bare "Other style"; the filters and the tag picker keep the class names. */
export const clsName = (c: CharClass | undefined, lang: Lang, period?: string): string =>
  c === 'C' && period && period in PERIOD ? PERIOD[period as Period][lang] : c ? CLS[c][lang] : lang === 'he' ? 'ללא תיוג' : 'Untagged';

/** Level N in words; Level 0 reads "First steps" (never a zero). */
export const levelWord = levelLabel;

/** One thing a piece fills. On a piece's own line class C names the piece's period ("Fills: Romantic"), as its card
 *  label does (clsName): never "other style" for a piece whose record has a period. */
export function fillName(f: Fill, target: number, lang: Lang, period?: string): string {
  const he = lang === 'he';
  if (f === 'level') return levelWord(target, lang);
  if (f === 'key') return he ? 'סולם חדש' : 'new key';
  if (f === 'period') return he ? 'תקופה חדשה' : 'new period';
  if (f === 'C' && period && period in PERIOD) return he ? PERIOD[period as Period].he : PERIOD[period as Period].en;
  if (f === 'fingers' || f === 'figures') return ETUDE_PART_NAME[f][lang];
  if (f === 'improv-rh' || f === 'melody') return TUNE_FILL[f][lang];
  return he ? CLS[f].he : CLS[f].en.toLowerCase();
}
/** "Fills: lyrical · new key" (one line); `period` is the piece's own. */
export const fillsLine = (fills: Fill[], target: number, lang: Lang, period?: string): string => `${lang === 'he' ? 'משלימה' : 'Fills'}: ${fills.map((f) => fillName(f, target, lang, period)).join(' · ')}`;

/** What is still missing at the target, in words (the one wording, ui/pieceNeed.tsx). */
const missingText = (m: Shelf['missing'][number], s: Shelf, lang: Lang): string => needKindText(m, { target: s.target, parts: s.parts, have: s.have, present: s.present }, lang, 'pieces');

// ───────── the data ─────────

export interface Ladder {
  course: CourseId;
  level: number | null;
  shelf: Shelf | null;
  refresh: LadderPiece[];
  pieces: LadderPiece[];
}

const essentialOrder = (exId: string): number => (libraryItem(libraryIdOf(exId.replace(/^rep:/, '')) ?? '')?.essential ? 0 : 1);
/** Owner 2026-12-13: the easier piece of a level first (engine/library/levelStep.ts), 0 … 1; 0.5 for an own piece. */
const placeOrder = (exId: string): number => {
  const it = libraryItem(libraryIdOf(exId.replace(/^rep:/, '')) ?? '');
  return it ? posInLevel(it) : 0.5;
};

/** The ladder of a course from the stored pieces (the one engine; the synced records from the axis store). */
export function ladderOf(course: CourseId, pieces: readonly RepPieceLike[], now = Date.now(), track?: TrackId): Ladder | null {
  const a = repertoireArea(course, { ...progressStores(), pieces, now, ...(track ? { track } : {}) });
  if (!a) return null;
  const lastAt = new Map(pieces.map((sp) => [pieceKeyOf(sp), sp.plan.log?.length ? sp.plan.log[sp.plan.log.length - 1].at : null]));
  const lp: LadderPiece[] = a.inp.pieces.map((p) => ({ key: p.key, ...(p.libId ? { libId: p.libId } : {}), state: p.state, lastAt: lastAt.get(p.key) ?? null }));
  // the caller's order (§6.1 ranking, after fills and nearness): a piece the learner is already learning first (it is
  // the one that will fill the slot), then the easier piece of its level (owner 2026-12-13), then the essential ones
  const learning = new Set(lp.filter((p) => p.state.state === 'learning').map((p) => `rep:${p.key}`));
  const order = (exId: string) => (learning.has(exId) ? 0 : 1 + placeOrder(exId) + 0.001 * essentialOrder(exId));
  // the Pieces sub-area's shelf (on the classical track Repertoire also needs Études: its own row, repTabLevels)
  const shelf = shelfOf(piecesRowOf(a.row), a.inp.exercises, a.passes, order, now, learning);
  return { course, level: a.row.level, shelf, refresh: refreshList(lp), pieces: lp };
}

/** A slot of a sub-area's bar toward its next level (owner 2026-12-20): a learned piece counted at the level, a piece
 *  under way that fills a slot, a slot still missing. */
export type RepSlot = 'done' | 'progress' | 'missing';
/** One sub-area row of a Repertoire tab: its level, its shelf toward the next level (repLadder shelfOf, with its picks) and
 *  the bar's slots read from that shelf. */
export interface RepSubRow {
  sub: PieceSub | 'standards';
  level: number | null;
  /** The level a placement gives Repertoire itself, when above `level` (shown hollow, never a level reached). */
  placed?: number;
  shelf: Shelf | null;
  slots: RepSlot[];
  /** The pieces behind the green slots, by short name. */
  counted: { id: string; title: { en: string; he: string } }[];
  /** This sub-area holds the Repertoire level (the level is the lower of the rows that do). */
  holds: boolean;
}
/** The slots of a shelf (no level logic of its own: the shelf's done / have / need / picks): one per piece the next level
 *  takes; green = learned and counted (a piece above the target counts in its slot), accent = a pick the learner is already
 *  learning, grey = still missing. A level whose count is met but which still misses a named condition (a period, a kind)
 *  shows one more grey slot: the piece that fills it. */
export function slotsOf(shelf: Shelf | null, learning: ReadonlySet<string>): RepSlot[] {
  if (!shelf) return [];
  const need = Math.max(shelf.need, shelf.have) + (shelf.have >= shelf.need && shelf.missing.length ? 1 : 0);
  const have = Math.min(shelf.have, need);
  const prog = Math.min(shelf.picks.filter((p) => learning.has(p.exId)).length, need - have);
  return [...Array<RepSlot>(have).fill('done'), ...Array<RepSlot>(prog).fill('progress'), ...Array<RepSlot>(need - have - prog).fill('missing')];
}
/** A title without its trailing bracket ("… 1st movement (Allegro)"): the card's short name. */
const shortName = (t: string): string => t.replace(/\s*\([^)]*\)\s*$/, '') || t;
/** The pieces that fill a shelf's green slots (the first `have` of its `done`), named: the library's record, the learner's
 *  own piece, or the standard. */
function countedOf(shelf: Shelf | null, pieces: readonly StoredPiece[]): RepSubRow['counted'] {
  return (shelf?.done.slice(0, shelf.have) ?? []).flatMap(({ exId }) => {
    const it = exLib(exId);
    const own = it ? undefined : pieces.find((sp) => `rep:${pieceKeyOf(sp)}` === exId);
    const tune = it || own ? undefined : standardById(exId.slice(exId.lastIndexOf(':') + 1));
    const en = it?.title.en ?? own?.piece.title ?? tune?.title.en;
    return en ? [{ id: exId, title: { en: shortName(en), he: shortName(it?.title.he ?? en) } }] : [];
  });
}

/** A stored piece that fills a green slot of its sub-area: the level it counts for and its target tempo (♩). */
export interface Counting {
  target: number;
  bpm: number;
}
/** My pieces' rows read the card's own green slots (pieceShelf): stored piece id → what it counts for. */
export function countingPieces(pieces: readonly StoredPiece[], now = Date.now()): Map<string, Counting> {
  const out = new Map<string, Counting>();
  for (const course of new Set(pieces.map((sp) => courseOfInstrument(sp.instrument)))) {
    if (!course) continue;
    // every notated piece is Classical (tracks.ts pieceInTrack)
    const src = { ...progressStores(), pieces, now, ...(hasTracks(course) ? { track: 'classical' as const } : {}) };
    for (const sub of ['pieces', 'etudes'] as const) {
      const shelf = pieceShelf(course, src, sub, undefined, undefined, 0);
      for (const d of shelf?.done.slice(0, shelf.have) ?? []) {
        const sp = pieces.find((x) => `rep:${pieceKeyOf(x)}` === d.exId);
        if (sp) out.set(sp.id, { target: shelf!.target, bpm: Math.round(sp.plan.target) });
      }
    }
  }
  return out;
}
const NONE: ReadonlyMap<string, Counting> = new Map();
export function useCounting(): ReadonlyMap<string, Counting> {
  const ps = useStoredPieces();
  const [m, setM] = useState(NONE);
  useEffect(() => {
    if (!ps) return;
    const id = setTimeout(() => setM(countingPieces(ps)), 0);
    return () => clearTimeout(id);
  }, [ps]);
  return m;
}

/** Today's one line (owner 2026-12-22): the need of the sub-area that holds the Repertoire level (the row's own `need`,
 *  progressView), with the card's figures; null for a learner without the classical track, or with nothing missing. */
export function todayRepNeed(course: CourseId, pieces: readonly StoredPiece[], now = Date.now()) {
  const stores = progressStores();
  if (hasTracks(course) && stores.tracks && !stores.tracks.includes('classical')) return null;
  const src = { ...stores, pieces, now, ...(hasTracks(course) ? { track: 'classical' as const } : {}) };
  const row = repertoireArea(course, src)?.row;
  if (!row?.need) return null;
  const sub = row.pieceSubs?.find((l) => l.need === row.need)?.sub ?? 'pieces';
  const need = pieceNeedOf(pieceShelf(course, src, sub, undefined, undefined, 0));
  return need ? { sub, need } : null;
}

/**
 * Owner 2026-12-20: a Repertoire tab's level header and sub-area rows — the learner's Repertoire level in the tab's track,
 * then each sub-area (Classical: Pieces and Études; Jazz: Standards) with its level and its shelf (the one need engine,
 * progressView `pieceShelf`, picks in the library's order). Null for a course without a piece source.
 */
export function repTabLevels(course: CourseId, pieces: readonly StoredPiece[], track: TrackId | null, now = Date.now()): { level: number | null; placed?: number; subs: RepSubRow[] } | null {
  const src = { ...progressStores(), pieces, now, ...(track ? { track } : {}) };
  const a = repertoireArea(course, src);
  if (!a) return null;
  const { learning, order } = libraryOrderOf(pieces);
  // owner 2026-12-22: Repertoire's own placement where a record holds one (the level test probes no piece: then only the
  // shelves start from the placement, progressView placedRepStart, and no level is claimed)
  const placedAt = (level: number | null): { placed?: number } => (isPlacedLevel(level, a.row.placed) ? { placed: a.row.placed as number } : {});
  const row = (sub: PieceSub | 'standards', level: number | null, holds = true): RepSubRow => {
    const shelf = pieceShelf(course, src, sub, order, learning);
    return { sub, level, ...placedAt(level), shelf, slots: slotsOf(shelf, learning), counted: countedOf(shelf, pieces), holds };
  };
  // owner 2026-12-20: the Jazz tab's Repertoire is standards only — one row, Standards, and the level is the standards' level;
  // a standard under way (takes, no count yet) is its accent slot
  if (track === 'jazz') {
    const tt = jazzTunes(course);
    const lv = standardsLevel(src, tt);
    const going = new Set(tt ? standardsMine(course, src.now).filter((r) => !r.learned).map((r) => tunePassId(tt, r.id.slice(4))) : []);
    const shelf = pieceShelf(course, src, 'standards', order, going);
    return { level: lv, ...placedAt(lv), subs: [{ sub: 'standards', level: lv, ...placedAt(lv), shelf, slots: slotsOf(shelf, going), counted: countedOf(shelf, pieces), holds: true }] };
  }
  const et = a.row.pieceSubs?.find((l) => l.sub === 'etudes');
  return { level: a.row.level, ...placedAt(a.row.level), subs: [row('pieces', piecesRowOf(a.row).level), ...(et ? [row('etudes', et.level, et.counts)] : [])] };
}

const jazzTunes = (course: CourseId) => tunesTracks().find((t) => t.course === course && t.track === 'jazz') ?? null;
/** Owner 2026-12-20: the Jazz tab's "My pieces" — the learner's standards (the tunes store), under way first, then learned
 *  (engine/piece/continue.ts myStandards, the one order); ids are `std:<tuneId>`. Empty without a jazz tunes track. */
export function standardsMine(course: CourseId, now = Date.now()): MyPieceRow[] {
  const tt = jazzTunes(course);
  const store = tt ? progressStores().tunes?.[tuneStoreKey(tt)] : undefined;
  if (!tt || !store) return [];
  const states = tuneStates(tt, store.takes, { byId: standardById, level: null, counts: store.counts, now: new Date(now) });
  return myStandards(states, store.takes, (id) => tuneIdOf(id, standardById), (id) => standardById(id)?.title.en);
}

/** The goal's results (engine/repertoire.ts repGoal) as the learner really stands: the rep items' own lessons AND the
 *  standards learned on the Jazz tab (the tunes store). The one source of every "Next goal" card, so a learned standard
 *  never leaves "Your first standard" showing. */
export function repGoalResults(course: CourseId, lessons: Parameters<typeof repResults>[0], goalCourse: RepCourse = course): { res: Record<string, RepBest>; extra: number } {
  const learned = standardsMine(course)
    .filter((r) => r.learned)
    .map((r) => r.id.slice(4));
  return withLearnedStandards(goalCourse, repResults(lessons, goalCourse), learned);
}

/** The library's order of its picks (one order: the need lines, the daily workout's picker): a piece or étude under way
 *  (begun, not learned) first, then the easier piece of its level, then the essential ones. */
export function libraryOrderOf(pieces: readonly StoredPiece[]): { learning: Set<string>; order: (exId: string) => number } {
  const learning = new Set(pieces.filter((sp) => (sp.plan.log?.length ?? 0) > 0 && !sp.plan.done).map((sp) => `rep:${pieceKeyOf(sp)}`));
  return { learning, order: (exId: string) => (learning.has(exId) ? 0 : 1 + placeOrder(exId) + 0.001 * essentialOrder(exId)) };
}

/** The stored pieces, loaded and kept current after every save. */
export function useStoredPieces(): StoredPiece[] | null {
  const [ps, setPs] = useState<StoredPiece[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      void loadPieces()
        .then((x) => alive && setPs(x))
        .catch(() => alive && setPs([]));
    load();
    const off = onPiecesSaved(load);
    return () => {
      alive = false;
      if (typeof off === 'function') off();
    };
  }, []);
  return ps;
}

const exLib = (exId: string) => libraryItem(libraryIdOf(exId.replace(/^rep:/, '')) ?? '');

// ───────── 1. the "Toward Level N" shelf (§6.1) ─────────

export function RepShelfCard({ ladder, lang, onOpenPiece, onFilter, filterOn, compact = false }: { ladder: Ladder; lang: Lang; /** Open a library piece (by its library id) or a stored piece (by key). */ onOpenPiece: (libId: string | null, key: string | null) => void; /** Show the library filtered to the pieces that fill something. */ onFilter: () => void; filterOn: boolean; /** Above another list (Repertoire, Pieces): the count in the caption, the top pick only, the list below in view. */ compact?: boolean }) {
  const he = lang === 'he';
  const [why, setWhy] = useState(false);
  const s = ladder.shelf;
  if (!s) return null;
  const whySheet = why && (
    <Sheet title={he ? 'איך עולים רמה ברפרטואר' : 'How Repertoire levels rise'} onClose={() => setWhy(false)} lang={lang} data-rep-why="1">
      <ol className="rs-why">
        <li>{he ? '3 יצירות שנלמדו ברמה הזו ומעלה, בשני סולמות לפחות.' : '3 learned pieces at this level or above, in 2 keys or more.'}</li>
        <li>{he ? 'מרמה 2: שני אופיים (זריזה, לירית, סגנון אחר). מרמה 4: גם שתי תקופות.' : 'From Level 2: 2 characters (agile, lyrical, other style). From Level 4: 2 periods too.'}</li>
      </ol>
      <p className="k-note">{he ? 'יצירה שלא משלימה דבר עדיין נותנת דקות ו־XP.' : 'A piece that fills nothing still gives minutes and XP.'}</p>
    </Sheet>
  );
  const whyBtn = <IconButton icon={<LineIcon k="about" size={18} />} label={he ? 'למה אלה?' : 'Why these?'} onClick={() => setWhy(true)} data-rep-why-open="1" />;

  if (!s) return null;
  // owner 2026-12-19: the caption names WHAT the level still needs (the one need engine), never a bare count
  const first = pieceNeedOf(s)?.kind;
  // never "0 of 3" (no discouraging zeros): before the first learned piece the caption names only what comes next
  // compact (no slot rows): before the first learned piece the caption says what the level takes ("3 learned pieces")
  const caption = (
    <>
      {s.done.length > 0 ? (
        <>
          {he ? `${Math.min(s.done.length, s.need)} מתוך ${countNoun(s.need, 'יצירות', 'he')}` : `${Math.min(s.done.length, s.need)} of ${countNoun(s.need, 'pieces', 'en')}`}
          {first ? ' · ' : ''}
        </>
      ) : (
        compact && (
          <>
            {he ? `ללמוד ${countNoun(s.need, 'יצירות', 'he')}` : `Learn ${countNoun(s.need, 'pieces', 'en')}`}
            {first ? ' · ' : ''}
          </>
        )
      )}
      {first ? `${he ? 'חסרה' : 'Next'}: ${missingText(first, s, lang)}` : ''}
    </>
  );
  const pickRow = (p: Shelf['picks'][number]) => {
    const it = exLib(p.exId);
    if (!it) return null;
    const k = keyName(p.key);
    const lp = ladder.pieces.find((x) => x.libId === it.id);
    return (
      <Row
        key={p.exId}
        className="lb-row rs-pick"
        icon={<ComposerPortrait k={it.composerKey} size={40} />}
        name={<span dir="auto"><TitleText text={it.title[lang]} /></span>}
        hint={
          <>
            {lp && lp.state.state === 'learning' ? <span data-rep-pick-learning="1">{he ? 'בלמידה' : 'Learning'}</span> : <span>{clsName(p.cls, lang, it.period)}</span>}
            {k && (
              <>
                {' · '}
                {he ? 'סולם ' : 'in '}
                <Num>{k}</Num>
              </>
            )}
            {' · '}
            {levelWord(p.tier, lang)}
            <span className="rs-fills" data-rep-fills={p.fills.join(' ')}>
              {fillsLine(p.fills, s!.target, lang, it.period)}
            </span>
          </>
        }
        chevron={false}
        onClick={() => onOpenPiece(it.id, lp?.key ?? null)}
        data-rep-pick={it.id}
      />
    );
  };
  if (compact)
    return (
      <Card flush title={he ? `לקראת ${levelWord(s.target, lang)}` : `Toward ${levelWord(s.target, lang)}`} caption={caption} trailing={whyBtn} className="rs-card rs-compact" data-rep-shelf={s.target} data-rep-missing={s.missing.join(' ')} data-rep-compact="1">
        {s.picks.length > 0 && <Rows label={he ? 'הצעה' : 'Pick'}>{pickRow(s.picks[0])}</Rows>}
        <div className="rs-foot">
          <Button size="sm" variant="ghost" onClick={onFilter} data-rep-filter="1">
            {he ? 'כל מה שמשלים' : 'Everything that fills it'}
          </Button>
        </div>
        {whySheet}
      </Card>
    );
  const countFor = (m: Shelf['missing'][number]) => [...s.fills.values()].filter((f) => (m === 'exercise' ? f.includes('level') : m === 'key' ? f.includes('key') : m === 'period' ? f.includes('period') : f.some((x) => x === 'A' || x === 'B' || x === 'C'))).length;
  const emptyRows: ReactNode[] = [];
  const freeSlots = s.missing.includes('exercise') ? Math.max(1, s.need - s.done.length) : 0;
  const conds = s.missing.filter((m) => m !== 'exercise');
  for (let i = 0; i < freeSlots; i++) emptyRows.push(slotRow('exercise', `x${i}`));
  for (const m of conds) emptyRows.push(slotRow(m, m));
  function slotRow(m: Shelf['missing'][number], k: string): ReactNode {
    const n = countFor(m);
    const t = missingText(m, s!, lang);
    return <Row key={k} icon={<RowIcon k="find" />} name={t.charAt(0).toUpperCase() + t.slice(1)} hint={n ? (he ? `${n} יצירות משלימות` : `${countNoun(n, 'pieces', 'en')} fill it`) : undefined} onClick={n ? onFilter : undefined} data-rep-slot={m} />;
  }
  return (
    <Card flush title={he ? `לקראת ${levelWord(s.target, lang)}` : `Toward ${levelWord(s.target, lang)}`} caption={caption} trailing={whyBtn} className="rs-card" data-rep-shelf={s.target} data-rep-missing={s.missing.join(' ')}>
      <Rows label={he ? 'המקומות' : 'Slots'}>
        {s.done.slice(0, s.need).map((d) => {
          const it = exLib(d.exId);
          const key = d.exId.replace(/^rep:/, '');
          return (
            <Row
              key={d.exId}
              className="lb-row"
              icon={it ? <ComposerPortrait k={it.composerKey} size={40} /> : <RowIcon k="check" />}
              name={<span dir="auto"><TitleText text={it ? it.title[lang] : key} /></span>}
              hint={levelWord(d.tier, lang)}
              end={<Pill>{he ? 'נלמדה' : 'Learned'}</Pill>}
              chevron={false}
              onClick={() => onOpenPiece(it?.id ?? null, key)}
              data-rep-slot="done"
            />
          );
        })}
        {emptyRows}
      </Rows>
      {s.picks.length > 0 && (
        <>
          <GroupLabel>{he ? 'הצעות' : 'Picks'}</GroupLabel>
          <Rows label={he ? 'הצעות' : 'Picks'}>{s.picks.map(pickRow)}</Rows>
        </>
      )}
      <div className="rs-foot">
        <Button size="sm" variant="ghost" onClick={onFilter} aria-pressed={filterOn} data-rep-filter="1">
          {filterOn ? (he ? 'כל היצירות' : 'All pieces') : he ? 'כל מה שמשלים' : 'Everything that fills it'}
        </Button>
      </div>
      {whySheet}
    </Card>
  );
}

/** Open the classical library on the pieces that fill something toward the next level (its §6.1 filter). */
export function libraryFillsView(instrument: PieceInstrumentId): void {
  try {
    const k = `${LIBRARY_VIEW_KEY}.${instrument}`;
    const v = JSON.parse(sessionStorage.getItem(k) ?? 'null') as Record<string, unknown> | null;
    sessionStorage.setItem(k, JSON.stringify({ status: null, ...(v && typeof v === 'object' ? v : {}), composer: null, f: {}, fills: true }));
  } catch {
    /* private mode: the library opens unfiltered */
  }
}

// ───────── 2. a piece's state (library card pill, piece page line) ─────────

/** The library card's state pill for a learned piece (learning pieces keep their stage pill). */
export function repPill(lp: LadderPiece | undefined, lang: Lang): ReactNode {
  if (!lp) return null;
  const he = lang === 'he';
  const st = lp.state;
  if (st.state === 'learning') return null;
  const lv = st.tierHW ?? st.tier;
  if (st.state === 'refresh') return <Pill data-rep-state="refresh">{he ? 'לרענון' : 'Refresh'}</Pill>;
  const word = st.state === 'kept' ? (he ? 'נשמרת' : 'Kept') : he ? 'נלמדה' : 'Learned';
  return <Pill data-rep-state={st.state}>{lv !== null && lv > 0 ? `${word} · ${levelWord(lv, lang)}` : word}</Pill>;
}

const LRI = String.fromCharCode(0x2066);
const PDI = String.fromCharCode(0x2069);

const daysAgo =(iso: string, lang: Lang, now = Date.now()): string => {
  const d = Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000));
  const he = lang === 'he';
  return d === 0 ? (he ? 'היום' : 'today') : d === 1 ? (he ? 'אתמול' : 'yesterday') : he ? `לפני ${countNoun(d, 'ימים', 'he')}` : `${countNoun(d, 'days', 'en')} ago`;
};

/** §2.7 / §6 the piece page: the state line, and what "learned" still needs (one line each). */
/** `short`: the take screens' status beside the stage strip, whole on a 320 px phone ("Level 2 · ♩152"), never clipped. */
/** §6 the words for what makes an upload hard (the "Why?" of an estimated level). */
export const WHY_WORD: Record<FreeK | 'tempo', { en: string; he: string }> = {
  shape: { en: 'Chords and wide stretches', he: 'אקורדים ומתיחות רחבות' },
  read: { en: 'Reading: key, accidentals, ledger lines, rhythm', he: 'קריאה: סימני היתק, נוספים, קווי עזר, קצב' },
  poly: { en: 'Two voices in one hand', he: 'שני קולות ביד אחת' },
  voice: { en: 'Melody over accompaniment in one hand', he: 'מנגינה מעל ליווי באותה יד' },
  hands: { en: 'Hands moving independently', he: 'ידיים שזזות בנפרד' },
  tempo: { en: 'Speed: runs, repeated notes, leaps', he: 'מהירות: ריצות, צלילים חוזרים, קפיצות' },
};

/** §6 / §2.10 an upload's level: "≈ Level N (estimated)" with its reasons until a teacher confirms it; the teacher's line
 *  ("Your teacher (Dana): Level 4 confirmed · …") once they marked it. Library pieces carry their own label: null. */
export function pieceLevelNote(sp: RepPieceLike, lang: Lang): { est: { level: number; why: string[] } | null; teacher: string | null } {
  const teacher = teacherLine(sp.plan.rep?.teacher, lang, (n) => levelWord(n, lang));
  if (sp.libId || sp.plan.rep?.teacher?.tier !== undefined) return { est: null, teacher };
  const full = sp.piece && sp.piece.notes.length ? (sp.piece as Piece) : null;
  if (!full) return { est: null, teacher };
  const target = sp.plan.target || full.tempo || 100;
  const ctx = repCtxOf(sp);
  if (ctx.level === null) return { est: null, teacher };
  const level = Math.max(0, Math.min(8, Math.round(ctx.level - DELTA)));
  return { est: { level, why: estimateWhy(full, target).slice(0, 3).map((k) => WHY_WORD[k][lang]) }, teacher };
}

export function repPageLines(sp: RepPieceLike, lang: Lang, now = Date.now()): { state: string; short: string; kind: string; need: string | null } {
  const he = lang === 'he';
  const ctx = repCtxOf(sp, new Date(now).toISOString());
  const st = repStateOf(sp.plan, ctx);
  const target = sp.plan.target || 100;
  // the tempo as an LTR island (LRI … PDI) so "♩152" never flips inside Hebrew
  const iso = (x: string) => `${LRI}${x}${PDI}`;
  const bpm = (u: number) => iso(`♩${Math.round(u * target)}`);
  if (st.state === 'learning') {
    const secs = st.sections.length && st.sectionCount > 1 ? (he ? `${st.sections.length} מתוך ${st.sectionCount} חלקים` : `${st.sections.length} of ${st.sectionCount} sections`) : null;
    const tempo = st.bestU > 0 ? (he ? `${bpm(st.bestU)} מתוך ${target}` : `${bpm(st.bestU)} of ${target}`) : null;
    const state = [he ? 'בלמידה' : 'Learning', secs ?? tempo].filter(Boolean).join(' · ');
    return { state, short: st.bestU > 0 ? bpm(st.bestU) : he ? 'בלמידה' : 'Learning', kind: 'learning', need: he ? `נלמדה = ריצה נקייה אחת של כל היצירה ב־${iso(`♩${target}`)}` : `Learned = one clean run of the whole piece at ♩${target}` }; // owner 2026-12-13: the one-performance rule
  }
  const u = st.u ?? (st.sections.length ? Math.min(...st.sections.map((x) => x.u)) : 1);
  const acc = st.acc ?? 1;
  const c = creditedTier(u, ctx, acc);
  const lv = c ? c.tier : st.tierHW;
  const next = nextTierTempo(u, lv, (x) => creditedTier(x, ctx, acc)?.tier ?? null, target);
  const levelPart = lv !== null ? (he ? `${levelWord(lv, lang)} ב־${bpm(u)}` : `${levelWord(lv, lang)} at ${bpm(u)}`) : bpm(u);
  const nextPart = next ? (he ? `${levelWord(next.tier, lang)} ב־${iso(`♩${next.bpm}`)}` : `${levelWord(next.tier, lang)} at ♩${next.bpm}`) : null;
  const short = lv !== null ? `${levelWord(lv, lang)} · ${bpm(u)}` : bpm(u);
  if (st.state === 'refresh') return { state: he ? 'מוכנה לרענון · נגינה קרה אחת, כ־5 דק׳' : 'Ready for a refresh · one cold run, about 5 min', short: he ? 'לרענון' : 'Refresh', kind: 'refresh', need: null };
  if (st.state === 'kept') return { state: [he ? 'נשמרת' : 'Kept', st.lastCold ? (he ? `נגינה קרה ${daysAgo(st.lastCold, lang, now)}` : `cold run ${daysAgo(st.lastCold, lang, now)}`) : null, levelPart].filter(Boolean).join(' · '), short, kind: 'kept', need: nextPart };
  // owner 2026-12-21 (Repertoire rose with a piece "I did not finish"): a clean whole run BELOW the target tempo counts at a
  // lower level (§2.4) but is not "learned" (that is the target tempo): it says what it counts as and how far from the target
  // (rule B, owner 2026-12-21: the credit is accuracy × tempo share, so the line names both: creditCard.ts `reasonSegs`, the one
  //  reason text of the take card and the level-up)
  if (belowTarget(u) && lv !== null) return { state: [he ? `נספרת ב${levelWord(lv, lang)}` : `Counts at ${levelWord(lv, lang)}`, segsText(reasonSegs({ tempo: Math.round(u * target), target, acc: st.acc === null ? null : Math.round(st.acc * 100), slower: true }, lang), lang)].join(' · '), short, kind: 'learned', need: nextPart };
  return { state: [he ? 'נלמדה' : 'Learned', levelPart].join(' · '), short, kind: 'learned', need: nextPart };
}

/** A clean whole run under the target tempo (u < 1): credited, not "learned at the target". */
export const belowTarget = (u: number | null): boolean => u !== null && u < 1 - 1e-9;

/** §6 "After a run": the take that made the piece learned, or raised its credited level, says so in one line —
 *  "Learned at ♩120 · Level 4 piece". Null when the take changed neither. */
export function afterRunLine(before: Pick<RepState, 'state' | 'tierHW' | 'u'>, after: Pick<RepState, 'state' | 'tierHW' | 'u'>, target: number, lang: Lang): string | null {
  if (after.u === null || after.state === 'learning') return null;
  const newly = before.state === 'learning';
  const rose = after.tierHW !== null && (before.tierHW ?? -1) < after.tierHW;
  if (!newly && !rose) return null;
  const bpm = `${LRI}♩${Math.round(after.u * target)}${PDI}`;
  const lv = after.tierHW !== null && after.tierHW >= 1 ? after.tierHW : null;
  // (below the target tempo: what the run counts as, and how far from the target — never "learned")
  if (belowTarget(after.u) && lv !== null) return lang === 'he' ? `נספרת ב${levelWord(lv, 'he')} · ${bpm} מתוך ${target}` : `Counts at ${levelWord(lv, 'en')} · ${bpm} of ${target}`;
  return lang === 'he' ? `נלמדה ב־${bpm}${lv !== null ? ` · יצירה ב${levelWord(lv, 'he')}` : ''}` : `Learned at ${bpm}${lv !== null ? ` · ${levelWord(lv, 'en')} piece` : ''}`;
}

/** §6.1 (3): on a piece that fills nothing new, one soft line naming what the next level still needs (never a dialog). */
export function softLine(ladder: Ladder | null, key: string, libId: string | undefined, lang: Lang): string | null {
  const s = ladder?.shelf;
  if (!s || !libId || !s.missing.length) return null;
  const mine = s.fills.get(`rep:${key}`);
  if (mine === undefined || mine.length) return null;
  const lp = ladder!.pieces.find((p) => p.key === key);
  if (lp && lp.state.state !== 'learning') return null;
  const pick = s.picks.map((p) => exLib(p.exId)).find((x) => x && x.id !== libId);
  const he = lang === 'he';
  const need = s.missing[0] === 'exercise' ? (he ? 'עוד יצירה ברמה הזו' : 'another piece at that level') : missingText(s.missing[0], s, lang);
  const sur = pick ? pick.composer[lang].replace(/\s*\(.*\)\s*$/, '').split(/\s+/).pop() : null;
  return he ? `תרגול טוב. ל${levelWord(s.target, lang)} חסרה ${need}${pick ? `: ${sur}, ${pick.title.he}?` : '.'}` : `Good practice. ${levelWord(s.target, lang)} still needs ${need}${pick ? `: ${sur}, ${pick.title.en}?` : '.'}`;
}

// ───────── 4. Today: pieces ready for a refresh (§2.7) ─────────

export function TodayRefreshCard({ lang, course, onOpen }: { lang: Lang; course: CourseId; onOpen: (storedId: string) => void }) {
  const ps = useStoredPieces();
  const [lad, setLad] = useState<Ladder | null>(null);
  const [next, setNext] = useState<ReturnType<typeof todayRepNeed>>(null);
  useEffect(() => {
    if (!ps) return;
    const id = setTimeout(() => (setLad(ladderOf(course, ps)), setNext(todayRepNeed(course, ps))), 0);
    return () => clearTimeout(id);
  }, [ps, course]);
  const list = lad?.refresh ?? [];
  const line = next && (
    <p className="rs-need" data-today-rep-need={next.sub}>
      <PieceCountLine need={next.need} lang={lang} area={next.sub} short lead={<AxisName course={course} axis="repertoire" />} />
    </p>
  );
  if (!list.length)
    return line ? (
      <Card label={lang === 'he' ? 'רפרטואר' : 'Repertoire'} className="rs-card rs-today">
        {line}
      </Card>
    ) : null;
  const he = lang === 'he';
  return (
    <Card flush title={he ? (list.length === 1 ? 'יצירה מוכנה לרענון' : `${list.length} יצירות מוכנות לרענון`) : list.length === 1 ? 'A piece ready for a refresh' : `${countNoun(list.length, 'pieces', 'en')} ready for a refresh`} caption={list.length === 1 ? (he ? 'נגינה קרה אחת, כ־5 דק׳' : 'One cold run, about 5 min') : he ? 'נגינה קרה אחת, כ־5 דק׳ כל אחת' : 'One cold run, about 5 min each'} className="rs-card rs-today" data-today-refresh={list.length}>
      <Rows>
        {list.slice(0, 3).map((p) => {
          const it = p.libId ? libraryItem(p.libId) : undefined;
          const sp = ps?.find((x) => pieceKeyOf(x) === p.key);
          const title = it ? it.title[lang] : sp?.piece?.title ?? p.key;
          return (
            <Row
              key={p.key}
              className="lb-row"
              icon={it ? <ComposerPortrait k={it.composerKey} size={40} /> : <RowIcon k="classical" />}
              name={<span dir="auto"><TitleText text={title} /></span>}
              hint={p.state.tierHW !== null ? levelWord(p.state.tierHW, lang) : undefined}
              onClick={() => onOpen(sp?.id ?? p.key)}
              data-today-refresh-piece={p.key}
            />
          );
        })}
      </Rows>
      {line}
    </Card>
  );
}
