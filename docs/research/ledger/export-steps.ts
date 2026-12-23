// READ-ONLY export of every piano step from the app's own generator (no copy of any rule): level, keys, tempos, speed in notes a
// second, hands, range, rhythm values, left-hand part, per item. Used to compare the ledger's `built` lines with the code by data.
// Run (Node 24): node --experimental-transform-types --import <resolve-hook.mjs> docs/research/ledger/export-steps.ts <out.json>
// (the hook resolves extensionless imports: .ts and /index.ts). Writes nothing in the repo.
import { writeFileSync } from 'node:fs';
import { contentTierOf } from '../../../src/engine/contentTier';
import { families, itemTargetBpm, levelDrills, levelKeys, specDrills } from '../../../src/engine/drills/plan';
import { levelTempoOf } from '../../../src/engine/drills/levelTempo';
import { npsOf, notesPerBeat } from '../../../src/engine/drills/analyze';
import { requiredKeys, stepInfo } from '../../../src/engine/practice/keyState';
import { keySet } from '../../../src/engine/practice/keySets';
import { STEP_SUB, SUB_AREAS } from '../../../src/engine/subAreas';
import { itemInTrack } from '../../../src/engine/tracks';

const ORDER = 'fifths-up' as const;
const r2 = (x: number) => Math.round(x * 100) / 100;
const out: unknown[] = [];
for (const fam of families('piano')) {
  for (const lv of fam.levels) {
    const row: Record<string, unknown> = { id: lv.id, family: fam.id, level: lv.level, title: lv.title.en, style: lv.style ?? null, nps: lv.nps ?? null, tempoFixed: lv.tempo ?? null };
    try {
      const ct = contentTierOf(lv.id);
      row.tier = ct?.tier ?? null;
      row.tierRange = ct?.range ?? null;
      row.tierSource = ct?.source ?? null;
      row.keys = levelKeys(lv, ORDER);
      row.nKeysSpecs = [levelKeys(lv, ORDER).length, lv.specs.length];
      row.levelTempo = levelTempoOf(lv) ?? null;
      row.nItems = levelDrills(lv, ORDER).length;
      row.need = Math.min(Math.ceil((row.nItems as number) / 2), 3);
      // the sub-area of the step, the keys the step itself offers, the keys its sub-area REQUIRES at the step's level, the tracks it counts in
      const si = stepInfo(lv.id);
      row.sub = STEP_SUB[lv.id] ?? null;
      row.stepKeys = si ? si.keys.length : null;
      row.forms = si?.forms ?? null;
      row.tracks = (['classical', 'jazz'] as const).filter((t) => itemInTrack(lv.id, t));
      if (si) {
        const t = si.tier;
        row.required = Object.fromEntries((['classical', 'jazz'] as const).map((tr) => [tr, requiredKeys(si.sub, t, tr).length]));
        row.keySet = { major: keySet(si.sub, t, 'major').length, minor: keySet(si.sub, t, 'minor').length };
      }
    } catch (e) {
      row.err = String(e).slice(0, 120);
    }
    row.specs = lv.specs.map((s, i) => {
      const o: Record<string, unknown> = { i, kind: s.kind, option: s.option ?? null, hands: s.hands, octaves: s.octaves ?? null, perBeat: s.perBeat ?? null, swing: !!s.swing, art: s.articulation ?? null, dyn: s.dynamics ?? null, variant: s.variant ?? null, scale: s.scale ?? null, minor: !!s.minor, specTempo: s.tempo ?? null, part: s.part ?? null, rung: s.rung ?? null };
      try {
        const d = specDrills(lv, i, ORDER)[0];
        if (!d) return o;
        const ns = d.notes;
        const by = (h: 'R' | 'L') => ns.filter((n) => n.hand === h);
        const rng = (a: typeof ns) => (a.length ? [Math.min(...a.map((n) => n.pitch)), Math.max(...a.map((n) => n.pitch))] : null);
        const durs = (a: typeof ns) => [...new Set(a.map((n) => r2(n.dur)))].sort((x, y) => x - y);
        const target = itemTargetBpm(d);
        o.itemId = d.itemId;
        o.title = d.title.en;
        o.startBpm = d.startBpm;
        o.targetBpm = target;
        o.npb = r2(notesPerBeat(d));
        o.npsStart = r2(npsOf(d, d.startBpm));
        o.npsTarget = r2(npsOf(d, target));
        o.beats = d.beats;
        o.meter = d.meter;
        o.bars = d.meter ? r2(d.beats / d.meter) : null;
        o.nNotes = ns.length;
        o.R = rng(by('R'));
        o.L = rng(by('L'));
        o.durR = durs(by('R'));
        o.durL = durs(by('L'));
        o.chordsL = new Set(by('L').filter((n) => n.chordId !== undefined).map((n) => n.chordId)).size;
        // how often the sound changes (all hands): the median gap between distinct onsets, in beats, and the changes a second at the target
        const on = [...new Set(ns.map((n) => r2(n.beat)))].sort((x, y) => x - y);
        const gaps = on.slice(1).map((b, k) => b - on[k]).sort((x, y) => x - y);
        const gap = gaps.length ? gaps[gaps.length >> 1] : 0;
        o.gap = r2(gap);
        o.changesPerSecTarget = gap > 0 ? r2(target / 60 / gap) : null;
        o.untimed = !!d.untimed;
        o.rubatoOnly = !!d.rubatoOnly;
        o.pedal = d.pedalMarks?.length ?? 0;
        o.chords = d.chart ?? null;
      } catch (e) {
        o.err = String(e).slice(0, 120);
      }
      return o;
    });
    out.push(row);
  }
}
writeFileSync(process.argv[2], JSON.stringify(out));
// the key table itself: for every sub-area and level, the keys of its key set (major / minor) and how many it requires in each track
const kt: Record<string, unknown> = {};
for (const sa of SUB_AREAS) for (let L = 0; L <= 8; L++) kt[`${sa.id}@${L}`] = { major: keySet(sa.id, L, 'major').length, minor: keySet(sa.id, L, 'minor').length, requiredClassical: requiredKeys(sa.id, L, 'classical').length, requiredJazz: requiredKeys(sa.id, L, 'jazz').length };
writeFileSync(process.argv[2].replace(/\.json$/, '-keys.json'), JSON.stringify(kt));
console.log('steps', out.length);
