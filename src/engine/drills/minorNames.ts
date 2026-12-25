// The raised 6th and 7th of a minor key are written raised (S7, 2026-11-25; every instrument 2026-12-24: the guitar's and the bass's
// G♯ stood as A♭ in A minor): G♯ in A minor, C♯ in D minor, F♯ in G minor. The names come from the one naming (improv/spelling.ts
// noteOver: the chord the note sounds over, then the key); this file only finds the drill's key and chords. Names only: no pitch, no
// grade.

import type { Drill, ExpNote } from './types';
import { chartChords } from '../chordSpots';
import { parseChord } from '../charts';
import { pcsAbove } from '../chordPcs';
import { spellIn } from '../aids';
import { chordRootOver, keyPcOf, minorSharps, nameOf, noteOver, takeKeyOf, type TakeKey } from '../improv/spelling';
import { hasTimeline } from './timeline';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const isDim = (iv: readonly number[]): boolean => [3, 6, 9].every((x) => iv.some((y) => mod12(y) === x)) && !iv.some((y) => mod12(y) === 4);
type Over = NonNullable<Parameters<typeof noteOver>[1]>;

/** The chord of the drill's chart at a beat (even bars only), as the naming reads it, its root by the key's own letter (a chart that writes
 *  A♯7 in E♭ minor is its B♭7). */
function chordsOf(d: Drill, key: TakeKey): (beat: number) => Over | null {
  if (!d.chart?.length || hasTimeline(d)) return () => null;
  const per = d.meter || 4;
  const cs = chartChords(d.chart, (k) => k * per, () => per).map((c) => {
    const p = parseChord(c.sym);
    return { from: c.q, to: c.end, over: p && { root: p.root, cts: pcsAbove(p.root, p.iv), sym: c.sym.replace(/^[A-G][b#♭♯]?/u, chordRootOver(p.root, isDim(p.iv), key)), mode: '' as Over['mode'] } };
  });
  return (beat) => cs.find((c) => beat >= c.from - 1e-6 && beat < c.to - 1e-6)?.over ?? null;
}

/** Is the drill's home minor? Its signature's relative minor, heard so: the minor 3rd of the home stands in it at least as often as the
 *  major one (an A major line written without a signature is no A minor). */
function homeIsMinor(d: Drill): boolean {
  if (!takeKeyOf(d).minor) return false;
  const count = (x: number) => d.notes.filter((n) => mod12(n.pitch - d.spec.key) === x).length;
  return count(3) >= count(4);
}

/**
 * The drill with its raised degrees named: one list for the whole drill (`sharps`), or, where the same key also stands as a flat (the
 * ♭9 of G7, the blue 3rd over F in A minor: A♭), the name on each raised note. Raised: over the tonic, over a chord that has the note
 * raised (E7's G♯), or with no chord written. A drill in a major key, or with its own list, as it is. In place.
 */
export function nameRaised(d: Drill): Drill {
  if (d.sharps || !d.notes.length || !homeIsMinor(d)) return d;
  const key = takeKeyOf(d);
  const tonic = mod12(d.spec.key);
  const raised = [mod12(tonic + 9), mod12(tonic + 11)];
  const at = chordsOf(d, key);
  const plain = (n: ExpNote, sharps: number[]): string => nameOf(spellIn(n.pitch, keyPcOf(key.fifths), sharps));
  const named = d.notes.flatMap((n) => {
    if (n.spell || !raised.includes(mod12(n.pitch))) return [];
    const over = at(n.beat);
    // over the tonic, over a diminished 7th (the key's own, on the raised 7th) and with no chord: the key's name; over a chord that
    // has the note raised too (the 3rd of E7 is G♯); elsewhere as it stands (the 7th of B♭7 is A♭)
    const ofKey = !over || over.root === tonic || isDim(over.cts.map((pc) => mod12(pc - over.root)));
    const up = noteOver(n.pitch, null, key);
    return [{ n, name: ofKey || (over.cts.includes(mod12(n.pitch)) && noteOver(n.pitch, over, key) === up) ? up : plain(n, []) }];
  });
  const list = minorSharps(key).filter((pc) => named.some((x) => mod12(x.n.pitch) === pc));
  // the list, when every note it renames is a raised one
  if (list.length && named.every((x) => !list.includes(mod12(x.n.pitch)) || plain(x.n, list) === x.name)) d.sharps = list;
  for (const x of named) if (plain(x.n, d.sharps ?? []) !== x.name) x.n.spell = x.name;
  return d;
}
