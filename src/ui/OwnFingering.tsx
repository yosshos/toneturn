// "I use a different fingering" (owner 2026-11-17): one small text action on the drill review, a sheet to mark the item
// and (optionally) enter the player's own numbers — tap a note to move its finger on (Encore's pattern). And the
// keyboard strip's small next-key finger number (studio look): the fingering is a recommendation, so it is drawn small.

import { useState } from 'react';
import type { Drill } from '../engine/drills/types';
import { cycleFinger, hasFingering, isOwn, resetOwn, setOwn, type OwnFingerings } from '../engine/drills/ownFingering';
import { rt } from '../i18n/restText';
import { Button, Sheet, Tap, Toggle } from './kit';
import { midiName } from './Instrument';

type Lang = 'he' | 'en';

/** The review's small text action ("Other fingering?" / "My fingering") and its sheet. Nothing for an item without fingering. */
export function OwnFingeringLink({ lang, drill, own, onChange }: { lang: Lang; drill: Drill; own: OwnFingerings | undefined; onChange: (o: OwnFingerings) => void }) {
  const [open, setOpen] = useState(false);
  if (!hasFingering(drill)) return null;
  const on = isOwn(own, drill.itemId);
  return (
    <>
      <Button size="sm" variant="ghost" className={`own-fing-link${on ? ' on' : ''}`} onClick={() => setOpen(true)} aria-haspopup="dialog" data-own-fing={on ? 'on' : 'off'}>
        {rt(on ? 'ownFingOn' : 'ownFing', lang)}
      </Button>
      {open && <OwnFingeringSheet lang={lang} drill={drill} own={own} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}

export function OwnFingeringSheet({ lang, drill, own, onChange, onClose }: { lang: Lang; drill: Drill; own: OwnFingerings | undefined; onChange: (o: OwnFingerings) => void; onClose: () => void }) {
  const on = isOwn(own, drill.itemId);
  const mine = own?.[drill.itemId] ?? [];
  const hands = (['R', 'L'] as const).map((h) => ({ h, idx: drill.notes.map((_, i) => i).filter((i) => drill.notes[i].hand === h && drill.notes[i].finger) })).filter((x) => x.idx.length);
  return (
    <Sheet
      title={rt('ownTitle', lang)}
      onClose={onClose}
      lang={lang}
      actions={
        <Button size="lg" variant="primary" block onClick={onClose} data-own-fing-done="1">
          {rt('done', lang)}
        </Button>
      }
      data-own-fing-sheet={drill.itemId}
    >
      <div className="own-fing-body">
        <Toggle className="own-fing-on" checked={on} onChange={(v) => onChange(setOwn(own, drill.itemId, v))} label={rt('ownUse', lang)} data-own-fing-toggle={on ? 'on' : 'off'} />
        {on && (
          <>
            <p className="own-fing-hint">
              {rt('ownHint', lang)} {rt('ownNone', lang)}
            </p>
            {hands.map(({ h, idx }) => (
              <section key={h} className="own-fing-hand" aria-label={rt(h === 'R' ? 'rh' : 'lh', lang)}>
                {hands.length > 1 && <small className="own-fing-h">{rt(h === 'R' ? 'rh' : 'lh', lang)}</small>}
                <div className="own-fing-grid" dir="ltr">
                  {idx.map((i) => {
                    const n = drill.notes[i];
                    const f = mine[i] || n.finger;
                    return (
                      <Tap key={i} className={`own-fing-cell${mine[i] ? ' mine' : ''}`} onClick={() => onChange(cycleFinger(own, drill, i))} aria-label={`${midiName(n.pitch)} · ${f}${mine[i] ? ` · ${rt('mine', lang)}` : ''}`} data-own-note={i} data-finger={f}>
                        <small>{midiName(n.pitch)}</small>
                        <b>{f}</b>
                      </Tap>
                    );
                  })}
                </div>
              </section>
            ))}
            <Button size="sm" variant="ghost" className="own-fing-reset" disabled={!mine.some(Boolean)} onClick={() => onChange(resetOwn(own, drill.itemId))} data-own-fing-reset="1">
              {rt('ownReset', lang)}
            </Button>
          </>
        )}
      </div>
    </Sheet>
  );
}
