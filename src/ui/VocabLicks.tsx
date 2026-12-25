// Drills › Improvisation › Vocabulary (owner 2026-12-19): licks are not a module of their own — they are content of the
// Vocabulary sub-area. This pane is the sub-area's lick part inside Drills: the library by chord context, my licks, my
// phrases (what was captured in Encore: listed here, each opening its page in Encore, whose phrase plan stays one), the review, the ear challenges, one lick's page (its 12 keys on the shared heat
// row, the two ways in, "Use it", the 7-step absorb flow). Every take runs in Drills' shared run (DrillRun: the shared
// drill take, the shared session frame, the one tempo engine) — this file starts runs through `onRun` and never plays a
// take itself. Its place (tab, lick, sub-page) lives in Drills' view, so Back from a run lands where it left.

import { useEffect, useState } from 'react';
import '../licks.css';
import { lickInstrumentOf } from './lickShared';
import { courseFamilies } from '../engine/areaMap';
import { recordStyles } from '../engine/trackRecord';
import { STYLE_TEXT, type StyleId } from '../engine/styles';
import { bassTuningOf, localDay, type Settings } from '../storage/progress';
import type { Drill, ItemState } from '../engine/drills/types';
import type { RatingEvent } from '../engine/rating';
import { keyName } from '../engine/drills/generate';
import { vocabDrill } from '../engine/drills/lickRungs';
import type { Hand } from '../engine/encore/phrase';
import { CONTEXTS, contextOf, dueLicks, isMinorLick, LICK_KEYS, LICK_KNOWN_STARS, lickById, lickGrid, lickStars, lickTempoItem, LICKS, lineLicks, nextLickKey, reviewKey, type Lick, type LickBook, type LickContext, type LickInstrument } from '../engine/licks';
import { canComplete, completeStep, LICK_CONCEPTS, LICK_STEPS, loadLickFlows, newLickFlow, saveLickFlows, stepCards, withKeyStars, type LickConcept, type LickFlow, type LickStepN } from '../engine/practiceMethod';
import { RULE_CARDS } from '../engine/ruleCards';
import { profileOf as channelsOf, strongOf } from '../engine/channelPlan';
import { kName } from './encore/bits';
import { inMyLanguage, usesOf } from '../engine/vocab';
import { lickLadder } from '../engine/statusLadder';
import { assignmentFor } from '../engine/itemAssign';
import { AssignMark, ItemHead, StatusLadder, TodayMark, type WhereChip } from './ItemHead';
import { assignedKeys, itemKey, useMyAssigns, useTeaching } from './itemAssigns';
import type { WayIn } from './practiceRoutes';
import { BidiText } from './BidiText';
import { lickImprovChart, lickInRepertoire } from '../engine/lickImprov';
import type { MyChart, VocabCtx } from './Charts';
import { localDayOf } from '../engine/localDay';
import { standardById, chartText } from '../engine/standardsLib';
import { EarVocab, type EarRun } from './EarVocab';
import { dayKeyIfKept } from './todayTech';
import { DrillScore, drillSettingsOf } from './Drills';
import { Icon } from './icons';
import { aria } from './ariaWords';
import { ReportButton } from './ReportProblem';
import type { CourseId } from '../engine/courses';
import { BOUNDARY_DEFAULTS, ladderStored, profileOf, storedCourse } from '../engine/registry/owner';
import { twoHandsOn } from '../engine/registry';

type Lang = 'he' | 'en';
export type VocabTab = LickContext | 'all' | 'review' | 'mine' | 'phrases' | 'ear';
/** Where the pane stands: kept in Drills' view (a run's Back returns here). */
export interface VocabAt {
  tab: VocabTab;
  style?: StyleId | 'all';
  lick?: string;
  sub?: 'absorb';
}
/** A run the pane asks Drills for: the drills, the licks they belong to, a review (one take a lick), by ear. */
export interface VocabRun {
  queue: Drill[];
  ids: string[];
  review?: boolean;
  ear?: boolean;
  /** An Encore phrase's run (its plan, its key order): each take books through phraseTake (engine/encore/connect.ts) — the
   *  phrase's own XP, its cap, its rank and review — on the same shared run. */
  phrase?: { id: string; hand: Hand; inst: LickInstrument };
  title: string;
}

/** The item page's main button by the way in (SPEC-PATH-TODAY-PRACTICE §2). */
const ITEM_MAIN: Record<WayIn, { en: string; he: string }> = {
  practice: { en: 'Practice', he: 'לתרגל' },
  path: { en: 'Continue the step', he: 'להמשיך את הצעד' },
  today: { en: "Today's dose", he: 'המנה של היום' },
  teacher: { en: 'The assignment', he: 'המשימה' },
};

const TX = {
  en: {
    title: 'Vocabulary', all: 'Licks', review: 'Review', mine: 'My licks', phrases: 'My phrases', earTab: 'Ear challenges', none: 'Nothing due — your licks are fresh.', noneMine: 'Licks you know (3 stars) and your own transcribed phrases land here.', nonePhrases: 'Phrases you capture in Encore land here, to practice in every key.',
    add: 'Add to my licks', remove: 'Remove from my licks', lv: 'Level', byEar: 'By ear', fromPage: 'From the page', improvise: 'Use it in improvisation', inLang: 'In my language',
    used: (n: number, k: number) => `used ${n} ${n === 1 ? 'time' : 'times'} in ${k} ${k === 1 ? 'key' : 'keys'}`, fits: 'Where it fits in the repertoire', bars: 'bars', encore: 'Open Encore', absorb: 'Absorb',
    keys: 'Keys', legend: ['clean once', 'part of the way', 'at the target tempo'], tapKey: 'Tap a key to start there.', full: 'The full practice of the step', allStyles: 'All styles', style: 'Style',
  },
  he: {
    title: 'אוצר מילים', all: 'ליקים', review: 'חזרה', mine: 'הליקים שלי', phrases: 'הפראזות שלי', earTab: 'אתגרי שמיעה', none: 'אין מה לחזור היום — הליקים שלך טריים.', noneMine: 'ליקים שאתם יודעים (3 כוכבים) ומשפטים שתמללתם בעצמכם מגיעים לכאן.', nonePhrases: 'פראזות שתופסים בהדרן מגיעות לכאן, לתרגול בכל הסולמות.',
    add: 'להוסיף לליקים שלי', remove: 'להסיר מהליקים שלי', lv: 'רמה', byEar: 'בשמיעה', fromPage: 'מהדף', improvise: 'להשתמש באלתור', inLang: 'בשפה שלי',
    used: (n: number, k: number) => `שימוש ${n} ${n === 1 ? 'פעם' : 'פעמים'} ב־${k} ${k === 1 ? 'סולם' : 'סולמות'}`, fits: 'איפה הוא מתאים ברפרטואר', bars: 'תיבות', encore: 'לפתוח את הדרן', absorb: 'לספוג',
    keys: 'סולמות', legend: ['נקי פעם אחת', 'חלק מהדרך', 'בטמפו היעד'], tapKey: 'הקשה על סולם מתחילה ממנו.', full: 'התרגול המלא של הצעד', allStyles: 'כל הסגנונות', style: 'סגנון',
  },
};

/** An Encore phrase (Lick v3): captured in Encore, practised here under My phrases. */
export const isPhraseLick = (l: Lick): boolean => l.v === 3 || (!!l.own && l.id.startsWith('enc-'));

export interface VocabLicksProps {
  lang: Lang;
  settings: Settings;
  items: Record<string, ItemState>;
  onSettings: (p: Partial<Settings>) => void;
  at: VocabAt;
  onAt: (a: VocabAt) => void;
  /** Leave the pane (a path step's stars when it was opened from one). */
  onBack: (stars: number | null) => void;
  onRun: (r: VocabRun) => void;
  /** A recognition result of the ear challenges (rated events + XP). */
  onUsed: (evs: RatingEvent[], xp: number) => void;
  vocab?: VocabCtx;
  onImprovise?: (c: MyChart) => void;
  /** Opened from a path step: its level's licks first, and its stars on Back. */
  pathLevel?: number;
  wayIn?: WayIn;
  /** Today's review (the workout's lick block) is due. */
  today?: boolean;
  whereOf?: (level: number) => WhereChip | null;
  onWhere?: () => void;
  /** The Encore tile (capture a phrase). */
  onEncore?: () => void;
  /** A captured phrase's page in Encore (its plan, its stages and its runs stay Encore's: one phrase engine). */
  onPhrase?: (id: string) => void;
}

export function VocabLicks({ lang, settings, items, onSettings, at, onAt, onBack, onRun, onUsed, vocab, onImprovise, pathLevel, wayIn: wayInProp, today, whereOf, onWhere, onEncore, onPhrase }: VocabLicksProps) {
  const tx = TX[lang];
  const inst = lickInstrumentOf(settings);
  // SPEC-EAR-AND-READING §2.2: a lick is learned in the player's strong channel first (by ear or from the page)
  const chCourse = storedCourse(inst);
  const strongCh = strongOf(channelsOf(items, settings.channelSelf?.[chCourse], courseFamilies(chCourse)));
  const book: LickBook = settings.lickBook ?? {};
  const ownAll = book.own ?? [];
  const own = ownAll.filter((l) => !isPhraseLick(l));
  const phrases = ownAll.filter(isPhraseLick);
  // the line families' lines are licks too (one progress with their levels) — on the piano, where they live
  const all = [...LICKS, ...(twoHandsOn(inst) ? lineLicks() : []), ...own];
  const due = dueLicks(book.review).filter((id) => lickById(id, own));
  const tab = at.tab;
  const set = (p: Partial<VocabAt>) => onAt({ ...at, ...p });
  const styleF: StyleId | 'all' = at.style ?? recordStyles(settings, (settings.activeCourse ?? 'keys') as CourseId).find((st) => all.some((l) => !l.own && (l.style ?? 'jazz') === st)) ?? 'all';
  const wayIn: WayIn = wayInProp ?? (pathLevel ? 'path' : today ? 'today' : 'practice');
  const todayIds = new Set([...(vocab?.today ? [vocab.today.id] : []), ...due]);
  const myAssigns = useMyAssigns();
  const assignedSet = assignedKeys(myAssigns);
  const teaching = useTeaching();
  const ladderOfLick = (l: Lick) => lickLadder(l, inst, items, inMyLanguage(book.uses, l.id));
  const opts = { range: settings.voiceRange ?? null, tuning: profileOf(inst).bassLine ? bassTuningOf(settings) : undefined };
  const drillOf = (l: Lick, k: number) => vocabDrill(l, k, inst, opts);
  const find = (id: string) => lickById(id, ownAll);
  const pathStars = () => {
    const lv = all.filter((l) => l.level === pathLevel);
    return Math.min(3, Math.max(0, ...lv.map((l) => lickStars(l, inst, items))));
  };
  const leave = () => onBack(pathLevel ? pathStars() : null);
  const head = (title: string, back: () => void) => (
    <header className="screen-head">
      <button className="icon-btn" onClick={back} aria-label={aria('back', lang)}>
        <Icon k="back" />
      </button>
      <h1>{title}</h1>
      <ReportButton />
    </header>
  );
  /** The run of a lick: its keys from the next one, the passed keys left out (all 12 once every key is passed). */
  const runFor = (l: Lick, from?: number) => {
    const first = from ?? nextLickKey(l, inst, items);
    const order = [...LICK_KEYS.slice(LICK_KEYS.indexOf(first)), ...LICK_KEYS.slice(0, LICK_KEYS.indexOf(first))].filter((k) => k === from || !lickGrid(l, inst, items).find((c) => c.key === k)?.passed);
    return (order.length ? order : LICK_KEYS).map((k) => drillOf(l, k));
  };
  const lick = at.lick ? find(at.lick) : undefined;

  if (lick && at.sub === 'absorb') {
    return (
      <main className="panel-screen lk-screen" data-licks="absorb" data-lick={lick.id}>
        {head(`${tx.absorb} · ${lick.name[lang]}`, () => set({ sub: undefined }))}
        <AbsorbFlow lang={lang} lickId={lick.id} stars={lickStars(lick, inst, items)} onPractise={() => onRun({ queue: runFor(lick), ids: [lick.id], title: lick.name[lang] })} />
      </main>
    );
  }
  if (lick) {
    const l = lick;
    const phrase = isPhraseLick(l);
    const stars = lickStars(l, inst, items);
    const mine = (book.mine ?? []).includes(l.id);
    const key = nextLickKey(l, inst, items);
    const preview = drillOf(l, key);
    const u = usesOf(book.uses, l.id);
    const lang2 = inMyLanguage(book.uses, l.id);
    const fitsRep = onImprovise ? lickInRepertoire(l, 3) : [];
    const grid = lickGrid(l, inst, items);
    const improvise = (k: number) => {
      const c = lickImprovChart(l, k);
      onImprovise?.({ id: `lick-${l.id}-${Date.now()}`, title: `${l.name[lang]} · ${kName(k, isMinorLick(l))}`, text: c.text, style: c.style, bpm: c.bpm, lick: l.id });
    };
    return (
      <main className="panel-screen lk-screen" data-licks="lick" data-vocab="lick" data-lick={l.id}>
        {head(l.name[lang], () => set({ lick: undefined, sub: undefined }))}
        <ItemHead
          dense
          lang={lang}
          tempoItem={lickTempoItem(l, inst, items)}
          ladder={ladderOfLick(l)}
          kicker={
            <span className="lk-meta" data-stars={stars}>
              <span>{phrase ? tx.phrases : <BidiText text={contextOf(l.ctx).name[lang]} />}</span>{' '}
              · <span>{tx.lv} {l.level}</span>
              {lang2 && <b className="lk-lang" data-lick-lang="1"> · {tx.inLang}</b>}
              <span className="lk-uses" data-lick-uses={u.n} data-lick-use-keys={u.keys}>
                {u.n ? ` · ${tx.used(u.n, u.keys)}` : ''}
              </span>
            </span>
          }
          where={l.own ? null : (whereOf?.(l.level) ?? null)}
          onWhere={onWhere}
          why={todayIds.has(l.id) ? (due.includes(l.id) ? { en: 'Review', he: 'חזרה' } : { en: "Today's lick", he: 'הליק של היום' }) : null}
          assigned={assignmentFor(myAssigns, { k: 'lick', id: l.id }, localDay(new Date()))}
          item={l.own ? null : { k: 'lick', id: l.id }}
          teaching={teaching}
          title={l.name[lang]}
        />
        <DrillScore drill={preview} ds={drillSettingsOf(settings)} lang={lang} />
        {/* the 12 keys on Drills' shared heat row (itemStatus.heatLevel), a key cell starts the run there */}
        <div className="heat vk-keys" dir="ltr" data-lick-grid={grid.filter((c) => c.passed).length}>
          <div className="heat-row" style={{ ['--cols' as string]: 12 }}>
            <span>{tx.keys}</span>
            {grid.map((c) => (
              <button key={c.key} type="button" className={`heat-cell l${c.heat}`} onClick={() => onRun({ queue: runFor(l, c.key), ids: [l.id], title: l.name[lang] })} aria-label={`${keyName(c.key)}`} data-lick-key={c.key}>
                {keyName(c.key).replace('b', '♭').replace('#', '♯')}
              </button>
            ))}
          </div>
        </div>
        <p className="vk-legend field-hint" data-vocab-legend="1">
          {[1, 2, 3].map((h, i) => (
            <span key={h}>
              <i className={`heat-cell l${h} vk-swatch`} aria-hidden="true" /> {tx.legend[i]}
              {i < 2 ? ' · ' : ''}
            </span>
          ))}
          {' · '}
          {tx.tapKey}
        </p>
        <div className="drill-actions lk-actions">
          {/* two ways per lick (SPEC-EAR-AND-READING §3.2): from the page, or by ear (the shared ear mode of the drill take) */}
          <button className={`btn ${strongCh === 'ear' ? '' : 'primary'}`} style={strongCh === 'ear' ? { order: 1 } : undefined} onClick={() => onRun({ queue: runFor(l), ids: [l.id], title: l.name[lang] })} data-lick-practice="1" data-item-main={wayIn} title={`${tx.fromPage} · ${keyName(key)}`}>
            {ITEM_MAIN[wayIn][lang]} · <bdi dir="ltr">{keyName(key)}</bdi>
          </button>
          <button className={`btn ${strongCh === 'ear' ? 'primary' : ''}`} style={strongCh === 'ear' ? { order: 0 } : undefined} onClick={() => onRun({ queue: runFor(l), ids: [l.id], ear: true, title: l.name[lang] })} data-lick-byear="1" data-lick-strong={strongCh}>
            {tx.byEar}
          </button>
          {onImprovise && (
            <button className="btn" onClick={() => improvise(l.homeKey ?? key)} data-lick-improvise="1">
              {tx.improvise}
            </button>
          )}
          <button className="btn" onClick={() => set({ sub: 'absorb' })} data-lick-absorb="1">
            {tx.absorb}
          </button>
          {phrase ? (
            onEncore && (
              <button className="btn ghost" onClick={onEncore} data-vocab-encore="1">
                {tx.encore}
              </button>
            )
          ) : (
            <button className="btn ghost" onClick={() => onSettings({ lickBook: { ...book, mine: mine ? (book.mine ?? []).filter((x) => x !== l.id) : [...(book.mine ?? []), l.id] } })} data-lick-mine={mine ? 'on' : 'off'}>
              {mine ? tx.remove : tx.add}
            </button>
          )}
        </div>
        {fitsRep.length > 0 && (
          <details className="lk-fits" data-lick-fits={fitsRep.length}>
            <summary>{tx.fits}</summary>
            <ul>
              {fitsRep.map((f) => (
                <li key={f.id}>
                  <button
                    className="link"
                    onClick={() => {
                      const sc = standardById(f.id)!;
                      onImprovise?.({ id: `lick-${l.id}-${f.id}-${Date.now()}`, title: `${f.name} · ${l.name[lang]}`, text: chartText(sc), style: sc.style, bpm: sc.bpm, std: sc.id, lick: l.id });
                    }}
                    data-lick-fit={f.id}
                  >
                    {f.name} — {f.part[lang]}
                  </button>
                  <small dir="auto">
                    {' '}
                    · {tx.bars} <bdi dir="ltr">{f.bars.slice(0, 4).join(', ')}</bdi>
                  </small>
                </li>
              ))}
            </ul>
          </details>
        )}
      </main>
    );
  }

  // The library.
  const list =
    tab === 'review' ? due.map((id) => find(id)!).filter(Boolean)
    : tab === 'mine' ? all.filter((l) => (book.mine ?? []).includes(l.id))
    : tab === 'phrases' ? phrases
    : tab === 'all' ? all.filter((l) => !l.own && !l.src)
    : tab === 'ear' ? []
    : all.filter((l) => l.ctx === tab && !l.own);
  // SPEC-STYLE-FOCUS §4: the style filter opens on the main style (an untagged lick is jazz)
  const lickStyle = (l: Lick): StyleId => l.style ?? 'jazz';
  const libStyles = new Set(all.filter((l) => !l.own).map(lickStyle));
  const myStyles0 = libStyles.size > 1 ? recordStyles(settings, (settings.activeCourse ?? 'keys') as CourseId).filter((st) => libStyles.has(st)) : [];
  const myStyles1 = at.style && at.style !== 'all' && !myStyles0.includes(at.style) ? [at.style, ...myStyles0] : myStyles0;
  const tabStyles = tab === 'style' ? [...new Set(list.map(lickStyle))] : null;
  const myStyles = tabStyles ? [...myStyles1.filter((st) => tabStyles.includes(st)), ...tabStyles.filter((st) => !myStyles1.includes(st))] : myStyles1;
  const styleOn: StyleId | 'all' = tabStyles && styleF !== 'all' && !tabStyles.includes(styleF) ? 'all' : styleF;
  const libTab = tab === 'all' || CONTEXTS.some((c) => c.id === tab);
  const styleEmpty = styleOn !== 'all' && !libStyles.has(styleOn);
  const styled = styleOn === 'all' || !libTab ? list : list.filter((l) => l.own || lickStyle(l) === styleOn);
  const shown = pathLevel && tab === 'all' ? [...styled.filter((l) => l.level === pathLevel), ...styled.filter((l) => l.level !== pathLevel)] : styled;
  const startReviewRun = () => {
    const day = localDayOf();
    const ls = due.map((id) => find(id)!).filter(Boolean);
    if (ls.length) onRun({ queue: ls.map((l) => drillOf(l, reviewKey(l, day))), ids: ls.map((l) => l.id), review: true, title: tx.review });
  };
  // transpose by ear: the drill is the lick in the key to play; what the ear prompt plays is the lick in the key it is heard in (Drill.heardIn)
  const earRun = (r: EarRun) => onRun({ queue: [r.kind === 'transpose' ? { ...r.drill, heardIn: { notes: r.hear.notes, from: r.from, to: r.to, ...(r.lick.minor ? { minor: true } : {}) } } : r.drill], ids: [r.lick.id], ear: r.kind === 'transpose' || r.byEar, title: r.lick.name[lang] });
  const tabs: VocabTab[] = ['all', 'review', 'mine', 'phrases', 'ear'];
  const tabName = (k: VocabTab) => (k === 'ear' ? tx.earTab : k === 'all' || k === 'review' || k === 'mine' || k === 'phrases' ? tx[k] : '');
  return (
    <main className="panel-screen lk-screen" data-licks="lib" data-vocab="lib">
      {head(tx.title, leave)}
      {pathLevel
        ? (() => {
            // SPEC-PATH-TODAY-PRACTICE §3.1: a lick step's full practice = the lick's page (12 keys, the two ways)
            const lv = all.filter((l) => l.level === pathLevel && !l.own);
            const first = lv.find((l) => !ladderOfLick(l).lit.includes('keys12')) ?? lv[0];
            return first ? (
              <button className="link ex-full" onClick={() => set({ lick: first.id })} data-brief-full="lick" data-step-full-lick={first.id}>
                {tx.full}
              </button>
            ) : null;
          })()
        : null}
      <div className="chips lk-tabs" role="tablist">
        {tabs.map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => set({ tab: k })} data-lick-tab={k}>
            {tabName(k)}
            {k === 'review' && due.length ? ` · ${due.length}` : ''}
          </button>
        ))}
        {CONTEXTS.filter((c) => c.id !== 'lines' || twoHandsOn(inst)).map((c) => (
          <button key={c.id} role="tab" aria-selected={tab === c.id} className={`chip ${tab === c.id ? 'on' : ''}`} onClick={() => set({ tab: c.id })} data-lick-tab={c.id}>
            {c.short[lang]}
          </button>
        ))}
      </div>
      {myStyles.length > 0 && libTab && (
        <div className="chips lk-style" role="radiogroup" aria-label={tx.style} data-lick-style={styleOn}>
          {myStyles.map((st) => (
            <button key={st} role="radio" aria-checked={styleOn === st} className={`chip ${styleOn === st ? 'on' : ''}`} onClick={() => set({ style: st })} data-lick-style-pick={st}>
              {STYLE_TEXT[st][lang]}
            </button>
          ))}
          <button role="radio" aria-checked={styleOn === 'all'} className={`chip ${styleOn === 'all' ? 'on' : ''}`} onClick={() => set({ style: 'all' })} data-lick-style-pick="all">
            {tx.allStyles}
          </button>
        </div>
      )}
      {styleEmpty && libTab && (
        <p className="field-hint" data-lick-style-empty={styleOn}>
          {lang === 'he' ? `עוד אין בספרייה ליקים בסגנון ${STYLE_TEXT[styleOn as StyleId].he}. הם ייכנסו כשיימצאו להם מקורות מאומתים.` : `No ${STYLE_TEXT[styleOn as StyleId].en} licks in the library yet. They come in once verified sources are found.`}
        </p>
      )}
      {tab === 'review' && due.length > 0 && (
        <button className="btn primary" onClick={startReviewRun} data-lick-review="1">
          {tx.review} · {due.length}
        </button>
      )}
      {tab === 'ear' && <EarVocab lang={lang} items={items} licks={all} library={LICKS} inst={inst} dayKey={dayKeyIfKept(ladderStored(inst) ?? BOUNDARY_DEFAULTS.instrumentDefault)?.root ?? 0} opts={opts} onRun={earRun} onFound={(evs, xp) => onUsed(evs, xp)} />}
      {tab !== 'ear' && !shown.length && <p className="field-hint">{tab === 'review' ? tx.none : tab === 'phrases' ? tx.nonePhrases : tx.noneMine}</p>}
      {tab === 'phrases' && onEncore && (
        <button className="btn ghost small" onClick={onEncore} data-vocab-encore="1">
          {tx.encore}
        </button>
      )}
      {tab !== 'ear' && (
        <ul className="lk-list">
          {shown.map((l) => {
            const g = lickGrid(l, inst, items);
            const s = lickStars(l, inst, items);
            return (
              <li key={l.id}>
                <button className="lk-card" onClick={() => (isPhraseLick(l) && onPhrase ? onPhrase(l.id) : set({ lick: l.id }))} data-lick-card={l.id}>
                  <span className="lk-card-top">
                    <b>
                      <BidiText text={l.name[lang]} />
                      {todayIds.has(l.id) && <TodayMark lang={lang} short />}
                      {assignedSet.has(itemKey({ k: 'lick', id: l.id })) && <AssignMark lang={lang} />}
                    </b>
                    <span data-stars={s} data-lick-lang={inMyLanguage(book.uses, l.id) ? '1' : undefined}>
                      <StatusLadder ladder={ladderOfLick(l)} lang={lang} compact />
                    </span>
                  </span>
                  <span className="lk-card-sub">
                    <small>
                      {isPhraseLick(l) ? tx.phrases : l.own ? tx.mine : contextOf(l.ctx).short[lang]} · {tx.lv} {l.level}
                      {(() => {
                        const uu = usesOf(book.uses, l.id);
                        return uu.n ? ` · ${tx.used(uu.n, uu.keys)}` : '';
                      })()}
                    </small>
                    <span className="lk-heat" dir="ltr" aria-hidden="true">
                      {g.map((c) => (
                        <i key={c.key} className={`r${c.heat}${c.passed ? ' p' : ''}`} />
                      ))}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {tab !== 'ear' && shown.length > 0 && (
        <p className="vk-legend field-hint" data-vocab-legend="list">
          {[1, 2, 3].map((h, i) => (
            <span key={h}>
              <i className={`vk-swatch lk-heat-sw r${h}`} aria-hidden="true" /> {tx.legend[i]}
              {i < 2 ? ' · ' : ''}
            </span>
          ))}
        </p>
      )}
    </main>
  );
}

/**
 * The 7-step flow for making a lick your own (practiceMethod.ts; Siskind's "7-Step Program to Improvised Bliss",
 * coursepack): one row per step, the current one with its action. Step 2 is the 12-key practice (done at 3 stars);
 * step 3 tags the concept; steps 4–7 name the rule cards that check it. Stored on the device.
 */
function AbsorbFlow({ lang, lickId, stars, onPractise }: { lang: Lang; lickId: string; stars: number; onPractise: () => void }) {
  const he = lang === 'he';
  const [all, setAll] = useState<Record<string, LickFlow>>(() => loadLickFlows());
  const [pick, setPick] = useState<LickConcept | undefined>(undefined);
  const day = localDayOf();
  const f = withKeyStars(all[lickId] ?? newLickFlow(), stars, LICK_KNOWN_STARS, day);
  const put = (nf: LickFlow) => {
    const m = { ...all, [lickId]: nf };
    setAll(m);
    saveLickFlows(m);
  };
  useEffect(() => {
    // step 2 done by the 12-key practice: keep it
    if (f.step !== (all[lickId]?.step ?? 1)) put(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.step]);
  return (
    <ol className="lk-flow" data-lick-flow={f.step} style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 4 }}>
      {LICK_STEPS.map((x) => {
        const done = !!f.done[x.n];
        const now = x.n === f.step;
        const cards = stepCards(x.n, f.concept);
        return (
          <li key={x.n} data-flow-step={x.n} data-flow-state={done ? 'done' : now ? 'now' : 'later'} style={{ opacity: done || now ? 1 : 0.55 }}>
            <b dir="ltr">{done ? '✓' : x.n}</b> <b>{x.title[lang]}</b> <small className="field-hint">{x.how[lang]}</small>
            {x.n === 3 && (now || f.concept) && (
              <span className="chips" role="radiogroup" style={{ marginTop: 2 }}>
                {LICK_CONCEPTS.map((c) => {
                  const on = (now ? (pick ?? f.concept) : f.concept) === c.id;
                  return (
                    <button key={c.id} role="radio" aria-checked={on} className={`chip ${on ? 'on' : ''}`} disabled={!now} onClick={() => setPick(c.id)} data-flow-concept={c.id}>
                      {c.name[lang]}
                    </button>
                  );
                })}
              </span>
            )}
            {cards.length > 0 && (now || done) && (
              <small className="field-hint" data-flow-cards={cards.join(',')}>
                {' · '}
                {cards.map((id) => RULE_CARDS[id]?.name[lang] ?? id).join(', ')}
              </small>
            )}
            {now && x.n === 2 && (
              <button className="btn small" onClick={onPractise} data-flow-practice="1">
                {he ? 'לתרגל בסולמות' : 'Practice in keys'}
              </button>
            )}
            {now && x.n !== 2 && (
              <button className="btn small primary" disabled={!canComplete(f, x.n as LickStepN, pick)} onClick={() => put(completeStep(f, x.n as LickStepN, day, pick))} data-flow-done={x.n}>
                {he ? 'בוצע' : 'Done'}
              </button>
            )}
          </li>
        );
      })}
      {f.step > 7 && <li className="field-hint" data-flow-complete="1">{he ? 'הליק שלכם.' : 'The lick is yours.'}</li>}
    </ol>
  );
}

/**
 * The end of a Vocabulary run (Drills calls it when the run returns to the pane), as the lick screen's run end did: a review
 * books each lick by its takes (a clean take = passed), and a lick at 3 stars (known) joins the review and My licks. Pure.
 */
export function vocabRunEnd(book: LickBook | undefined, run: { ids: string[]; review?: boolean }, verdicts: Record<string, boolean>, known: (id: string) => boolean, bookAfterTake: (b: LickBook, id: string, known: boolean, r: { pass: boolean } | null) => LickBook): LickBook {
  let b = book ?? {};
  if (run.review) for (const id of run.ids) if (id in verdicts) b = bookAfterTake(b, id, true, { pass: verdicts[id] });
  for (const id of run.ids) if (known(id)) b = bookAfterTake(b, id, true, null);
  return b;
}
