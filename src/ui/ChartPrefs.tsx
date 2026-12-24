// The chord chart's two switches (owner 2026-12-18, mock-from-symbols.html + the Extensions addition): "Extensions" at
// the top of the chart (chord names as written, or with the extensions of the voicing asked / played) and "Show notes"
// under it on a step played from chord symbols. Both are remembered on this device (Settings.chartExtensions,
// Settings.showNotesBy, DEVICE_SETTINGS). The improvisation lead sheet's "Colours while playing" too (Settings.txColoursLive), and its "Show the keyboard" (Settings.improvKeys). A screen without the provider keeps the switches for its own lifetime.

import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Settings } from '../storage/progress';
import type { ItemState } from '../engine/drills/types';

type Lang = 'he' | 'en';

interface Prefs {
  ext: boolean;
  setExt: (on: boolean) => void;
  /** A step's Show notes as the learner left it, else undefined (the step's default applies). */
  notesOf: (step: string) => boolean | undefined;
  setNotes: (step: string, on: boolean) => void;
  items: Readonly<Record<string, ItemState>>;
  /** The live lead sheet's "Colours while playing" (Settings.txColoursLive). */
  txColours: boolean;
  setTxColours: (on: boolean) => void;
  /** An improvisation take's keyboard under the staff (Settings.improvKeys). */
  keys: boolean;
  setKeys: (on: boolean) => void;
}
const Ctx = createContext<Prefs | null>(null);

export function ChartPrefsProvider({ settings, onSettings, items = {}, children }: { settings: Settings; onSettings?: (p: Partial<Settings>) => void; items?: Readonly<Record<string, ItemState>>; children: ReactNode }) {
  const value: Prefs = {
    ext: !!settings.chartExtensions,
    setExt: (on) => onSettings?.({ chartExtensions: on }),
    notesOf: (step) => settings.showNotesBy?.[step],
    setNotes: (step, on) => onSettings?.({ showNotesBy: { ...(settings.showNotesBy ?? {}), [step]: on } }),
    items,
    txColours: !!settings.txColoursLive,
    setTxColours: (on) => onSettings?.({ txColoursLive: on }),
    keys: !!settings.improvKeys,
    setKeys: (on) => onSettings?.({ improvKeys: on }),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The Extensions switch's state (remembered per device under a provider). */
export function useChartExt(): [boolean, (on: boolean) => void] {
  const p = useContext(Ctx);
  const [own, setOwn] = useState(false);
  return p ? [p.ext, p.setExt] : [own, setOwn];
}

/** The improvisation lead sheet's "Colours while playing" (remembered per device under a provider; off by default). */
export function useTxColours(): [boolean, (on: boolean) => void] {
  const p = useContext(Ctx);
  const [own, setOwn] = useState(false);
  return p ? [p.txColours, p.setTxColours] : [own, setOwn];
}

/** An improvisation take's "Show the keyboard" (remembered per device under a provider; off by default). */
export function useImprovKeys(): [boolean, (on: boolean) => void] {
  const p = useContext(Ctx);
  const [own, setOwn] = useState(false);
  return p ? [p.keys, p.setKeys] : [own, setOwn];
}

/** A step's Show notes switch: the remembered choice, else `dflt` (from the items, when the provider gives them). */
export function useShowNotes(step: string | undefined, dflt: (items: Readonly<Record<string, ItemState>>) => boolean): [boolean, (on: boolean) => void] {
  const p = useContext(Ctx);
  const [own, setOwn] = useState<boolean | undefined>(undefined);
  const stored = p && step ? p.notesOf(step) : own;
  const on = stored ?? dflt(p?.items ?? {});
  return [on, (v) => (p && step ? p.setNotes(step, v) : setOwn(v))];
}

/** One small switch (app chrome, not an exercise button): a track and its label, `role="switch"`. */
export function Switch({ on, onChange, label, data }: { on: boolean; onChange: (on: boolean) => void; label: string; data: string }) {
  return (
    <button type="button" className={`sw-btn${on ? ' on' : ''}`} role="switch" aria-checked={on} onClick={() => onChange(!on)} {...{ [`data-${data}`]: on ? 'on' : 'off' }}>
      <i aria-hidden="true" />
      {label}
    </button>
  );
}

const EXT_LABEL: Record<Lang, string> = { en: 'Extensions', he: 'הרחבות' };
/** "Extensions" at the top of a chord chart. */
export function ExtSwitch({ lang }: { lang: Lang }) {
  const [on, set] = useChartExt();
  return (
    <div className="chart-top">
      <Switch on={on} onChange={set} label={EXT_LABEL[lang]} data="chart-ext" />
    </div>
  );
}

const NOTES: Record<Lang, { label: string; hint: string }> = {
  en: { label: 'Show notes', hint: 'Notes hidden: play from the chords' },
  he: { label: 'הצג תווים', hint: 'התווים מוסתרים: מנגנים מהאקורדים' },
};
// owner 2026-12-18: on a step played from chord symbols the switch is the LEFT hand's (the right hand is always on the staff)
const LH_NOTES: Record<Lang, { label: string; hint: string }> = {
  en: { label: 'Show left-hand notes', hint: 'Left hand hidden: play from the chords' },
  he: { label: 'הצג תווי יד שמאל', hint: 'יד שמאל מוסתרת: מנגנים מהאקורדים' },
};
/** "Show notes" under the chart, with its one-line hint while the notes are hidden; `lh`: the left hand's notes only. */
export function NotesSwitch({ on, onChange, lang, lh = false }: { on: boolean; onChange: (on: boolean) => void; lang: Lang; lh?: boolean }) {
  const tx = lh ? LH_NOTES[lang] : NOTES[lang];
  return (
    <div className="switch-row">
      <Switch on={on} onChange={onChange} label={tx.label} data="show-notes" />
      {!on && <span className="hint">{tx.hint}</span>}
    </div>
  );
}
