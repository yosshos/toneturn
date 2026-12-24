// A key change in the middle of a piece is drawn by the shared score (ScoreView): the new signature at the bar where it
// changes, with the naturals that cancel the old one (standard engraving), and the accidentals inside the bar follow the
// bar's own key. The per-bar key is Piece.bars[i].fifths (score.ts); engine/piece/keySig.ts reads it for every renderer.
// Real library piece: Czerny op. 840 No. 3 goes from three flats to C major at bar 33 (index 32).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as VF from 'vexflow/bravura';
import { parseMusicXml } from '../src/engine/piece/score';
import { keyAtBar, keyByBar, keyChangeAt } from '../src/engine/piece/keySig';
import { spellIn } from '../src/engine/aids';

const piece = () => parseMusicXml(readFileSync('src/content/library/czerny-840-03.musicxml', 'utf8'));
const sv = () => readFileSync('src/ui/ScoreView.tsx', 'utf8');

describe('the key in force on each bar (a real piece that changes key)', () => {
  it('Czerny 840-3: three flats up to bar index 31, C major from index 32, no other change', () => {
    const p = piece();
    expect(p.fifths).toBe(-3);
    const k = keyByBar(p);
    expect(k).toHaveLength(p.bars.length);
    expect(k.slice(0, 32).every((x) => x === -3)).toBe(true);
    expect(k.slice(32).every((x) => x === 0)).toBe(true);
    expect(keyAtBar(p, 31)).toBe(-3);
    expect(keyAtBar(p, 32)).toBe(0);
    const changes = k.map((_, i) => keyChangeAt(k, i)).flatMap((c, i) => (c ? [[i, c.from, c.to]] : []));
    expect(changes).toEqual([[32, -3, 0]]);
  });
  it('a piece that never changes key has no change on any bar', () => {
    const p = parseMusicXml(readFileSync('src/content/library/aria-anh-515.musicxml', 'utf8'));
    const k = keyByBar(p);
    expect(new Set(k).size).toBe(1);
    expect(k.every((_, i) => keyChangeAt(k, i) === null)).toBe(true);
  });
  it('the same pitch is spelled in the bar\'s own key: F sharp in C major, G flat in E flat', () => {
    // pitch class 6 (the black key above F): the spelling the staff and the accidental logic use for a bar
    const eb = { letter: 'E', acc: -1 } as const;
    const c = { letter: 'C', acc: 0 } as const;
    expect(spellIn(66, eb).letter + spellIn(66, eb).acc).toBe('G-1');
    expect(spellIn(66, c).letter + spellIn(66, c).acc).toBe('F1');
  });
});

describe('VexFlow draws the cancelling naturals the renderer asks for', () => {
  const accs = (spec: string, cancel?: string) => {
    const st = new VF.Stave(0, 0, 300);
    st.addKeySignature(spec, cancel);
    st.format();
    const ks = st.getModifiers().find((m) => m instanceof VF.KeySignature) as unknown as { accList: { type: string }[] };
    return ks.accList.map((a) => a.type);
  };
  it('three flats to C major: three naturals; to one sharp: three naturals and the sharp', () => {
    expect(accs('C', 'Eb')).toEqual(['n', 'n', 'n']);
    expect(accs('G', 'Eb')).toEqual(['n', 'n', 'n', '#']);
  });
  it('more sharps on the same side: only the new ones, no naturals', () => {
    expect(accs('E', 'G')).toEqual(['#', '#', '#', '#']);
  });
  it('fewer flats: naturals only for the ones dropped', () => {
    expect(accs('Bb', 'Eb')).toEqual(['n', 'b', 'b']);
  });
});

describe('ScoreView (the one score renderer) uses the per-bar key everywhere it draws a signature, a spelling or a sign', () => {
  it('reads the key of each bar and draws a change with the cancelling naturals, at a system start and inside a system', () => {
    const s = sv();
    expect(s).toContain("from '../engine/piece/keySig'");
    expect(s).toMatch(/keyByBar\(piece\)/);
    expect(s).toMatch(/addKeySignature\(keySpec, keyCancel\)/g);
    // inside a system: the signature is added to the bar's staves before they are drawn
    expect(s).toMatch(/if \(k > 0 && keyChange\) \{\s*top\.addKeySignature\(keySpec, keyCancel\);\s*bot\?\.addKeySignature\(keySpec, keyCancel\);/);
  });
  it('spells and applies accidentals by the bar\'s key, not the opening key; the bar is given the room the signature takes', () => {
    const s = sv();
    expect(s).toMatch(/VF\.Accidental\.applyAccidentals\(tv\.map\(\(x\) => x\.v\), keySpec\)/);
    expect(s).toMatch(/const keyPc = keyPcOf\(dispKeys\[at \+ k\]/);
    // (2026-12-24: the room is read from the drawn staves, every clef, signature and repeat sign taken off, no longer guessed as w - keyX;
    // the bar is still made wider by its signature. That the notes stay inside: tests/headsInsideBars.test.ts, Czerny 840-3 whole)
    expect(s).toMatch(/const room = Math\.min\(.*getNoteEndX\(\) - s\.getNoteStartX\(\)\)\);/);
    expect(s).toMatch(/const fw = Math\.max\(40, room - 22\);/);
    expect(s).toMatch(/const w = musicW\(b, k\) \+ .*keyX\[k\];/);
    expect(s).toMatch(/fmt\.format\(voices, fw\);/);
    // no drawing path is left on the piece's opening key (the sung overlay has its own list of bars: it is not a piece)
    const draw = s.slice(s.indexOf('function drawScore'));
    expect(draw).not.toMatch(/piece\.fifths \+ 7/);
  });
  it('a played key is spelled and signed by the key of its own bar', () => {
    const s = sv();
    expect(s).toMatch(/keyAcc\(keyOf\(i\), sp\.letter\)/);
    expect(s).toMatch(/spellIn\(m, keyPcOf\(keyOf\(i\)\), piece\.sharps\)/);
  });
});
