// The classical harmony gaps (owner 2026-12-19, docs/AUDIT-TRACK-SUBAREAS-2026-12-19.md): Building chords Levels 6-8 and
// Connecting chords Level 8 for the classical track. Every new cadence kind is a four-part texture (the bass and the right
// hand's three voices) that must hold the standard voice-leading rules in all 12 keys and every top position: no parallel
// 5ths or octaves, no doubled leading tone (the key's or the chord's own), tendency tones resolved by step (leading tone up,
// chordal 7th down), no leap larger than a 4th in an upper voice, every chord tone sounded.
import { describe, expect, it } from 'vitest';
import { CAD_TENDENCY, cadenceVoices } from '../src/engine/drills/generate';
import { parallelsBetween } from '../src/engine/voicing/build';
import { families } from '../src/engine/drills/plan';
import { STEP_SUB } from '../src/engine/subAreas';
import { stepInTracks } from '../src/engine/tracks';
import { contentTier } from '../src/engine/contentTier';

const mod = (n: number) => ((n % 12) + 12) % 12;
/** The top position each level starts from (generate.ts: the spec option); the common-tone 7th starts with the 5th on top, so its upper voices fall and rise to G in different registers. */
const POS: Record<string, number> = { 'cadence-ct7': 2 };
const MINOR_KINDS = new Set(['cadence-vii7', 'cadence-v7v', 'cadence-vii7v', 'cadence-chorale', 'cadence-it6', 'cadence-fr6', 'cadence-modd']);

describe('the classical harmony kinds hold four-part voice leading in every key and the top position its level starts from', () => {
  for (const kind of CAD_TENDENCY)
    for (const minor of MINOR_KINDS.has(kind) ? [false, true] : [false])
      it(`${kind}${minor ? ' (minor)' : ''}`, () => {
        const bad: string[] = [];
        for (let key = 0; key < 12; key++)
          for (const pos of [POS[kind] ?? 0]) {
            const { prog, bass, rh } = cadenceVoices(kind, minor, key, pos);
            const tag = `${kind} key ${key} pos ${pos}`;
            prog.forEach((c, i) => {
              const all = [bass[i], ...rh[i]];
              const pcs = new Set(all.map(mod));
              for (const p of c.rh) if (!pcs.has(mod(p + key))) bad.push(`${tag} chord ${i}: missing ${p}`);
              if (!pcs.has(mod(c.bass + key))) bad.push(`${tag} chord ${i}: bass off the chord`);
              if (mod(bass[i]) !== mod(c.bass + key)) bad.push(`${tag} chord ${i}: bass pitch class`);
              for (const lt of [11, c.lt ?? 11]) if (all.filter((p) => mod(p) === mod(key + lt)).length > 1) bad.push(`${tag} chord ${i}: leading tone doubled`);
              if (i === 0) return;
              if (parallelsBetween([bass[i - 1], ...rh[i - 1]], [bass[i], ...rh[i]])) bad.push(`${tag} ${i - 1}->${i}: parallel 5ths/8ves`);
              rh[i].forEach((p, k) => {
                if (Math.abs(p - rh[i - 1][k]) >= 6) bad.push(`${tag} ${i - 1}->${i}: voice ${k} leaps ${p - rh[i - 1][k]}`);
              });
              for (const [from, to] of prog[i - 1].res ?? [])
                rh[i - 1].forEach((p, k) => {
                  if (mod(p - key) !== from) return;
                  const q = rh[i][k];
                  if (mod(q - key) !== to || Math.abs(q - p) > 2) bad.push(`${tag} ${i - 1}->${i}: ${from} does not go to ${to}`);
                });
            });
          }
        expect(bad).toEqual([]);
      });
});

describe('the classical track fills its gaps in Harmony', () => {
  const cell = (sub: string, level: number) =>
    families('piano').flatMap((f) => f.levels).filter((l) => STEP_SUB[l.id] === sub && contentTier(l.id) === level && stepInTracks(l.id, ['classical']));
  it.each([['build', 6], ['build', 7], ['build', 8], ['connect', 8]] as const)('%s level %i has at least 3 classical steps', (sub, level) => {
    expect(cell(sub, level).length).toBeGreaterThanOrEqual(3);
  });
});
