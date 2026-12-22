// The kit's form controls and exercise parts (docs/AUDIT-DESIGN-CONFORMANCE-2026-12-20.md, Stage 0): Toggle, Field,
// AnswerTile (+ AnswerGrid), TakeButton, Legend, FeedbackLine. Same API style as kit/index.tsx (size / variant / state
// props, className passed through, data-* spread). Styles in src/kit.css (`k-*`), built only on src/tokens.css: no colour,
// radius, type or spacing literal (tests/designConformance.test.ts keeps this file and its rules at zero).
// The piece-coach design harvest (owner 2026-12-21, docs/AUDIT-PIECE-COACH-DESIGN-SOURCE.md, mockup
// docs/mockups/piece-coach-harvest-phone.html) adds the take frame (TakeLine, TakeToggle, Toast; the rule in kit.css), the
// one-line Legend, and the debrief parts every module shares (Reason, Where, NextCard).

import { useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { LineIcon } from '../LineIcon';
import { Icon, type IconKey } from '../icons';
import { BidiText } from '../BidiText';
import { FeedbackMark, type FeedbackTone } from '../FeedbackMark';

type Lang = 'he' | 'en';
type Data = Record<`data-${string}`, string | number | undefined>;

// ───────── Toggle: the one switch (a track and its label, role="switch") ─────────

/** A 44 × 26 switch beside its label (and an optional hint line). Off: the strong line colour; on: the brand purple
 *  (high contrast: its yellow). The whole row is the hit area. */
export function Toggle({ checked, onChange, label, hint, disabled, className, ...data }: { checked: boolean; onChange: (on: boolean) => void; label: ReactNode; hint?: ReactNode; disabled?: boolean; className?: string } & Data) {
  return (
    <label className={`k-toggle${disabled ? ' k-off' : ''}${className ? ` ${className}` : ''}`} {...data}>
      <input type="checkbox" role="switch" className="k-switch" checked={checked} aria-checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="k-toggle-tx">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

// ───────── RadioRow: one choice of a list (a radio, its label, an optional end) ─────────

/** One row of a single-choice list (SPEC-CONTENT-PREREQ A.3, the lick list): a 22 px radio, the label (and a quiet
 *  hint), an end (a pill or a button). `checked === null`: no radio (a choice not open yet: the end says how to open it). */
export function RadioRow({ name, checked, onChange, label, hint, end, className, ...data }: { name: string; checked: boolean | null; onChange?: () => void; label: ReactNode; hint?: ReactNode; end?: ReactNode; className?: string } & Data) {
  const body = (
    <span className="k-radio-tx">
      <b>{label}</b>
      {hint && <small>{hint}</small>}
    </span>
  );
  return checked === null ? (
    <div className={`k-radio-row${className ? ` ${className}` : ''}`} {...data}>
      <i className="k-radio-none" aria-hidden="true" />
      {body}
      {end}
    </div>
  ) : (
    <div className={`k-radio-row${className ? ` ${className}` : ''}`} {...data}>
      <label className="k-radio-hit">
        <input type="radio" className="k-radio" name={name} checked={checked} onChange={() => onChange?.()} />
        {body}
      </label>
      {end}
    </div>
  );
}

// ───────── Field: a labelled text input or select ─────────

export interface FieldOption {
  id: string;
  label: string;
  disabled?: boolean;
}
/** A label above one control: a text input, or a select when `options` is given (the chevron is the kit's line icon, on
 *  the end side in either direction). `hint` is one quiet line below; `error` replaces it in the wrong colour. */
export function Field({ label, hint, error, options, className, ...rest }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; options?: FieldOption[]; className?: string } & Omit<InputHTMLAttributes<HTMLInputElement> & SelectHTMLAttributes<HTMLSelectElement>, 'className'>) {
  const id = useId();
  const note = error ?? hint;
  const described = note ? `${id}-n` : undefined;
  return (
    <div className={`k-field${error ? ' k-err' : ''}${className ? ` ${className}` : ''}`}>
      <label className="k-field-l" htmlFor={id}>
        {label}
      </label>
      <div className="k-field-box">
        {options ? (
          <>
            <select id={id} className="k-input k-select" aria-describedby={described} aria-invalid={!!error || undefined} {...(rest as SelectHTMLAttributes<HTMLSelectElement>)}>
              {options.map((o) => (
                <option key={o.id} value={o.id} disabled={o.disabled}>
                  {o.label}
                </option>
              ))}
            </select>
            <LineIcon k="down" size={16} className="k-field-chev" />
          </>
        ) : (
          <input id={id} type="text" className="k-input" aria-describedby={described} aria-invalid={!!error || undefined} {...(rest as InputHTMLAttributes<HTMLInputElement>)} />
        )}
      </div>
      {note && (
        <small id={described} className="k-field-n">
          {note}
        </small>
      )}
    </div>
  );
}

/** A bare input on the field look, for an inline edit with no label row (a tempo typed in place): `aria-label` names it.
 *  `size` 'sm' fits a text line (the tempo stepper's number). */
export function Input({ size = 'md', className, ...rest }: { size?: 'md' | 'sm' } & Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>) {
  return <input type="text" {...rest} className={`k-input${size === 'sm' ? ' k-input-sm' : ''}${className ? ` ${className}` : ''}`} />;
}

// ───────── AnswerTile: the answer button of lessons and games ─────────

export type TileState = 'idle' | 'right' | 'wrong' | 'dim';
/** One answer: a card-white tile with a big label (and an optional small line). After the verdict the chosen tile takes
 *  the right / wrong fill and its mark (never colour alone); the others can dim. `kbd` shows the desktop key (1–9). */
export function AnswerTile({ state = 'idle', sub, kbd, after, markLabel, children, className, ...rest }: { state?: TileState; sub?: ReactNode; kbd?: number; /** A last line under the label (a lesson's staff hint). */ after?: ReactNode; /** The mark's words for assistive tech ("right", "your pick"); none = the mark is decoration. */ markLabel?: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement> & Data) {
  const tone: FeedbackTone | null = state === 'right' ? 'right' : state === 'wrong' ? 'wrong' : null;
  return (
    <button type="button" {...rest} className={`k-tile k-tile-${state}${className ? ` ${className}` : ''}`} data-tile={state}>
      {kbd !== undefined && (
        <kbd className="k-tile-kbd" aria-hidden="true">
          {kbd}
        </kbd>
      )}
      {tone && (
        <span className="k-tile-mark" role={markLabel ? 'img' : undefined} aria-label={markLabel}>
          <FeedbackMark tone={tone} />
        </span>
      )}
      <b className="k-tile-l">{children}</b>
      {sub && <small className="k-tile-sub">{sub}</small>}
      {after}
    </button>
  );
}
/** The tiles' grid: `cols` equal columns (4 fits seven or eight one-word answers at 320 px). `className`: the screen's own
 *  layout modifiers (a lesson's long-label and staff pads). */
export function AnswerGrid({ cols = 4, label, className, children }: { cols?: 2 | 3 | 4; label?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`k-tiles k-tiles-${cols}${className ? ` ${className}` : ''}`} role="group" aria-label={label}>
      {children}
    </div>
  );
}

// ───────── TakeButton: start / resume / stop a take ─────────

// The take's ONE start / stop control (owner 2026-12-11: the coach strip's Play and Stop, the Paper icon on a card; never
// the yellow mega). Every take screen (drills, the piece coach, licks, Encore, the games that play a take) wears it, and
// an exercise's or game's own main action (Start, Check, Next) wears its classes: `k-take k-take-lg k-take-go k-block`.
// States:
//   play     Play / לנגן
//   ready    an open brief waits for the learner: Ready / מוכנים
//   count    an open brief starts by itself: Starting · N / מתחילים · N
//   connect  a keys take the microphone can't measure where the browser can ask for MIDI: Connect MIDI (primary)
//   needs    … where it can't: Needs MIDI (disabled)
//   stop     while the take runs: Stop / עצירה (the calm, outlined card)
//   done     a free take the learner ends: Done / סיימתי
// `size` 'sm': the coach strip's own row (key session, By topic, the workout), beside its Pause and End buttons.
// `block`: spans its column (a game's or an exercise's foot); a long label then wraps rather than spilling.

export type TakeBtnState = { k: 'play' } | { k: 'ready' } | { k: 'count'; n: number } | { k: 'connect' } | { k: 'needs' } | { k: 'stop' } | { k: 'done' };

const TAKE_TX = {
  en: { play: 'Play', ready: 'Ready', count: (n: number) => `Starting · ${n}`, connect: 'Connect MIDI', needs: 'Needs MIDI', stop: 'Stop', done: 'Done' },
  he: { play: 'לנגן', ready: 'מוכנים', count: (n: number) => `מתחילים · ${n}`, connect: 'חיבור MIDI', needs: 'צריך MIDI', stop: 'עצירה', done: 'סיימתי' },
} as const;

export function takeBtnLabel(s: TakeBtnState, lang: Lang): string {
  const t = TAKE_TX[lang];
  return s.k === 'count' ? t.count(s.n) : t[s.k];
}

/** The take control on the tokens. Go = the accent fill; stop = the calm card with the strong line; needs = disabled. */
export function TakeButton({ state, lang, size = 'lg', label: own, icon: ownIcon, block, className, ...rest }: { state: TakeBtnState; lang: Lang; size?: 'lg' | 'sm'; label?: ReactNode; icon?: IconKey | null; block?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  const label = own !== undefined ? own : takeBtnLabel(state, lang);
  const icon: IconKey | null = ownIcon !== undefined ? ownIcon : state.k === 'stop' ? 'stop' : state.k === 'connect' || state.k === 'needs' ? 'keys' : state.k === 'done' ? 'check' : 'play';
  const kind = state.k === 'stop' ? 'stop' : 'go';
  return (
    <button type="button" {...rest} className={`k-take k-take-${size} k-take-${kind}${block ? ' k-block' : ''}${className ? ` ${className}` : ''}`} data-take-btn={state.k} disabled={state.k === 'needs' || !!rest.disabled}>
      {icon && <Icon k={icon} size={size === 'sm' ? 18 : 20} />}
      <span className="k-take-tx">{typeof label === 'string' && /MIDI/.test(label) && lang === 'he' ? <>{label.replace('MIDI', '')}<bdi>MIDI</bdi></> : label}</span>
    </button>
  );
}

// ───────── Legend: what a set of marks means ─────────

export interface LegendItem {
  /** The mark exactly as drawn on the screen (a FeedbackMark, a note head, a swatch). */
  mark: ReactNode;
  label: ReactNode;
  id?: string;
}
/** Every set of marks has a legend (product rule): a quiet title ("Marks"), then each mark beside its words. `inline` (the
 *  piece coach's form, harvest 2026-12-21): one row under the staff, no title, small words — the take frame keeps it. */
export function Legend({ items, lang, title, inline, className, ...data }: { items: LegendItem[]; lang: Lang; title?: ReactNode; inline?: boolean; className?: string } & Data) {
  return (
    <div className={`k-legend${inline ? ' k-legend-1' : ''}${className ? ` ${className}` : ''}`} role="note" aria-label={inline ? (title ? undefined : lang === 'he' ? 'סימנים' : 'Marks') : undefined} {...data}>
      {!inline && <span className="k-legend-t">{title ?? (lang === 'he' ? 'סימנים' : 'Marks')}</span>}
      {items.map((it, i) => (
        <span key={it.id ?? i} className="k-legend-i" data-legend={it.id}>
          <span className="k-legend-m" aria-hidden="true">
            {it.mark}
          </span>
          {it.label}
        </span>
      ))}
    </div>
  );
}
/** A plain swatch for a legend: a small square in a token colour (`var(--…)` only, handed over as a custom property). */
export const Swatch = ({ color }: { color: `var(--${string})` }) => <i className="k-swatch" style={{ ['--k-sw' as string]: color }} />;

// ───────── FeedbackLine: one line of feedback, with a "Why?" expander ─────────

/** One line (product rule: few words, one-line feedback): the state's mark, the words in the state's text colour on its
 *  soft tint, and an optional "Why?" that opens the detail slot below. Announced politely (assertively when wrong). */
export function FeedbackLine({ tone, children, why, lang, className, ...data }: { tone: FeedbackTone; children: ReactNode; /** The detail behind "Why?" (measured against target, the next step); none = no button. */ why?: ReactNode; lang: Lang; className?: string } & Data) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={`k-fb k-fb-${tone}${className ? ` ${className}` : ''}`} data-fb={tone} aria-live={tone === 'right' ? 'polite' : 'assertive'} {...data}>
      <div className="k-fb-line">
        <FeedbackMark tone={tone} />
        <b>{children}</b>
        {why && (
          <button type="button" className="k-fb-why" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} data-why="1">
            {lang === 'he' ? 'למה?' : 'Why?'}
            <LineIcon k="down" size={14} className={open ? 'k-flip' : undefined} />
          </button>
        )}
      </div>
      {why && open && (
        <div id={id} className="k-fb-why-body">
          {why}
        </div>
      )}
    </div>
  );
}

// ───────── The take frame (harvest A1 / A2 / A3): one frame for every take screen ─────────
//
// While a take screen is a take (html[data-taking], ui/takeFrame.ts), a frame (`TF`, kit.css) shows only what the take
// needs: the staff (ScoreView), the TakeLine (what + tempo + Pause), the one-line Legend, the Toast, and whatever the
// screen marks `TF_KEEP` (its take block, its Stop). Everything else steps aside; the staff takes the height it leaves.

/** The frame's class: a take screen's column. Its direct children hide while a take plays unless kept. */
export const TF = 'k-tf';
/** A child the frame keeps while a take plays (a take block, a Stop row, a frame nested inside). */
export const TF_KEEP = 'k-tf-keep';

/** The one Pause / Resume button of a take (owner 2026-12-21: ONE button in ONE place that toggles, never a Resume
 *  somewhere else): Pause is tonal, Resume the accent. */
export function TakeToggle({ paused, onToggle, lang, className, autoFocus, ...data }: { paused: boolean; onToggle: () => void; lang: Lang; className?: string; autoFocus?: boolean } & Data) {
  const he = lang === 'he';
  return (
    <button type="button" className={`k-btn k-sm ${paused ? 'k-primary' : 'k-tonal'} k-tl-toggle${className ? ` ${className}` : ''}`} onClick={onToggle} autoFocus={autoFocus} aria-keyshortcuts={paused ? undefined : 'Space Escape'} data-take-toggle={paused ? 'paused' : 'running'} {...data}>
      <Icon k={paused ? 'play' : 'pause'} size={16} />
      <span className="k-btn-l">{paused ? (he ? 'להמשיך' : 'Resume') : he ? 'השהיה' : 'Pause'}</span>
    </button>
  );
}

/** The take's one compact line (the piece coach's task line): what (clipped to the line), the tempo as one left-to-right
 *  run ("♩ = 41 / 60": now / target), the screen's own small parts, and the toggle at the line's end. About 28 px. */
export function TakeLine({ sig, what, bpm, target, unit = '♩', toggle, children, className, ...data }: { /** The exercise signature, first in the line. */ sig?: ReactNode; what: ReactNode; bpm?: number | null; target?: number | null; /** The beat's note (♪ for an eighth-note pulse). */ unit?: string; toggle?: ReactNode; children?: ReactNode; className?: string } & Data) {
  return (
    <div className={`k-take-line${className ? ` ${className}` : ''}`} {...data}>
      {sig}
      <b className="k-tl-what">{typeof what === 'string' ? <BidiText text={what.split(' · ')[0]} /> : what}</b>
      {/* the name's facts ("parallel · 1 oct · HT") small beside it: the one text line of the take */}
      {typeof what === 'string' && what.includes(' · ') && (
        <small className="k-tl-facts">
          <BidiText text={what.slice(what.indexOf(' · ') + 3)} />
        </small>
      )}
      {bpm ? (
        <>
          <span className="k-tl-sep" aria-hidden="true">
            ·
          </span>
          <bdi dir="ltr" className="k-tl-tempo" data-take-line-bpm={bpm}>
            {unit} = {bpm}
            {target && target > bpm ? <small> / {target}</small> : null}
          </bdi>
        </>
      ) : null}
      {children}
      {toggle && <span className="k-tl-end">{toggle}</span>}
    </div>
  );
}

/** A take's result floating over the staff's top edge (no height of its own): one short line, and at most one small
 *  action beside it ("Next", "Full review"). Announced politely. */
export function Toast({ children, action, tone, className, ...data }: { /** The line (none: only the action floats). */ children?: ReactNode; action?: ReactNode; tone?: FeedbackTone; className?: string } & Data) {
  return (
    <div className={`k-toast${className ? ` ${className}` : ''}`} role="status" aria-live="polite" {...data}>
      {children != null && children !== false && (
        <p className={`k-toast-l${tone ? ` k-toast-${tone}` : ''}`}>
          {tone && <FeedbackMark tone={tone} />}
          <span>{children}</span>
        </p>
      )}
      {action}
    </div>
  );
}

// ───────── Debrief and hint parts (harvest A6 / A7 / A9) ─────────

/** The reason line (the piece coach's "why this take"): one quiet hint line and at most one small ghost choice at its end;
 *  under 10em the choice wraps below. */
export function Reason({ children, action, className, ...data }: { children: ReactNode; action?: ReactNode; className?: string } & Data) {
  return (
    <div className={`k-reason${className ? ` ${className}` : ''}`} {...data}>
      <p className="k-reason-l" dir="auto">
        {children}
      </p>
      {action}
    </div>
  );
}

/** "Where am I" (the piece coach's progress strip): one thin strip — the share done in a light tone, the part now in the
 *  accent. Fractions 0..1; `now` absent = no accent part. Reads left to right in both languages (as the music). */
export function Where({ done, now, label, className, ...data }: { done: number; now?: { from: number; to: number } | null; label: string; className?: string } & Data) {
  const c = (x: number) => Math.max(0, Math.min(1, x));
  const pct = (x: number) => `${(c(x) * 100).toFixed(1)}%`;
  return (
    <div className={`k-where${className ? ` ${className}` : ''}`} dir="ltr" role="img" aria-label={label} {...data}>
      <i className="k-where-done" style={{ width: pct(done) }} />
      {now && now.to > now.from && <i className="k-where-now" style={{ left: pct(now.from), width: pct(now.to - now.from) }} />}
    </div>
  );
}
