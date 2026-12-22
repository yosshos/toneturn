// SPEC-PRACTICE-LOOP Q12 (owner approved 2026-12-11): a pass on one identical item counts for the other — the union. P7
// (materialAlias.ts) made identical material ONE tempo memory; this makes it one pass. Items are pass twins when they are,
// note for note, the same material (practice/material.ts matKey on the same instrument, the click and its gaps — the P7
// identity) under one comfort record (a COMFORT_ALIAS pair) AND carry the same music-layer marks (the spec's and the
// goal's articulation and dynamics, §5.4: a copy with other marks keeps its own pass). So a plain scale never passes the
// crescendo, legato or balance drill of the same notes; the bass slap twins (owner OK'd) and the fast-track lines do share.
//
// How: read time only. Item ids stay the storage keys, the stored states are never rewritten, and the pass rule itself is
// frozen (ladder.ts itemPass: no threshold or count changes). itemPassIn reads an item as passed when
//   - it passes on its own, or
//   - any present twin passes on its own (at the reader's start and target), or
//   - the twins' evidence pooled into one state passes (one measuring take in the drill plus one in its twin, in two
//     sessions, is a pass): pass logs, cold record, checks and take times concatenated; the rule dates (coldSince,
//     measSince, endFrom, firstTarget…) at their earliest, so the pooled state is never under a looser rule than a twin.
// Every reader that decides "passed" for display, the path, the level test and the skill map goes through here.
//
// PASS_TWINS is generated from every drill of every family (tests/materialAlias.test.ts with COMFORT_ALIAS; GEN_MAT_ALIAS=1
// rewrites the block). An entry is a twin group as id templates — `{n}` is the key, n semitones above the entry's key —
// and the keys it holds (hex digits, absent = all 12). Pure apart from a lazy index.

import type { ItemState } from '../drills/types';
import { itemPass, type PassBy, type PassRules } from '../drills/ladder';
import { itemStatus, type ItemStatus } from '../drills/itemStatus';

export const PASS_TWINS: readonly (readonly [readonly string[], string?])[] = [
  // <generated>
  [["accomp:boogie:{0}:L:sw:op0","k-nola:boogie:{0}:L:sw:op0"]],
  [["accomp:boogie:{0}:L:sw:op1","k-nola:boogie:{0}:L:sw:op1"]],
  [["accomp:boogie:{0}:L:sw:op2","k-nola:boogie:{0}:L:sw:op2"]],
  [["accomp:stride:{0}:L:op1","k-keyx:kx-stride:{0}:L:op0"]],
  [["advanced:leaps:{0}:L:op0","k-keyx:kx-waltz:{0}:L:op0"]],
  [["b-fret:oct10:{0}:R:inbass","b-slap:octpop:{0}:R:inbass"]],
  [["b-ghost:ghost16:{0}:R:pb4:inbass","b-ghost:ghost-dyn:{0}:R:pb4:inbass"]],
  [["b-harrisline:hl-chrom:{0}:R:op0:inbass","b-hlfast:b-harrisline>hl-chrom:{0}:R:op0:inbass"]],
  [["b-harrisline:hl-chrom:{0}:R:op1:inbass","b-hlfast:b-harrisline>hl-chrom:{0}:R:op1:inbass"]],
  [["b-harrisline:hl-chrom:{0}:R:op2:inbass","b-hlfast:b-harrisline>hl-chrom:{0}:R:op2:inbass"]],
  [["b-harrisline:hl-outline:{0}:R:op1:inbass","b-hlfast:b-harrisline>hl-outline:{0}:R:op1:inbass"]],
  [["b-harrisline:hl-sevendown:{0}:R:op0:inbass","b-hlfast:b-harrisline>hl-sevendown:{0}:R:op0:inbass"]],
  [["b-harrisline:hl-sevendown:{0}:R:op1:inbass","b-hlfast:b-harrisline>hl-sevendown:{0}:R:op1:inbass"]],
  [["b-nola:bn-two:{0}:R:op0:pb0.5:sw:inbass","b-nola:bn-band:{0}:R:op0:pb0.5:sw:inbass","b-nola:bn-band:{0}:R:op1:pb0.5:sw:inbass"]],
  [["b-odd:seven:{0}:R:m:op0:inbass","b-poly:riff78:{0}:R:m:inbass"]],
  [["b-pick:alt16:{0}:R:pb4:inbass","b-slap:double:{0}:R:pb4:inbass"]],
  [["b-read:chartroots:{0}:R:pb1:inbass","b-read:nashville:{0}:R:pb1:inbass"]],
  [["b-read:keysig:{0}:R:inbass","b-up-read:keysig:{0}:R:inbass"]],
  [["b-read:melody:{0}:R:inbass","b-up-read:melody:{0}:R:inbass"]],
  [["b-read:melody:{0}:R:m:inbass","b-up-read:melody:{0}:R:m:inbass"]],
  [["b-read:pos:{0}:R:op0:inbass","b-up-read:pos:{0}:R:op0:inbass"]],
  [["b-read:pos:{0}:R:op1:inbass","b-up-read:pos:{0}:R:op1:inbass"]],
  [["b-read:pos:{0}:R:op2:inbass","b-up-read:tenor:{0}:R:inbass"]],
  [["b-soul:bs-boogie:{0}:R:sw:inbass","b-soul:bs-band:{0}:R:op0:sw:inbass"]],
  [["b-soul:bs-funk:{0}:R:m:op1:pb4:inbass","b-soul:bs-band:{0}:R:m:op1:pb4:inbass"]],
  [["b-swing:uptempo:{0}:R:pb1:inbass","b-up-walk:up-fast:{0}:R:pb1:inbass"]],
  [["b-walk:arpwalk:{0}:R:pb1:inbass","b-up-walk:arpwalk:{0}:R:pb1:inbass"]],
  [["b-walk:chrom:{0}:R:pb1:inbass","b-walk:lowb:{0}:R:pb1:inbass","b-up-walk:chrom:{0}:R:pb1:inbass"]],
  [["b-walk:free:{0}:R:pb1:inbass","b-up-walk:free:{0}:R:pb1:inbass"]],
  [["b-walk:r5walk:{0}:R:pb1:inbass","b-up-walk:r5walk:{0}:R:pb1:inbass"]],
  [["b-walk:standard:{0}:R:op0:pb1:inbass","b-up-walk:up-std:{0}:R:op0:pb1:inbass"],"0"],
  [["b-walk:standard:{0}:R:op11:pb1:inbass","b-up-walk:up-std:{0}:R:op4:pb1:inbass"],"0"],
  [["b-walk:standard:{0}:R:op15:pb1:inbass","b-up-walk:up-std:{0}:R:op3:pb1:inbass"],"0"],
  [["b-walk:standard:{0}:R:op2:pb1:inbass","b-up-walk:up-std:{0}:R:op2:pb1:inbass"],"0"],
  [["b-walk:standard:{0}:R:op3:pb1:inbass","b-up-walk:up-std:{0}:R:op1:pb1:inbass"],"0"],
  [["b-walk:two-feel:{0}:R:pb0.5:inbass","b-up-walk:two-feel:{0}:R:pb0.5:inbass"]],
  [["g-brazil:gs-ant:{0}:R:op0:inguitar","g-brazil:gs-band:{0}:R:op0:inguitar"]],
  [["g-cadlib:cad~ii-v-i~shell:{0}:R:sw:inguitar","g-cadlib:cad~half-dim-to-major~shell:{0}:R:sw:inguitar"]],
  [["g-cadlib:cad~sus~shell:{0}:R:sw:inguitar","g-cadlib:cad~sus-9~shell:{0}:R:sw:inguitar"]],
  [["g-chords:power:{0}:R:inguitar","g-rhythm:rock8:{0}:R:inguitar"]],
  [["g-harrisline:hl-3b9:{0}:R:op1:inguitar","g-hlfast:g-harrisline>hl-3b9:{0}:R:op1:inguitar"]],
  [["g-harrisline:hl-chrom:{0}:R:op0:inguitar","g-hlfast:g-harrisline>hl-chrom:{0}:R:op0:inguitar"]],
  [["g-harrisline:hl-chrom:{0}:R:op1:inguitar","g-hlfast:g-harrisline>hl-chrom:{0}:R:op1:inguitar"]],
  [["g-harrisline:hl-chrom:{0}:R:op2:inguitar","g-hlfast:g-harrisline>hl-chrom:{0}:R:op2:inguitar"]],
  [["g-harrisline:hl-outline:{0}:R:op1:inguitar","g-hlfast:g-harrisline>hl-outline:{0}:R:op1:inguitar"]],
  [["g-harrisline:hl-outline:{0}:R:op2:inguitar","g-hlfast:g-harrisline>hl-outline:{0}:R:op2:inguitar"]],
  [["g-harrisline:hl-outline:{0}:R:op3:inguitar","g-hlfast:g-harrisline>hl-outline:{0}:R:op3:inguitar"]],
  [["g-harrisline:hl-outline:{0}:R:op4:inguitar","g-hlfast:g-harrisline>hl-outline:{0}:R:op4:inguitar"]],
  [["g-harrisline:hl-outline:{0}:R:op5:inguitar","g-hlfast:g-harrisline>hl-outline:{0}:R:op5:inguitar"]],
  [["g-harrisline:hl-rules:{0}:R:op13:inguitar","g-hlfast:g-harrisline>hl-rules:{0}:R:op13:inguitar"]],
  [["g-harrisline:hl-rules:{0}:R:op4:inguitar","g-hlfast:g-harrisline>hl-rules:{0}:R:op4:inguitar"]],
  [["g-harrisline:hl-rules:{0}:R:op9:inguitar","g-hlfast:g-harrisline>hl-rules:{0}:R:op9:inguitar"]],
  [["g-harrisline:hl-sevendown:{0}:R:op0:inguitar","g-hlfast:g-harrisline>hl-sevendown:{0}:R:op0:inguitar"]],
  [["g-harrisline:hl-sevendown:{0}:R:op1:inguitar","g-hlfast:g-harrisline>hl-sevendown:{0}:R:op1:inguitar"]],
  [["g-harrisline:hl-triplet:{0}:R:op1:inguitar","g-hlfast:g-harrisline>hl-triplet:{0}:R:op1:inguitar"]],
  [["g-harrisline:hl-triplet:{0}:R:op3:inguitar","g-hlfast:g-harrisline>hl-triplet:{0}:R:op3:inguitar"]],
  [["g-jazz:solo-texture:{0}:R:op0:sw:inguitar","g-solojazz:g-jazz>solo-texture:{0}:R:op0:sw:inguitar"]],
  [["g-jazz:solo-texture:{0}:R:op1:sw:inguitar","g-solojazz:g-jazz>solo-texture:{0}:R:op1:sw:inguitar"]],
  [["g-keys:km-turn:{0}:R:op0:ps0:inguitar","g-cadlib:cad~vi7-turnaround~drop2:{0}:R:sw:inguitar"],"4789a"],
  [["g-keys:km-turn:{0}:R:op0:ps1:inguitar","g-cadlib:cad~vi7-turnaround~drop2:{0}:R:sw:inguitar"],"012356b"],
  [["g-keys:km-turn:{0}:R:op2:ps0:inguitar","g-cadlib:cad~tritone-turnaround~drop2:{0}:R:sw:inguitar"],"34789a"],
  [["g-keys:km-turn:{0}:R:op2:ps1:inguitar","g-cadlib:cad~tritone-turnaround~drop2:{0}:R:sw:inguitar"],"01256b"],
  [["g-keys:km-turn:{0}:R:op3:ps0:inguitar","g-cadlib:cad~lady-bird~drop2:{0}:R:sw:inguitar"],"34789a"],
  [["g-keys:km-turn:{0}:R:op3:ps1:inguitar","g-cadlib:cad~lady-bird~drop2:{0}:R:sw:inguitar"],"01256b"],
  [["g-legato:tap:{0}:R:inguitar","g-speed:g-legato>tap:{0}:R:inguitar"]],
  [["g-legato:tap:{0}:R:m:inguitar","g-speed:g-legato>tap:{0}:R:m:inguitar"]],
  [["g-picking:skip:{0}:R:inguitar","g-speed:g-picking>skip:{0}:R:inguitar"]],
  [["g-picking:skip:{0}:R:op1:inguitar","g-speed:g-picking>skip:{0}:R:op1:inguitar"]],
  [["g-picking:sweep3:{0}:R:inguitar","g-speed:g-picking>sweep3:{0}:R:inguitar"]],
  [["g-picking:sweep3:{0}:R:m:inguitar","g-speed:g-picking>sweep3:{0}:R:m:inguitar"]],
  [["g-picking:sweep5:{0}:R:inguitar","g-speed:g-picking>sweep5:{0}:R:inguitar"]],
  [["g-picking:sweep5:{0}:R:m:inguitar","g-speed:g-picking>sweep5:{0}:R:m:inguitar","g-speed:g-picking>sweep5:{0}:R:m:op1:inguitar"]],
  [["g-picking:tremolo:{0}:R:op1:inguitar","g-speed:g-picking>tremolo:{0}:R:op1:inguitar"]],
  [["g-picking:tremolo:{0}:R:op2:inguitar","g-speed:g-picking>tremolo:{0}:R:op2:inguitar"]],
  [["g-prog:fusion:{0}:R:op0:inguitar","g-fusion:g-prog>fusion:{0}:R:op0:inguitar"]],
  [["g-prog:fusion:{0}:R:op3:inguitar","g-fusion:g-prog>fusion:{0}:R:op3:inguitar"]],
  [["g-prog:modulate:{0}:R:op0:inguitar","g-meter:modulate:{0}:R:op0:inguitar"]],
  [["g-prog:modulate:{0}:R:op1:inguitar","g-meter:modulate:{0}:R:op1:inguitar"]],
  [["g-prog:modulate:{0}:R:op2:inguitar","g-meter:modulate:{0}:R:op2:inguitar"]],
  [["g-prog:odd-riff:{0}:R:op0:inguitar","g-meter:odd-riff:{0}:R:op0:inguitar"]],
  [["g-prog:odd-riff:{0}:R:op1:inguitar","g-meter:odd-riff:{0}:R:op1:inguitar"]],
  [["g-prog:odd-riff:{0}:R:op2:inguitar","g-meter:odd-riff:{0}:R:op2:inguitar"]],
  [["g-prog:poly:{0}:R:op0:inguitar","g-meter:poly:{0}:R:op0:inguitar"]],
  [["g-prog:poly:{0}:R:op1:inguitar","g-meter:poly:{0}:R:op1:inguitar"]],
  [["jazz:locked:{0}:RL","k-sharm:locked:{0}:RL"]],
  [["jazz:locked:{0}:RL:m","k-sharm:locked:{0}:RL:m"]],
  [["k-brazil:sb-ant:{0}:RL:op0","k-brazil:sb-band:{0}:RL:op0"]],
  [["k-brazil:sb-ant:{0}:RL:op1","k-brazil:sb-band:{0}:RL:op1"]],
  [["k-gospel:gs-68:{0}:RL:op0","k-gospel:gs-band:{0}:RL:op0"]],
  [["k-harm:hm-shared:{0}:RL:op0","k-tex:tx-shared:{0}:RL:op0"]],
  [["k-harm:hm-shared:{0}:RL:op64","k-tex:tx-shared:{0}:RL:op64"]],
  [["k-harrisline:hl-3b9:{0}:R:op1","k-hlfast:k-harrisline>hl-3b9:{0}:R:op1"]],
  [["k-harrisline:hl-chrom:{0}:R:op0","k-hlfast:k-harrisline>hl-chrom:{0}:R:op0"]],
  [["k-harrisline:hl-chrom:{0}:R:op1","k-hlfast:k-harrisline>hl-chrom:{0}:R:op1"]],
  [["k-harrisline:hl-chrom:{0}:R:op2","k-hlfast:k-harrisline>hl-chrom:{0}:R:op2"]],
  [["k-harrisline:hl-outline:{0}:R:op1","k-hlfast:k-harrisline>hl-outline:{0}:R:op1"]],
  [["k-harrisline:hl-outline:{0}:R:op2","k-hlfast:k-harrisline>hl-outline:{0}:R:op2"]],
  [["k-harrisline:hl-outline:{0}:R:op3","k-hlfast:k-harrisline>hl-outline:{0}:R:op3"]],
  [["k-harrisline:hl-outline:{0}:R:op4","k-hlfast:k-harrisline>hl-outline:{0}:R:op4"]],
  [["k-harrisline:hl-outline:{0}:R:op5","k-hlfast:k-harrisline>hl-outline:{0}:R:op5"]],
  [["k-harrisline:hl-outline:{0}:R:op6","k-hlfast:k-harrisline>hl-outline:{0}:R:op6"]],
  [["k-harrisline:hl-outline:{0}:R:op7","k-hlfast:k-harrisline>hl-outline:{0}:R:op7"]],
  [["k-harrisline:hl-rules:{0}:R:op13","k-hlfast:k-harrisline>hl-rules:{0}:R:op13"]],
  [["k-harrisline:hl-rules:{0}:R:op4","k-hlfast:k-harrisline>hl-rules:{0}:R:op4"]],
  [["k-harrisline:hl-rules:{0}:R:op9","k-hlfast:k-harrisline>hl-rules:{0}:R:op9"]],
  [["k-harrisline:hl-sevendown:{0}:R:op0","k-hlfast:k-harrisline>hl-sevendown:{0}:R:op0"]],
  [["k-harrisline:hl-sevendown:{0}:R:op1","k-hlfast:k-harrisline>hl-sevendown:{0}:R:op1"]],
  [["k-harrisline:hl-triplet:{0}:R:op1","k-hlfast:k-harrisline>hl-triplet:{0}:R:op1"]],
  [["k-harrisline:hl-triplet:{0}:R:op3","k-hlfast:k-harrisline>hl-triplet:{0}:R:op3"]],
  [["k-impro:im-drone:{0}:RL:op0","k-impro:im-drone2:{0}:RL:op0","k-impro:im-drone-dor:{0}:RL:op0"]],
  [["k-impro:im-p1r1:{0}:RL:sw:op0","k-impro:im-p2r2:{0}:RL:sw:op0","k-impro:im-p2r1:{0}:RL:sw:op0"]],
  [["k-impro:im-p1r1:{0}:RL:sw:op1","k-impro:im-p2r2:{0}:RL:sw:op1","k-impro:im-p2r1:{0}:RL:sw:op1"]],
  [["k-montuno:mt-ant:{0}:RL:m:op3","k-montuno:mt-band:{0}:RL:m:op3"]],
  [["k-montuno:mt-ant:{0}:RL:op15","k-montuno:mt-band:{0}:RL:op15"]],
  [["k-montuno:mt-ant:{0}:RL:op2","k-montuno:mt-band:{0}:RL:op2"]],
  [["k-montuno:mt-hands:{0}:RL:m:op13","k-montuno:mb-fast:{0}:RL:m:op13"]],
  [["k-montuno:mt-hands:{0}:RL:op2","k-montuno:mb-fast:{0}:RL:op2"]],
  [["k-sharm:bw-walk:{0}:R:op10","k-sharm:sf-borrow:{10}:R:op0"]],
  [["k-sharm:bw-walk:{0}:R:op20","k-sharm:sf-borrow:{11}:R:op1"]],
  [["scales:scale:{0}:L:blues:o2","jazz:scale:{0}:L:blues"]],
  [["scales:scale:{0}:L:dorian:o2","jazz:jscale:{0}:L:op0"]],
  [["scales:scale:{0}:R:blues","jazz:scale:{0}:R:blues"]],
  [["scales:scale:{0}:R:o1","k-switch:sw-degree:{0}:R"]],
  [["scales:scale:{0}:R:pentatonic","jazz:scale:{0}:R:pentatonic"]],
  [["scales:scale:{0}:RL:blues:o2","jazz:scale:{0}:RL:blues"]],
  [["scales:scale:{0}:RL:dorian:o2","jazz:jscale:{0}:RL:op0"]],
  [["scales:scale:{0}:RL:o1","k-switch:sw-degree:{0}:RL"]],
  // </generated>
];

let INDEX: Map<string, readonly string[]> | null = null;
const fill = (tpl: string, k: number): string => tpl.replace(/\{(\d+)\}/, (_, n: string) => String((k + Number(n)) % 12));
function index(): Map<string, readonly string[]> {
  if (INDEX) return INDEX;
  const m = new Map<string, string[]>();
  for (const [tpls, keys] of PASS_TWINS) {
    const ks = keys ? [...keys].map((c) => parseInt(c, 16)) : Array.from({ length: 12 }, (_, i) => i);
    for (const k of ks) {
      const ids = tpls.map((t) => fill(t, k));
      for (const id of ids) {
        const cur = m.get(id) ?? [];
        for (const o of ids) if (o !== id && !cur.includes(o)) cur.push(o);
        m.set(id, cur);
      }
    }
  }
  INDEX = m;
  return m;
}

const NONE: readonly string[] = [];
/** The other item ids that are the same material as `id`, under one comfort record and with the same marks (none for most). */
export const passTwins = (id: string): readonly string[] => index().get(id) ?? NONE;

/** The twins' states present in `items` (never the item's own). */
export function twinStates(items: Record<string, ItemState | undefined>, id: string): ItemState[] {
  const out: ItemState[] = [];
  for (const t of passTwins(id)) {
    const s = items[t];
    if (s) out.push(s);
  }
  return out;
}

const byAt = <T extends { at: string }>(a: T, b: T): number => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
const earliest = (xs: (string | undefined)[]): string | undefined => xs.filter((x): x is string => !!x).sort()[0];
const logOf = (s: ItemState): NonNullable<ItemState['passLog']> => s.passLog ?? (s.history ?? []).filter((h) => !h.kind).map((h) => ({ at: h.at, bpm: h.bpm }));

/**
 * One state holding the evidence of `own` and its twins (read only: never stored). Logs are concatenated in time order;
 * the rule dates are the earliest any twin has (the strictest rule over the pooled entries); the identity fields stay the
 * item's own (`id`, and its key from the id when it has no state of its own).
 */
export function pooledState(own: ItemState | undefined, twins: readonly ItemState[], id = own?.itemId): ItemState | undefined {
  const all = [...(own ? [own] : []), ...twins];
  if (!all.length) return undefined;
  if (all.length === 1 && own) return own;
  const base = own ?? { ...twins[0], itemId: id ?? twins[0].itemId, key: id ? Number(id.split(':')[2]) || 0 : twins[0].key };
  const cat = <K extends 'cold' | 'checks' | 'takeLog'>(k: K): ItemState[K] => {
    const xs = all.flatMap((s) => (s[k] ?? []) as { at: string }[]);
    return (xs.length ? xs.sort(byAt) : undefined) as ItemState[K];
  };
  return {
    ...base,
    takes: all.reduce((a, s) => a + (s.takes || 0), 0),
    cleanBpm: Math.max(...all.map((s) => s.cleanBpm || 0)),
    passLog: all.flatMap(logOf).sort(byAt),
    cold: cat('cold'),
    checks: cat('checks'),
    takeLog: cat('takeLog'),
    coldSince: earliest(all.map((s) => s.coldSince)),
    measSince: earliest(all.map((s) => s.measSince)),
    endFrom: earliest(all.map((s) => s.endFrom)),
    firstTargetAt: earliest(all.map((s) => s.firstTargetAt)),
    firstTargetDay: earliest(all.map((s) => s.firstTargetDay)),
    retainFrom: earliest(all.map((s) => s.retainFrom)),
    closedAt: earliest(all.map((s) => s.closedAt)),
  };
}

export type PassOut = ReturnType<typeof itemPass>;
/**
 * The pass of item `id` read with its twins (Q12): its own, a twin's own, or the pooled evidence. `takes` / `days` stay
 * the item's own; `by` is the path that passed (the twin's or the pool's when only they did). The rule is itemPass's.
 */
export function itemPassIn(items: Record<string, ItemState | undefined>, id: string, startBpm: number, targetBpm: number, rules?: PassRules): PassOut {
  return passWith(items, id, items[id], startBpm, targetBpm, rules);
}
/** itemPassIn with the item's own state given (`st` in place of `items[id]`; the twins still read from `items`). */
function passWith(items: Record<string, ItemState | undefined>, id: string, st: ItemState | undefined, startBpm: number, targetBpm: number, rules?: PassRules): PassOut {
  const own = itemPass(st, startBpm, targetBpm, rules);
  if (own.target) return own;
  const twins = twinStates(items, id);
  if (!twins.length) return own;
  // (the twins' reads, memoised per state set: item states are replaced on a take, never edited — plan.ts passableOf)
  const memoKey = `${id}|${startBpm}|${targetBpm}|${rules ? JSON.stringify(rules) : ''}`;
  const memo = MEMO.get(twins[0]);
  const hit = memo?.get(memoKey);
  if (hit && hit.st === st && hit.twins.length === twins.length && hit.twins.every((t, i) => t === twins[i])) return hit.out;
  const out = unionPass(st, own, twins, id, startBpm, targetBpm, rules);
  (memo ?? MEMO.set(twins[0], new Map()).get(twins[0])!).set(memoKey, { st, twins, out });
  return out;
}
const MEMO = new WeakMap<ItemState, Map<string, { st: ItemState | undefined; twins: ItemState[]; out: PassOut }>>();

function unionPass(st: ItemState | undefined, own: PassOut, twins: ItemState[], id: string, startBpm: number, targetBpm: number, rules?: PassRules): PassOut {
  let start = own.start;
  for (const t of twins) {
    const p = itemPass(t, startBpm, targetBpm, rules);
    if (p.target) return { ...own, start: true, target: true, ...(p.by ? { by: p.by } : {}) };
    start ||= p.start;
  }
  const pool = itemPass(pooledState(st, twins, id), startBpm, targetBpm, rules);
  if (pool.target) return { ...own, start: true, target: true, ...(pool.by ? { by: pool.by as PassBy } : {}) };
  return { ...own, start };
}

/** itemPass for a state the caller already holds (its id read from it): the union when `items` holds twins. The state
 *  stands in for `items[st.itemId]` without copying the map (perf: the area rows call it per item, a copy per call was
 *  quadratic in the items). */
export const statePassIn = (items: Record<string, ItemState | undefined>, st: ItemState | undefined, startBpm: number, targetBpm: number): PassOut =>
  st ? passWith(items, st.itemId, st, startBpm, targetBpm) : itemPass(undefined, startBpm, targetBpm);

/**
 * itemStatus with the union (drills/itemStatus.ts): 'closed' when the item or its twins passed (Q12); else the item's own
 * status — a twin played only gives 'learning' to an item never played itself (its tempo memory is the shared one, P7).
 */
export function itemStatusIn(items: Record<string, ItemState | undefined>, id: string, startBpm: number, targetBpm: number): ItemStatus {
  const own = itemStatus(items[id], startBpm, targetBpm);
  if (own === 'closed' || !passTwins(id).length) return own;
  if (itemPassIn(items, id, startBpm, targetBpm).target) return 'closed';
  return own;
}

/**
 * The twins of played items that have no state of their own, as read-only pooled states (their id, family and key; the
 * twins' evidence): readers that walk the items map (the area ranks, progressView) see the identical item as played and,
 * by itemPassIn, passed. Never stored.
 */
export function absentTwinStates(items: Record<string, ItemState | undefined>): ItemState[] {
  const out = new Map<string, ItemState>();
  for (const [id, st] of Object.entries(items)) {
    if (!st || !st.takes) continue;
    for (const t of passTwins(id)) {
      if (items[t] || out.has(t)) continue;
      const p = pooledState(undefined, twinStates(items, t), t);
      if (p) out.set(t, { ...p, family: t.split(':')[0] as ItemState['family'] });
    }
  }
  return [...out.values()];
}
