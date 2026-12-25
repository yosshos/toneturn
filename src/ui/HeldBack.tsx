// "Fingers and Independence hold it back": the sub-areas that hold an area at its level (engine/areaHold.ts), one short line beside
// the level, the same in the level test's result and in Progress. Each name in an isolate of its own, joined outside any.
import { Fragment, type ReactNode } from 'react';
import type { areaHold } from '../engine/areaHold';

const SHOWN = 3;
export function HeldBack({ hold, name, node, lang, className }: { hold: ReturnType<typeof areaHold>; name: (id: string) => string; /** The name as its own renderer draws it (AxisName.tsx SubName), else the text in an isolate. */ node?: (id: string) => ReactNode; lang: 'he' | 'en'; className?: string }) {
  if (!hold) return null;
  const he = lang === 'he';
  const ids = hold.ids.slice(0, hold.ids.length > SHOWN ? SHOWN - 1 : SHOWN);
  const more = hold.ids.length - ids.length;
  const list = ids.map((id, i) => (
    <Fragment key={id}>
      {i > 0 && (i === ids.length - 1 && !more ? (he ? (/^[\u05d0-\u05ea]/.test(name(id)) ? ' ו' : ' ו־') : ' and ') : ', ')}
      {node ? node(id) : <bdi>{name(id)}</bdi>}
    </Fragment>
  ));
  return (
    <p className={className} data-held-back={hold.ids.join(' ')} data-held-kind={hold.kind}>
      {he ? (hold.kind === 'low' ? 'מה מעכב: ' : 'עוד לא נבדקו: ') : hold.kind === 'low' ? '' : 'Not checked yet: '}
      {list}
      {more > 0 && (he ? ` ועוד ${more}` : ` and ${more} more`)}
      {!he && hold.kind === 'low' && (hold.ids.length === 1 ? ' holds it back' : ' hold it back')}
    </p>
  );
}
