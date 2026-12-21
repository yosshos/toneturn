// A guitar piece's tab under the score (piece/instrument.ts notation: staff + optional tab). Off until asked for, so
// the exercise still fits one screen; the choice is kept on the device.

import { useMemo, useState } from 'react';
import type { Piece } from '../engine/piece/score';
import { tabLines } from '../engine/piece/tab';
import { TabLine } from './NoteViews';
import { TF_KEEP } from './kit';

const KEY = 'tt.piece.tab';
const shown = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

export function PieceTab({ piece, from, to, lang }: { piece: Piece; from: number; to: number; lang: 'en' | 'he' }) {
  const [on, setOn] = useState(shown);
  const narrow = typeof window !== 'undefined' && window.innerWidth < 400;
  const lines = useMemo(() => (on ? tabLines(piece, from, to, narrow ? 1 : 2) : []), [on, piece, from, to, narrow]);
  const toggle = () => {
    const v = !on;
    setOn(v);
    try {
      if (v) localStorage.setItem(KEY, '1');
      else localStorage.removeItem(KEY);
    } catch {
      /* storage blocked: the choice lasts this screen */
    }
  };
  return (
    <div className={`pc-tab ${TF_KEEP}`} data-piece-tab={on ? lines.length : 0}>
      <button className="link" onClick={toggle} aria-pressed={on} data-piece-tab-toggle="1">
        {on ? (lang === 'he' ? 'להסתיר את הטאב' : 'Hide tab') : lang === 'he' ? 'להציג טאב' : 'Show tab'}
      </button>
      {lines.slice(0, 4).map((l, i) =>
        l.cols.length ? (
          <TabLine
            key={`${from}-${i}`}
            cols={l.cols.map((c) => ({ pos: c.pos, dur: c.dur }))}
            spacing={narrow ? 26 : 32}
            bars={l.lens.map((b, j) => ({ len: b.len, ...(i === 0 && j === 0 ? { sig: b.sig } : {}) }))}
            at={l.cols.map((c) => c.at)}
            rhythm={{ at: l.cols.map((c) => c.at), dur: l.cols.map((c) => c.dur) }}
          />
        ) : null,
      )}
    </div>
  );
}
