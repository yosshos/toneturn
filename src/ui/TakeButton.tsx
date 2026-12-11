// The take's ONE start/stop control (owner 2026-12-11: the lemon/mint `btn mega` at the foot of the take screen did not
// belong to the new design language; the look he likes is the coach strip's Play and Stop — the purple Paper icons on a
// card). One component for every take screen (DrillTake, RubatoTake: the piece coach, single drills, licks, Encore, the
// games that play a take): a filled-purple card (the app's primary button: purple in light, lilac in dark — never yellow,
// never a yellow/white pair) with the Paper play / stop icon and a short label. Its states:
//   play     — Play / לנגן
//   ready    — an open brief waits for the learner: Ready / מוכנים
//   count    — an open brief starts by itself: Starting · N / מתחילים · N
//   connect  — a keys take the microphone can't measure where the browser can ask for MIDI: Connect MIDI (primary)
//   needs    — … where it can't: Needs MIDI (disabled)
//   stop     — while the take runs: Stop / עצירה (the calm, outlined card)
// `size` 'sm': the coach strip's own row (key session, By topic, the workout), beside its Pause and End buttons.

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconKey } from './icons';
// The card's classes on their own (2026-12-11, the yellow `btn mega` retired everywhere): an exercise's or game's other
// main action (Start, Resume, Check, Next …) is `btn primary take-btn take-btn-lg`, a calm Stop `btn take-btn-stop
// take-btn take-btn-lg`. Exercise and game screens only; app chrome uses the plain `btn primary`.

export type TakeBtnState = { k: 'play' } | { k: 'ready' } | { k: 'count'; n: number } | { k: 'connect' } | { k: 'needs' } | { k: 'stop' } | { k: 'done' };

const TX = {
  en: { play: 'Play', ready: 'Ready', count: (n: number) => `Starting · ${n}`, stop: 'Stop', done: 'Done' },
  he: { play: 'לנגן', ready: 'מוכנים', count: (n: number) => `מתחילים · ${n}`, stop: 'עצירה', done: 'סיימתי' },
} as const;

export function takeBtnLabel(s: TakeBtnState, lang: 'en' | 'he'): string {
  const t = TX[lang];
  switch (s.k) {
    case 'play': return t.play;
    case 'ready': return t.ready;
    case 'count': return t.count(s.n);
    case 'connect': return lang === 'he' ? 'חיבור MIDI' : 'Connect MIDI';
    case 'needs': return lang === 'he' ? 'צריך MIDI' : 'Needs MIDI';
    case 'stop': return t.stop;
    case 'done': return t.done;
  }
}

// `label` / `icon`: a take whose verb is the exercise's own (Sing, Tap, Take 3 …) keeps the card and its state and names
// itself; `icon={null}` drops the icon.
export function TakeButton({ state, lang, size = 'lg', className, label: own, icon: ownIcon, ...rest }: { state: TakeBtnState; lang: 'en' | 'he'; size?: 'lg' | 'sm'; label?: ReactNode; icon?: IconKey | null } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  const label = takeBtnLabel(state, lang);
  const icon: IconKey | null = ownIcon !== undefined ? ownIcon : state.k === 'stop' ? 'stop' : state.k === 'connect' || state.k === 'needs' ? 'keys' : state.k === 'done' ? 'check' : 'play';
  const stop = state.k === 'stop';
  return (
    <button
      type="button"
      className={`btn ${stop ? 'take-btn-stop' : 'primary'} take-btn take-btn-${size}${className ? ` ${className}` : ''}`}
      data-take-btn={state.k}
      {...rest}
      disabled={state.k === 'needs' || !!rest.disabled}
    >
      {icon && <Icon k={icon} size={size === 'sm' ? 18 : 20} />}
      {/* (MIDI reads left to right inside a Hebrew label) */}
      <span className="take-btn-tx">{own !== undefined ? own : state.k === 'connect' || state.k === 'needs' ? (lang === 'he' ? <>{label.replace('MIDI', '')}<bdi>MIDI</bdi></> : label) : label}</span>
    </button>
  );
}
