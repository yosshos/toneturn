// SPEC-PRACTICE-LOOP P7 (§5.4): identical material shares one tempo memory in every module. A drill kind's comfort record
// (drills/stages.ts comfortKey: family, kind, hands, 16ths, option) is its tempo memory — the start tempo, the reached
// tempo, the climb cap and the challenge ceiling, across keys. When every item of a kind is, note for note, an item of
// another kind on the same instrument (practice/material.ts matKey: absolute pitch, onsets, written lengths, hands), the
// kind reads and writes the other's record: the same lick in Licks and in a key session, the same voicing in a cadence
// library and in a chart drill, a guitar line on its own fast track. Related material (another key, hand, octave or
// string set) is not here: it keeps its prior carry only (memory all-12-keys). Pass records are never merged in storage;
// a pass is read with the identical items' (Q12, practice/passUnion.ts, the union at read time). The item id stays the
// storage key; only the comfort record and the challenge's across-module gap read the material identity (matItemId).
//
// COMFORT_ALIAS is generated from every drill of every family (tests/materialAlias.test.ts; GEN_MAT_ALIAS=1 rewrites the
// block) — building it takes about a minute, so the app never computes it at run time. Pure.

/** Families and kinds whose comfort record is per option (their options are different material). */
export const OPTION_COMFORT_FAMILIES: ReadonlySet<string> = new Set(['k-switch', 'g-switch', 'b-switch', 'k-changes', 'g-changes', 'b-changes']);
export const OPTION_COMFORT_KINDS: ReadonlySet<string> = new Set(['h16-chains', 'h24-m6chain']);
export const optionComfort = (family: string, kind: string): boolean => OPTION_COMFORT_FAMILIES.has(family) || OPTION_COMFORT_KINDS.has(kind);

/** A kind's own comfort key → the comfort key of the identical kind it shares a record with (the first in curriculum order). */
export const COMFORT_ALIAS: Readonly<Record<string, string>> = {
  // <generated>
  "b-ghost:ghost-dyn:R:pb4": "b-ghost:ghost16:R:pb4",
  "b-hlfast:b-harrisline>hl-chrom:R": "b-harrisline:hl-chrom:R",
  "b-hlfast:b-harrisline>hl-outline:R": "b-harrisline:hl-outline:R",
  "b-hlfast:b-harrisline>hl-sevendown:R": "b-harrisline:hl-sevendown:R",
  "b-nola:bn-band:R": "b-nola:bn-two:R",
  "b-poly:riff78:R": "b-odd:seven:R",
  "b-read:nashville:R": "b-read:chartroots:R",
  "b-slap:double:R:pb4": "b-pick:alt16:R:pb4",
  "b-slap:octpop:R": "b-fret:oct10:R",
  "b-soul:bs-band:R": "b-soul:bs-boogie:R",
  "b-soul:bs-band:R:pb4": "b-soul:bs-funk:R:pb4",
  "b-up-read:keysig:R": "b-read:keysig:R",
  "b-up-read:melody:R": "b-read:melody:R",
  "b-up-read:pos:R": "b-read:pos:R",
  "b-up-read:tenor:R": "b-read:pos:R",
  "b-up-walk:arpwalk:R": "b-walk:arpwalk:R",
  "b-up-walk:chrom:R": "b-walk:chrom:R",
  "b-up-walk:free:R": "b-walk:free:R",
  "b-up-walk:r5walk:R": "b-walk:r5walk:R",
  "b-up-walk:two-feel:R": "b-walk:two-feel:R",
  "b-up-walk:up-fast:R": "b-swing:uptempo:R",
  "b-up-walk:up-std:R": "b-walk:standard:R",
  "b-walk:lowb:R": "b-walk:chrom:R",
  "control:art-group:RL": "scales:scale:RL",
  "control:balance-shape:RL": "scales:scale:RL",
  "control:balance:RL": "scales:scale:RL",
  "control:five:RL": "fingers:five:RL",
  "control:scale:L": "scales:scale:L",
  "control:scale:RL:pb4": "scales:scale:RL:pb4",
  "g-brazil:gs-band:R": "g-brazil:gs-ant:R",
  "g-cadlib:cad~half-dim-to-major~shell:R": "g-cadlib:cad~ii-v-i~shell:R",
  "g-cadlib:cad~lady-bird~drop2:R": "g-keys:km-turn:R",
  "g-cadlib:cad~sus-9~shell:R": "g-cadlib:cad~sus~shell:R",
  "g-cadlib:cad~tritone-turnaround~drop2:R": "g-keys:km-turn:R",
  "g-cadlib:cad~vi7-turnaround~drop2:R": "g-keys:km-turn:R",
  "g-fusion:g-prog>fusion:R": "g-prog:fusion:R",
  "g-hlfast:g-harrisline>hl-3b9:R": "g-harrisline:hl-3b9:R",
  "g-hlfast:g-harrisline>hl-chrom:R": "g-harrisline:hl-chrom:R",
  "g-hlfast:g-harrisline>hl-outline:R": "g-harrisline:hl-outline:R",
  "g-hlfast:g-harrisline>hl-rules:R": "g-harrisline:hl-rules:R",
  "g-hlfast:g-harrisline>hl-sevendown:R": "g-harrisline:hl-sevendown:R",
  "g-hlfast:g-harrisline>hl-triplet:R": "g-harrisline:hl-triplet:R",
  "g-meter:modulate:R": "g-prog:modulate:R",
  "g-meter:odd-riff:R": "g-prog:odd-riff:R",
  "g-meter:poly:R": "g-prog:poly:R",
  "g-rhythm:rock8:R": "g-chords:power:R",
  "g-solojazz:g-jazz>solo-texture:R": "g-jazz:solo-texture:R",
  "g-speed:g-legato>tap:R": "g-legato:tap:R",
  "g-speed:g-picking>skip:R": "g-picking:skip:R",
  "g-speed:g-picking>sweep3:R": "g-picking:sweep3:R",
  "g-speed:g-picking>sweep5:R": "g-picking:sweep5:R",
  "g-speed:g-picking>tremolo:R": "g-picking:tremolo:R",
  "jazz:jscale:L": "scales:scale:L",
  "jazz:jscale:RL": "scales:scale:RL",
  "jazz:scale:L": "scales:scale:L",
  "jazz:scale:R": "scales:scale:R",
  "jazz:scale:RL": "scales:scale:RL",
  "k-brazil:sb-band:RL": "k-brazil:sb-ant:RL",
  "k-gospel:gs-band:RL": "k-gospel:gs-68:RL",
  "k-hlfast:k-harrisline>hl-3b9:R": "k-harrisline:hl-3b9:R",
  "k-hlfast:k-harrisline>hl-chrom:R": "k-harrisline:hl-chrom:R",
  "k-hlfast:k-harrisline>hl-outline:R": "k-harrisline:hl-outline:R",
  "k-hlfast:k-harrisline>hl-rules:R": "k-harrisline:hl-rules:R",
  "k-hlfast:k-harrisline>hl-sevendown:R": "k-harrisline:hl-sevendown:R",
  "k-hlfast:k-harrisline>hl-triplet:R": "k-harrisline:hl-triplet:R",
  "k-impro:im-drone-dor:RL": "k-impro:im-drone:RL",
  "k-impro:im-drone2:RL": "k-impro:im-drone:RL",
  "k-impro:im-p2r1:RL": "k-impro:im-p1r1:RL",
  "k-impro:im-p2r2:RL": "k-impro:im-p1r1:RL",
  "k-keyx:kx-stride:L": "accomp:stride:L",
  "k-keyx:kx-waltz:L": "advanced:leaps:L",
  "k-montuno:mb-fast:RL": "k-montuno:mt-hands:RL",
  "k-montuno:mt-band:RL": "k-montuno:mt-ant:RL",
  "k-nola:boogie:L": "accomp:boogie:L",
  "k-sharm:locked:RL": "jazz:locked:RL",
  "k-sharm:sf-borrow:R": "k-sharm:bw-walk:R",
  "k-switch:sw-degree:R:op0": "scales:scale:R",
  "k-switch:sw-degree:RL:op0": "scales:scale:RL",
  "k-tex:tx-shared:RL": "k-harm:hm-shared:RL",
  // </generated>
};
const TARGETS: ReadonlySet<string> = new Set(Object.values(COMFORT_ALIAS));

/** The comfort record a kind's own key reads and writes. */
export const aliasComfort = (raw: string): string => COMFORT_ALIAS[raw] ?? raw;

/** A drill item id's own comfort key (itemIdOf: family, kind, key, hands, …, `pb<n>`, …, `op<n>`). */
export function rawComfortOfId(id: string): string {
  const p = id.split(':');
  const op = optionComfort(p[0], p[1]) ? `:op${/:op(\d+)(:|$)/.exec(id)?.[1] ?? 0}` : '';
  const rung = /:r([123])(o\d+)?(:|$)/.exec(id)?.[1]; // an RH rung keeps its own record (LH-FOUNDATIONS v0.2)
  return `${p[0]}:${p[1]}:${p[3]}${/:pb4(:|$)/.test(id) ? ':pb4' : ''}${op}${rung ? `:r${rung}` : ''}`;
}

/**
 * The material identity of an item id (the challenge's across-module gap, §3.6.2): an item of a kind that shares its
 * record reads as `mat:<record>:<key>`, so the identical items of two kinds in one key are one material; any other id
 * (an unshared kind, a piece's matKey, a custom id) is its own identity.
 */
export function matItemId(id: string): string {
  if (!id.includes(':')) return id;
  const raw = rawComfortOfId(id);
  const c = COMFORT_ALIAS[raw] ?? (TARGETS.has(raw) ? raw : null);
  return c ? `mat:${c}:${id.split(':')[2]}` : id;
}
