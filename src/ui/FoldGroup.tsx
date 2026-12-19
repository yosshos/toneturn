// A folding group of a list of pieces (the classical library's levels, Repertoire's tiers): one head button with a
// title, a hint line and a chevron, the rows under it when it is open. The fold rule is one for every list
// (engine/library/foldRule.ts): only the group of the learner's current level starts open; what the learner opens by hand
// is kept for the browser session, per list.
import { useCallback, useState, type ReactNode } from 'react';
import { openGroups, toggleGroup, type FoldSaved } from '../engine/library/foldRule';
import { LineIcon } from './LineIcon';

const KEY = 'toneturn.foldOpen';

function read<K>(scope: string): FoldSaved<K> | null {
  try {
    const v = (JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Record<string, FoldSaved<K> | undefined>)[scope];
    return v && Array.isArray(v.open) ? v : null;
  } catch {
    return null;
  }
}
function write<K>(scope: string, v: FoldSaved<K>): void {
  try {
    const all = JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    sessionStorage.setItem(KEY, JSON.stringify({ ...(all && typeof all === 'object' ? all : {}), [scope]: v }));
  } catch {
    /* private mode: the groups simply start from the current one */
  }
}

/**
 * Which groups of the list `scope` are open: `current` (the learner's group; null = none yet) and what was toggled
 * against it this session. `forced` groups (an address, a level filter) show open without being remembered.
 */
export function useFoldGroups<K extends string | number>(scope: string, current: K | null, forced: readonly K[] = []) {
  const [saved, setSaved] = useState<FoldSaved<K> | null>(() => read<K>(scope));
  const open = openGroups(current, saved, forced);
  const toggle = useCallback(
    (k: K) => {
      const next = toggleGroup(current, saved, k, forced);
      setSaved(next);
      write(scope, next);
    },
    // forced is a fresh array each render: its content is what counts
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope, current, saved, forced.join('|')],
  );
  return { open, isOpen: (k: K) => open.includes(k), toggle };
}

export interface FoldGroupProps {
  open: boolean;
  onToggle: () => void;
  /** The head's bold line (the level, with its "your level" mark). */
  title: ReactNode;
  /** The head's second line (the hint, the count). */
  hint: ReactNode;
  /** The section's own attributes (data-* attributes), and the head button's. */
  attrs?: Record<string, string | number>;
  headAttrs?: Record<string, string | number>;
  className?: string;
  children: ReactNode;
}
export function FoldGroup({ open, onToggle, title, hint, attrs, headAttrs, className, children }: FoldGroupProps) {
  return (
    <section className={`k-card k-flush lb-lv${className ? ` ${className}` : ''}${open ? ' open' : ''}`} {...attrs}>
      <button type="button" className="lb-lv-h" aria-expanded={open} onClick={onToggle} {...headAttrs}>
        <span className="lb-lv-tx">
          <b>{title}</b>
          <small>{hint}</small>
        </span>
        <LineIcon k="chev" size={16} className="lb-lv-chev" />
      </button>
      {open && children}
    </section>
  );
}
