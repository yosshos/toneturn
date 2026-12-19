// Sing Your Line's two entry points (SPEC-SING-YOUR-LINE §2, mockup screens 1a, 1b, 2a): the tile under the
// Improvisation studio and the line on its games card. Both open the one route; both read the same ladder record and
// the same "MIDI keyboard connected" rule. Without a keyboard: "Needs a MIDI keyboard" in place of the level (no zero,
// no lock glyph).
import '../singline.css';
import { ladderOpen, tierIndex, type LadderState, type TierInfo } from '../engine/gameTiers';
import { Glyph } from './Glyph';
import { Icon } from './icons';
import { IsoMix } from './Iso';
import { useMidiKeyboard } from './midiKeyboard';
import { SL_TX, type Lang } from './singLineText';

/** The opening level (§10.2): the game's open tier from the main skill, as a level 0–8 (pp = 0 … ff = 8). */
export const startLevel = (tier?: TierInfo): number => (tier ? Math.floor((tierIndex(tier.open) * 8) / 5) : 0);

/** The chip: "Level 3 · In time", "Start: 3 notes" on day 1, or "Needs a MIDI keyboard". */
export function SingLineChip({ lang, ladder, tier, midiOn, size = 'tile' }: { lang: Lang; ladder?: LadderState; tier?: TierInfo; midiOn: boolean; size?: 'tile' | 'card' }) {
  if (!midiOn)
    return (
      <span className="syln-stg need" data-sl-chip="needs-midi">
        <Icon k="pianokeys" size={16} />
        <span>
          <IsoMix text={SL_TX.needsMidiShort[lang]} />
        </span>
      </span>
    );
  const o = ladderOpen(ladder, startLevel(tier));
  const fresh = !ladder?.cleared.length && !Object.keys(ladder?.recent ?? {}).length && o.level === 0;
  return (
    <span className="syln-stg" data-sl-chip={`${o.level}${o.stage}`} style={size === 'card' ? { fontSize: '14.5px' } : undefined}>
      {fresh ? SL_TX.tileStart[lang] : SL_TX.tileLevel[lang](o.level, o.stage)}
    </span>
  );
}

/** The tile in the keys Improvise place, under the studio (mockup 1a). */
export function SingLineTile({ lang, ladder, tier, onOpen }: { lang: Lang; ladder?: LadderState; tier?: TierInfo; onOpen: () => void }) {
  const kb = useMidiKeyboard();
  const best = Math.max(0, ...Object.values(ladder?.best ?? {}));
  return (
    <section className="syln-tile-wrap" aria-label={SL_TX.game[lang]}>
      <p className="syln-tile-capt">{SL_TX.game[lang]}</p>
      <button type="button" className="syln-tile" onClick={onOpen} data-sl-tile="improv">
        <span className="gi" aria-hidden="true">
          <Glyph kind="singline" size={30} />
        </span>
        <span className="tx">
          <b>{SL_TX.title[lang]}</b>
          <small>{SL_TX.blurb[lang]}</small>
          <span className="meta">
            <SingLineChip lang={lang} ladder={ladder} tier={tier} midiOn={kb.on} />
            {kb.on && best > 0 && <small>{SL_TX.tileBest[lang](best)}</small>}
          </span>
        </span>
        <Icon k="fwd" size={16} className="syln-chev" />
      </button>
    </section>
  );
}
