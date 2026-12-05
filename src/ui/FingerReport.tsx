// SPEC-FINGERING §8.2, §8.3, §3.4, §14.4 (F2 / F8): the report line under the verdict, and the any-time slip mark. The
// line appears once the piano has decayed, lasts 3 s, and is answered from the instrument (key zones, the pedal tap),
// computer keys / a page turner, or the on-screen tap where nothing else works. No new buttons in MIDI runs.
import { useEffect, useRef, useState } from 'react';
import { midi } from '../speech/midi';
import { CHIP, LINE } from '../engine/fingering/copy';
import { DECAY_MAX_MS, DECAY_QUIET_MS, onEvent, openWindow, promptKind, slipMarkAt, SLIP_MARK_MS, tick, zoneOf, type Rep, type RepEvent, type RepWindow, type Zones } from '../engine/fingering/reportInput';
import { isTypingTarget } from './typingTarget';

/** Feed MIDI notes, the sustain pedal and computer keys as report events; `onHeld` reports the held-key count. */
function useReportEvents(on: boolean, cb: (e: RepEvent) => void, onKeyState?: (held: number, t: number) => void): void {
  const ref = useRef(cb);
  ref.current = cb;
  const ks = useRef(onKeyState);
  ks.current = onKeyState;
  useEffect(() => {
    if (!on) return;
    let held = 0;
    let pedalDown: number | null = null;
    const offN = midi.onNote((note, isOn, at) => {
      held = Math.max(0, held + (isOn ? 1 : -1));
      ks.current?.(held, at);
      if (isOn) ref.current({ t: at, kind: 'note', note });
    });
    const offC = midi.onCC((cc, v, at) => {
      if (cc !== 64) return;
      if (v >= 64 && pedalDown === null) pedalDown = at;
      else if (v < 64 && pedalDown !== null) {
        ref.current({ t: at, kind: 'pedal', dur: at - pedalDown });
        pedalDown = null;
      }
    });
    const key = (e: KeyboardEvent) => {
      if (isTypingTarget(e)) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (![' ', 'PageDown', 'PageUp', 'ArrowRight', 'ArrowLeft', 'ArrowDown'].includes(e.key)) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, textarea, select, [contenteditable="true"], button')) return;
      e.preventDefault();
      e.stopPropagation();
      ref.current({ t: performance.now(), kind: 'key', key: e.key });
    };
    window.addEventListener('keydown', key, true);
    return () => {
      offN();
      offC();
      window.removeEventListener('keydown', key, true);
    };
  }, [on]);
}

/**
 * The report line (§8.2): waits for the decay (no key held and ≥ 0.8 s since the last note-off, or 2 s), then shows the
 * question for 3 s. `neutral` = the shadow question (no place). Calls `onDone(rep | null)` once.
 */
export function ReportLine({ lang, ht, hand, zones, midiOn, onDone }: { lang: 'he' | 'en'; ht: boolean; hand?: 'R' | 'L'; zones: Zones; midiOn: boolean; onDone: (r: Rep | null) => void }) {
  const [w, setW] = useState<RepWindow | null>(null);
  const wRef = useRef<RepWindow | null>(null);
  const done = useRef(false);
  const mount = useRef(performance.now());
  const lastOff = useRef(performance.now());
  const held = useRef(0);
  const finish = (x: RepWindow) => {
    if (done.current || x.phase !== 'done') return;
    done.current = true;
    onDone(x.result);
  };
  const set = (x: RepWindow) => {
    wRef.current = x;
    setW(x);
    finish(x);
  };
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = performance.now();
      const cur = wRef.current;
      if (!cur) {
        const quiet = held.current === 0 && now - lastOff.current >= DECAY_QUIET_MS;
        if (quiet || now - mount.current >= DECAY_MAX_MS) set(openWindow({ at: now, ht, hand, zones }));
        return;
      }
      const nx = tick(cur, now);
      if (nx !== cur) set(nx);
    }, 100);
    return () => window.clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useReportEvents(
    !done.current,
    (e) => {
      const cur = wRef.current;
      if (!cur) return;
      set(onEvent(cur, e));
    },
    (n, t) => {
      held.current = n;
      if (n === 0) lastOff.current = t;
    },
  );
  if (!w || w.phase === 'done' || w.phase === 'slipped') return null;
  const kind = promptKind({ midi: midiOn, zones });
  const text = w.phase === 'hand' ? LINE.hand : kind === 'keys' ? LINE.prompt : kind === 'pedal' ? LINE.promptPedal : LINE.shadow;
  const tap = (v: 'ok' | 'slip' | 'L' | 'R') => wRef.current && set(onEvent(wRef.current, { t: performance.now(), kind: 'tap', v }));
  return (
    <p className="fg-report" aria-live="polite" data-fg-report={w.phase}>
      <span>{text[lang]}</span>
      {kind === 'tap' && w.phase === 'open' && (
        <span className="fg-taps">
          <button type="button" className="btn ghost small" onClick={() => tap('ok')} aria-label={lang === 'he' ? 'כן' : 'Yes'} data-fg-tap="ok">
            ✓
          </button>
          <button type="button" className="btn ghost small" onClick={() => tap('slip')} aria-label={lang === 'he' ? 'לא' : 'No'} data-fg-tap="slip">
            ✗
          </button>
        </span>
      )}
      {kind === 'tap' && w.phase === 'hand' && (
        <span className="fg-taps">
          <button type="button" className="btn ghost small" onClick={() => tap('L')} data-fg-tap="L">
            {lang === 'he' ? 'שמאל' : 'L'}
          </button>
          <button type="button" className="btn ghost small" onClick={() => tap('R')} data-fg-tap="R">
            {lang === 'he' ? 'ימין' : 'R'}
          </button>
        </span>
      )}
    </p>
  );
}

/**
 * The any-time slip mark (§3.4): for 4 s after a straight take has decayed, a double bottom-zone press within 1 s, or
 * ← / ↓ / PageUp. Nothing is shown. `onBottom` fires on the first bottom press (the host holds its next count-in for the
 * second one). Calls `onMark(t)` once, or `onEnd()` when the 4 s pass.
 */
export function SlipWatch({ zones, onMark, onEnd, onBottom }: { zones: Zones; onMark: () => void; onEnd: () => void; onBottom?: (on: boolean) => void }) {
  const evs = useRef<RepEvent[]>([]);
  const start = useRef(performance.now() + DECAY_QUIET_MS);
  const over = useRef(false);
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (over.current) return;
      over.current = true;
      onBottom?.(false);
      onEnd();
    }, DECAY_QUIET_MS + SLIP_MARK_MS);
    return () => window.clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useReportEvents(true, (e) => {
    if (over.current) return;
    evs.current.push(e);
    if (e.kind === 'note' && zoneOf(e.note, zones) === 'bottom') {
      onBottom?.(true);
      window.setTimeout(() => !over.current && onBottom?.(false), 1100);
    }
    if (slipMarkAt(evs.current, start.current, zones) !== null) {
      over.current = true;
      onBottom?.(false);
      onMark();
    }
  });
  return null;
}

/** §14.5: the chip on fingering takes ("Positions" / "מנחי יד"); the take screen is otherwise unchanged. */
export function FingerChip({ lang }: { lang: 'he' | 'en' }) {
  return (
    <span className="fg-chip" data-fg-chip="1">
      {CHIP[lang]}
    </span>
  );
}
