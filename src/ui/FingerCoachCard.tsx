// SPEC-FINGERING §14.6 (O11, F8): Settings → Learning → "Fingering coach". The existing toggle-row switch and small text
// buttons, no new control style. "Suggest fingering work" (synced), "Answer by voice (this device)", "Offer again" when a
// hand is snoozed / declined or a cell was stopped in the last 60 days, the "In retraining now" list (fed by the
// fingering store once F7 ships; empty until then), and "Learn keyboard range" (MIDI only; its presses are not takes).
import { useEffect, useRef, useState } from 'react';
import { midi } from '../speech/midi';
import type { Settings } from '../storage/progress';
import { keyLabel, SETTINGS, settingsRow } from '../engine/fingering/copy';
import { learnRange, rangeDone, type RangeLearn } from '../engine/fingering/reportInput';
import type { FingerCell } from '../engine/fingering/types';
import { saveRange } from '../storage/fgZones';

const DAY = 86_400_000;

/** The list (§14.6 item 3): cells in retraining, plus retired cells with a recheck pending. */
export function retrainingList(cells: FingerCell[]): FingerCell[] {
  return cells.filter((c) => c.state === 'retraining' || (c.state === 'retired' && !!c.recheckDue));
}
/** "Offer again" shows when any hand is snoozed or declined, or a cell was stopped in the last 60 days. */
export function offerAgainShown(cells: FingerCell[], now: number): boolean {
  return cells.some((c) => Object.values(c.hands).some((h) => !!h && (h.declines > 0 || (!!h.snoozeUntil && Date.parse(h.snoozeUntil) > now))) || (!!c.stoppedAt && now - Date.parse(c.stoppedAt) <= 60 * DAY));
}

/** The key of a cell key (`scales:scale:<key>:…`) and whether it is minor. */
const cellKeyOf = (cellKey: string) => {
  const p = cellKey.split(':');
  return { key: Number(p[2]) || 0, minor: p.includes('m') };
};

export function FingerCoachCard({ lang, s, onChange, cells = [], onEnd, onOfferAgain }: { lang: 'he' | 'en'; s: Settings; onChange: (p: Partial<Settings>) => void; cells?: FingerCell[]; onEnd?: (cellKey: string) => void; onOfferAgain?: () => void }) {
  const list = retrainingList(cells);
  const [learning, setLearning] = useState<RangeLearn | null>(null);
  const [saved, setSaved] = useState(false);
  const learnRef = useRef<RangeLearn | null>(null);
  learnRef.current = learning;
  useEffect(() => {
    if (!learning) return;
    return midi.onNote((note, on) => {
      const cur = learnRef.current;
      if (!on || !cur) return;
      const nx = learnRange(cur, note);
      if (rangeDone(nx)) {
        saveRange(midi.opts.only ?? midi.devices[0] ?? 'MIDI', { top: nx.top, bottom: nx.bottom, octave: midi.opts.octave });
        setSaved(true);
        setLearning(null);
      } else setLearning(nx);
    });
  }, [learning !== null]); // eslint-disable-line react-hooks/exhaustive-deps
  const now = Date.now();
  return (
    <section className="set-card" data-fingering-settings="1">
      <h3 className="intake-sub">{SETTINGS.title[lang]}</h3>
      <label className="toggle-row">
        <input type="checkbox" checked={s.fingeringOffer ?? true} onChange={(e) => onChange({ fingeringOffer: e.target.checked })} data-fingering-offer="1" />
        <span>{SETTINGS.offer[lang]}</span>
      </label>
      <label className="toggle-row">
        <input type="checkbox" checked={!!s.fingeringVoice} onChange={(e) => onChange({ fingeringVoice: e.target.checked })} data-fingering-voice="1" />
        <span>{SETTINGS.voice[lang]}</span>
      </label>
      {offerAgainShown(cells, now) && (
        <p className="field-hint" dir="auto">
          <button type="button" className="btn ghost small" onClick={() => (onChange({ fingeringOffer: true }), onOfferAgain?.())} data-fingering-offer-again="1">
            {SETTINGS.offerAgain[lang]}
          </button>{' '}
          {SETTINGS.offerAgainHint[lang]}
        </p>
      )}
      <p className="field-hint" dir="auto">
        <b>{SETTINGS.listTitle[lang]}</b>
      </p>
      {list.length ? (
        <ul className="fg-list" data-fingering-list="1">
          {list.map((c) => {
            const k = cellKeyOf(c.cellKey);
            const hands = (['R', 'L'] as const).filter((h) => !!c.hands[h]?.flag || c.hands[h]?.edge !== undefined);
            const edge = hands.map((h) => c.hands[h]?.edge).filter((x): x is number => x !== undefined);
            const per = 2;
            const row = settingsRow({ key: keyLabel(k.key, k.minor), hands: hands.length ? hands : ['R'], bpm: edge.length ? Math.round((Math.min(...edge) * 60) / per) : undefined, fromReport: hands.some((h) => c.hands[h]?.edgeSrc === 'report'), hold: !!c.hold, recheck: c.state === 'retired' });
            return (
              <li key={c.cellKey} dir="auto">
                <span>{row[lang]}</span>
                {onEnd && (
                  <button type="button" className="btn ghost small" onClick={() => onEnd(c.cellKey)} data-fingering-end={c.cellKey}>
                    {SETTINGS.end[lang]}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="fg-empty" dir="auto" data-fingering-empty="1">
          {SETTINGS.empty[lang]}
        </p>
      )}
      {midi.enabled && (
        <p className="field-hint" dir="auto">
          <button type="button" className="btn ghost small" onClick={() => (setSaved(false), setLearning({}))} data-fingering-range="1">
            {SETTINGS.learnRange[lang]}
          </button>{' '}
          {learning ? (learning.top === undefined ? SETTINGS.rangeTop[lang] : SETTINGS.rangeBottom[lang]) : saved ? SETTINGS.rangeDone[lang] : ''}
        </p>
      )}
    </section>
  );
}
