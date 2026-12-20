// SPEC-CROSS-MODULE-CREDIT §3 / §4 (mockup docs/mock-cross-credit.html): the workout's entry summary (what is done,
// partly done and left, the off-plan line, the legend) and the one-line off-plan note in the EXIT debrief.
import { useEffect, useState } from 'react';
import { CC, offNote, type Lang, type Mark, type Part, type Summary } from './crossCreditModel';
import { endSitting, goToOf, onOffLines, sessionOffLines } from './dayCreditStore';
import type { OffLine } from '../engine/dayCredit';
import { HeText } from './BidiText';
import './crossCredit.css';

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_m, k: string) => String(v[k] ?? ''));
const Mk = ({ m }: { m: Mark }) => <i className={`xc-mk ${m}`} aria-hidden="true" />;
/** Parts: each name in its own isolate, the text between stays outside (no isolate holds a list). */
export const Parts = ({ parts }: { parts: Part[] }) => (
  <>
    {parts.map((p, i) =>
      typeof p === 'string' ? (
        <span key={i}>{p}</span>
      ) : (
        <bdi key={i} dir="ltr">
          {p.n}
        </bdi>
      ),
    )}
  </>
);
export function CcLegend({ lang, off = true }: { lang: Lang; off?: boolean }) {
  const tx = CC[lang];
  return (
    <div className="xc-legend" data-cc-legend="1">
      <span>
        <Mk m="done" />
        {tx.lgDone}
      </span>
      <span>
        <Mk m="part" />
        {tx.lgPart}
      </span>
      <span>
        <Mk m="todo" />
        {tx.lgTodo}
      </span>
      {off && (
        <span>
          <Mk m="off" />
          {tx.lgOff}
        </span>
      )}
    </div>
  );
}

/** §3: the summary inside the workout card (replaces the split bar until Start). */
export function CrossCreditSummary({ sum, lang, title, sub, onContinue, onMore, onPlus5, onLength, onEdit, lengthLabel, editLabel }: { sum: Summary; lang: Lang; /** Null on the workout screen: its head line is the heading. */ title: string | null; sub?: string | null; /** Absent on the workout screen (the editor, not the place to start): no Continue / +5 button. */ onContinue?: () => void; onMore?: () => void; onPlus5?: () => void; onLength?: () => void; onEdit?: () => void; lengthLabel?: string; editLabel?: string }) {
  const tx = CC[lang];
  const tot = sum.bar.reduce((a, b) => a + b.share, 0) || 1;
  return (
    <section className={`wk-card xc-card${title ? '' : ' xc-plain'}`} aria-label={title ?? sum.head ?? undefined} data-cc-summary={sum.allDone ? 'done' : 'part'} data-cc-screen={title ? undefined : 'workout'}>
      {title && (
        <h3 className="xc-title" dir="auto">
          {title}
        </h3>
      )}
      {sub && (
        <div className="xc-sub" dir="auto">
          <HeText text={sub} lang={lang} values />
        </div>
      )}
      {sum.head && (
        <div className="xc-head" data-cc-head="1">
          <b>{sum.head}</b>
        </div>
      )}
      {sum.allFrom && <div className="xc-sub xc-from-all">{sum.allFrom}</div>}
      <div className="xc-bar" aria-hidden="true">
        {sum.bar.map((b, i) => (
          <i key={i} className={b.mark === 'done' ? 'd' : b.mark === 'part' ? 'p' : ''} style={{ flex: b.share / tot }} />
        ))}
      </div>
      <div className="xc-rows">
        {sum.rows.map((r) => (
          <div className="xc-r" key={r.id} data-cc-row={r.mark}>
            <Mk m={r.mark} />
            <div className="t">
              <b>
                <HeText text={r.name} lang={lang} values />
              </b>
              {r.from && <small>{r.from}</small>}
            </div>
            <div className="m">
              {r.min}
              {r.done && <small>{tx.done}</small>}
            </div>
          </div>
        ))}
      </div>
      {sum.more > 0 && (
        <button type="button" className="link xc-more" onClick={onMore} data-cc-more={sum.more}>
          {fill(tx.more, { n: sum.more })}
        </button>
      )}
      {sum.extra && (
        <div className="xc-sub xc-extra">
          <HeText text={sum.extra} lang={lang} values />
        </div>
      )}
      {sum.left && (
        <div className="xc-left" data-cc-left="1">
          <Mk m="todo" />
          <span>
            <b>{tx.left}</b>{' '}
            {sum.left.items.map((x, i) => (
              <span key={i}>
                {i > 0 && tx.then}
                <HeText text={x} lang={lang} values />
              </span>
            ))}
            {sum.left.more > 0 && ` ${fill(tx.more, { n: sum.left.more })}`}
          </span>
        </div>
      )}
      {sum.off && (
        <div className="xc-off" data-cc-off="1">
          <Mk m="off" />
          <span>
            {tx.also}
            <Parts parts={sum.off.what} />
            {`, ${sum.off.min}`}
            {tx.alsoTail}
            <Parts parts={sum.off.target} />)
          </span>
        </div>
      )}
      <CcLegend lang={lang} off={!sum.allDone} />
      {sum.allDone ? (
        onPlus5 && (
          <button type="button" className="btn xc-btn sec" onClick={onPlus5} data-cc-plus5="1">
            {tx.more5}
          </button>
        )
      ) : (
        onContinue && (
          <button type="button" className="btn primary xc-btn" onClick={onContinue} data-continue="1" data-cc-continue="1">
            {fill(tx.cont, { m: sum.continueMin })}
          </button>
        )
      )}
      {(onLength || onEdit) && !sum.allDone && (
        <div className="xc-ctl">
          {onLength && (
            <button type="button" className="chip" onClick={onLength}>
              {lengthLabel}
            </button>
          )}
          {onEdit && (
            <button type="button" className="chip" onClick={onEdit}>
              {editLabel}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** §4: the off-plan note in a module's EXIT debrief (one line; "Why?" opens the second line; one small link). */
export function OffPlanNote({ lines, lang, pieceName, onGo, defaultOpen = false }: { lines: OffLine[]; lang: Lang; pieceName: (id: string) => string; onGo?: (l: OffLine) => void; /** The "Why?" line open from the start (a screenshot of that state). */ defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const tx = CC[lang];
  if (!lines.length) return null;
  const l = [...lines].sort((a, b) => b.ms - a.ms)[0];
  const n = offNote(l, lang, pieceName);
  return (
    <div className="xc-note" data-cc-note={l.reason}>
      <div className="ln">
        <Mk m="off" />
        <span>
          <Parts parts={n.line} />
        </span>
      </div>
      {open && n.why && (
        <div className="why" data-cc-why="1">
          <Parts parts={n.why} />
        </div>
      )}
      <div className="acts">
        {n.go && onGo && (
          <button type="button" className="link" onClick={() => onGo(l)} data-cc-go="1">
            <Parts parts={n.go} />
          </button>
        )}
        {n.why && !open && (
          <button type="button" className="link" onClick={() => setOpen(true)} aria-expanded={open} data-cc-why-btn="1">
            {tx.whyBtn}
          </button>
        )}
      </div>
      <div className="xc-legend">
        <span>{tx.marks}</span>
        <span>
          <Mk m="off" />
          {tx.offMark}
        </span>
      </div>
    </div>
  );
}

/**
 * The note for a module's current sitting (live: a late take's match still shows). The ONE note every module's session
 * end shows (drills, the piece coach, Licks and Encore, Ear and path lessons): `module` is its sitting's module.
 * "Go to …" closes the sitting (the note was seen) and opens the plan's target through the app.
 */
export function SessionOffNote({ module, lang, show, pieceName }: { module: string; lang: Lang; show: boolean; pieceName?: (id: string) => string }) {
  const [lines, setLines] = useState(() => sessionOffLines(module));
  useEffect(() => onOffLines(() => setLines(sessionOffLines(module))), [module]);
  if (!show) return null;
  const go = goToOf();
  return <OffPlanNote lines={lines.filter((l) => l.ms >= 1000)} lang={lang} pieceName={pieceName ?? ((id) => id)} onGo={go && ((l) => (endSitting(module), go(l)))} />;
}
