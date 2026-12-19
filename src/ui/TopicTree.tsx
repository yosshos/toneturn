// Drills › By topic as the tree (SPEC-PRACTICE-BY-SUBAREA v2 §2, chunk B2): area → sub-area heading → named exercise
// rows (and the non-step rows: Licks, My phrases, Over a band) → the step list (Drills.tsx FamilyView on the row's steps).
// The model is engine/practice/subTree.ts; this file only draws it. Area names stay English in every language (<bdi>);
// sub-area and row names follow the UI language, their Latin runs in <bdi>. Every mark shown has its legend (owner rule):
// the level range, "above your level" and "L8+".

import { progressStores } from './courseProgress';
import { countNoun } from '../engine/plural';
import type { ReactNode } from 'react';
import { isoRuns } from '../engine/drills/isoLatin';
import { BEYOND, type Tree, type TreeExercise, type TreeExtra, type TreeStep, type TreeSub } from '../engine/practice/subTree';
import { BidiText } from './BidiText';
import { LineIcon } from './LineIcon';
import { subKeyLine } from './subKeyLine';
import { AheadTag } from './AheadTag';
import { LEVEL_WORDS, levelLabel } from '../engine/levelLabel';
import { aheadOf, subTrackFor, type PianoSubId } from '../engine/subAreas';
import type { ItemState } from '../engine/drills/types';
import type { LevelProgress } from '../engine/drills/plan';
import { rowBar } from '../engine/practice/rowBar';
import { rowIsNow, type SubMarks } from '../engine/practice/subMarks';
import { ClosedLegendRow, OpenLegendRows } from './ClosedStep';
import { stepTrackMark } from '../engine/tracks';
import { onlyTrackOf, subTrackLines, subTrackNotes, type SubTrackLine, type SubTrackNote } from '../engine/practice/trackScope';
import { SUB_SCOPE } from '../engine/subAreas';
import type { TrackLevelsView } from '../engine/trackLevels';
import type { TrackId } from '../engine/styles';
import { trackName } from './trackName';

type Lang = 'en' | 'he';
type T2 = { en: string; he: string };

/** Rows shown per sub-area in the "All" view before "N more exercises". */
export const TREE_ROWS_SHOWN = 3;

/** A name in the UI language: Hebrew with its Latin runs isolated (rendered through BidiText). */
export const treeText = (n: T2, lang: Lang): string => (lang === 'he' ? isoRuns(n.he) : n.en);
export { isoRuns };

/** A step's title (the family page's rows, the key page's level line): Hebrew with its Latin runs (a key, a chord, a scale
 *  name, a range) each in its own isolate, one rule with the tree's row names; English as it is. */
export function LevelTitle({ l, lang }: { l: { title: T2 }; lang: Lang }) {
  return lang === 'he' ? <BidiText text={isoRuns(l.title.he)} /> : <>{l.title.en}</>;
}

/** "L4–L8" / "רמה 4–8"; beyond Level 8 reads "L8+" (SPEC §2.1). Level 0 is never a number: "First steps" alone, or
 *  "First steps to L7" / "צעדים ראשונים עד רמה 7" (levelLabel's name for Level 0, the one the chips use). */
export function levelRange(lo: number | null, hi: number | null, lang: Lang): ReactNode {
  if (lo === null || hi === null) return null;
  const n = (x: number) => (x >= BEYOND ? '8+' : String(x));
  if (lo <= 0) {
    const first = levelLabel(0, lang);
    if (hi <= 0) return first;
    return lang === 'he' ? (
      <>
        {`${first} עד רמה `}
        <bdi dir="ltr">{n(hi)}</bdi>
      </>
    ) : (
      <>
        {`${first} to `}
        <bdi dir="ltr">{`L${n(hi)}`}</bdi>
      </>
    );
  }
  const span = lo === hi ? n(lo) : `${n(lo)}–${n(hi)}`;
  return lang === 'he' ? (
    <>
      {'רמה '}
      <bdi dir="ltr">{span}</bdi>
    </>
  ) : (
    <bdi dir="ltr">{`L${lo === hi ? n(lo) : `${n(lo)}–L${n(hi)}`}`}</bdi>
  );
}

/** A span of levels in words ("Level 2–4" / "רמה 2–4"; one level = its label; from Level 0: "First steps to Level 3" /
 *  "צעדים ראשונים עד רמה 3"): the step list's folded Review line. The numbers sit in their own isolate. */
export function levelSpan(lo: number, hi: number, lang: Lang): ReactNode {
  if (lo === hi) return levelLabel(lo, lang);
  const word = lang === 'he' ? 'רמה ' : 'Level ';
  if (lo <= 0)
    return (
      <>
        {`${levelLabel(0, lang)}${lang === 'he' ? ' עד ' : ' to '}${word}`}
        <bdi dir="ltr">{hi}</bdi>
      </>
    );
  return (
    <>
      {word}
      <bdi dir="ltr">{`${lo}–${hi}`}</bdi>
    </>
  );
}

/** A step's level for the step list: "Level 4" / "רמה 4"; beyond Level 8 → "L8+". */
export function stepLevel(level: number | null, lang: Lang): ReactNode {
  if (level === null) return null;
  if (level >= BEYOND) return <bdi dir="ltr">L8+</bdi>;
  return levelLabel(level, lang);
}

export function keysLabel(keys: number | 'free', lang: Lang): string {
  if (keys === 'free') return lang === 'he' ? 'בלי סולם' : 'no key';
  if (keys === 1) return lang === 'he' ? 'סולם אחד' : '1 key';
  return lang === 'he' ? `${countNoun(keys, 'סולמות', 'he')}` : `${countNoun(keys, 'keys', 'en')}`;
}

const stepsLabel = (n: number, lang: Lang): string => (lang === 'he' ? (n === 1 ? 'שלב אחד' : `${countNoun(n, 'שלבים', 'he')}`) : n === 1 ? '1 step' : `${countNoun(n, 'steps', 'en')}`);
const rowsLabel = (n: number, lang: Lang): string => (lang === 'he' ? (n === 1 ? 'תרגיל אחד' : `${countNoun(n, 'תרגילים', 'he')}`) : n === 1 ? '1 exercise' : `${countNoun(n, 'exercises', 'en')}`);

/** "Above your level": more than one level above the learner's (the next level is where they are heading, SPEC §3.3:
 *  a step opens at gate level + 1). Unknown level = no claim. Beyond Level 8 has its own mark instead. */
export const isAbove = (level: number | null, learner: number | null): boolean => level !== null && learner !== null && level < BEYOND && level > learner + 1;

export type TreeMark = 'range' | 'above' | 'beyond' | 'ahead' | 'played' | 'pill' | 'now' | 'bandNow' | 'bandRev' | 'closed' | 'placed' | 'unchecked' | 'tClassical' | 'tJazz';

/** SPEC-LEVEL-TEST-ADAPTIVE §6.6 (docs/mock-level-test.html, Drills list): a placed step no take has played — confirmed
 *  by the test or a clean take ("Placed") or not yet ("Not yet checked": neutral, no zero). */
export function PlacedMark({ state, lang }: { state: 'confirmed' | 'unconfirmed'; lang: Lang }) {
  const he = lang === 'he';
  return state === 'confirmed' ? (
    <span className="lt2-plc" data-placed-mark="confirmed">{he ? 'שיבוץ' : 'Placed'}</span>
  ) : (
    <span className="lvl-nyc" data-placed-mark="unconfirmed">{he ? 'עוד לא נבדק' : 'Not yet checked'}</span>
  );
}

/** Above the level being worked toward (`now`, the gate's window top): the step list's Above band and its tag. Unknown =
 *  no claim; beyond Level 8 has its own mark. Without a `now` (a sub-area below its first level) the gate rule (isAbove). */
export const isAboveNow = (level: number | null, m: Pick<SubMarks, 'gate' | 'now'> | null): boolean =>
  m === null ? false : m.now === null ? isAbove(level, m.gate) : level !== null && level < BEYOND && level > m.now;

/** An area's or sub-area's level as text ("Level 3", Level 0 = "First steps"); null = none yet (nothing, never "0"). */
export const levelText = (n: number | null, lang: Lang): string | null => (n === null ? null : levelLabel(n, lang));

/** The sub-area level pill ("Level 4" / "רמה 4"). */
export function LevelPill({ n, lang }: { n: number; lang: Lang }) {
  return (
    <span className="tt-lvp" data-tree-pill={n}>
      {levelLabel(n, lang)}
    </span>
  );
}

/** "Now": the row holds steps of the level being worked toward. */
export function NowTag({ lang }: { lang: Lang }) {
  return (
    <span className="tt-tag tt-tag-now" data-tree-tag="now">
      {lang === 'he' ? 'עכשיו' : 'Now'}
    </span>
  );
}

/** SPEC-ETUDES §8.2 item 4: a track-specific step's small text tag ("Classical" / "Jazz"); a shared step carries none. */
export function TrackTag({ t, lang }: { t: 'classical' | 'jazz'; lang: Lang }) {
  return (
    <span className="tt-tag tt-tag-track" data-tree-tag={t}>
      {t === 'classical' ? (lang === 'he' ? 'קלאסי' : 'Classical') : lang === 'he' ? 'ג׳אז' : 'Jazz'}
    </span>
  );
}

/** Which track a rank on screen belongs to (AUDIT-TRACK-SUBAREAS items 9-10): a both-tracks learner's area rows and area
 *  page carry the track's name; a shared area (every sub-area shared) says so once. */
export function TrackLabel({ t, lang }: { t: TrackId | 'shared'; lang: Lang }) {
  const mark = t === 'shared' ? null : trackMark(t);
  if (mark) return <TrackTag t={mark} lang={lang} />;
  return (
    <span className="tt-tag tt-tag-track" data-tree-tag="shared">
      {lang === 'he' ? '\u05de\u05e9\u05d5\u05ea\u05e3' : 'Shared'}
    </span>
  );
}

/** A track id as the tag's two values (a track the tag has no wording for draws nothing). */
const trackMark = (t: TrackId | null): 'classical' | 'jazz' | null => (t === 'classical' || t === 'jazz' ? t : null);

/** Owner 2026-12-19 (AUDIT-TRACK-SUBAREAS item 9): a sub-area both tracks read has one short line per track: that track's
 *  level in it and what it still needs for its next level, or "from Level N" when it is not required yet. */
export function SubTrackLinesView({ sub, lines, lang }: { sub: string; lines: readonly SubTrackLine[]; lang: Lang }) {
  const he = lang === 'he';
  if (!lines.length) return null;
  return (
    <ul className="tt-tracklines" data-tree-tracklines={sub}>
      {lines.map((l) => (
        <li key={l.track} data-tree-trackline={l.track}>
          <b>{trackName(l.track, lang)}</b>
          {l.level !== null && (
            <>
              {' · '}
              {levelLabel(l.level, lang)}
            </>
          )}
          {l.ahead !== null ? (
            <>
              {' · '}
              {he ? 'מרמה ' : 'from Level '}
              <bdi dir="ltr">{l.ahead}</bdi>
            </>
          ) : l.next !== null ? (
            <>
              {' · '}
              {l.left > 0 ? (
                he ? (
                  <>
                    עוד <bdi dir="ltr">{l.left}</bdi> לרמה <bdi dir="ltr">{l.next}</bdi>
                  </>
                ) : (
                  <>
                    <bdi dir="ltr">{l.left}</bdi> more for Level <bdi dir="ltr">{l.next}</bdi>
                  </>
                )
              ) : he ? (
                <>
                  הכול מוכן לרמה <bdi dir="ltr">{l.next}</bdi>
                </>
              ) : (
                <>
                  all ready for Level <bdi dir="ltr">{l.next}</bdi>
                </>
              )}
            </>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** A Hebrew track name with its article (the classical track: הקלאסי). */
const heDef = (n: string): string => `ה${n}`;

/** AUDIT-TRACK-SUBAREAS item 11: a sub-area with nothing for one of the learner's tracks says so in one line (never a silent
 *  gap); neither case holds that track's level (SPEC-TRACKS Q15, an empty cell is not required). */
export function SubTrackNoteView({ sub, notes, lang }: { sub: string; notes: readonly SubTrackNote[]; lang: Lang }) {
  const he = lang === 'he';
  return (
    <>
      {notes.map((n) => (
        <p key={n.track} className="tt-tracknote c2-note" data-tree-tracknote={`${sub}:${n.track}`} dir="auto">
          {n.kind === 'none'
            ? he
              ? `אין כאן עדיין שלבים במסלול ${heDef(trackName(n.track, lang))}. זה לא מעכב את הרמה שלו.`
              : `No steps here yet in the ${trackName(n.track, lang)} track. It does not hold that track's level.`
            : he
              ? `אין עדיין שלבים במסלול ${heDef(trackName(n.track, lang))} ברמה ${n.level}. זה לא מעכב את הרמה שלו.`
              : `No steps at Level ${n.level} yet in the ${trackName(n.track, lang)} track. It does not hold that track's level.`}
        </p>
      ))}
    </>
  );
}

export function Tag({ k, lang }: { k: 'above' | 'beyond'; lang: Lang }) {
  return (
    <span className={`tt-tag ${k === 'above' ? 'tt-tag-above' : 'tt-tag-beyond'}`} data-tree-tag={k}>
      {k === 'above' ? (lang === 'he' ? 'מעל הרמה שלך' : 'above your level') : <bdi dir="ltr">L8+</bdi>}
    </span>
  );
}

/** The legend of the marks on screen (owner: every set of marks gets a clear legend, he + en). */
export function TreeLegend({ marks, lang }: { marks: ReadonlySet<TreeMark>; lang: Lang }) {
  if (!marks.size) return null;
  const he = lang === 'he';
  return (
    <div className="tt-legend" data-tree-legend={[...marks].join(',')}>
      <p className="tt-legend-h">{he ? 'מה הסימנים אומרים' : 'What the marks mean'}</p>
      <dl>
      {marks.has('pill') && (
        <div>
          <dt>
            <LevelPill n={4} lang={lang} />
          </dt>
          <dd>{he ? 'הרמה שלך בתת־תחום הזה. היא יכולה להיות מעל או מתחת לרמת התחום.' : 'Your level in this sub-area. It can be above or below the area level.'}</dd>
        </div>
      )}
      {marks.has('range') && (
        <div>
          <dt>
            <span className="lvl">{levelRange(2, 6, lang)}</span>
          </dt>
          <dd>{he ? 'טווח הרמות שהשלבים של התרגיל מכסים (כאן מרמה 2 עד רמה 6).' : "The levels the exercise's steps cover (here Level 2 to Level 6)."}</dd>
        </div>
      )}
      {marks.has('now') && (
        <div>
          <dt>
            <NowTag lang={lang} />
          </dt>
          <dd>{he ? 'בתרגיל יש שלבים ברמה שאליה אתה מתקדם (הרמה שלך ועוד אחת).' : 'This exercise has steps at the level you are working toward (your level + 1).'}</dd>
        </div>
      )}
      {marks.has('bandRev') && (
        <div>
          <dt>
            <span className="tt-lvmini tt-lvmini-rev" aria-hidden="true" />
          </dt>
          <dd>{he ? 'מתחת לרמה שלך: לחזרה מתי שרוצים.' : 'Below your level: review any time.'}</dd>
        </div>
      )}
      {marks.has('bandNow') && (
        <div>
          <dt>
            <span className="tt-lvmini" aria-hidden="true" />
          </dt>
          <dd>{he ? 'השלבים של הרמה שאליה אתה מתקדם.' : 'Steps of the level you are working toward.'}</dd>
        </div>
      )}
      {marks.has('closed') && <ClosedLegendRow lang={lang} />}
      {marks.has('closed') && <OpenLegendRows lang={lang} />}
      {marks.has('placed') && (
        <div>
          <dt>
            <PlacedMark state="confirmed" lang={lang} />
          </dt>
          <dd>{he ? 'מבחן הרמה או ניסיון נקי אישרו אותו. הוא נשאר בתרגול וחוזר קשה יותר.' : 'Your level test or a clean take confirmed it. It stays in practice and comes back harder.'}</dd>
        </div>
      )}
      {marks.has('unchecked') && (
        <div>
          <dt>
            <PlacedMark state="unconfirmed" lang={lang} />
          </dt>
          <dd>{he ? 'שובץ לפי מבחן הרמה ועוד לא נוגן; ניסיון נקי אחד מאשר אותו.' : 'Placed by your level test, not played yet; one clean take confirms it.'}</dd>
        </div>
      )}
      {marks.has('above') && (
        <div>
          <dt>
            <Tag k="above" lang={lang} />
          </dt>
          <dd>{he ? 'יותר מרמה אחת מעל הרמה שלך. פתוח תמיד.' : 'More than one level above yours. Open any time.'}</dd>
        </div>
      )}
      {marks.has('beyond') && (
        <div>
          <dt>
            <Tag k="beyond" lang={lang} />
          </dt>
          <dd>{he ? 'מעבר לרמה 8: העמקה. אף פעם לא נדרש לעלייה ברמה.' : 'Beyond Level 8: extra depth. Never needed to move up a level.'}</dd>
        </div>
      )}
      {marks.has('played') && (
        <div>
          <dt>
            <span className="c2-bar c2-fam-bar tt-legend-bar" aria-hidden="true">
              <i style={{ width: '40%' }} />
              <i className="c2-played" style={{ width: '25%' }} />
            </span>
          </dt>
          <dd>{he ? 'הפס הוא התרגול עד הרמה שלך. כהה: עברת. בהיר: ניגנת, עוד לא עברת.' : 'The bar is your practice up to your level. Dark: passed. Light: played, not passed yet.'}</dd>
        </div>
      )}
      {marks.has('tClassical') && (
        <div>
          <dt>
            <TrackTag t="classical" lang={lang} />
          </dt>
          <dd>{he ? 'שלב או תת־תחום של המסלול הקלאסי בלבד. מה ששני המסלולים חולקים בלי סימן.' : 'A step or sub-area of the classical track only. What both tracks share has no mark.'}</dd>
        </div>
      )}
      {marks.has('tJazz') && (
        <div>
          <dt>
            <TrackTag t="jazz" lang={lang} />
          </dt>
          <dd>{he ? 'שלב או תת־תחום של מסלול הג׳אז בלבד. מה ששני המסלולים חולקים בלי סימן.' : 'A step or sub-area of the jazz track only. What both tracks share has no mark.'}</dd>
        </div>
      )}
      {marks.has('ahead') && (
        <div>
          <dt>
            <AheadTag first={6} lang={lang} />
          </dt>
          <dd>{LEVEL_WORDS.aheadLegend[lang]}</dd>
        </div>
      )}
      </dl>
    </div>
  );
}

const EXTRA: Record<TreeExtra, { name: T2; hint: T2 }> = {
  licks: { name: { en: 'Licks', he: 'ליקים' }, hint: { en: 'Approach licks, enclosures, licks over ii–V', he: 'ליקי גישה, כיתורים, ליקים על ii–V' } },
  phrases: { name: { en: 'My phrases', he: 'הפראזות שלי' }, hint: { en: 'What you captured in Encore, in every key', he: 'מה שתפסת בהדרן, בכל הסולמות' } },
  studio: { name: { en: 'Over a band', he: 'עם להקה' }, hint: { en: 'Phrasing, vary it, trading fours, over the band', he: 'פרייזינג, וריאציות וחילופי ארבע, עם הלהקה' } },
  // B5 (the improvisation ladder engine) adds the row; until then the source never lists it
  stages: { name: { en: 'Improvisation stages', he: 'שלבי אלתור' }, hint: { en: 'Level by level', he: 'רמה אחר רמה' } },
  // SPEC-ETUDES v0.4: drawn by the hub (`etudesOf`: the area's need line and étude list), never as a link row
  etudes: { name: { en: 'Études', he: 'אטיודים' }, hint: { en: 'Library études', he: 'אטיודים מהספרייה' } },
};

export interface TopicTreeProps {
  tree: Tree;
  lang: Lang;
  /** 'all', an area id, or 'other' (the loose rows). */
  topic: string;
  items: Record<string, ItemState>;
  /** The learner's level in an area (null = none yet). */
  areaLevel: (area: string) => number | null;
  /** A sub-area's level and the level its marks count from (subMarks.ts, the session gate's); absent = the area level
   *  (no pill). Null = no claim. */
  subMarks?: (sub: string) => SubMarks | null;
  /** A step's measured progress for the row bar (passed / played items), or undefined while it is being read. */
  progressOf: (step: TreeStep) => LevelProgress | undefined;
  /** The row starts practice at once (undefined while being read). */
  directOf: (row: TreeExercise) => boolean | undefined;
  /** Rows with a level of today's workout. */
  todayOf?: (row: TreeExercise) => boolean;
  todayMark?: ReactNode;
  openSubs: readonly string[];
  onOpenSub: (sub: string) => void;
  /** Tap a row: practise it (or open its page when it cannot start at once); `steps` = open the step list. */
  onRow: (row: TreeExercise, steps: boolean) => void;
  onExtra: (k: TreeExtra) => void;
  /** Extra content after an area's sub-areas (the jazz track's études under Technique). */
  afterArea?: (area: string) => ReactNode;
  /** SPEC-ETUDES v0.4: the Études area's list of library études (its one row's slot); absent = not drawn. */
  etudesOf?: (sub: string) => ReactNode;
  /** A learner of two tracks (AUDIT-TRACK-SUBAREAS items 9-12): each track's own levels, for the per-track line of a sub-area
   *  both tracks read. Absent / one track = no track marks at all (nothing to tell apart). */
  trackView?: TrackLevelsView | null;
}

export function TopicTree(p: TopicTreeProps) {
  const { tree, lang, topic } = p;
  const he = lang === 'he';
  const marks = new Set<TreeMark>();
  const all = topic === 'all';
  const areas = topic === 'other' ? [] : tree.areas.filter((a) => all || a.id === topic);
  const marksOf = (s: TreeSub): SubMarks | null => {
    if (p.subMarks) return p.subMarks(s.id);
    const a = p.areaLevel(s.area);
    return a === null ? null : { level: null, gate: a, now: a + 1, start: null };
  };
  const row = (r: TreeExercise, m: SubMarks | null) => {
    const direct = p.directOf(r);
    // the bar counts the steps up to the sub-area's gate level (rowBar.ts), the level the marks count from
    const bar = rowBar(r.steps.map((s) => ({ level: s.level, prog: p.progressOf(s) })), m ? m.gate : null);
    if (bar.played > 0) marks.add('played');
    const now = !!m && rowIsNow(r.steps, m.now);
    if (now) marks.add('now');
    const above = isAboveNow(r.lo, m);
    const beyond = r.lo !== null && r.lo >= BEYOND;
    if (r.lo !== null) marks.add('range');
    if (above) marks.add('above');
    if (beyond) marks.add('beyond');
    const name = treeText(r.name, lang);
    const card = (
      <button
        key={r.id}
        type="button"
        className="drill-family c2-fam tt-row"
        onClick={() => p.onRow(r, false)}
        data-family={r.family}
        data-exercise={r.id}
        data-steps={r.steps.map((s) => s.id).join(' ')}
        data-family-direct={direct ? '1' : direct === undefined ? 'pending' : undefined}
        aria-busy={direct === undefined || undefined}
      >
        <span className="c2-txt">
          <b dir="auto">
            <BidiText text={name} />
            {p.todayOf?.(r) && p.todayMark}
          </b>
          <small>
            {r.lo !== null && (
              <>
                <span className="lvl">{levelRange(r.lo, r.hi, lang)}</span>
                {' · '}
              </>
            )}
            {keysLabel(r.keys, lang)}
            {' · '}
            {stepsLabel(r.steps.length, lang)}
            {now && <NowTag lang={lang} />}
            {above && <Tag k="above" lang={lang} />}
            {beyond && <Tag k="beyond" lang={lang} />}
          </small>
          <span className="c2-bar c2-fam-bar" aria-hidden="true">
            <i style={{ width: `${(100 * bar.solid).toFixed(1)}%` }} />
            {bar.played > 0 && <i className="c2-played" style={{ width: `${(100 * bar.played).toFixed(1)}%` }} />}
          </span>
        </span>
        {direct && <span className="sr-only">{he ? 'מתחיל תרגול' : 'Starts practice'}</span>}
        {!direct && <LineIcon k="chev" size={16} className="c2-chev" />}
      </button>
    );
    if (!direct) return card;
    return (
      <div key={r.id} className="drill-family-wrap c2-fam-wrap">
        {card}
        <button type="button" className="drill-family-levels c2-fam-levels" onClick={() => p.onRow(r, true)} aria-label={he ? `השלבים: ${r.name.he}` : `${r.name.en}: steps`} title={he ? 'השלבים' : 'Steps'} data-family-levels={r.family} data-exercise-steps={r.id} data-steps={r.steps.map((s) => s.id).join(' ')}>
          <LineIcon k="level" size={18} />
        </button>
      </div>
    );
  };
  const extraRow = (k: TreeExtra) => (
    <button key={k} type="button" className="drill-family drill-songs-link tt-extra" onClick={() => p.onExtra(k)} data-topic-link={k} data-tree-extra={k}>
      <b dir="auto">
        <BidiText text={treeText(EXTRA[k].name, lang)} />
      </b>
      <small dir="auto">
        <BidiText text={treeText(EXTRA[k].hint, lang)} />
      </small>
    </button>
  );
  const subBlock = (s: TreeSub, only: boolean) => {
    const m = marksOf(s);
    const learner = p.areaLevel(s.area);
    const folded = all && !p.openSubs.includes(s.id) && s.exercises.length > TREE_ROWS_SHOWN + 1;
    const shown = folded ? s.exercises.slice(0, TREE_ROWS_SHOWN) : s.exercises;
    // owner 2026-12-14: a sub-area the next level does not need yet is faint, "from Level 6" (aheadOf); its rows stay open;
    // an unknown level makes no claim (as isAbove)
    // SPEC-MULTI-TRACK §2.4: each row reads its own track among the chosen ones (an O row its track), not only the first
    const st = progressStores();
    const ahead = learner === null ? null : aheadOf(s.id as PianoSubId, learner + 1, subTrackFor(s.id as PianoSubId, st.tracks ?? (st.track ? [st.track] : undefined)));
    if (ahead !== null) marks.add('ahead');
    // AUDIT-TRACK-SUBAREAS: two tracks — the sub-area of one track says so, the sub-area both read has a line per track and a
    // note where a track has nothing in it (one track: none of it)
    const twoTracks = (st.tracks?.length ?? 0) > 1;
    const ownTrack = twoTracks ? trackMark(onlyTrackOf(s.id)) : null;
    if (ownTrack) marks.add(ownTrack === 'classical' ? 'tClassical' : 'tJazz');
    const both = twoTracks && !onlyTrackOf(s.id) && (SUB_SCOPE as Record<string, { kind: string }>)[s.id]?.kind === 'V';
    const tLines = both && p.trackView ? subTrackLines(p.trackView, s.id as PianoSubId) : [];
    const tNotes = twoTracks ? subTrackNotes(s.id, s.exercises.flatMap((r) => r.steps), st.tracks, m?.now ?? null) : [];
    if (m?.level != null) marks.add('pill');
    // a sub-area with no level yet: where to start (the gate's lowest open level), never a "0"; not on one not needed yet
    const start = m && m.level === null && ahead === null ? m.start : null;
    const keyLine = s.keyKind === 'key' ? subKeyLine({ sub: s.id, level: m ? m.level : learner, items: p.items, lang }) : null;
    return (
      <section key={s.id} className={`tt-sub${ahead !== null ? ' tt-sub-ahead' : ''}`} data-tree-sub={s.id} data-tree-ahead={ahead ?? undefined} aria-labelledby={`tt-sub-${s.id}`}>
        <h3 className="tt-sub-h" id={`tt-sub-${s.id}`}>
          {/* an area with one sub-area (Comping, Sight-reading, Pieces) does not repeat its name */}
          {!only && (
            <span dir="auto">
              <BidiText text={treeText(s.name, lang)} />
            </span>
          )}
          {ownTrack && <TrackTag t={ownTrack} lang={lang} />}
          {m?.level != null && tLines.length === 0 && <LevelPill n={m.level} lang={lang} />}
          {ahead !== null && <AheadTag first={ahead} lang={lang} />}
          {s.exercises.length > 0 && <small>{rowsLabel(s.exercises.length, lang)}</small>}
        </h3>
        {tLines.length > 0 && <SubTrackLinesView sub={s.id} lines={tLines} lang={lang} />}
        {tNotes.length > 0 && <SubTrackNoteView sub={s.id} notes={tNotes} lang={lang} />}
        {start !== null && (
          <p className="tt-start" data-tree-start={start}>
            {he ? 'להתחיל כאן: ' : 'Start here: '}
            <b>{start <= 0 ? LEVEL_WORDS.first[lang] : he ? `שלבי ${levelLabel(start, lang)}` : `${levelLabel(start, lang)} steps`}</b>
          </p>
        )}
        {keyLine && (
          <p className="tt-keyline c2-note" dir="auto" data-tree-keyline={s.id}>
            <BidiText text={keyLine} />
          </p>
        )}
        <div className="drill-families">
          {s.extra.filter((k) => k !== 'stages').map((k) => (k === 'etudes' ? <div key={k} data-tree-etudes={s.id}>{p.etudesOf?.(s.id)}</div> : extraRow(k)))}
          {shown.map((r) => row(r, m))}
        </div>
        {folded && (
          <button type="button" className="c2-link c2-more" onClick={() => p.onOpenSub(s.id)} data-tree-more={s.id}>
            {he ? `עוד ${countNoun(s.exercises.length - shown.length, 'תרגילים', 'he')}` : `${s.exercises.length - shown.length} more ${s.exercises.length - shown.length === 1 ? 'exercise' : 'exercises'}`}
          </button>
        )}
      </section>
    );
  };
  const body = (
    <>
      {areas.map((a) => (
        <section key={a.id} className="drill-topic tt-area" data-drill-topic={a.id}>
          {all && (
            <h2 className="c2-gt" data-tree-area-level={p.areaLevel(a.id) ?? ''}>
              <bdi translate="no" data-axis="1">
                {a.name}
              </bdi>
              {levelText(p.areaLevel(a.id), lang) && <span className="tt-gl">{` · ${levelText(p.areaLevel(a.id), lang)}`}</span>}
            </h2>
          )}
          {a.subs.map((s) => subBlock(s, a.subs.length === 1))}
          {p.afterArea?.(a.id)}
        </section>
      ))}
      {(all || topic === 'other') && tree.loose.length > 0 && (
        <section className="drill-topic tt-area" data-drill-topic="other">
          {all && <h2 className="c2-gt">{he ? 'עוד' : 'More'}</h2>}
          <div className="drill-families">{tree.loose.map((r) => row(r, null))}</div>
        </section>
      )}
    </>
  );
  return (
    <div className="tt-tree" data-topic-tree={topic}>
      {body}
      <TreeLegend marks={marks} lang={lang} />
    </div>
  );
}

/** The step list's line for one step: its level, its keys, and the marks (SPEC §2.1: shown and playable, never locked). */
export function StepMeta({ step, marks, lang }: { step: TreeStep; marks: Pick<SubMarks, 'gate' | 'now'> | null; lang: Lang }) {
  const above = isAboveNow(step.level, marks);
  const beyond = step.level !== null && step.level >= BEYOND;
  const trk = stepTrackMark(step.id);
  return (
    <small className="tt-step-meta" data-step-level={step.level ?? ''}>
      {step.level !== null && step.level < BEYOND && (
        <>
          {stepLevel(step.level, lang)}
          {' · '}
        </>
      )}
      {keysLabel(step.keys, lang)}
      {trk && <TrackTag t={trk} lang={lang} />}
      {above && <Tag k="above" lang={lang} />}
      {beyond && <Tag k="beyond" lang={lang} />}
    </small>
  );
}
/** The marks a step list shows (for its legend). */
export const stepMarks = (steps: readonly TreeStep[], marks: Pick<SubMarks, 'gate' | 'now'> | null): Set<TreeMark> => {
  const m = new Set<TreeMark>();
  for (const s of steps) {
    if (isAboveNow(s.level, marks)) m.add('above');
    if (s.level !== null && s.level >= BEYOND) m.add('beyond');
    const t = stepTrackMark(s.id);
    if (t) m.add(t === 'classical' ? 'tClassical' : 'tJazz');
  }
  return m;
};
