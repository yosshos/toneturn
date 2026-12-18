// The stage picker on every game setup screen (GAMES_TIERS_PLAN §2.2; PM §6.17): six small buttons, Stages 1–6, the open
// tier preselected, lower tiers free (warm-up), one tier above open ("try" — rated), the rest locked with a one-line
// reason. One line under the row says what the picked tier holds. Fits a phone row at 320 px.
import '../tiers.css';
import '../setupsheet.css';
import { useEffect, useState } from 'react';
import { Icon } from './icons';
import { GAMES_TX } from '../i18n/gamesText';
import { IsoMix } from './Iso';
import { lockReason, tierAllowed, tierDef, tierIndex, TIERS, type DynName, type TierInfo } from '../engine/gameTiers';
import { TierStage, tierStageText } from './TierStage';
import { isTypingTarget } from './typingTarget';

type Lang = 'he' | 'en';
const TX = {
  level: { en: 'Stage', he: 'שלב' },
  yours: { en: 'your stage', he: 'השלב שלכם' },
  next: { en: 'next', he: 'הבא' },
  tryUp: { en: 'one stage up — measured', he: 'שלב אחד מעל — נמדד' },
  warm: { en: 'warm-up', he: 'חימום' },
  cleared: { en: 'cleared', he: 'עברתם' },
};

type TierProps = { lang: Lang; info: TierInfo; value: DynName; onChange: (t: DynName) => void; game?: string };

/**
 * The stage is ONE compact row — "Stage 3 · what it holds ›" — that opens the Stage 1–6 chooser in a sheet (redesign
 * 2026-11-17).
 */
export function TierChips(p: TierProps) {
  const [open, setOpen] = useState(false);
  const { lang, info, value } = p;
  const def = tierDef(p.game ?? info.game, value);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => !isTypingTarget(e) && e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [open]);
  return (
    <>
      <button type="button" className="gs-row gs-tier-row" data-tiers={info.game} data-tier-row={value} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <span className="gs-row-k">{GAMES_TX.level[lang]}</span>
        <span className="gs-row-v">
          <TierStage tier={value} lang={lang} />
          {def ? <small>{lang === 'he' ? <IsoMix text={def.label.he} /> : def.label.en}</small> : null}
        </span>
        <span className="gs-chev" aria-hidden="true">
          <Icon k="fwd" />
        </span>
      </button>
      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet setup-sheet gs-tier-sheet" role="dialog" aria-modal="true" aria-label={GAMES_TX.chooseLevel[lang]} onClick={(e) => e.stopPropagation()}>
            <div className="menu-head">
              <h2>{GAMES_TX.chooseLevel[lang]}</h2>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={GAMES_TX.close[lang]}>
                <Icon k="close" />
              </button>
            </div>
            <div className="setup-sheet-body">
              <TierField {...p} />
            </div>
            <button type="button" className="btn primary" onClick={() => setOpen(false)}>
              {GAMES_TX.done[lang]}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function TierField({ lang, info, value, onChange, game }: TierProps) {
  const def = tierDef(game ?? info.game, value);
  const vi = tierIndex(value);
  const oi = tierIndex(info.open);
  const note = vi > oi ? TX.tryUp[lang] : vi < oi ? TX.warm[lang] : null;
  const next = oi < TIERS.length - 1 ? TIERS[oi + 1] : null;
  return (
    <fieldset className="tier-field" data-tiers={info.game}>
      <legend>
        {TX.level[lang]}
        <small>
          {TX.yours[lang]} <TierStage tier={info.open} lang={lang} word />
          {next ? (
            <>
              {' · '}
              {TX.next[lang]} <TierStage tier={next} lang={lang} word />
            </>
          ) : null}
        </small>
      </legend>
      <div className="tier-row" role="radiogroup" aria-label={TX.level[lang]} dir="ltr">
        {TIERS.map((t) => {
          const ok = tierAllowed(info, t);
          const why = lockReason(info, t, lang);
          const done = info.cleared !== null && tierIndex(t) <= tierIndex(info.cleared);
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={value === t}
              aria-disabled={!ok}
              disabled={!ok}
              title={why ?? (done ? TX.cleared[lang] : undefined)}
              className={`tier-chip ${value === t ? 'on' : ''} ${t === info.open ? 'open' : ''} ${done ? 'done' : ''}`}
              onClick={() => ok && onChange(t)}
              data-tier={t}
            >
              <TierStage tier={t} lang={lang} />
            </button>
          );
        })}
      </div>
      <p className="tier-line">
        {def ? lang === 'he' ? <IsoMix text={def.label.he} /> : def.label.en : null}
        {note ? <span className="tier-note"> · {note}</span> : null}
      </p>
    </fieldset>
  );
}

/** The "your stage · next" chip of a game card. */
export function TierBadge({ lang, tier, next, into, isNew }: { lang: Lang; tier: DynName; next: DynName | null; into: number; isNew: boolean }) {
  return (
    <span className="tier-badge" data-tier-badge={tier} aria-label={`${TX.yours[lang]} ${tierStageText(tier, lang)}${next ? ` · ${TX.next[lang]} ${tierStageText(next, lang)}` : ''}`}>
      <TierStage tier={tier} lang={lang} word />
      {next && (
        <>
          <span className="tier-bar" aria-hidden="true">
            <span style={{ width: `${Math.round(into * 100)}%` }} />
          </span>
          {/* owner 2026-12-18: no "New" while the stage is unplayed, the empty bar alone */}
          {!isNew && (
            <small>
              {`${TX.next[lang]} `}
              <TierStage tier={next} lang={lang} word />
            </small>
          )}
        </>
      )}
    </span>
  );
}
