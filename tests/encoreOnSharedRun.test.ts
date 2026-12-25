// Owner 2026-12-20 (licks fold, round 2): Encore's phrase runs are Drills runs — the shared drill take, the one session frame
// and the one tempo engine. Encore keeps its tile, the capture and the phrase's pages; it has no run screen of its own. The
// phrase's own booking (XP with its cap, rank, review, "yours") rides on the same take through phraseTake.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { phraseKeyDrill, phraseRun, vocabDrill } from '../src/engine/drills/lickRungs';
import { itemTargetBpm } from '../src/engine/drills/plan';
import { finalHand, keyOrder, keyStartBpm, phraseDrill, phraseItemId, planOf } from '../src/engine/encore/phrase';
import { BEBOP } from './encoreFixtures';
import { newItem } from '../src/engine/drills/ladder';
import type { ItemState } from '../src/engine/drills/types';

const SRC = join(__dirname, '..', 'src');
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.(ts|tsx)$/.test(f) ? [join(d, f)] : []));
const ALL = files(SRC).map((f) => ({ rel: relative(SRC, f).replace(/\\/g, '/'), text: readFileSync(f, 'utf8') }));
const src = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

describe('no second phrase runner', () => {
  it('EncoreRun is gone and nothing imports it; Encore.tsx holds no take, ladder or debrief of its own', () => {
    expect(existsSync(join(SRC, 'ui', 'encore', 'EncoreRun.tsx'))).toBe(false);
    expect(ALL.filter((f) => /EncoreRun\b/.test(f.text)).map((f) => f.rel)).toEqual([]);
    const e = src('ui/encore/Encore.tsx');
    expect(e).not.toMatch(/<DrillTake\b|<RubatoTake\b|applyDrillTake\(|applyListTake\(|<ListDebrief\b|<TakeReview\b|EncoreTakeFn/);
  });
  it('the list engine (applyListTake, listOpen, ownListTake, listChalStart, ListDebrief, listCells, OwnTempo heldBy, the ladder\'s raiseAfter) is gone: licks and Encore take through the Drills run', () => {
    expect(existsSync(join(SRC, 'ui', 'session', 'ListDebrief.tsx'))).toBe(false);
    const names = /\b(applyListTake|listOpen|ownListTake|listChalStart|ListChal|ListOpen|ListDebrief|listCells|LIST_RAISE_AFTER|raiseAfter)\b/;
    expect(ALL.filter((f) => names.test(f.text)).map((f) => f.rel)).toEqual([]);
    // (its own tempo's lock; practice/planStep.ts has an unrelated function of that name: what a step leaves out of the plan)
    expect(src('ui/OwnTempo.tsx')).not.toMatch(/\bheldBy\b/);
  });
  it('the old run address hands over to the shared run; the app opens Drills on the phrase', () => {
    expect(src('ui/encore/Encore.tsx')).toMatch(/<RunBridge\b[\s\S]{0,200}p\.onRun\(\{ lick: l\.id/);
    expect(src('ui/App.tsx')).toMatch(/onRun=\{\(r\) => openVocab\(\{ run: r \}\)\}/);
    const d = src('ui/Drills.tsx');
    expect(d).toMatch(/openVocab\?\.run\s*\?\s*\(phraseRunView\(openVocab\.run\)/);
    expect(d).toMatch(/phraseTake\(\{ l, key: Number\(st\.itemId\.split/);
  });
});

describe('the phrase as a shared run', () => {
  const l = BEBOP();
  const hand = finalHand(l);
  const items: Record<string, ItemState> = {};
  it('each key is the phrase drill of its key: the same item id (progress kept), the plan\'s goal as target, the key\'s start tempo', () => {
    const order = keyOrder(l, planOf(l), 'piano');
    for (const k of order.slice(0, 4)) {
      const d = phraseKeyDrill(l, k, hand, 'piano', items);
      expect(d.itemId).toBe(phraseItemId(l, 'piano', k, hand));
      expect(d.itemId).toBe(phraseDrill(l, k, hand, { inst: 'piano' }).itemId);
      expect(d.startBpm).toBe(keyStartBpm(l, items, k, 'piano', hand));
      expect(itemTargetBpm(d)).toBeGreaterThanOrEqual(planOf(l).goalBpm);
    }
  });
  it('the run starts at the asked key, then the plan\'s order; a passed key is left out', () => {
    const order = keyOrder(l, planOf(l), 'piano');
    const all = phraseRun(l, items, 'piano', hand, order[2]);
    expect(all.map((d) => d.spec.key)).toEqual([...order.slice(2), ...order.slice(0, 2)]);
    const passed: Record<string, ItemState> = {};
    const p = planOf(l);
    const d1 = phraseDrill(l, order[1], hand);
    passed[d1.itemId] = { ...newItem(d1), takes: 5, cleanBpm: p.goalBpm, goalBpm: p.goalBpm, passLog: [1, 2, 3].map((i) => ({ at: `2026-12-1${i}T10:00:00Z`, bpm: p.goalBpm })) } as ItemState;
    const rest = phraseRun(l, passed, 'piano', hand, order[0]).map((d) => d.spec.key);
    expect(rest).not.toContain(order[1]);
    expect(rest[0]).toBe(order[0]);
  });
  it('a sung phrase carries its own pass band; the Vocabulary run of a phrase lick is the same drill family', () => {
    const v = phraseKeyDrill(l, 0, 'R', 'voice', items);
    expect(v.sungTolCents).toBeGreaterThan(40);
    expect(vocabDrill(l, 0, 'piano').itemId).toBe(phraseItemId(l, 'piano', 0, 'R'));
  });
});
