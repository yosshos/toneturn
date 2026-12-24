// SPEC-CHART-PLAYER T4b: the improvisation tiers stay frozen. applyVariant(spans, tierDevices(t), 'T'+t, …) gives
// exactly what rotation.ts insertSubs(spans, t, …) gave before the ladder existed, on every stage form (every stage ×
// key × mode × salt), every standard, improvisation level and template in 12 keys, t = 0…5. The reference is a digest
// fixture written from insertSubs before the wrap (tests/fixtures/insertSubsDigest.json); it stays after the shim is
// deleted. Written again 2026-12-24 for the functions alone (a V triad is a V, a vi triad a vi: tests/keyScales.test.ts): every
// substitution, its chord and its place were compared with the old fixture's spans and are the same.
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { CHART_TEMPLATES, IMPROV_LEVELS, parseChart, transposeChart } from '../src/engine/charts';
import { harmonyOf, type HarmonySpan } from '../src/engine/rotation';
import { keyOfChart } from '../src/engine/rotationSheet';
import { spansOfChart } from '../src/engine/ruleCards';
import { STANDARDS, chartText } from '../src/engine/standardsLib';
import { STAGES } from '../src/engine/improv/stageLadder';
import { stageForm } from '../src/engine/improv/stageGen';
import { applyVariant, tierDevices, type VariantDensity } from '../src/engine/harmony/variant';

const FIX = 'tests/fixtures/insertSubsDigest.json';
const run = (h: HarmonySpan[], t: number, tonic: number, meter: number) => applyVariant(h, tierDevices(t), `T${t}` as VariantDensity, tonic, meter);

/** FNV-1a of the output spans (what a take plays and grades: times, chords, functions, the sub and its spelling). */
function digest(h: HarmonySpan[]): string {
  const s = JSON.stringify(h.map((x) => [x.at, x.beats, x.root, x.iv, x.q, x.fn, x.key?.tonic, x.key?.minor, x.sub ? [x.sub.root, x.sub.iv, x.sub.label.en, x.sub.spell] : 0]));
  let v = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) v = Math.imul(v ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return v.toString(36);
}

function cases(): [string, HarmonySpan[], number, number][] {
  const out: [string, HarmonySpan[], number, number][] = [];
  const texts: [string, string, number][] = [
    ...STANDARDS.map((s) => [`std:${s.id}`, chartText(s), s.meter] as [string, string, number]),
    ...IMPROV_LEVELS.map((l) => [`lv:${l.id}`, l.text, l.style === 'waltz' ? 3 : 4] as [string, string, number]),
    ...CHART_TEMPLATES.map((t) => [`tpl:${t.id}`, t.text, t.style === 'waltz' ? 3 : 4] as [string, string, number]),
  ];
  for (const [id, text, meter] of texts)
    for (let k = 0; k < 12; k++) {
      const p = parseChart(transposeChart(text, k), meter);
      if (!p.chords.length) continue;
      const tonic = keyOfChart(p).tonic;
      out.push([`${id}@${k}`, harmonyOf(spansOfChart(p, meter, p.bars), tonic, meter), tonic, meter]);
    }
  STAGES.forEach((st, i) => {
    for (const minor of st.mode === 'either' ? [false, true] : [st.mode === 'minor'])
      for (let key = 0; key < 12; key += 5)
        for (const salt of [undefined, 'a', 'b']) {
          const f = stageForm(st, key, minor, salt);
          out.push([`stage:${i}:${minor ? 'm' : 'M'}@${key}:${salt ?? ''}`, harmonyOf(f.spans, key, f.meter), key, f.meter]);
        }
  });
  return out;
}

describe('the frozen improvisation tiers (T4b)', () => {
  it('applyVariant with a tier’s device set reproduces insertSubs on every form, t = 0…5', () => {
    const all = cases();
    if (process.env.WRITE_SUBS_FIXTURE || !existsSync(FIX)) {
      const fx: Record<string, string> = {};
      for (const [id, h, tonic, meter] of all) for (let t = 0; t <= 5; t++) fx[`${id}|T${t}`] = digest(run(h, t, tonic, meter));
      writeFileSync(FIX, JSON.stringify(fx, null, 0));
    }
    const fx = JSON.parse(readFileSync(FIX, 'utf8')) as Record<string, string>;
    let n = 0;
    let subbed = 0;
    for (const [id, h, tonic, meter] of all)
      for (let t = 0; t <= 5; t++) {
        const out = run(h, t, tonic, meter);
        expect(digest(out), `${id} T${t}`).toBe(fx[`${id}|T${t}`]);
        if (out.some((x) => x.sub)) subbed++;
        n++;
      }
    expect(n).toBeGreaterThan(3000);
    expect(subbed).toBeGreaterThan(500);
  });
});
