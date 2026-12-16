import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { HEADS } from '../src/content/heads';
import { SHARED_0214 } from '../src/engine/drills/sharedFrozen';

// Item ids are the owner's live progress (project rule: never change level or item ids). Every shared-hands item that
// exists in release 0.214 (2bb258877) still resolves to the same head and phrase, in the same level, and still builds.
describe('the 0.214 shared-hands items are frozen', () => {
  const specs = catalog().flatMap((f) => f.levels.flatMap((l) => l.specs.filter((s) => s.kind === 'hm-shared' || s.kind === 'tx-shared').map((s) => ({ level: l.id, s }))));
  it('every 0.214 item is still offered, with the same head, phrase and option', () => {
    for (const f of SHARED_0214) {
      const hit = specs.find((x) => x.level === f.level && x.s.kind === f.kind && HEADS[Math.floor((x.s.option ?? 0) / 16)].id === f.head && (x.s.option ?? 0) % 16 === f.phrase);
      expect(hit, `${f.level} ${f.kind} ${f.head} phrase ${f.phrase}`).toBeTruthy();
      const d = generate({ ...hit!.s, key: 0, tempo: 60 });
      expect(d.itemId).toContain(`op${HEADS.findIndex((h) => h.id === f.head) * 16 + f.phrase}`);
    }
  });
  it('a head added after 0.214 is offered only in a window of three chord onsets or more', () => {
    const frozen = new Set(SHARED_0214.filter((x) => x.kind === 'hm-shared').map((x) => x.head));
    for (const { level, s } of specs.filter((x) => x.level === 'k-harm-8')) {
      if (frozen.has(HEADS[Math.floor((s.option ?? 0) / 16)].id)) continue;
      for (let key = 0; key < 12; key++) expect(new Set(generate({ ...s, key, tempo: 60 }).notes.map((n) => n.beat)).size, `${level} ${s.option} key ${key}`).toBeGreaterThanOrEqual(3);
    }
  });
});
