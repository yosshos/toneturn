// The design pass's one component set (docs/SPEC-DESIGN-PASS.md §4.1–4.7, 4.10). Every chrome screen uses these; the
// retired classes (set-card, pt-card, ov-card, ps-tile, pgt-tile, diag-card, ss-ic, the retired yellow mega button) are swept
// by tests/designConformance.test.ts (legacyClass). Styles live in src/kit.css (classes `k-*`), on src/tokens.css.

import { isTypingTarget } from '../typingTarget';
import { useEffect, useId, useRef, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { LineIcon } from '../LineIcon';

type Lang = 'he' | 'en';

// ───────── 4.1 Button: one family, four sizes, three variants ─────────

export type BtnSize = 'xl' | 'lg' | 'md' | 'sm';
export type BtnVariant = 'primary' | 'tonal' | 'ghost';
/** §4.1: xl only inside exercises; lg = the one primary of a chrome screen; md in cards; sm inline in rows. The label
 *  never wraps (min-width: max-content); an sm button gets an invisible 44 px hit area. */
export function Button({ size = 'md', variant = 'tonal', block, icon, children, className, ...rest }: { size?: BtnSize; variant?: BtnVariant; block?: boolean; icon?: ReactNode; children?: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} className={`k-btn k-${size} k-${variant}${block ? ' k-block' : ''}${className ? ` ${className}` : ''}`}>
      {icon}
      {children !== undefined && <span className="k-btn-l">{children}</span>}
    </button>
  );
}

// ───────── 4.5 Icon button and close ─────────

/** §4.5: 36 × 36, no border or fill, an 18 px icon in --ink-soft, a 44 px hit area; `boxed` is for the top bar only. */
export function IconButton({ icon, label, boxed, className, ...rest }: { icon: ReactNode; label: string; boxed?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} title={label} {...rest} className={`k-ib${boxed ? ' k-ib-boxed' : ''}${className ? ` ${className}` : ''}`}>
      {icon}
    </button>
  );
}
/** §4.5: the close X (16 px) as an IconButton, in the head row; replaces the 44 px bordered boxes. */
export function Close({ lang, onClick, className }: { lang: Lang; onClick: () => void; className?: string }) {
  return <IconButton icon={<LineIcon k="x" size={16} />} label={lang === 'he' ? 'סגירה' : 'Close'} onClick={onClick} className={`k-close${className ? ` ${className}` : ''}`} data-k-close="1" />;
}

// ───────── 4.2 Card and Rows ─────────

/** §4.2: radius 16, 1 px line, card fill, padding 14, no shadow; an optional head (title 16/500, a 13 px caption, a
 *  trailing icon button). */
export function Card({ title, caption, trailing, children, className, as = 'section', flush, label, ...data }: { title?: ReactNode; caption?: ReactNode; trailing?: ReactNode; children?: ReactNode; className?: string; as?: 'section' | 'div'; /** No inner padding (a card that holds Rows). */ flush?: boolean; /** The card's name for assistive tech when it has no title. */ label?: string } & Record<`data-${string}`, string | number | undefined>) {
  const Tag = as;
  const id = useId();
  return (
    <Tag className={`k-card${flush ? ' k-flush' : ''}${className ? ` ${className}` : ''}`} aria-labelledby={title ? id : undefined} aria-label={title ? undefined : label} {...data}>
      {(title || trailing) && (
        <div className="k-card-hd">
          <div className="k-card-tt">
            {title && <h3 id={id}>{title}</h3>}
            {caption && <small>{caption}</small>}
          </div>
          {trailing && <span className="k-card-tr">{trailing}</span>}
        </div>
      )}
      {children}
    </Tag>
  );
}
/** §4.2 Rows: 1 px dividers, rows at least 52 px. */
export function Rows({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div className={`k-rows${className ? ` ${className}` : ''}`} role={label ? 'group' : undefined} aria-label={label}>
      {children}
    </div>
  );
}
/** One row: a soft-square icon, the name, one hint line, an end slot (a pill, a button) or a chevron when it opens. */
export function Row({ icon, name, hint, end, onClick, chevron, className, ...data }: { icon?: ReactNode; name: ReactNode; hint?: ReactNode; end?: ReactNode; onClick?: () => void; chevron?: boolean; className?: string } & Record<`data-${string}`, string | number | undefined>) {
  const inner = (
    <>
      {icon}
      <span className="k-row-tx">
        <b>{name}</b>
        {hint && <small>{hint}</small>}
      </span>
      {end}
      {(chevron ?? !!onClick) && <LineIcon k="chev" size={16} className="c2-chev k-chev" />}
    </>
  );
  return onClick ? (
    <button type="button" className={`k-row${className ? ` ${className}` : ''}`} onClick={onClick} {...data}>
      {inner}
    </button>
  ) : (
    <div className={`k-row${className ? ` ${className}` : ''}`} {...data}>
      {inner}
    </div>
  );
}
/** §4.10: a chrome glyph (20–24 px) in a soft square (36–44 px), one hue: the accent. */
export function RowIcon({ k, size = 36 }: { k: string; size?: 36 | 44 }) {
  return (
    <span className={`k-g k-g${size}`} aria-hidden="true">
      <LineIcon k={k} size={size === 44 ? 22 : 20} />
    </span>
  );
}
/** A quiet group label (13/500, dim). */
export const GroupLabel = ({ children }: { children: ReactNode }) => <div className="c2-gt k-gt">{children}</div>;

// ───────── 4.3 Chips ─────────

/** §4.3: filters only; 32 high, a 1 px strong line; on = tonal fill and accent text. */
export function Chip({ on, children, onClick, onRemove, lang, role, disabled, title, label, className, ...data }: { on?: boolean; children: ReactNode; onClick?: () => void; /** An active filter with an X. */ onRemove?: () => void; lang?: Lang; /** One of a radiogroup / tablist the caller's wrapper names: aria-checked / aria-selected instead of aria-pressed. */ role?: 'radio' | 'tab'; disabled?: boolean; title?: string; /** The accessible name when the words are shortened. */ label?: string; className?: string } & Record<`data-${string}`, string | number | undefined>) {
  return (
    <span className={`k-chip${on ? ' on' : ''}${className ? ` ${className}` : ''}`} {...data}>
      <button type="button" role={role} aria-pressed={!role && onClick ? !!on : undefined} aria-checked={role === 'radio' ? !!on : undefined} aria-selected={role === 'tab' ? !!on : undefined} disabled={disabled} title={title} aria-label={label} onClick={onClick ?? onRemove}>
        {children}
      </button>
      {onRemove && (
        <button type="button" className="k-chip-x" aria-label={lang === 'he' ? 'הסרה' : 'Remove'} onClick={onRemove}>
          <LineIcon k="x" size={14} />
        </button>
      )}
    </span>
  );
}

// ───────── 4.4 Segmented control ─────────

/** §4.4: 34 high (30 for sm), at most six one-word segments; fits at 320 px. */
export function Segmented<T extends string>({ value, options, onChange, label, size = 'md', role = 'radiogroup', idPrefix, ...data }: { value: T; options: { id: T; label: ReactNode; disabled?: boolean; /** Not open yet, still tappable (the host says why): readable, dimmer, aria-disabled. */ muted?: boolean }[]; onChange: (v: T) => void; label: string; size?: 'md' | 'sm'; /** `tablist` for tabs (the panels carry `${idPrefix}-panel-${id}`). */ role?: 'radiogroup' | 'tablist'; idPrefix?: string } & Record<`data-${string}`, string | number | undefined>) {
  const tabs = role === 'tablist';
  return (
    <div className={`k-seg k-seg-${size}`} role={role} aria-label={label} {...data}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role={tabs ? 'tab' : 'radio'}
          id={tabs && idPrefix ? `${idPrefix}-tab-${o.id}` : undefined}
          aria-controls={tabs && idPrefix ? `${idPrefix}-panel-${o.id}` : undefined}
          aria-selected={tabs ? value === o.id : undefined}
          aria-checked={tabs ? undefined : value === o.id}
          className={value === o.id ? 'on' : o.muted ? 'muted' : ''}
          aria-disabled={o.muted || undefined}
          disabled={o.disabled}
          onClick={() => onChange(o.id)}
          data-seg={o.id}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ───────── 4.6 Sheet ─────────

/** §4.6: a 22 radius top, a grab handle, a title 18/500, scrolling content, sticky actions (one primary at full
 *  width); a centred 480 px dialog on wide. Escape and the backdrop close it. */
export function Sheet({ title, onClose, children, actions, lang, ...data }: { title: ReactNode; onClose: () => void; children: ReactNode; actions?: ReactNode; lang: Lang } & Record<`data-${string}`, string | number | undefined>) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Escape in a date or text field inside the sheet leaves the field alone (the field's own key)
    const k = (e: KeyboardEvent) => e.key === 'Escape' && !isTypingTarget(e.target) && onClose();
    addEventListener('keydown', k);
    box.current?.focus();
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  const body = (
    <div className="k-sheet-bg" onClick={onClose}>
      <div className="k-sheet" role="dialog" aria-modal="true" aria-labelledby={id} ref={box} tabIndex={-1} onClick={(e) => e.stopPropagation()} dir={lang === 'he' ? 'rtl' : 'ltr'} {...data}>
        <i className="k-grab" aria-hidden="true" />
        <div className="k-sheet-hd">
          <h2 id={id}>{title}</h2>
          <Close lang={lang} onClick={onClose} />
        </div>
        <div className="k-sheet-body">{children}</div>
        {actions && <div className="k-sheet-act">{actions}</div>}
      </div>
    </div>
  );
  return typeof document !== 'undefined' && document.body ? createPortal(body, document.body) : body;
}

// ───────── 4.7 Status and progress ─────────

/** §4.7: 6 px, accent on --bg-2; never a percentage on its own; never full below the top (the caller passes ≤ 0.92). */
export function Bar({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <span className="k-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-label={label}>
      <i style={{ width: `${Math.round(v * 100)}%` }} />
    </span>
  );
}
/** §4.7: 12 px tonal text ("Level 2", a stage, "Your level"). */
export const Pill = ({ children, ...data }: { children: ReactNode } & Record<`data-${string}`, string | number | undefined>) => (
  <span className="k-pill" {...data}>
    {children}
  </span>
);
/** The one "Beta" label (a course not fully reviewed yet, the guitar library): a Pill; `when` false = nothing. */
export const BetaPill = ({ lang, when = true, ...data }: { lang: Lang; when?: boolean } & Record<`data-${string}`, string | number | undefined>) =>
  when ? (
    <Pill data-beta="1" {...data}>
      {lang === 'he' ? 'בטא' : 'Beta'}
    </Pill>
  ) : null;
export interface StatItem {
  label: ReactNode;
  value: ReactNode;
  delta?: ReactNode;
  /** A data attribute value for tests (`data-stat`). */
  id?: string;
}
/** §4.7 Stat3 / Stat2: figures in a row split by hairlines (label 12 dim, value 20/500, delta 12 accent). */
export function Stats({ items }: { items: StatItem[] }) {
  return (
    <div className={`k-stats k-stats-${items.length}`}>
      {items.map((s, i) => (
        <div key={s.id ?? i} data-stat={s.id}>
          <small>{s.label}</small>
          <b>{s.value}</b>
          {s.delta && <em>{s.delta}</em>}
        </div>
      ))}
    </div>
  );
}
/** §4.7: an 8 px dot with a word beside it: accent = OK, line colour = not set up; never red or green alone. */
export function Dot({ ok, children }: { ok: boolean; children?: ReactNode }) {
  return (
    <span className={`k-dot${ok ? ' ok' : ''}`}>
      <i aria-hidden="true" />
      {children}
    </span>
  );
}
/** Numbers and note names as LTR islands inside any language. */
export const Num = ({ children }: { children: ReactNode }) => (
  <bdi dir="ltr" className="k-num">
    {children}
  </bdi>
);

// ───────── Tap and Slider (Stage 1): the kit's plain pressable surface and its range ─────────

/** A pressable surface that is not a button to look at (a bar segment, a legend item, a list cell, a line that opens a
 *  sheet): the kit owns the control (type, reset, focus ring, 44 px rows are the caller's), the screen's class draws it
 *  on tokens. Everything that reads as a button is a `Button`, `IconButton`, `Chip` or `Segmented`. */
export function Tap({ className, children, ...rest }: { children?: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement> & Record<`data-${string}`, string | number | undefined>) {
  return (
    <button type="button" {...rest} className={`k-tap${className ? ` ${className}` : ''}`}>
      {children}
    </button>
  );
}
/** A range input (a metronome's tempo …): the accent track, a 44 px hit height. */
export function Slider({ value, min, max, step, onChange, label, className, ...data }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; label: string; className?: string } & Record<`data-${string}`, string | number | undefined>) {
  return <input type="range" className={`k-slider${className ? ` ${className}` : ''}`} value={value} min={min} max={max} step={step} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} {...data} />;
}

// Stage 0 (docs/AUDIT-DESIGN-CONFORMANCE-2026-12-20.md): the form controls and exercise parts, one import path for all.
export { ExerciseSignature, sigText } from './signature';
export { ResultStrip, type ResultInput, type ResultNext } from './result';
export { Toggle, Field, Input, AnswerTile, AnswerGrid, TakeButton, takeBtnLabel, Legend, Swatch, FeedbackLine, TakeLine, longName, TakeToggle, Reason, Where, TF, TF_KEEP, type FieldOption, type TileState, type LegendItem, type TakeBtnState } from './exercise';

// ───────── What next (piece-coach design harvest A9, owner 2026-12-21) ─────────

export interface NextItem {
  id: string;
  /** The pick's name. */
  name: ReactNode;
  /** Why it fits, in a few words (every pick says why it fits: the piece coach's done page). */
  why?: ReactNode;
  /** A short line before the why (a composer and a level). */
  meta?: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
}
/** "What next": one to three rows, each with the why it fits — the piece coach's done page, every module's debrief. */
export function NextCard({ items, lang, title, caption, className, ...data }: { items: NextItem[]; lang: 'he' | 'en'; title?: ReactNode; caption?: ReactNode; className?: string } & Record<`data-${string}`, string | number | undefined>) {
  if (!items.length) return null;
  return (
    <Card flush title={title ?? (lang === 'he' ? 'מה הלאה' : 'What next')} caption={caption} className={`k-next${className ? ` ${className}` : ''}`} {...data}>
      <Rows>
        {items.map((n) => (
          <Row
            key={n.id}
            icon={n.icon}
            name={n.name}
            hint={
              n.meta || n.why ? (
                <>
                  {n.meta}
                  {n.why && (
                    <span className="k-next-why" data-next-why={n.id}>
                      {n.why}
                    </span>
                  )}
                </>
              ) : undefined
            }
            onClick={n.onClick}
            data-next-pick={n.id}
          />
        ))}
      </Rows>
    </Card>
  );
}
