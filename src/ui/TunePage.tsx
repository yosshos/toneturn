// A jazz tune's page (SPEC-STANDARDS-LIBRARY v1.8 §13.2, §14.13, §14.15; mockup docs/mock-jazz-tune-card.html, approved
// 2026-12-17): the Role cards with the keys that count now, the per-key rows, the key choice before a take and the
// below-your-level block. Every key it shows comes from engine/tunes/tunePage.ts, which reads the one `freshKeys`
// (S-R14); the tiles are the Drills' KeyTiles. Any TunesTrack; the Role names and lines here are the piano Jazz track's.

import { tuneRoleName } from './tuneRoleName';
import { useMemo, useState, type ReactNode } from 'react';
import type { StandardEntry } from '../content/standards/schema';
import { standardById } from '../engine/standardsLib';
import { hasPdMelody, tunePage, type KeyRow, type RoleView, type TunePageView, type TuneStore, type TunesTrack } from '../engine/tunes';
import { keyLabel, type KeyRef } from '../engine/practice/keySets';
import { MAJOR_KEY_NAMES_HE, MINOR_KEY_NAMES } from '../engine/keyNames';
import { firstLevelOf, isPianoSub, type TrackLike } from '../engine/subAreas';
import { soloSubsFor, soloWayAt, wayId, wayLevel, type SoloSubId } from '../engine/tuneRoleTakes';
import { STAGES } from '../engine/improv/stageLadder';
import { RULE_NAME } from '../engine/improvRules';
import { KeyMark, KeyTiles } from './ByKey';
import { Icon } from './icons';
import { ReportButton } from './ReportProblem';
import '../tunePage.css';

type Lang = 'he' | 'en';

/** What the page reads from the learner (App): the track level, the take store, the Solo sub-area levels, the take start. */
export interface TuneCtx {
  tt: TunesTrack;
  store: TuneStore;
  /** The learner's level in the track (null: none yet). */
  you: number | null;
  soloLevel: (sub: string) => number | null;
  /** Start a take of `role` in the key `keyPc` at level `level` (the shared session frame); `sub` = the Solo sub-area
   *  whose LH pattern the take plays (§14.12, the learner's pick). */
  onPractise: (role: string, keyPc: number, level: number, sub?: string | null) => void;
}

const he_ = (lang: Lang) => lang === 'he';
const T = (lang: Lang, en: ReactNode, he: ReactNode): ReactNode => (he_(lang) ? he : en);
/** An English name (a Role, a sub-area, a tune): its own isolate. */
const A = (s: string) => (
  <bdi className="en" dir="ltr">
    {s}
  </bdi>
);
/** A key, tempo or range: its own isolate. */
const K = (s: string) => (
  <bdi dir="ltr" className="nw">
    {s}
  </bdi>
);
const TP = (n: number) => K(`♩${n}`);

const roleName = tuneRoleName;
const HE_LETTER: Record<string, string> = { C: 'דו', D: 'רה', E: 'מי', F: 'פה', G: 'סול', A: 'לה', B: 'סי' };
/** "D major" / "רה מז׳ור" (plain words, no isolate in Hebrew; the English sentence keeps the Latin name). */
export function keyWord(k: KeyRef, lang: Lang): string {
  if (!he_(lang)) return `${(k.minor ? MINOR_KEY_NAMES : ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'])[k.pc]} ${k.minor ? 'minor' : 'major'}`;
  const n = k.minor ? MINOR_KEY_NAMES[k.pc] : null;
  const name = n ? HE_LETTER[n[0]] + n.slice(1) : MAJOR_KEY_NAMES_HE[k.pc];
  return `${name} ${k.minor ? 'מינור' : 'מז׳ור'}`;
}
/** "ב" + a Hebrew key word / "in " + the English one. */
const inKey = (k: KeyRef, lang: Lang) => (he_(lang) ? `ב${keyWord(k, lang)}` : `in ${keyWord(k, lang)}`);

const SUB_EN: Record<string, string> = { bass: 'Bass', lhharmony: 'LH harmony', chordmelody: 'Chord melody', reharm: 'Harmonize' };
/** A way in words (§13.2 per-key rows, §14.12 the Solo suggestion): the LH pattern or the voicing and rhythm. */
const PATTERN: Record<string, { en: string; he: string }> = {
  root: { en: 'roots in the bass', he: 'שורשים בבס' },
  'walk-lh': { en: 'walking bass', he: 'בס מהלך' },
  'stride-walk': { en: 'walking 10ths', he: 'עשיריות מהלכות' },
  'stride-single': { en: 'stride', he: 'סטרייד' },
  'stride-octave': { en: 'stride in octaves', he: 'סטרייד באוקטבות' },
  'stride-tenth': { en: 'stride with 10ths', he: 'סטרייד עם עשיריות' },
  'stride-broken': { en: 'stride, broken 10ths', he: 'סטרייד, עשיריות שבורות' },
  'hm-triad': { en: 'triads under the melody', he: 'משולשים מתחת למנגינה' },
  'tn-rh1': { en: 'a reharmonised chorus', he: 'פזמון בהרמוניה מחודשת' },
  'tn-rh2': { en: 'a reharmonised chorus', he: 'פזמון בהרמוניה מחודשת' },
};
const VOICING: Record<string, { en: string; he: string }> = {
  root: { en: 'LH root, RH the chord', he: 'שורש ביד שמאל, האקורד ביד ימין' },
  shell: { en: 'shells', he: 'שלדים' },
  rootless: { en: 'rootless voicings', he: 'קולות בלי שורש' },
  'rootless-a': { en: 'rootless voicings', he: 'קולות בלי שורש' },
  'rootless-b': { en: 'rootless voicings', he: 'קולות בלי שורש' },
  guide: { en: 'guide tones', he: 'צלילים מנחים' },
  'two-hand': { en: 'two-hand voicings', he: 'קולות בשתי ידיים' },
  block: { en: 'block chords', he: 'אקורדי בלוק' },
  quartal: { en: 'quartal voicings', he: 'קולות בקווארטות' },
};
const RHYTHM: Record<string, { en: string; he: string }> = {
  charleston: { en: 'Charleston', he: 'צ׳רלסטון' },
  garland: { en: 'Garland', he: 'גרלנד' },
  anticip: { en: 'anticipations', he: 'הקדמות' },
  reverse: { en: 'reverse Charleston', he: 'צ׳רלסטון הפוך' },
  four: { en: 'four to the bar', he: 'ארבע בתיבה' },
};
/** A way id in words: `voicing~rhythm` (a stored take before v1.8.1: `voicing-rhythm`), a head engine's kind, a rule. */
function wayWords(id: string, l: Lang, solo: boolean): string | null {
  if (PATTERN[id]) return PATTERN[id][l];
  const [v, r] = id.includes('~') ? id.split('~') : [id.replace(/-(charleston|garland|anticip|reverse|four|whole|stride)$/, ''), id.match(/-(charleston|garland|anticip|reverse|four|whole|stride)$/)?.[1]];
  if (PATTERN[v] && (solo || v !== 'root')) return PATTERN[v][l];
  const vv = VOICING[v];
  if (!vv) return null;
  const rr = r ? RHYTHM[r] : undefined;
  return rr ? `${vv[l]}, ${rr[l]}` : vv[l];
}

/** The variant played in a key, in words (§13.2 per-key rows: Comp the voicing and rhythm, Improvise the rule, Solo the
 *  LH pattern and its sub-area, then melody or improvised RH). */
function variantText(row: KeyRow, lang: Lang, solo: boolean): ReactNode {
  const l = he_(lang) ? 'he' : 'en';
  const id = row.variant;
  const roots = T(lang, 'over left-hand roots', 'מעל שורשים ביד שמאל');
  let base: ReactNode = null;
  if (id === 'roots') base = roots;
  else if (id.startsWith('rule:')) {
    const card = STAGES.find((x) => x.code === id.slice(5))?.cards[0]?.split('|')[0];
    const nm = card ? (RULE_NAME as Record<string, { en: string; he: string } | undefined>)[card]?.[l] : undefined;
    base = nm ? <>{nm}, {roots}</> : roots;
  } else base = wayWords(id, l, solo) ?? id;
  const sub = solo ? (row.sub ?? (id.startsWith('stride') ? 'lhharmony' : null)) : null;
  if (sub && SUB_EN[sub]) base = <>{base} ({A(SUB_EN[sub])})</>;
  if (row.rh === 'melody') return <>{base}, {T(lang, 'melody', 'מנגינה')}</>;
  if (row.rh === 'improv') return <>{base}, {T(lang, 'improvised RH', 'יד ימין מאלתרת')}</>;
  return base;
}
/** §14.12 a Solo sub-area's pattern at W, in words. */
function subPattern(sub: string, W: number, lang: Lang): string {
  const w = soloWayAt(sub as SoloSubId, W);
  return (w && wayWords(wayId(w), he_(lang) ? 'he' : 'en', true)) ?? '';
}

const DOES = (role: string, melody: boolean, lang: Lang): ReactNode =>
  role === 'comp'
    ? T(lang, 'Two hands, no melody', 'שתי ידיים, בלי מנגינה')
    : role === 'improvise'
      ? T(lang, 'Right hand improvises, left hand roots', 'יד ימין מאלתרת, יד שמאל שורשים')
      : melody
        ? T(lang, 'Left-hand pattern, the melody on top', 'תבנית ביד שמאל, המנגינה מעליה')
        : T(lang, 'Left-hand pattern, the right hand improvises', 'תבנית ביד שמאל, יד ימין מאלתרת');

const LV = (n: number, lang: Lang) => (he_(lang) ? `רמה ${n}` : `Level ${n}`);
/** Roles named in a sentence: "Comp and Improvise" / "Comp ו־Improvise" (each its own isolate, the joiner outside). */
function roleList(rs: string[], lang: Lang): ReactNode {
  return rs.map((r, i) => (
    <span key={r}>
      {i > 0 && (i === rs.length - 1 ? T(lang, ' and ', ' ו־') : ', ')}
      {A(roleName(r, lang))}
    </span>
  ));
}

function Rows({ v, r, lang }: { v: TunePageView; r: RoleView; lang: Lang }) {
  if (!r.rows.length) return null;
  return (
    <div className="pk">
      <p className="pk-h">{T(lang, 'Played clean', 'נוגן נקי')}</p>
      {r.rows.map((row) => (
        <div className="pk-r" key={`${row.key.pc}${row.key.minor ? 'm' : ''}`} data-row-key={keyLabel(row.key)}>
          <b>{K(keyLabel(row.key))}</b>
          <span className="pv">
            {variantText(row, lang, r.role === 'solo')}
            {row.fromRole && <span className="tag soft">{T(lang, <>in {A(roleName(row.fromRole, lang))}</>, <>ב־{A(roleName(row.fromRole, lang))}</>)}</span>}
            {row.counted.length > 0 && <span className="tag ct">{T(lang, `Counted for Level ${Math.max(...row.counted)}`, `נספר לרמה ${Math.max(...row.counted)}`)}</span>}
          </span>
          {row.level !== null && <span className="pl">{LV(row.level, lang)}</span>}
          <span className="pt">{TP(row.bpm)}</span>
        </div>
      ))}
      {v.below === null && null}
    </div>
  );
}

function RoleCard({ v, r, lang, minor, melody }: { v: TunePageView; r: RoleView; lang: Lang; minor: boolean; melody: boolean }) {
  const onlyLeft = r.next?.kind === 'next' && v.leftIn.length === 1 && v.leftIn[0] === r.role && !!v.suggested && v.sel?.pc === v.suggested.pc;
  return (
    <div className={`card rc${r.low ? ' low' : ''}`} data-role={r.role} data-required={r.required ? '1' : undefined}>
      <div className="hd">
        <div className="t">
          <b>{A(roleName(r.role, lang))}</b>
          <small>{DOES(r.role, melody, lang)}</small>
        </div>
        {r.level !== null && (
          <div className="v">
            <span className="lv">
              <small>{T(lang, 'Level', 'רמה')}</small>
              <b>{r.level}</b>
            </span>
            {r.topBpm !== null && <span className="tp">{TP(r.topBpm)}</span>}
          </div>
        )}
      </div>
      {!r.required ? (
        <>
          <p className="kl why">
            {r.joinsAt !== null
              ? minor
                ? T(lang, `Minor keys open in this Role at Level ${r.joinsAt}. Until then, any key, free.`, `סולמות מינור נפתחים בתפקיד הזה ברמה ${r.joinsAt}. עד אז: כל סולם, בחופשיות.`)
                : T(lang, `This Role opens at Level ${r.joinsAt}. Until then, any key, free.`, `התפקיד הזה נפתח ברמה ${r.joinsAt}. עד אז: כל סולם, בחופשיות.`)
              : T(lang, 'Not required at this level. Any key, free.', 'לא נדרש ברמה הזאת. כל סולם, בחופשיות.')}
          </p>
          <Rows v={v} r={r} lang={lang} />
        </>
      ) : (
        <>
          <p className="kl kh">
            <b>{T(lang, <>{LV(r.W, lang)} keys</>, <>סולמות {LV(r.W, lang)}</>)}</b>
            <span className="tgt">
              {T(lang, 'target', 'יעד')} {TP(r.target)}
            </span>
          </p>
          <KeyTiles tiles={null} minor={minor} lang={lang} tune={r.tiles} />
          <Rows v={v} r={r} lang={lang} />
          {r.next && (
            <p className="kl kn" data-next={r.next.kind}>
              {r.next.kind === 'start'
                ? T(lang, `Start in ${keyWord(r.next.key, lang)}`, `מתחילים ${inKey(r.next.key, lang)}`)
                : (
                  <>
                    {T(lang, <>Next: {keyWord(r.next.key, lang)} at {TP(r.next.bpm)}.</>, <>הבא: {keyWord(r.next.key, lang)} ב־{TP(r.next.bpm)}.</>)}
                    {onlyLeft && T(lang, ' Then the tune counts.', ' אז השיר נספר.')}
                  </>
                )}
            </p>
          )}
        </>
      )}
      {r.role === 'solo' && r.required && v.suggestSub && !v.below && (
        <p className="kl sg">
          {T(lang, <>Suggested next: {subPattern(v.suggestSub, v.W, lang)} ({A(SUB_EN[v.suggestSub] ?? v.suggestSub)})</>, <>מוצע הבא: {subPattern(v.suggestSub, v.W, lang)} ({A(SUB_EN[v.suggestSub] ?? v.suggestSub)})</>)}
        </p>
      )}
    </div>
  );
}

/** The page's one legend (v1.8): the tile states and marks once; the demand marks are the same dot and ring. */
function Legend({ v, lang, pick }: { v: TunePageView; lang: Lang; pick: boolean }) {
  const req = v.roles.filter((r) => r.required);
  const W = v.W;
  const fresh = v.fresh.length > 0 && !v.countedAt;
  const anyUsed = (pick ? v.pickTiles : req.flatMap((r) => r.tiles)).some((t) => t.used > 0);
  const anyDot = !!v.below || req.some((r) => r.tiles.some((t) => t.mark === 'dot'));
  const anyCheck = req.some((r) => r.tiles.some((t) => t.mark === 'check'));
  const anySolo = v.roles.some((r) => r.rows.some((x) => x.fromRole));
  const anyLv = v.roles.some((r) => r.level !== null);
  const items: ReactNode[] = [];
  if (fresh || pick) items.push(<span key="cnt"><i className="sw-t cnt" />{pick ? T(lang, `Counts for Level ${W} now`, `נספר לרמה ${W} עכשיו`) : T(lang, `Counts for Level ${W} now: the tune counts in this key`, `נספר לרמה ${W} עכשיו: השיר נספר בסולם הזה`)}</span>);
  if (anyUsed) items.push(<span key="used"><i className="sw-t"><span className="bk-n">2</span></i>{T(lang, 'Used by tunes already counted (how many)', 'כמה שירים שכבר נספרו משתמשים בו')}</span>);
  if (pick) items.push(<span key="plain"><i className="sw-t" />{T(lang, 'Open at this level, practice only', 'פתוח ברמה הזאת, תרגול בלבד')}</span>);
  items.push(<span key="opt"><i className="sw-t opt" />{pick ? T(lang, 'Not open at this level', 'לא פתוח ברמה הזאת') : T(lang, 'Not open in this Role at this level', 'לא פתוח בתפקיד הזה ברמה הזאת')}</span>);
  if (pick) items.push(<span key="sel"><i className="sw-t sel" />{T(lang, 'Your choice', 'הבחירה שלכם')}</span>);
  if (anyDot || pick) items.push(<span key="dot"><KeyMark kind="dot" />{v.below && !pick ? T(lang, 'Done: clean in this Role, or a demand met', 'בוצע: נקי בתפקיד הזה, או דרישה שהושגה') : T(lang, 'Clean in this Role at this level', 'נקי בתפקיד הזה ברמה הזאת')}</span>);
  if (fresh || v.below || pick) items.push(<span key="ring"><KeyMark kind="ring" />{v.below && !pick ? T(lang, 'Still to do', 'עוד לעשות') : T(lang, 'Counts now, not yet clean in this Role', 'נספר עכשיו, עוד לא נקי בתפקיד הזה')}</span>);
  if (anyCheck && !pick) items.push(<span key="chk"><KeyMark kind="check" />{T(lang, 'Played clean, free practice', 'נוגן נקי, תרגול חופשי')}</span>);
  if (anySolo && !pick) items.push(<span key="solo"><span className="tag soft lg-tag">{T(lang, <>in {A('Solo piano')}</>, <>ב־{A('Solo piano')}</>)}</span>{T(lang, 'one Solo piano take with an improvised right hand', <>ביצוע אחד של {A('Solo piano')} עם יד ימין מאלתרת</>)}</span>);
  if (v.chip !== null && !pick) items.push(<span key="chip"><i className="sw-chip" />{T(lang, 'Tune level: the lowest required Role', 'רמת השיר: התפקיד הנמוך מבין הנדרשים')}</span>);
  if (v.chip !== null && req.length > 1 && !pick) items.push(<span key="low"><i className="sw-low" />{T(lang, 'Sets the tune level', 'קובע את רמת השיר')}</span>);
  if (anyLv || pick)
    items.push(
      <span key="lv"><b className="lg-lv">{T(lang, 'Level', 'רמה')}</b>{T(lang, 'the Role’s level on this tune', 'הרמה של התפקיד בשיר הזה')}</span>,
      <span key="tp"><b className="nw lg-tp">♩</b>{T(lang, 'top clean tempo', 'הטמפו הנקי הגבוה')}</span>,
    );
  return (
    <div className="lg tp-legend" data-legend="tune">
      <span className="t">{T(lang, 'Marks', 'סימנים')}</span>
      {items}
    </div>
  );
}

/** §14.13 a tune below the learner's level. */
function BelowCard({ v, lang, req, melody, nReq }: { v: TunePageView; lang: Lang; req: number; melody: boolean; nReq: number }) {
  const b = v.below!;
  const L = v.you!;
  const allN = nReq === 3 ? T(lang, 'All three Roles clean in it.', 'שלושת התפקידים נקיים בו.') : nReq === 2 ? T(lang, 'Both Roles clean in it.', 'שני התפקידים נקיים בו.') : T(lang, 'The required Role clean in it.', 'התפקיד הנדרש נקי בו.');
  const rows: { met: boolean; b: ReactNode; s: ReactNode; k: string }[] = b.demands.map((d) => {
    if (d.kind === 'tempo')
      return {
        k: 'tempo',
        met: d.met,
        b: T(lang, <>Target tempo {TP(d.bpm!)}</>, <>טמפו יעד {TP(d.bpm!)}</>),
        s: d.met
          ? req === 3
            ? T(lang, 'Reached in all 3 Roles', 'הושג בכל 3 התפקידים')
            : T(lang, 'Reached in every required Role', 'הושג בכל התפקידים הנדרשים')
          : d.there?.length
            ? T(lang, <>Reached in {roleList(d.there.map((x) => x.role), lang)}</>, <>הושג ב־{roleList(d.there.map((x) => x.role), lang)}</>)
            : d.best
              ? T(lang, <>Your top clean tempo so far: {TP(d.best)}</>, <>הטמפו הנקי הגבוה שלכם עד עכשיו: {TP(d.best)}</>)
              : d.clamped
                ? T(lang, <>The tune's tempo range ends at {TP(d.bpm!)}</>, <>טווח הטמפו של השיר נגמר ב־{TP(d.bpm!)}</>)
                : T(lang, 'Builds up from a slow first take', 'בונים מביצוע ראשון איטי'),
      };
    if (d.kind === 'key') return { k: 'key', met: d.met, b: T(lang, `One key that counts for Level ${L}`, `סולם אחד שנספר לרמה ${L}`), s: <>{allN} {T(lang, 'Highlighted on the cards.', 'מודגש בכרטיסים.')}</> };
    const sub = v.suggestSub;
    return {
      k: 'pattern',
      met: d.met,
      b: T(lang, <>{A('Solo piano')}: a Level {L} left-hand pattern</>, <>{A('Solo piano')}: תבנית ביד שמאל של רמה {L}</>),
      s: sub ? T(lang, <>Suggested: {subPattern(sub, L, lang)} ({A(SUB_EN[sub] ?? sub)})</>, <>מוצע: {subPattern(sub, L, lang)} ({A(SUB_EN[sub] ?? sub)})</>) : null,
    };
  });
  return (
    <div className="card bl" data-below={b.own}>
      {b.learnedAt !== null ? (
        <>
          <p className="lead2">{T(lang, `You learned this tune at Level ${b.learnedAt}.`, `למדתם את השיר ברמה ${b.learnedAt}.`)}</p>
          <p className="h3">{T(lang, `To count at your Level ${L}:`, `כדי להיספר ברמה ${L} שלכם:`)}</p>
        </>
      ) : (
        <p className="lead2">
          {T(
            lang,
            <>This tune is below your level (<b>Level {b.own}</b>). It can be one of your Level {L} tunes if you play it to Level {L} demands:</>,
            <>השיר הזה מתחת לרמה שלכם (<b>רמה {b.own}</b>). הוא יכול להיות אחד מהשירים שלכם ברמה {L} אם תנגנו אותו בדרישות של רמה {L}:</>,
          )}
        </p>
      )}
      {rows.map((r) => (
        <div className="dm" key={r.k} data-demand={r.k} data-met={r.met ? '1' : undefined}>
          <span className="dm-mk">
            <KeyMark kind={r.met ? 'dot' : 'ring'} />
          </span>
          <div className="t">
            <b>{r.b}</b>
            {r.s && <small>{r.s}</small>}
          </div>
        </div>
      ))}
      {b.learnedAt === null && (
        <p className="rule">
          {T(lang, `Up to ${b.maxBelow} of a level's ${b.n} tunes may be below it.`, `עד שיר ${b.maxBelow} מתוך ${b.n} השירים של רמה יכול להיות מתחתיה.`)}
          {melody && T(lang, ' It can fill the melody slot.', ' הוא יכול למלא את מקום המנגינה.')}
        </p>
      )}
    </div>
  );
}

/** §14.15 the key choice before a take (and §14.12 the Solo take's left-hand choice). Exported for its render test. */
export function PickCard({ v, lang, minor, onPick, subs, sub, onSub, melody }: { v: TunePageView; lang: Lang; minor: boolean; onPick: (k: KeyRef) => void; subs: SoloSubId[]; sub: SoloSubId | null; onSub: (s: SoloSubId) => void; melody: boolean }) {
  const p = v.pick;
  const keyNames = (ks: KeyRef[]) =>
    ks.map((k, i) => (
      <span key={k.pc}>
        {i > 0 && ', '}
        {K(keyLabel(k))}
      </span>
    ));
  // a tune title: its own isolate, in quotation marks in a Hebrew line (a title that ends in "?" or "!" would otherwise
  // stand at the line's right edge, reading as the line's first mark: docs/mt-shots/rep-pickused-he-390.png)
  const nm = (id: string) => {
    const t = (
      <bdi className="en nw" dir="ltr">
        {standardById(id)?.title.en ?? id}
      </bdi>
    );
    return he_(lang) ? <span className="nw">"{t}"</span> : t;
  };
  let line: ReactNode = null;
  if (p.kind === 'counts')
    line = (
      <>
        <p className="kp-ok">{T(lang, `${keyWord(p.key, lang)} counts for Level ${v.W}.`, `${keyWord(p.key, lang)} נספר לרמה ${v.W}.`)}</p>
        {p.suggested && v.leftIn.length < v.required.length && (
          <p className="kl">{T(lang, <>Suggested: your weakest key that counts, and {roleList(v.required.filter((r) => !v.leftIn.includes(r)), lang)} already clean in it.</>, <>מוצע: הסולם החלש שלכם מבין הנספרים, ו־{roleList(v.required.filter((r) => !v.leftIn.includes(r)), lang)} כבר נקי בו.</>)}</p>
        )}
        {p.suggested && v.leftIn.length === v.required.length && <p className="kl">{T(lang, 'Suggested: your weakest key that counts.', 'מוצע: הסולם החלש שלכם מבין הנספרים.')}</p>}
      </>
    );
  else if (p.kind === 'counted') line = <p className="kp-ok">{T(lang, `This tune counts for Level ${p.level} in ${keyWord(p.key, lang)}. Other keys are practice.`, `השיר הזה נספר לרמה ${p.level} ${inKey(p.key, lang)}. סולמות אחרים הם תרגול.`)}</p>;
  else if (p.kind === 'used' || p.kind === 'closed') {
    const by = p.kind === 'used' ? p.usedBy : [];
    const who = by.length > 1 ? T(lang, <>{nm(by[0])} and {by.length - 1} more</>, <>{nm(by[0])} ועוד {by.length - 1}</>) : by.length ? nm(by[0]) : null;
    line = (
      <>
        <p className="kp-no" data-pick-line={p.kind}>
          {p.kind === 'used' && who
            ? T(lang, <>{keyWord(p.key, lang)} is already used by {who}: this take won't count toward Level {v.W}.</>, <>{keyWord(p.key, lang)} כבר בשימוש של {who}: הביצוע הזה לא ייספר לרמה {v.W}.</>)
            : T(lang, <>{keyWord(p.key, lang)} is not open at Level {v.W}: this take won't count toward Level {v.W}.</>, <>{keyWord(p.key, lang)} לא פתוח ברמה {v.W}: הביצוע הזה לא ייספר לרמה {v.W}.</>)}
          {p.fresh.length > 0 && <> {T(lang, <>Keys that count: {keyNames(p.fresh)}.</>, <>סולמות שנספרים: {keyNames(p.fresh)}.</>)}</>}
        </p>
        {p.switchTo && (
          <button type="button" className="btn alt kp-sw" onClick={() => onPick(p.switchTo!)} data-switch={keyLabel(p.switchTo)}>
            {T(lang, `Switch to ${keyWord(p.switchTo, lang)}`, `לעבור ל${keyWord(p.switchTo, lang)}`)}
          </button>
        )}
      </>
    );
  }
  return (
    <div className="card kp" data-pick={v.sel ? keyLabel(v.sel) : undefined}>
      <p className="kl kh">
        <b>{T(lang, 'Key for this take', 'הסולם לביצוע הזה')}</b>
        <span className="tgt">
          {A(roleName(v.takeRole, lang))} · {T(lang, 'target', 'יעד')} {TP(v.roles.find((r) => r.role === v.takeRole)?.target ?? 0)}
        </span>
      </p>
      <KeyTiles tiles={null} minor={minor} lang={lang} tune={v.pickTiles} sel={v.sel?.pc ?? null} onKey={(pc) => onPick({ pc, minor })} />
      {line}
      {v.takeRole === 'solo' && subs.length > 0 && sub && (
        <div className="sp" data-solo-subs={subs.join(' ')}>
          <p className="kl kh">
            <b>{T(lang, 'Left hand', 'יד שמאל')}</b>
            {sub === v.suggestSub && <span className="tgt">{T(lang, 'suggested', 'מוצע')}</span>}
          </p>
          <div className="sp-row" role="radiogroup">
            {subs.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={s === sub} className={`sp-ch${s === sub ? ' on' : ''}`} onClick={() => onSub(s)} data-solo-sub={s}>
                {A(SUB_EN[s] ?? s)}
              </button>
            ))}
          </div>
          <p className="kl sp-what">
            {subPattern(sub, v.W, lang)}
            {sub === 'chordmelody' || sub === 'reharm' ? null : melody ? T(lang, ', the melody on top', ', המנגינה מעליה') : T(lang, ', the right hand improvises', ', יד ימין מאלתרת')}
          </p>
        </div>
      )}
    </div>
  );
}

/** The tune page (std entries of the piano Jazz track). */
export function TunePage({ lang, record, ctx, inPane, onBack }: { lang: Lang; record: StandardEntry; ctx: TuneCtx; inPane: boolean; onBack: () => void }) {
  const [pick, setPick] = useState<KeyRef | null>(null);
  const [picking, setPicking] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const now = useMemo(() => new Date(), []);
  const melody = hasPdMelody(record, now);
  const [subPick, setSubPick] = useState<SoloSubId | null>(null);
  // §14.12 the Solo sub-areas this tune can be played in (a sub-area whose engine cannot set this tune is never suggested)
  const W0 = at ?? ctx.you ?? 0;
  const subs = useMemo(() => soloSubsFor(record, Math.max(W0, 0), now), [record, W0, now]);
  // the suggestion asks a pattern of the level being played when a sub-area has one (a lower pattern counts lower, §13.2)
  const subsAtW = useMemo(() => {
    const at = subs.filter((s) => wayLevel(soloWayAt(s, W0) ?? { step: '' }) === W0);
    return at.length ? at : subs;
  }, [subs, W0]);
  const v = useMemo(
    () =>
      tunePage({
        tt: ctx.tt,
        record,
        store: ctx.store,
        you: ctx.you,
        practiseAt: at,
        pick,
        soloLevel: ctx.soloLevel,
        soloFirst: (s) => (!subsAtW.includes(s as SoloSubId) ? 99 : isPianoSub(s) ? firstLevelOf(s, ctx.tt.track as TrackLike) : null),
        byId: standardById,
        now,
      }),
    [ctx.tt, record, ctx.store, ctx.you, at, pick, ctx.soloLevel, now, subsAtW],
  );
  const minor = record.home.minor;
  const req = v.roles.filter((r) => r.required);
  const notReq = v.roles.filter((r) => !r.required && r.joinsAt !== null);
  const below = v.below && at === null && !picking;
  // each composer its own isolate (no isolate holds a list), the separators outside
  const comps = 'composers' in record ? record.composers : [];
  const by: ReactNode = comps.length ? (
    <>
      {comps.map((c, i) => (
        <span key={c}>
          {i > 0 && ', '}
          {A(c)}
        </span>
      ))}
      {'year' in record && record.year ? <> · {K(String(record.year))}</> : null}
    </>
  ) : null;
  const sub: SoloSubId | null = subPick && subs.includes(subPick) ? subPick : ((v.suggestSub as SoloSubId | null) ?? subs[0] ?? null);
  const start = () => {
    if (v.sel) ctx.onPractise(v.takeRole, v.sel.pc, v.W, v.takeRole === 'solo' ? sub : null);
  };
  const summary: ReactNode =
    v.chip === null || below ? null : (
      <p className="line tp-sum" data-summary="1">
        {v.countedAt ? (
          <>
            <span className="blk">{T(lang, `Tune level ${v.chip}. It counted for Level ${v.countedAt.level} in ${keyWord({ pc: Number.parseInt(v.countedAt.key, 10), minor: v.countedAt.key.endsWith('m') }, lang)}.`, `רמת השיר ${v.chip}. השיר נספר לרמה ${v.countedAt.level} ${inKey({ pc: Number.parseInt(v.countedAt.key, 10), minor: v.countedAt.key.endsWith('m') }, lang)}.`)}</span>
            {notReq.length > 0 && (
              <span className="blk">
                {T(lang, <>{roleList(notReq.map((r) => r.role), lang)} join at Level {notReq[0].joinsAt}. The tune level never drops.</>, <>{notReq.length > 1 ? 'התפקידים ' : 'התפקיד '}{roleList(notReq.map((r) => r.role), lang)} {notReq.length > 1 ? 'מצטרפים' : 'מצטרף'} ברמה {notReq[0].joinsAt}. רמת השיר לא יורדת.</>)}
              </span>
            )}
          </>
        ) : (
          <>
            <span className="blk">
              {T(lang, `Tune level ${v.chip}. Not counted yet: it counts in one key that counts now, ${req.length === 3 ? 'all three Roles' : req.length === 2 ? 'both Roles' : 'the Role'} clean.`, `רמת השיר ${v.chip}. השיר עוד לא נספר: הוא נספר בסולם אחד מהמודגשים, כש${req.length === 3 ? 'שלושת התפקידים נקיים' : req.length === 2 ? 'שני התפקידים נקיים' : 'התפקיד נקי'} בו.`)}
            </span>
            {v.suggested && v.leftIn.length === 1 && v.leftIn.length < req.length && (
              <span className="blk">{T(lang, <>In {keyWord(v.suggested, lang)} only {A(roleName(v.leftIn[0], lang))} is left.</>, <>{inKey(v.suggested, lang)} נשאר רק {A(roleName(v.leftIn[0], lang))}.</>)}</span>
            )}
          </>
        )}
      </p>
    );
  const cards = v.roles.map((r) => <RoleCard key={r.role} v={v} r={r} lang={lang} minor={minor} melody={melody} />);
  const youLine = v.you !== null ? <p className="line tp-you">{T(lang, `Jazz · your level ${v.you}`, `ג׳אז · הרמה שלכם ${v.you}`)}</p> : null;
  const goBtn = picking ? (
    <button type="button" className="btn tp-go" onClick={start} disabled={!v.sel} data-tune-go={v.takeRole}>
      <span>{v.sel ? T(lang, <>Practise {A(roleName(v.takeRole, lang))} in {keyWord(v.sel, lang)}</>, <>לתרגל {A(roleName(v.takeRole, lang))} {inKey(v.sel, lang)}</>) : T(lang, <>Practise {A(roleName(v.takeRole, lang))}</>, <>לתרגל {A(roleName(v.takeRole, lang))}</>)}</span>
    </button>
  ) : below ? (
    <>
      <button type="button" className="btn tp-go" onClick={() => setPicking(true)} data-tune-play={v.you!}>
        <span>{T(lang, `Play at Level ${v.you}`, `לנגן ברמה ${v.you}`)}</span>
      </button>
      <button type="button" className="lnk" onClick={() => (setAt(v.below!.own), setPicking(true))} data-tune-practise-at={v.below!.own}>
        <u>{T(lang, `Practise at Level ${v.below!.own}`, `לתרגל ברמה ${v.below!.own}`)}</u>
        <small>{T(lang, `Easier. Counts only for Level ${v.below!.own} and below.`, `קל יותר. נספר רק עד רמה ${v.below!.own}.`)}</small>
      </button>
    </>
  ) : (
    <button type="button" className="btn tp-go" onClick={() => setPicking(true)} data-tune-go={v.takeRole}>
      <span>{T(lang, <>Practise {A(roleName(v.takeRole, lang))}</>, <>לתרגל {A(roleName(v.takeRole, lang))}</>)}</span>
    </button>
  );
  return (
    <main className={`rep-screen rep-item tune-page ${inPane ? 'in-pane' : ''}`} data-tune-page={record.id} data-tune-w={v.W} data-fresh={v.fresh.map(keyLabel).join(' ')} data-suggested={v.suggested ? keyLabel(v.suggested) : undefined} dir={he_(lang) ? 'rtl' : 'ltr'}>
      <div className="tp-top">
        {!inPane && (
          <button className="ib flip" onClick={() => (picking ? (setPicking(false), setAt(null), setPick(null)) : onBack())} aria-label={he_(lang) ? 'חזרה' : 'Back'} data-rep-back="1">
            <Icon k="back" />
          </button>
        )}
        <div className="ttl">
          <h2>{A(record.title.en)}</h2>
          <div className="sub">
            {by && <small>{by}</small>}
            <span className="tag soft">{melody ? T(lang, 'With melody', 'עם מלודיה') : T(lang, 'Improvisation base only', 'בסיס לאלתור בלבד')}</span>
          </div>
        </div>
        {v.chip !== null && (
          <span className="chip tp-chip" data-tune-chip={v.chip}>
            <small>{T(lang, 'Tune', 'השיר')}</small>
            <b>{LV(v.chip, lang)}</b>
          </span>
        )}
        <ReportButton lang={lang} />
      </div>
      <div className="tp-body">
        {youLine}
        {below && (
          <div className="tp-below">
            <BelowCard v={v} lang={lang} req={req.length} melody={melody} nReq={req.length} />
            <div className="tp-go-side">{goBtn}</div>
          </div>
        )}
        {picking && (
          <div className="tp-below">
            <PickCard v={v} lang={lang} minor={minor} onPick={(k) => setPick(k)} subs={subs} sub={sub} onSub={setSubPick} melody={melody} />
            <div className="tp-go-side">{goBtn}</div>
          </div>
        )}
        <div className="tp-cols">{cards}</div>
        {!picking && summary}
        <Legend v={v} lang={lang} pick={picking} />
        {!below && !picking && <div className="tp-go-row">{goBtn}</div>}
      </div>
      <div className="tp-bar">{goBtn}</div>
    </main>
  );
}
