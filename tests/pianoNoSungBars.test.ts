// Owner 2026-12-05 (A♭ key session, MIDI): "a blue bar appears after every note". It was the keyboard strip under the score
// (FingerKeys, Settings → show fingering): the NEXT key is tinted with its finger, and the tint moves on as each note's
// beat passes — drawn with a 5 px bar along the key's bottom edge that read as a held-note bar. A piano feature, not the
// voice course's: the bar is gone (a soft tint only), and no sung / held-duration lane may reach a piano take.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';

const src = (p: string) => readFileSync(p, 'utf8');

describe('piano takes draw no sung or held-note bars', () => {
  it('the drill take screens use none of the voice course lanes (sung line, window bars, pulse lanes, sustain bars)', () => {
    for (const f of ['src/ui/Drills.tsx', 'src/ui/DrillTake.tsx', 'src/ui/OwnFingering.tsx', 'src/ui/HearDrill.tsx', 'src/ui/PocketMeter.tsx']) {
      const s = src(f);
      expect(s, f).not.toMatch(/from '\.\/(SungStaff|SingLane|VoiceTimed|Vocal|PulseNotes)'/);
      expect(s, f).not.toMatch(/<(SungStaff|SingLane|PulseNotes|SungLayer|SungHits)\b/);
      expect(s, f).not.toMatch(/sustain-bars|score-sung/);
    }
  });
  it('the sung overlay on a score is drawn only when a sung piece asks for it', () => {
    const s = src('src/ui/ScoreView.tsx');
    expect(s).toMatch(/\{geo && sung && <SungLayer/);
    expect(src('src/ui/DrillTake.tsx')).not.toMatch(/<ScoreView[^>]*\bsung=/);
  });
  // SPEC-PRESENTATION-MODES Q8 (owner 2026-12-18): the strip under the staff became the keyboard diagram; its marks are dots
  // on the keys (play now, next, keep, sounding), never a bar along a key's edge
  it('the keyboard diagram marks keys with dots, never a bar along the key', () => {
    const css = src('src/keysdiagram.css');
    const rules = [...css.matchAll(/\.kd-dot(?:\.(?:next|keep|sound|rh|wrong))*\s*\{([^}]*)\}/g)];
    expect(rules.length).toBeGreaterThan(4);
    for (const r of rules) expect(r[1]).not.toMatch(/border-bottom|inset:/);
    expect(src('src/studio-rest.css')).not.toMatch(/finger-keys/);
  });
});
