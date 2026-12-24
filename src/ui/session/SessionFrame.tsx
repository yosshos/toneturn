// SPEC-SESSION-FRAME §4.4 / §5: the one frame, two modes. ENTRY sits before a session (the plan page: nothing plays until
// Start, or a MIDI note once the page has been readable for BRIEF_ARM_MS — the ONE arm delay of TaskBrief, ONE-ENGINE-AUDIT
// item 4: no gate of its own; the task's own brief is TaskBrief); EXIT is the debrief — the same header, lead slot, chart, map,
// goals and "what's left" in the same places, today's point added to the same chart. The action bar is pinned. Mockup
// docs/mockups/session-frame.html. Props only (the words come from engine/sessionFrame).
import { useState, type ReactNode } from 'react';
import { deltaOf, effortLine, footLine, frameHeadline, graphStart, type Bi, type Frame, type Lang } from '../../engine/sessionFrame/model';
import { BRIEF_ARM_MS } from '../TaskBrief';
import { useAnyNote } from '../anyNote';
import { Icon, type IconKey } from '../icons';
import { NextCard, Segmented } from '../kit';
import { graphTitle, SessionStrips } from './SessionGraph';
import { Goals } from './Goals';
import { Lead } from './Lead';
import { HeText } from '../BidiText';
import { ProgressChart } from './ProgressChart';
import { DownKey, UnitMap } from './UnitMap';
import { ExitLevelUp } from './ExitLevelUp';
import './frame.css';
import { countNoun } from '../../engine/plural';

export interface SessionFrameProps {
  mode: 'entry' | 'exit';
  frame: Frame;
  lang: Lang;
  onBack: () => void;
  onStart?: () => void;
  onDone?: () => void;
  /** EXIT: "Practise bar 14" (the first weak bar), absent: no button. */
  practise?: { label: Bi; go: () => void } | null;
  /** EXIT: a second, ghost action beside Done (a workout's Share, a game's Back); `practise` wins when both are given. */
  second?: { label: Bi; go: () => void; icon?: IconKey; data?: Record<string, string | undefined> } | null;
  /** EXIT: Done's words when the module's main action is another ("Play again", "Next lesson"). */
  doneLabel?: Bi;
  /** Overlays that sit over the frame (a level-up moment, a badge card): after the action bar. */
  overlay?: ReactNode;
  /** ENTRY: the refresher (book icon); absent: no button. */
  onRefresher?: () => void;
  /** The last session, shown on opening: Done reads "Carry on". */
  stale?: boolean;
  /** EXIT's small line: the day streak replaces the clean count (§4.4). */
  streak?: string | null;
  /** The subtitle instead of "Session N" (it still names the session). */
  sub?: Bi;
  /** ENTRY: Start's words when the session continues ("Continue"). */
  startLabel?: Bi;
  /** A module's own blocks under the map (drills: the key round, the teacher's note, the session options). */
  extra?: ReactNode;
  /** EXIT: the off-plan note (SPEC-CROSS-MODULE-CREDIT §4, amendment A3): after the goal line, before the volume. */
  offPlan?: ReactNode;
  /** EXIT: the coach's diagnostics behind a "Details" link (§5 item 3). */
  details?: ReactNode;
  /** Small chips on the header row (drills: back to the plan, jump to the other axis). */
  headExtra?: ReactNode;
  /** A module's own data hooks on the frame, Start and Done (the e2e and the screen read them). */
  data?: Record<string, string | undefined>;
  startData?: Record<string, string | undefined>;
  doneData?: Record<string, string | undefined>;
  /** EXIT: the module raises the level moment itself (the workout's debrief reads the same session-end write). Every other exit frame hosts the shared one (ExitLevelUp). */
  ownLevelUp?: boolean;
}

const T = {
  plan: { en: "Today's plan", he: 'התוכנית להיום' },
  result: { en: "Today's result", he: 'מה השתנה היום' },
  session: { en: 'This session', he: 'הסשן הזה' },
  days: { en: 'Across days', he: 'לאורך הימים' },
  graph: { en: 'Session graph', he: 'גרף הסשן' },
  held: { en: 'held', he: 'נשמר' },
  left: { en: 'Left', he: 'נשארו' },
  start: { en: 'Start', he: 'מתחילים' },
  done: { en: 'Done', he: 'סיום' },
  carry: { en: 'Carry on', he: 'להמשיך' },
  back: { en: 'Back', he: 'חזרה' },
  refresher: { en: 'Refresher', he: 'רענון' },
  details: { en: 'Details', he: 'פרטים' },
  hide: { en: 'Hide details', he: 'להסתיר פרטים' },
} as const;

const pct = (v: number) => `${Math.round(v * 100)}%`;

function leftItems(f: Frame, lang: Lang): { n: string; words: string }[] {
  if (!f.left) return [];
  const he = lang === 'he';
  const out: { n: string; words: string }[] = [];
  if (f.layout.kind === 'grid') {
    if (f.left.belowTarget) out.push({ n: String(f.left.belowTarget), words: he ? 'תרגילים מתחת ליעד' : f.left.belowTarget === 1 ? 'item below target' : 'items below target' });
    const begun = f.left.begun ?? 0;
    if (begun) out.push({ n: String(begun), words: he ? 'בתהליך' : 'in progress' });
    if (f.left.toLearn > begun) out.push({ n: String(f.left.toLearn - begun), words: he ? 'שלא התחילו' : 'not started' });
    return out;
  }
  const t = f.target ?? 0;
  if (f.left.toLearn) out.push({ n: String(f.left.toLearn), words: he ? (f.left.toLearn === 1 ? 'תיבה ללמוד' : 'תיבות ללמוד') : f.left.toLearn === 1 ? 'bar to learn' : 'bars to learn' });
  // §8 first session: the target itself, not a count of bars below it (none is clean yet)
  if (!f.sessions.length && f.mode === 'entry') out.push({ n: `♩${t}`, words: he ? 'היעד' : 'the target' });
  else if (f.left.belowTarget) out.push({ n: String(f.left.belowTarget), words: he ? `${f.left.belowTarget === 1 ? 'תיבה' : 'תיבות'} מתחת ל־♩${t}` : `${f.left.belowTarget === 1 ? 'bar' : 'bars'} below ♩${t}` });
  return out;
}

export function SessionFrame({ mode, frame: f, lang, onBack, onStart, onDone, practise, second, doneLabel, overlay, onRefresher, stale, streak, sub, startLabel, extra, offPlan, details, headExtra, data, startData, doneData, ownLevelUp }: SessionFrameProps) {
  const he = lang === 'he';
  // the session graph (owner 2026-12-20): "Across days" first from the 2nd day with the material; day 1 opens on "This
  // session" with "Across days" disabled
  const g = graphStart(f);
  const [tab, setTab] = useState<'session' | 'days'>(g.tab);
  const view = tab === 'session' && g.session ? 'session' : 'days';
  const [more, setMore] = useState(false);
  // ENTRY: a MIDI note after BRIEF_ARM_MS is a Start (A10: nothing counts in before it); the keyboard keys stay with the
  // focused Start button (Enter / Space), as before
  useAnyNote(mode === 'entry' && !!onStart, () => onStart?.(), BRIEF_ARM_MS, { keys: false });
  const last = f.sessions[f.sessions.length - 1];
  const delta = deltaOf(f);
  const held = mode === 'exit' && f.sessions.length >= 2 && delta === null;
  const segs = mode === 'entry' ? (f.plan ? f.plan.text[lang].split(' · ') : []) : f.today ? frameHeadline(f.today, lang, { noun: f.layout.kind === 'bars' ? 'bars' : 'items', target: f.target }) : [];
  const small = mode === 'entry' ? f.plan?.brief[lang] : f.today ? effortLine(f.today, lang, streak) : undefined;
  const grid = f.layout.kind === 'grid';
  // no tempo target and no unit ladder (workout, lesson, game): the facts card sits where the chart is, no map
  const none = f.layout.kind === 'none';
  const ghost = practise ? { label: practise.label, go: practise.go, data: { 'data-sum-practise': '1' } as Record<string, string | undefined>, icon: undefined } : second ? { label: second.label, go: second.go, data: second.data ?? {}, icon: second.icon } : null;
  const foot = f.sessions.length ? footLine(f.totals.sessions, f.totals.minutes, lang) : grid ? '' : he ? `${countNoun(f.units.length, 'תיבות', 'he')}` : `${countNoun(f.units.length, 'bars', 'en')}`;
  const left = leftItems(f, lang);
  const todayMin = f.today?.effort.minutes ?? 0;
  const nx = f.next?.[lang] ?? null;
  const nxi = nx ? nx.indexOf(':') : -1;
  return (
    <main className="sf" dir={he ? 'rtl' : 'ltr'} lang={lang} data-session-frame={mode} data-session-debrief={mode === 'exit' ? '1' : undefined} data-summary-stale={stale ? '1' : undefined} {...data}>
      <header className="sf-top">
        <button type="button" className="sf-ib" onClick={onBack} aria-label={T.back[lang]} data-sf-back="1">
          <Icon k="back" size={18} />
        </button>
        <div className="sf-ttl">
          <h2 dir={he ? 'rtl' : 'ltr'}>
            <HeText text={f.title[lang]} lang={lang} values />
          </h2>
          {sub ? (
            <small>
              <HeText text={sub[lang]} lang={lang} values />
            </small>
          ) : f.session > 0 ? (
            <small>{he ? `סשן ${f.session}` : `Session ${f.session}`}</small>
          ) : null}
        </div>
        {headExtra}
      </header>
      <div className="sf-body">
        {segs.length > 0 && <Lead lang={lang} kicker={mode === 'entry' ? T.plan[lang] : (f.kicker ?? T.result)[lang]} segs={segs} small={small ? <HeText text={small} lang={lang} values /> : undefined} steps={mode === 'entry' ? f.plan?.steps?.map((s) => ({ text: s[lang], sig: s.sig })) : undefined} />}
        {(!none || g.session) && (
          <section className={`sf-card${view === 'session' ? ' sg' : ''}`} data-sf-chart-card="1" data-sg={view}>
            <div className="sf-ch-head">
              <h3>{view === 'session' && f.takes ? graphTitle(f.takes, lang) : <HeText text={f.scope[lang]} lang={lang} values />}</h3>
              {/* (practice with no clean tempo yet: no 0 % — the chart says when the line rises) */}
              {view === 'days' && last && last.ready > 0 && (
                <span className="sf-val" dir="ltr" data-sf-value={Math.round(last.ready * 100)}>
                  <bdi dir="ltr">{pct(last.ready)}</bdi>
                  {delta !== null && (
                    <small>
                      <bdi dir="ltr">+{delta}</bdi>
                    </small>
                  )}
                </span>
              )}
            </div>
            {view === 'session' && f.takes ? <SessionStrips takes={f.takes} lang={lang} /> : <ProgressChart frame={f} lang={lang} stale={stale} />}
            <div className="sf-ch-foot">
              <span data-sf-foot="1">
                {view === 'session' ? (todayMin > 0 ? (he ? `${todayMin} דק׳` : `${todayMin} min`) : '') : foot}
                {view === 'days' && held && ` · ${T.held[lang]}`}
              </span>
              {g.session && (
                <Segmented
                  size="sm"
                  role="tablist"
                  label={T.graph[lang]}
                  value={view}
                  onChange={setTab}
                  options={[
                    { id: 'session', label: T.session[lang] },
                    { id: 'days', label: T.days[lang], disabled: !g.days },
                  ]}
                  data-sg-switch={g.days ? 'both' : 'session'}
                />
              )}
            </div>
          </section>
        )}
        {none && (f.facts?.length ?? 0) > 0 && (
          <section className="sf-card sf-facts" data-sf-facts={f.facts!.length}>
            <dl>
              {f.facts!.map((x) => (
                <div key={x.id} data-sf-fact={x.id}>
                  <dt>{x.label[lang]}</dt>
                  <dd>
                    <bdi dir="ltr">{x.value}</bdi>
                  </dd>
                  {x.note && (
                    <small>
                      <HeText text={x.note[lang]} lang={lang} values />
                    </small>
                  )}
                </div>
              ))}
            </dl>
          </section>
        )}
        {!none && <UnitMap frame={f} lang={lang} />}
        {!none && <DownKey frame={f} lang={lang} />}
        <Goals goals={f.goals} lang={lang} />
        {mode === 'exit' && offPlan}
        {left.length > 0 && (
          <div className="sf-left" data-sf-left="1">
            <span className="k">{T.left[lang]}</span>
            {left.map((x) => (
              <div className="n" key={x.words}>
                <b dir="ltr">{x.n}</b>
                <span>
                  <HeText text={x.words} lang={lang} values />
                </span>
              </div>
            ))}
          </div>
        )}
        {/* "What next" (design harvest A9): the kit's card, as the piece coach's done page — the line's head ("Next time",
            "Next review") is its title, the rest its row */}
        {mode === 'exit' && nx && (
          <NextCard
            className="sf-next"
            lang={lang}
            title={nxi > 0 ? nx.slice(0, nxi) : undefined}
            items={[{ id: 'next', name: <HeText text={(nxi > 0 ? nx.slice(nxi + 1) : nx).trim()} lang={lang} values /> }]}
            data-sf-next="1"
          />
        )}
        {extra}
        {mode === 'exit' && details && (
          <div className="sf-details" data-sf-details={more ? 'open' : 'closed'}>
            <button type="button" className="sf-more" aria-expanded={more} onClick={() => setMore((x) => !x)} data-sf-details-toggle="1">
              {more ? T.hide[lang] : T.details[lang]}
            </button>
            {more && details}
          </div>
        )}
      </div>
      <div className="sf-act">
        {mode === 'entry' ? (
          <>
            {onRefresher && (
              <button type="button" className="sf-btn ref" onClick={onRefresher} aria-label={T.refresher[lang]} data-sf-refresher="1">
                <Icon k="book" size={18} />
              </button>
            )}
            <button
              type="button"
              className="sf-btn pri pp-on-purple"
              autoFocus
              // an Enter held on the screen before repeats into the focused Start: only a fresh press starts
              onKeyDown={(e) => {
                if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
              }}
              onClick={onStart}
              data-sf-start="1"
              {...startData}
            >
              <Icon k="play" size={16} />
              {(startLabel ?? T.start)[lang]}
            </button>
          </>
        ) : (
          <>
            {ghost && (
              <button type="button" className="sf-btn ghost" onClick={ghost.go} {...ghost.data}>
                {ghost.icon && <Icon k={ghost.icon} size={16} />}
                <HeText text={ghost.label[lang]} lang={lang} values />
              </button>
            )}
            <button type="button" className="sf-btn pri pp-on-purple" onClick={onDone} data-debrief-done="1" {...doneData}>
              {stale ? T.carry[lang] : (doneLabel ?? T.done)[lang]}
            </button>
          </>
        )}
      </div>
      {overlay}
      {mode === 'exit' && !stale && !ownLevelUp && <ExitLevelUp lang={lang} />}
    </main>
  );
}
