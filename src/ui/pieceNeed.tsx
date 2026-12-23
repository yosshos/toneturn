// The one "what's missing" line of a piece-fed area (owner 2026-12-19): Repertoire and Études name what their next level
// still needs, the same words on the area page, the skill-map row, the "My pieces" header and the shelf caption. The need
// comes from the one engine (engine/repLadder.ts pieceNeedOf, via progressView `need` / `pieceNeed`); this file only words
// it. Hebrew: רמה for level; no English term here, so no isolate; no isolate ever holds a list.

import type { ReactNode } from 'react';
import type { CharClass } from '../engine/piece/repState';
import type { PieceNeed } from '../engine/repLadder';
import type { PieceSub } from '../engine/progressView';
import { ETUDE_PART_NAME, type EtudePart } from '../engine/etudes';
import { levelLabel } from '../engine/levelLabel';
import { countNoun } from '../engine/plural';
import { LevelName } from './LevelName';

type Lang = 'en' | 'he';
/** A piece-fed sub-area of Repertoire (progressView PieceSub). */
export type PieceArea = PieceSub;

/** The character classes (Repertoire §2.6). */
export const CLS: Record<CharClass, { en: string; he: string }> = { A: { en: 'Agile', he: 'זריזה' }, B: { en: 'Lyrical', he: 'לירית' }, C: { en: 'Other style', he: 'סגנון אחר' } };

const partName = (p: string, lang: Lang): string => ETUDE_PART_NAME[p as EtudePart]?.[lang] ?? p;

/** A tune's character class as its form kind (tunes/rank.ts tuneTagsOf: blues A, song form B, modal C). */
export const TUNE_CLS: Record<CharClass, { en: string; he: string }> = { A: { en: 'a blues', he: 'בלוז' }, B: { en: 'a song form', he: 'צורת שיר' }, C: { en: 'a modal tune', he: 'שיר מודאלי' } };
/** SPEC-WORKOUT-PICKER §4.3 what a standard fills beyond its form kind (the picker's "Fills it" words, mockup). */
export const TUNE_FILL: Record<'improv-rh' | 'melody', { en: string; he: string }> = { 'improv-rh': { en: 'an improvised right hand', he: 'יד ימין מאלתרת' }, melody: { en: 'its melody', he: 'המנגינה שלו' } };

/** One missing condition in words, lower case ("a piece from another period", "one more étude of finger work"). */
export function needKindText(kind: PieceNeed['kind'], need: Pick<PieceNeed, 'target' | 'parts' | 'have' | 'present'>, lang: Lang, area: PieceArea | 'standards'): string {
  const he = lang === 'he';
  const lv = levelLabel(need.target, lang);
  // SPEC-WORKOUT-PICKER §4.3: the tunes sub-area's conditions (its rank rule's), in a tune's words
  if (area === 'standards') {
    if (kind === 'improv' || kind === 'rh') return he ? 'שיר שיד ימין מאלתרת בו' : 'a tune with an improvised right hand';
    if (kind === 'melody') return he ? 'שיר עם המנגינה שלו' : 'a tune with its melody';
    if (kind === 'memory') return he ? 'שיר בעל פה' : 'a tune from memory';
    if (kind === 'character') {
      const other = (['B', 'A', 'C'] as CharClass[]).filter((c) => !need.present.includes(c));
      return other.map((c) => TUNE_CLS[c][lang]).join(he ? ' או ' : ' or ');
    }
    return he ? `${need.have > 0 ? 'עוד ' : ''}שיר ב${lv}` : `${need.have > 0 ? 'one more' : 'a'} tune at ${lv}`;
  }
  if (area === 'etudes') {
    if (kind === 'part' && need.parts.length === 1) return he ? `עוד אטיוד של ${partName(need.parts[0], lang)}` : `one more étude of ${partName(need.parts[0], lang)}`;
    if (kind === 'part') return he ? `אטיוד של ${partName('fingers', lang)} ואחד של ${partName('figures', lang)}` : `an étude of ${partName('fingers', lang)} and one of ${partName('figures', lang)}`;
    if (need.target <= 0) return he ? 'אטיוד ראשון' : 'a first étude';
    return he ? `אטיוד ב${lv}` : `an étude at ${lv}`;
  }
  if (kind === 'key') return he ? 'יצירה בסולם אחר' : 'a piece in another key';
  if (kind === 'period') return he ? 'יצירה מתקופה אחרת' : 'a piece from another period';
  if (kind === 'character') {
    const other = (['B', 'A', 'C'] as CharClass[]).filter((c) => !need.present.includes(c));
    const names = other.map((c) => (he ? CLS[c].he : CLS[c].en.toLowerCase()));
    return he ? `יצירה ${names.join(' או ')}` : `a ${names.join(' or ')} piece`;
  }
  return he ? `${need.have > 0 ? 'עוד ' : ''}יצירה ב${lv}` : `${need.have > 0 ? 'one more' : 'a'} ${lv} piece`;
}

/** What is left, counted, inside a sentence ("one more Level 2 piece", "2 more Level 2 pieces"): the level-up card of a sub-area. */
export function needLeftText(need: PieceNeed, lang: Lang, area: PieceArea): string {
  const left = need.need - need.have;
  const lv = levelLabel(need.target, lang);
  // (one piece left, and it must be of a kind: the level and the kind, "one more Level 2 piece, in another key")
  if (left === 1 && area === 'pieces' && need.kind !== 'exercise') {
    const he = lang === 'he';
    const kind =
      need.kind === 'key' ? (he ? 'בסולם אחר' : 'in another key')
      : need.kind === 'period' ? (he ? 'מתקופה אחרת' : 'from another period')
      : need.kind === 'character' ? (['B', 'A', 'C'] as CharClass[]).filter((c) => !need.present.includes(c)).map((c) => (c === 'C' ? (he ? 'בסגנון אחר' : 'in another style') : he ? CLS[c].he : CLS[c].en.toLowerCase())).join(he ? ' או ' : ' or ')
      : null;
    if (kind) return `${needKindText('exercise', need, lang, area)}, ${kind}`;
  }
  if (left <= 1) return needKindText(need.kind, need, lang, area);
  if (lang === 'he') return `${need.have > 0 ? 'עוד ' : ''}${left} ${area === 'etudes' ? 'אטיודים' : 'יצירות'} ב${lv}`;
  return `${left} ${need.have > 0 ? 'more ' : ''}${lv} ${area === 'etudes' ? 'études' : 'pieces'}`;
}

/** "Toward Level 4: a piece from another period" — the line every surface shows. */
export function pieceNeedText(need: PieceNeed, lang: Lang, area: PieceArea | 'standards'): string {
  const he = lang === 'he';
  return `${he ? 'לקראת' : 'Toward'} ${levelLabel(need.target, lang)}: ${needKindText(need.kind, need, lang, area)}`;
}

/** The kind in words as elements: a level it names sits in the level renderer (LevelName), as every level word does. */
function NeedKind({ need, lang, area }: { need: PieceNeed; lang: Lang; area: PieceArea }) {
  const he = lang === 'he';
  const named = area === 'etudes' ? need.kind !== 'exercise' || need.target <= 0 : need.kind !== 'exercise';
  if (named) return <>{needKindText(need.kind, need, lang, area)}</>;
  const lv = <LevelName n={need.target} lang={lang} />;
  if (area === 'etudes') return he ? <>אטיוד ב{lv}</> : <>an étude at {lv}</>;
  return he ? <>{need.have > 0 ? 'עוד ' : ''}יצירה ב{lv}</> : <>{need.have > 0 ? 'one more' : 'a'} {lv} piece</>;
}

/** The line as an element (data attributes for tests and screenshots); the same words as pieceNeedText. */
export function PieceNeedLine({ need, lang, area, className = 'sm-hint', lead }: { need: PieceNeed | null | undefined; lang: Lang; area: PieceArea; className?: string; /** Words before the line. */ lead?: ReactNode }) {
  if (!need) return null;
  return (
    <small className={className} data-piece-need={area} data-piece-need-kind={need.kind} data-piece-need-target={need.target} dir="auto">
      {lead ? <>{lead} · </> : null}
      {lang === 'he' ? 'לקראת' : 'Toward'} <LevelName n={need.target} lang={lang} />: <NeedKind need={need} lang={lang} area={area} />
    </small>
  );
}

/** A level named inside a sentence: the level renderer in its own isolate, read as words, not a pill. */
export const InlineLevel = ({ n, lang }: { n: number; lang: Lang }) => (
  <bdi className="lv-in">
    <LevelName n={n} lang={lang} />
  </bdi>
);

// ───────── owner 2026-12-22: the counted form ("For Level 2: 1 of 3 pieces. 2 more to go"), the card and Today ─────────

type CountArea = PieceArea | 'standards';
/** A count of what the area takes: "3 pieces" / "1 étude" / "שיר אחד". */
function unitCount(n: number, area: CountArea, lang: Lang): string {
  if (area === 'pieces') return countNoun(n, lang === 'he' ? 'יצירות' : 'pieces', lang);
  if (lang === 'he') return area === 'etudes' ? (n === 1 ? 'אטיוד אחד' : `${n} אטיודים`) : n === 1 ? 'שיר אחד' : `${n} שירים`;
  const word = area === 'etudes' ? 'étude' : 'tune';
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/**
 * The words after "For Level M: ", from the need alone. Never "0 of" (nothing counted yet: what the level takes) and never
 * "0 more" (the count is met: the condition still missing). A named condition stays named. `going`: one is under way
 * (études); `short` (Today): the count only.
 */
export function needCountText(need: PieceNeed, lang: Lang, area: CountArea, opts: { going?: boolean; short?: boolean } = {}): string {
  const he = lang === 'he';
  const { have, need: of } = need;
  const left = of - have;
  if (left <= 0) return needKindText(need.kind, need, lang, area);
  const going = !!opts.going && area === 'etudes';
  if (have <= 0) {
    if (going && of === 1) return he ? 'אטיוד אחד, בתהליך' : 'one étude, in progress';
    const kinds = area === 'etudes' && need.parts.length > 1 ? (he ? ' משני סוגים' : ' of 2 kinds') : '';
    return `${unitCount(of, area, lang)}${kinds}${going ? (he ? ', אחד בתהליך' : ', one in progress') : ''}`;
  }
  const base = `${have} ${he ? 'מתוך' : 'of'} ${unitCount(of, area, lang)}`;
  if (opts.short) return base;
  const fem = area === 'pieces';
  const more = !he ? `${left} more to go` : left === 1 ? (fem ? 'חסרה עוד אחת' : 'חסר עוד אחד') : `${fem ? 'חסרות' : 'חסרים'} עוד ${left}`;
  const part = area === 'etudes' && need.kind === 'part' && need.parts.length === 1;
  const what =
    need.kind === 'exercise'
      ? ''
      : part
        ? `: ${partName(need.parts[0], lang)}`
        : left === 1
          ? `: ${needKindText(need.kind, need, lang, area)}`
          : `, ${he ? (fem ? 'ביניהן' : 'ביניהם') : 'including'} ${needKindText(need.kind, need, lang, area)}`;
  return `${base}. ${more}${what}${going ? (he ? ', בתהליך' : ', in progress') : ''}`;
}

/** "For Level 2: 1 of 3 pieces. 2 more to go" as an element (the level in its own isolate). */
export function PieceCountLine({ need, lang, area, going, short, lead, className }: { need: PieceNeed; lang: Lang; area: CountArea; going?: boolean; short?: boolean; /** Words before the line. */ lead?: ReactNode; className?: string }) {
  return (
    <span className={className} data-piece-count={area} data-piece-count-target={need.target}>
      {lead ? <>{lead} · </> : null}
      {lang === 'he' ? 'ל' : 'For '}
      <InlineLevel n={need.target} lang={lang} />
      {lang === 'he' ? ': \u200F' : ': '}
      {needCountText(need, lang, area, { going, short })}
    </span>
  );
}
