// The By key screens as the owner approved them (docs/SPEC-PRACTICE-BY-SUBAREA v2 §3.8, §4.4–§4.6, chunk B8; mockups
// p4 / p5 / d3 in docs/mock-practice-by-subarea.html):
//
//   • `KeysForLevel` (p5): 12 key tiles with a major / minor switch, ONE small mark per key by shape in the one accent
//     (filled dot, ring, half dot, small check in dim ink, nothing on a dashed dim tile), the one level line, the
//     five-row legend and the "left for Level N / already done for Level N+1" box. No card colours, no counters.
//   • `KeyEntryBlocks`: inside the session frame's ENTRY (SPEC-SESSION-FRAME chunk 3), the one status line and the key
//     round block under the chart; the plan is the frame's lead, its numbered steps under the main line (owner Q5
//     2026-12-14, one layer: the frame's Lead).
//   • `KeyRoundBlock`: the round's chips done / today / waiting with their legend (the entry); at the EXIT the chips the
//     session filled and "counts for Level N+1" (`KeyExit`). In the frame it folds to one line, opened on a tap (owner Q6
//     2026-12-14: the entry and exit fit 390 × 844 without a scroll).
//
// Every state comes from the engine (practice/keyState.ts through keyGridView.ts, the key round, the coach's plan); the
// learner is the one the course view read (progressView keyLearnerOf). In English the sub-area names are the chip names,
// each in its own <bdi>; in Hebrew the round's chips and lines read the sub-areas' Hebrew names (owner 2026-12-14). Level
// words only through LevelName.

import { Fragment, useMemo, useState, type ReactNode } from 'react';
import type { ItemState } from '../engine/drills/types';
import type { FamilyDef } from '../engine/drills/generate';
import type { CoachState } from '../engine/drills/coach';
import { ksPlan } from '../engine/drills/keyCoach';
import { stageDrill } from '../engine/drills/stages';
import { keyLearnerOf, type AreaRow } from '../engine/progressView';
import { isOptional, GRID_ORDER, keyEntryStatus, keyGridTiles, levelLineCounts, MARK_OF, nextLevelCredit, roundChips, roundFilled, subChipName, subShortName, type ChipState, type EntryStatus, type GridTile, type KeyMarkKind } from '../engine/practice/keyGridView';
import { keyRoundState, roundWindow, type KeyRoundState } from '../engine/practice/keyRound';
import { keyLabel, type KeyRef } from '../engine/practice/keySets';
import { oneCount } from '../engine/plural';
import type { KeyLearner } from '../engine/practice/keyState';
import { SUB_AREA, aheadOf, firstLevelOf, isPianoSub, subAreasOf, subTrackFor, type PianoSubId, type SubId } from '../engine/subAreas';
import { progressStores, useCourseView } from './courseProgress';
import type { CourseId } from '../engine/courses';
import { LevelName } from './LevelName';
import { Icon } from './icons';
import { KeyNames } from './keyNames';
import { countNoun } from '../engine/plural';

type Lang = 'he' | 'en';
// a counted noun with a count of one reads in the singular ("תת־תחום אחד"): oneCount, engine/plural.ts
const T = (lang: Lang, en: ReactNode, he: ReactNode): ReactNode => {
  const x = lang === 'he' ? he : en;
  return typeof x === 'string' ? oneCount(x, lang) : x;
};

/** The level an area works towards (the key lines' level, else the bar's next level, else its level + 1). */
export const areaTarget = (row: Pick<AreaRow, 'keys' | 'levelBar' | 'level'> | undefined): number => Math.min(8, row?.keys?.level ?? row?.levelBar?.next ?? (row?.level ?? -1) + 1);

/** The key learner and each key-based sub-area's level (its area's target), from the one course view. */
function useKeyModel(course: CourseId, items: Record<string, ItemState>): { learner: KeyLearner; levelOf: (sub: PianoSubId) => number; rows: readonly AreaRow[] } | null {
  const view = useCourseView(course, { drillItems: items, vocal: undefined });
  return useMemo(() => {
    const learner = keyLearnerOf(view.areas);
    if (!learner) return null;
    const levelOf = (sub: PianoSubId) => areaTarget(view.areas.find((r) => r.area === SUB_AREA[sub].area));
    return { learner, levelOf, rows: view.areas };
  }, [view]);
}

/** "A♭" / "Fm" for a tile; "A♭ major" / "F minor" in a line. */
const keyWord = (k: KeyRef, lang: Lang): ReactNode => (
  <>
    <bdi dir="ltr">{keyLabel(k).replace(/m$/, '')}</bdi> {k.minor ? T(lang, 'minor', 'מינור') : T(lang, 'major', 'מז׳ור')}
  </>
);
const subBdi = (sub: string, full = false) => {
  // a chip name can hold two parts ("Technique · scales"): each its own isolate, the dot outside (no isolate holds a list)
  const parts = (full ? subChipName(sub) : subShortName(sub)).split(' · ');
  return parts.length === 1 ? (
    <bdi dir="ltr" translate="no" data-axis={`sub:${sub}`}>
      {parts[0]}
    </bdi>
  ) : (
    <>
      {parts.map((x, i) => (
        <span key={i}>
          {i > 0 && ' · '}
          <bdi dir="ltr" translate="no" {...(i === 0 ? { 'data-axis': `sub:${sub}` } : {})}>
            {x}
          </bdi>
        </span>
      ))}
    </>
  );
};
/** A sub-area in a chip or a line: Hebrew = its Hebrew name (plain text in the line), English = the chip name in its own
 *  isolate (owner 2026-12-14: no English sub-area names on the Hebrew key entry and exit). */
const subWord = (sub: string, lang: Lang, full = false) => (lang === 'he' && isPianoSub(sub) ? <span data-axis={`sub:${sub}`}>{SUB_AREA[sub].name.he}</span> : subBdi(sub, full));
/** Keys as a list: each key its own isolate, the separators outside (Hebrew: "A, B ו־C"). */
const keyList = (ks: readonly KeyRef[], lang: Lang = 'en') => <KeyNames names={ks.map(keyLabel)} lang={lang} />;
/** A list read in the line's own language (owner review 2026-12-13, bidi): every English name or key is its own
 *  isolate; the commas and the Hebrew "ו־" sit between the isolates, never inside one. */
/** (`hebrew`: every item a Hebrew word — the "ו" joins it directly, as Hebrew spells it; the maqaf only before a
 *  name or key in Latin letters) */
function joinList(items: readonly ReactNode[], lang: Lang, hebrew = false): ReactNode {
  return items.map((x, i) => (
    <Fragment key={i}>
      {i > 0 && (i === items.length - 1 ? (lang === 'he' ? (hebrew ? ' ו' : ' ו־') : items.length > 2 ? ', and ' : ' and ') : ', ')}
      {x}
    </Fragment>
  ));
}

// ------------------------------------------------------------------------------------------------ the marks

const CHECK = (
  <svg className="bk-mk check" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2 6.5l2.6 2.5L10 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
/** One mark, by shape: dot, ring, half, check; `none` keeps its place empty (the legend shows a hairline square). */
export function KeyMark({ kind, legend = false }: { kind: KeyMarkKind; legend?: boolean }) {
  if (kind === 'check') return CHECK;
  return <span className={`bk-mk ${kind}${legend && kind === 'none' ? ' lg' : ''}`} aria-hidden="true" />;
}

const MARK_WORDS: Record<KeyMarkKind, { en: string; he: string }> = {
  dot: { en: 'Required, passed', he: 'חובה, עבר' },
  ring: { en: 'Required, not yet', he: 'חובה, עוד לא' },
  half: { en: 'Required, fading', he: 'חובה, דוהה' },
  check: { en: 'Extra key, passed', he: 'סולם נוסף, עבר' },
  none: { en: 'Extra key', he: 'סולם נוסף' },
};

/** SPEC-STANDARDS-LIBRARY v1.8 §13.2 a tune tile (tunePage.ts TileView). */
export interface TuneTile {
  key: KeyRef;
  open: boolean;
  count: boolean;
  used: number;
  mark: KeyMarkKind;
}
/** v1.8 the tune tiles' marks: dot = clean in this Role at this level; ring = counts now, not yet clean in this Role;
 *  check = played clean outside the open set (free practice). */
const TUNE_MARK_WORDS: Record<KeyMarkKind, { en: string; he: string }> = {
  dot: { en: 'clean in this Role', he: 'נקי בתפקיד הזה' },
  ring: { en: 'not yet clean in this Role', he: 'עוד לא נקי בתפקיד הזה' },
  half: { en: 'fading', he: 'דוהה' },
  check: { en: 'played clean, free practice', he: 'נוגן נקי, תרגול חופשי' },
  none: { en: '', he: '' },
};
/** §14.15 the picked key's mark (inside the filled tile). */
const SEL_CHECK = (
  <svg className="bk-sel" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** The five-row legend (symbol-legend rule), worded as the mockup; `level` is the level the required keys are for. */
export function KeyLegend({ level, lang }: { level: number; lang: Lang }) {
  const L = <LevelName n={level} lang={lang} />;
  const N = <LevelName n={Math.min(8, level + 1)} lang={lang} />;
  const what: Record<KeyMarkKind, ReactNode> = {
    dot: T(lang, <>counts for your {L} round</>, <>נספר לסבב של {L}</>),
    ring: T(lang, <>your {L} round can ask for it</>, <>הסבב של {L} יכול לבקש אותו</>),
    half: T(lang, 'passed a while ago; one take keeps it', 'עבר לפני זמן; ניסיון אחד שומר עליו'),
    check: T(lang, <>already done for {N}</>, <>כבר עשית ל{N}</>),
    none: T(lang, 'not needed now, open any time', 'לא נדרש עכשיו, פתוח תמיד'),
  };
  return (
    <div className="bk-legend" data-bk-legend="5">
      {(['dot', 'ring', 'half', 'check', 'none'] as KeyMarkKind[]).map((k) => (
        <div key={k} data-bk-legend-row={k}>
          <KeyMark kind={k} legend />
          <span>
            <b>{MARK_WORDS[k][lang]}</b> · {what[k]}
          </span>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ p5: keys for your level

/** "Level 4 keys: 8 of 10 major passed · 1 fading" (§4.5, the only number on the grid). */
export function LevelLine({ tiles, level, minor, lang }: { tiles: readonly GridTile[]; level: number; minor: boolean; lang: Lang }) {
  const c = levelLineCounts(tiles);
  const L = <LevelName n={level} lang={lang} />;
  const mode = minor ? T(lang, 'minor', 'במינור') : T(lang, 'major', 'במז׳ור');
  const head = !c.required ? T(lang, <>{L} keys: none in {minor ? 'minor' : 'major'}</>, <>סולמות {L}: אין {mode}</>) : T(lang, <>{L} keys: {c.passed} of {c.required} {mode} passed</>, <>סולמות {L}: {c.passed} מתוך {c.required} {mode} עברו</>);
  return (
    <p className="bk-line" data-bk-line={`${c.passed}/${c.required}/${c.fading}`}>
      <b>{head}</b>
      {c.fading > 0 && <> · {T(lang, `${c.fading} fading`, c.fading === 1 ? 'אחד דוהה' : `${c.fading} דוהים`)}</>}
    </p>
  );
}

/** "Left for Level 4: scales in F♯, A♭; one take in E♭" and "Already done for Level 5: E major" (§4.5–§4.6). */
export function LeftBox({ row, lang }: { row: AreaRow | undefined; lang: Lang }) {
  const k = row?.keys;
  if (!k) return null;
  const subs = k.left.subs.slice(0, 3);
  const doneKeys = [...new Map(k.done.flatMap((d) => d.keys.map((x) => [keyLabel(x.key), x.key] as const))).values()];
  if (!subs.length && !doneKeys.length) return null;
  const L = <LevelName n={k.level} lang={lang} />;
  const N = <LevelName n={Math.min(8, k.level + 1)} lang={lang} />;
  const majors = doneKeys.filter((x) => !x.minor);
  const minors = doneKeys.filter((x) => x.minor);
  return (
    <div className="bk-left" data-bk-left={k.left.left} data-bk-done={doneKeys.length}>
      {subs.length > 0 && (
        <p>
          <b>{T(lang, <>Left for {L}:</>, <>נשאר ל{L}:</>)}</b>{' '}
          {subs.map((s, i) => (
            <Fragment key={s.sub}>
              {i > 0 && '; '}
              {s.left.length > 0 && <>{subBdi(s.sub)} {T(lang, 'in ', 'ב־')}{keyList(s.left, lang)}</>}
              {s.left.length > 0 && s.fading.length > 0 && '; '}
              {s.fading.length > 0 && (
                <>
                  {T(lang, 'one take in ', 'ניסיון אחד ב־')}
                  {keyList(s.fading, lang)}
                  {!s.left.length && (lang === 'he' ? <> של {subBdi(s.sub)}</> : <> ({subBdi(s.sub)})</>)}
                </>
              )}
            </Fragment>
          ))}
        </p>
      )}
      {doneKeys.length > 0 && (
        <p>
          <b>{T(lang, <>Already done for {N}:</>, <>כבר עשית ל{N}:</>)}</b> {majors.length > 0 && <>{keyList(majors, lang)} {T(lang, 'major', 'מז׳ור')}</>}
          {majors.length > 0 && minors.length > 0 && T(lang, ', ', '; ')}
          {minors.length > 0 && <>{keyList(minors.map((x) => ({ ...x, minor: false })), lang)} {T(lang, 'minor', 'מינור')}</>}
        </p>
      )}
    </div>
  );
}

/** The 12 tiles: one mark each (MARK_OF of its keyState), optional keys dim on a dashed tile; `tiles` null = names only
 *  (a course without key sets). Buttons with `onKey`, else static. */
export function KeyTiles({ tiles, minor, lang, onKey, cur = null, today, tune, sel = null }: { tiles: readonly GridTile[] | null; minor: boolean; lang: Lang; onKey?: (pc: number) => void; cur?: number | null; today?: Map<string, number>; /** SPEC-STANDARDS-LIBRARY v1.8 §13.2 / §14.15: a tune's tiles (engine/tunes/tunePage.ts): open or dashed, the `count` state (counts now), the used number, the Role's mark. */ tune?: readonly TuneTile[]; /** §14.15 the key picked for the take (the selection outline and check). */ sel?: number | null }) {
  const g = minor ? 'minor' : 'major';
  if (tune) {
    return (
      <div className="key-grid bk-grid" dir="ltr" data-key-grid={g} data-tune-grid="1">
        {tune.map(({ key, open, count, used, mark }) => {
          const cls = `key-card bk-tile${open ? '' : ' opt'}${count ? ' cnt' : ''}${sel === key.pc ? ' sel' : ''}`;
          const he = lang === 'he';
          const words = [count ? (he ? 'נספר עכשיו' : 'counts now') : null, used ? (he ? `בשימוש של ${used}` : `used by ${used}`) : null, mark !== 'none' ? TUNE_MARK_WORDS[mark][lang] : null].filter(Boolean).join(', ');
          const label = `${keyLabel(key)}${words ? `: ${words}` : ''}`;
          const body = (
            <>
              {sel === key.pc ? SEL_CHECK : <KeyMark kind={mark} />}
              <bdi>{keyLabel(key)}</bdi>
              {used > 0 && <span className="bk-n">{used}</span>}
            </>
          );
          const data = { 'data-key-card': key.pc, 'data-count': count ? '1' : undefined, 'data-used': used || undefined, 'data-mark': mark, 'data-open': open ? '1' : undefined };
          return onKey ? (
            <button key={key.pc} type="button" className={cls} onClick={() => onKey(key.pc)} aria-pressed={sel === key.pc} aria-label={label} title={label} {...data}>
              {body}
            </button>
          ) : (
            <span key={key.pc} className={cls} aria-label={label} {...data}>
              {body}
            </span>
          );
        })}
      </div>
    );
  }
  return (
    <div className="key-grid bk-grid" dir="ltr" data-key-grid={g}>
      {(tiles ?? GRID_ORDER.map((pc) => ({ key: { pc, minor }, state: null }))).map(({ key, state }) => {
        const mark = state ? MARK_OF[state] : null;
        const opt = !state || isOptional(state);
        const cls = `key-card bk-tile${opt ? ' opt' : ''}${cur === key.pc ? ' week cur' : ''}`;
        const label = `${keyLabel(key)}${state ? `: ${MARK_WORDS[MARK_OF[state]][lang]}` : ''}`;
        const nToday = today?.get(`${g}-${key.pc}`) ?? 0;
        const body = (
          <>
            {mark && <KeyMark kind={mark} />}
            <bdi>{keyLabel(key)}</bdi>
          </>
        );
        return onKey ? (
          <button key={key.pc} type="button" className={cls} onClick={() => onKey(key.pc)} data-key-card={key.pc} data-key-state={state ?? undefined} data-today={nToday || undefined} aria-label={label} title={label}>
            {body}
          </button>
        ) : (
          <span key={key.pc} className={cls} data-key-card={key.pc} data-key-state={state ?? undefined} aria-label={label}>
            {body}
          </span>
        );
      })}
    </div>
  );
}

/**
 * p5 "Keys for your level": the grid of one sub-area (Technique · scales, the mockup's), its level line, the legend and
 * the box. `onKey` opens a key (tiles are buttons); without it the tiles are static (the entry's desktop pane). `cur`:
 * the key outlined (the key of the week; the session's key at the entry).
 */
export function KeysForLevel({ course, items, lang, minor, onMinor, onKey, cur = null, sub = 'scales', head = true, today }: { /** The course whose areas carry key sets (hasKeySets): its learner and levels. */ course: CourseId; items: Record<string, ItemState>; lang: Lang; minor: boolean; onMinor?: (minor: boolean) => void; onKey?: (pc: number) => void; cur?: number | null; sub?: PianoSubId; /** The screen title and sub-line (the phone's p5); false = the desktop pane's small heading. */ head?: boolean; /** Keys with cells in today's plan (`major-0` → n): a data mark only (no badge, §4.5 calm). */ today?: Map<string, number> }) {
  const m = useKeyModel(course, items);
  const level = m ? m.levelOf(sub) : 0;
  const tiles = useMemo(() => (m ? keyGridTiles(sub, m.learner, level, minor) : null), [m, sub, level, minor]);
  const row = m?.rows.find((r) => r.area === SUB_AREA[sub].area);
  return (
    <section className="bk-keys" data-key-levels={sub} data-key-level={level}>
      {head ? (
        <header className="bk-keys-h">
          <h2>{T(lang, 'Keys for your level', 'סולמות לרמה שלך')}</h2>
          <small>
            {subBdi(sub, true)} · <LevelName n={level} lang={lang} />
          </small>
        </header>
      ) : (
        <p className="bk-keys-sh">
          {T(lang, 'Keys for your level', 'סולמות לרמה שלך')} · {subBdi(sub, true)}
        </p>
      )}
      {onMinor && (
        <div className="bk-seg" role="radiogroup" aria-label={T(lang, 'Major or minor', 'מז׳ור או מינור') as string}>
          {[false, true].map((x) => (
            <button key={String(x)} type="button" role="radio" aria-checked={minor === x} className={minor === x ? 'on' : ''} onClick={() => onMinor(x)} data-key-group={x ? 'minor' : 'major'}>
              {x ? T(lang, 'Minor', 'מינור') : T(lang, 'Major', 'מז׳ור')}
            </button>
          ))}
        </div>
      )}
      {tiles && <LevelLine tiles={tiles} level={level} minor={minor} lang={lang} />}
      <KeyTiles tiles={tiles} minor={minor} lang={lang} onKey={onKey} cur={cur} today={today} />
      {tiles && <KeyLegend level={level} lang={lang} />}
      {tiles && <LeftBox row={row} lang={lang} />}
    </section>
  );
}

// ------------------------------------------------------------------------------------------------ p4: the key entry

/** "A♭ major is required for Level 4 · scales passed, arpeggios not yet" (§3.8 / §4.5). */
export function EntryStatusLine({ st, lang }: { st: EntryStatus; lang: Lang }) {
  const L = <LevelName n={st.level} lang={lang} />;
  const names = (xs: readonly string[]) => {
    const shown = xs.slice(0, 2);
    const more = xs.length - shown.length;
    // (Hebrew: the sub-areas' Hebrew names, plain text in the line; English: each name its own isolate — the commas and
    // "and" outside, never a list inside one isolate)
    const one = (sub: string) => (lang === 'he' && isPianoSub(sub) ? <span data-axis={`sub:${sub}`}>{SUB_AREA[sub].name.he}</span> : subBdi(sub));
    return joinList([...shown.map(one), ...(more > 0 ? [T(lang, `${more} more`, `עוד ${more}`)] : [])], lang, shown.every((x) => isPianoSub(x)));
  };
  const parts: ReactNode[] = [];
  if (st.passed.length) parts.push(<>{names(st.passed)} {T(lang, 'passed', 'עבר')}</>);
  if (st.fading.length) parts.push(<>{names(st.fading)} {T(lang, 'fading', 'דוהה')}</>);
  if (st.notYet.length) parts.push(<>{names(st.notYet)} {T(lang, 'not yet', 'עוד לא')}</>);
  const kind = st.required ? (st.notYet.length ? 'req-not-yet' : st.fading.length ? 'req-fading' : 'req-passed') : st.nextDone ? 'opt-passed' : 'opt-not-yet';
  return (
    <p className="bk-status" data-bk-status={kind} data-bk-level={st.level}>
      {keyWord(st.key, lang)}{' '}
      {st.required ? (
        <>
          {T(lang, <>is required for {L}</>, <>הוא חובה ל{L}</>)}
          {parts.length > 0 && ' · '}
          {parts.map((p, i) => (
            <Fragment key={i}>
              {i > 0 && ', '}
              {p}
            </Fragment>
          ))}
        </>
      ) : (
        <>
          {T(lang, <>is an extra key for {L}</>, <>הוא סולם נוסף ל{L}</>)} · {st.nextDone ? T(lang, <>already done for <LevelName n={Math.min(8, st.level + 1)} lang={lang} /></>, <>כבר עשית ל<LevelName n={Math.min(8, st.level + 1)} lang={lang} /></>) : T(lang, 'not needed now, open any time', 'לא נדרש עכשיו, פתוח תמיד')}
        </>
      )}
    </p>
  );
}

/** The key-based sub-areas that gate at the level their area works towards (the key page's header reads them all), in
 *  every chosen track (SPEC-MULTI-TRACK §2.4: each row reads its own track, subTrackFor). */
const gatingSubs = (course: CourseId, levelOf: (s: SubId) => number) => {
  const st = progressStores();
  const tracks = st.tracks ?? (st.track ? [st.track] : undefined);
  return subAreasOf(course).filter((s) => s.keyKind === 'key' && firstLevelOf(s.id, subTrackFor(s.id, tracks)) !== null && aheadOf(s.id, levelOf(s.id), subTrackFor(s.id, tracks)) === null).map((s) => ({ sub: s.id, level: levelOf(s.id) }));
};

/** §4.5 the key page's header: what the key's state (its weakest required sub-area) means, in one short line. */
export function KeyPageLine({ course, items, keyRef, lang }: { /** The course whose areas carry key sets (hasKeySets): its learner and levels. */ course: CourseId; items: Record<string, ItemState>; keyRef: KeyRef; lang: Lang }) {
  const m = useKeyModel(course, items);
  const st = useMemo(() => (m ? keyEntryStatus(keyRef, gatingSubs(course, m.levelOf), m.learner) : null), [m, keyRef, course]);
  if (!st) return null;
  const L = <LevelName n={st.level} lang={lang} />;
  const N = <LevelName n={Math.min(8, st.level + 1)} lang={lang} />;
  const kind = st.required ? (st.notYet.length ? 'req-not-yet' : st.fading.length ? 'req-fading' : 'req-passed') : st.nextDone ? 'opt-passed' : st.optPassed ? 'opt-xp' : 'opt-not-yet';
  const line: Record<string, ReactNode> = {
    'req-passed': T(lang, <>Counts for your {L} round.</>, <>נספר לסבב של {L}.</>),
    'req-not-yet': T(lang, <>Your {L} round can ask for this key.</>, <>הסבב של {L} יכול לבקש את הסולם הזה.</>),
    'req-fading': T(lang, 'Passed a while ago; one take keeps it.', 'עבר לפני זמן; ניסיון אחד שומר עליו.'),
    'opt-passed': T(lang, <>Extra key · already done for {N}.</>, <>סולם נוסף · כבר עשית ל{N}.</>),
    'opt-xp': T(lang, 'Extra key · XP', 'סולם נוסף · XP'),
    'opt-not-yet': T(lang, <>Not needed for {L}. Open any time.</>, <>לא נדרש ל{L}. פתוח תמיד.</>),
  };
  return (
    <p className="bk-status bk-page-line" data-bk-page-line={kind}>
      <KeyMark kind={kind === 'req-passed' ? 'dot' : kind === 'req-not-yet' ? 'ring' : kind === 'req-fading' ? 'half' : kind === 'opt-not-yet' ? 'none' : 'check'} /> {line[kind]}
    </p>
  );
}

/** The round's chips with their legend: done / today / waiting at the entry; `filled` (the exit) marks this session's.
 *  `fold`: one line ("Key round in A major · 4 of 9 today"), the chips, legend and lines open on a tap (owner Q6). */
export function KeyRoundBlock({ chips, keyRef, lang, minutes, filled, exit = false, credit, fold = false, head }: { chips: ReturnType<typeof roundChips>; keyRef: KeyRef; lang: Lang; minutes: number; filled?: readonly string[]; exit?: boolean; /** EXIT: "counts for Level N+1" (§3.8). */ credit?: { sub: string; level: number }[]; fold?: boolean; /** The first line of the opened block (the entry's status line for this key). */ head?: ReactNode }) {
  const [open, setOpen] = useState(!fold);
  const about = Math.max(roundWindow(minutes), chips.session);
  const now = new Set(filled ?? []);
  const st = (c: { sub: string; state: ChipState }): string => (exit ? (now.has(c.sub) ? 'now' : c.state === 'today' ? 'waiting' : c.state) : c.state);
  const done = exit ? chips.done + now.size : chips.done;
  const sub = exit
    ? done >= chips.total
      ? T(lang, 'Round complete: every sub-area had its visit in this key', 'הסבב הושלם: כל תת־תחום קיבל ביקור בסולם הזה')
      : now.size
        ? T(lang, `${now.size} filled this session · ${done} of ${countNoun(chips.total, 'sub-areas', 'en')} done`, `${now.size === 1 ? 'תת־תחום אחד נוסף' : `${now.size} נוספו`} בסשן הזה · ${done} מתוך ${countNoun(chips.total, 'תתי־תחומים', 'he')}`)
        : T(lang, `${done} of ${countNoun(chips.total, 'sub-areas', 'en')} done`, `${done} מתוך ${countNoun(chips.total, 'תתי־תחומים', 'he')}`)
    : done
      ? T(lang, `Session ${chips.session} of about ${about} · ${done} of ${countNoun(chips.total, 'sub-areas', 'en')} done, ${chips.today} today`, `סשן ${chips.session} מתוך כ־${about} · ${done} מתוך ${countNoun(chips.total, 'תתי־תחומים', 'he')}, ${chips.today} היום`)
      : T(lang, `Session ${chips.session} of about ${about} · ${countNoun(chips.total, 'sub-areas', 'en')}, ${chips.today} today`, `סשן ${chips.session} מתוך כ־${about} · ${countNoun(chips.total, 'תתי־תחומים', 'he')}, ${chips.today} היום`);
  // the folded line's count: what this visit does (today / this session), else how far the round is; never a zero
  const short = exit
    ? done >= chips.total
      ? T(lang, 'complete', 'הושלם')
      : now.size
        ? T(lang, `${now.size} this session`, `${now.size} בסשן הזה`)
        : done
          ? T(lang, `${done} of ${chips.total} done`, `${done} מתוך ${chips.total}`)
          : null
    : chips.today
      ? T(lang, `${chips.today} of ${chips.total} today`, `${chips.today} מתוך ${chips.total} היום`)
      : done
        ? T(lang, `${done} of ${chips.total} done`, `${done} מתוך ${chips.total}`)
        : null;
  const title = T(lang, <>Key round in {keyWord(keyRef, lang)}</>, <>סבב סולם ב־{keyWord(keyRef, lang)}</>);
  const legend: [string, ReactNode][] = exit
    ? [['done', T(lang, 'done this round', 'נעשה בסבב')], ['now', T(lang, 'this session', 'בסשן הזה')], ['waiting', T(lang, 'waiting', 'מחכה')]]
    : [['done', T(lang, 'done this round', 'נעשה בסבב')], ['today', T(lang, 'today', 'היום')], ['waiting', T(lang, 'waiting', 'מחכה')]];
  return (
    <section className={`bk-round${fold ? ' fold' : ''}${open ? ' open' : ''}`} data-bk-round={exit ? 'exit' : 'entry'} data-bk-round-done={done} data-bk-round-total={chips.total} data-bk-round-fold={fold ? (open ? 'open' : 'closed') : undefined}>
      {fold ? (
        <h3>
          <button type="button" className="bk-round-tg" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-bk-round-toggle="1">
            <span className="bk-round-t">
              {title}
              {short && <small> · {short}</small>}
            </span>
            <span className="bk-round-chv" aria-hidden="true">
              <Icon k={open ? 'up' : 'down'} size={18} />
            </span>
          </button>
        </h3>
      ) : (
        <h3>{title}</h3>
      )}
      {open && head}
      {open && <p className="bk-round-s">{sub}</p>}
      {open && (
        <div className="bk-chips">
          {chips.chips.map((c) => (
            <span key={c.sub} className={`bk-chip ${st(c)}`} data-bk-chip={c.sub} data-bk-chip-state={st(c)}>
              {subWord(c.sub, lang, true)}
            </span>
          ))}
        </div>
      )}
      {open && (
        <div className="bk-chip-legend">
          {legend.map(([k, w]) => (
            <span key={k}>
              <i className={`bk-chip-sw ${k}`} aria-hidden="true" />
              {w}
            </span>
          ))}
        </div>
      )}
      {open && credit && credit.length > 0 && (
        <p className="bk-credit" data-bk-credit={credit.map((c) => c.sub).join(',')}>
          {keyWord(keyRef, lang)} {T(lang, 'counts for', 'נספר ל')}
          <LevelName n={credit[0].level} lang={lang} /> {T(lang, 'in ', credit.every((c) => isPianoSub(c.sub)) ? 'ב' : 'ב־')}
          {joinList(
            credit.map((c) => subWord(c.sub, lang)),
            lang,
            lang === 'he' && credit.every((c) => isPianoSub(c.sub)),
          )}
        </p>
      )}
    </section>
  );
}

/** The session's key-based sub-areas (the round's open ones) with the level each works towards. */
const subsWithLevel = (round: Pick<KeyRoundState, 'open'>, levelOf: (s: PianoSubId) => number) => round.open.filter(isPianoSub).map((sub) => ({ sub, level: levelOf(sub) }));

/** The key session's blocks in the session frame's ENTRY (SPEC-PRACTICE-BY-SUBAREA §3.8: under the chart, the one status
 *  line for this key at the learner's level and the key round's chips). The plan itself is the frame's lead. */
export function KeyEntryBlocks({ course, fam, c, items, lang, keyRef, minutes }: { /** The course whose areas carry key sets (hasKeySets): its learner and levels. */ course: CourseId; fam: FamilyDef; c: CoachState; items: Record<string, ItemState>; lang: Lang; keyRef: KeyRef; minutes: number }) {
  const m = useKeyModel(course, items);
  const round = fam.keyRound;
  const plan = useMemo(() => ksPlan(fam, c, items), [fam, c, items]);
  const st = m && round ? keyEntryStatus(keyRef, subsWithLevel(round, m.levelOf), m.learner) : null;
  const chips = round ? roundChips(round, plan.map((r) => r.area ?? '').filter(Boolean)) : null;
  if (!st && !(chips && chips.total > 0)) return null;
  const status = st ? <EntryStatusLine st={st} lang={lang} /> : null;
  // owner Q6 2026-12-14 (one screen at 390 × 844): the status line opens with the folded round, its first line
  return (
    <div className="bk-entry-blocks" data-bk-entry={keyLabel(keyRef)}>
      {chips && chips.total > 0 ? <KeyRoundBlock chips={chips} keyRef={keyRef} lang={lang} minutes={minutes} fold head={status} /> : status}
    </div>
  );
}

/** The ladder's item ids per sub-area (its levels' items): what this session could visit. */
function ladderSubs(fam: FamilyDef, open: readonly string[]): { sub: string; itemIds: string[] }[] {
  const by = new Map<string, Set<string>>();
  for (const l of fam.levels) {
    const a = l.stage?.area;
    if (!a || !open.includes(a)) continue;
    const s = by.get(a) ?? by.set(a, new Set()).get(a)!;
    for (let k = 0; k < l.specs.length; k++) s.add(stageDrill(l, k).itemId);
  }
  return [...by].map(([sub, s]) => ({ sub, itemIds: [...s] }));
}

/** The key session's EXIT (§3.8, B8): the round's chips with the ones this session filled, and "counts for Level N+1". */
export function KeyExit({ course, fam, items, lang, keyRef, minutes, since, stamp }: { /** The course whose areas carry key sets (hasKeySets): its learner and levels. */ course: CourseId; fam: FamilyDef; items: Record<string, ItemState>; lang: Lang; keyRef: KeyRef; minutes: number; since: number; /** Changes when the items should be read again (the exit's line). */ stamp: unknown }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const snap = useMemo(() => ({ items, now: Date.now() }), [stamp]);
  const m = useKeyModel(course, snap.items);
  const round = fam.keyRound;
  const after = useMemo(() => (round ? keyRoundState({ [round.key]: round.start }, round.key, ladderSubs(fam, round.due), snap.items, snap.now) : null), [fam, round, snap]);
  if (!round || !after || !round.open.length) return null;
  const filled = roundFilled(round, after);
  const chips = roundChips(round, []);
  const credit = m ? nextLevelCredit(keyRef, subsWithLevel(round, m.levelOf), m.learner, since) : [];
  return <KeyRoundBlock chips={chips} keyRef={keyRef} lang={lang} minutes={minutes} filled={filled} exit credit={credit} fold />;
}
