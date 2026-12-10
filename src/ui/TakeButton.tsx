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

import type { ButtonHTMLAttributes } from 'react';
import { Icon } from './icons';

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

export function TakeButton({ state, lang, size = 'lg', className, ...rest }: { state: TakeBtnState; lang: 'en' | 'he'; size?: 'lg' | 'sm' } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  const label = takeBtnLabel(state, lang);
  const icon = state.k === 'stop' ? 'stop' : state.k === 'connect' || state.k === 'needs' ? 'keys' : state.k === 'done' ? 'check' : 'play';
  const stop = state.k === 'stop';
  return (
    <button
      type="button"
      className={`btn ${stop ? 'take-btn-stop' : 'primary'} take-btn take-btn-${size}${className ? ` ${className}` : ''}`}
      data-take-btn={state.k}
      {...rest}
      disabled={state.k === 'needs' || !!rest.disabled}
    >
      <Icon k={icon} size={size === 'sm' ? 18 : 20} />
      {/* (MIDI reads left to right inside a Hebrew label) */}
      <span className="take-btn-tx">{state.k === 'connect' || state.k === 'needs' ? (lang === 'he' ? <>{label.replace('MIDI', '')}<bdi>MIDI</bdi></> : label) : label}</span>
    </button>
  );
}
