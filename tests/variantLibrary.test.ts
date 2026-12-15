// SPEC-CHART-PLAYER T5: variant.ts calls reharm.ts as a library (SPEC-REHARM v2 owns the device chord math): it defines
// no device builder that reharm.ts exports, and a reharm input is never stacked with a ladder step.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as reharm from '../src/engine/reharm';
import { variantText } from '../src/engine/harmony/variant';

const src = readFileSync('src/engine/harmony/variant.ts', 'utf8');

describe('the ladder uses reharm.ts as a library (T5)', () => {
  it('no reharm.ts export is defined again in variant.ts; its builders are imported', () => {
    for (const name of Object.keys(reharm)) {
      expect(src, name).not.toMatch(new RegExp(`(function|const|let)\\s+${name}\\b`));
    }
    expect(src).toMatch(/import \{[^}]*deviceBars[^}]*\} from '\.\.\/reharm'/);
    // the device names are reharm.ts's own (no device list of its own besides the step map)
    expect(src).not.toMatch(/case 'tritone'|case 'iiV'|case 'coltrane'/);
  });
  it('a reharm input is played as given, never stacked with a ladder step', () => {
    const v = variantText('Dm7 | G7 | Cmaj7 | Cmaj7', { kind: 'reharm', text: 'Dm7 | Db7 | Cmaj7 | Cmaj7', changed: [1], label: { en: 'my reharm', he: 'ההרמון שלי' }, take: 't' }, { home: { key: 0 }, meter: 4 });
    expect(v.text).toBe('Dm7 | Db7 | Cmaj7 | Cmaj7');
    expect(v.tag).toMatchObject({ source: 'reharm', changed: [1] });
    expect(v.tag.step).toBeUndefined();
  });
});
