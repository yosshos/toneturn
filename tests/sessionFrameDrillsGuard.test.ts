// SPEC-SESSION-FRAME chunk 3 (no two layers): the drills key session and By topic open and close in the one session
// frame. The old entry (the coach intro, the key entry with its numbered plan) and the old end page (the coach end with
// the shared summary block, its XP and new-best lists) and their styles must not come back beside it.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const drills = readFileSync('src/ui/Drills.tsx', 'utf8');
const byKey = readFileSync('src/ui/ByKey.tsx', 'utf8');
const css = ['src/path.css', 'src/drills.css', 'src/studio-screens.css'].map((p) => readFileSync(p, 'utf8')).join('\n');

describe('drills ENTRY / EXIT: the session frame only', () => {
  it('the coach run renders the frame for both ends', () => {
    // the coach run's ENTRY and EXIT, and the list run's end (one frame, mode="exit"): three, never a second layer
    expect(drills.match(/<SessionFrame\b/g)?.length).toBe(3);
    expect(drills).toContain('mode="entry"');
    expect(drills).toContain('mode="exit"');
    expect(drills).toMatch(/drillFrame\(\{ module: cs\.ks \? 'key' : 'topic'/);
  });
  it('the old intro and end page are gone from the run (markup and components)', () => {
    expect(drills).not.toMatch(/className=\{?[`"']coach-intro/);
    expect(drills).not.toMatch(/coach-intro-more|bk-intro|coach-bests|className="coach-xp"/);
    expect(drills).not.toMatch(/className="drill-result v-clean coach-end"/);
    expect(drills).not.toMatch(/\bDrillSummaryBlock\b|\bKeyEntry\b|\bKeysForLevel\b/);
    expect(drills).not.toContain("he ? 'סוף הסשן' : 'Session done'");
    expect(drills).not.toContain("'Starting where you are'");
  });
  it('the numbered plan list lives in the frame\'s lead only (owner Q5 2026-12-14), never a second list in ByKey', () => {
    expect(byKey).not.toMatch(/export function (KeyEntry|KeyPlan)\b/);
    expect(byKey).not.toContain('bk-plan');
    expect(byKey).toContain('export function KeyEntryBlocks');
    expect(readFileSync('src/ui/session/Lead.tsx', 'utf8')).toContain('className="sf-steps"');
    expect(drills).toContain('keyPlanLead(');
    // the line is composed once, in the engine (keyPlanLead), not again in the screen
    expect(drills).not.toMatch(/then \$\{more === 1|ועוד \$\{more\} תרגילים/);
  });
  it('By key exit: the course bar and By area only behind Details (owner Q6), the round folded at both ends', () => {
    expect(drills).toContain("part={cs.ks ? 'line' : 'all'}");
    expect(drills).toMatch(/details=\{[\s\S]*?part="cards"/);
    expect(byKey.match(/<KeyRoundBlock [^>]*\bfold\b/g)?.length).toBe(2);
  });
  it('their styles are gone', () => {
    expect(css).not.toMatch(/\.coach-intro\b|\.bk-intro\b|\.bk-entry[\s,{]|\.bk-plan\b|\.coach-end \.coach-xp/);
  });
});
