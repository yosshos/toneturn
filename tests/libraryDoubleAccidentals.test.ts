// A double sharp or double flat in a library score must be explained (hostile classical review, finding 2: Chopin Op. 28
// No. 4 bar 16 held G## where the harmony wants G natural, because the Mutopia source writes gss'4\turn as a layout trick,
// and the MIDI cross-check could not see it: G## and A sound the same).
//
// What explains one, by the spelling alone (no pitch check can):
//   - the single accidental it raises or lowers is already in force: in the key signature, or written earlier in the bar
//     (F## in C# minor, B-double-flat after B-flat); or
//   - it is the chromatic neighbour of the next or previous note in its own voice (a leading tone: F## to G#, a semitone
//     with the neighbouring letter).
// The rest is listed by the test below for a person to look at, and a known list says which ones were looked at.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = 'src/content/library';
const SHARPS = 'FCGDAEB';
const FLATS = 'BEADGCF';
const LET = 'CDEFGAB';
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

interface N { step: string; alter: number; oct: number; staff: string; voice: string }

/** The double accidentals no spelling rule explains, as "bar N <name>". */
export function unexplainedDoubles(xml: string): string[] {
  const out: string[] = [];
  let fifths = 0;
  for (const m of xml.matchAll(/<measure number="([^"]*)"[^>]*>([\s\S]*?)<\/measure>/g)) {
    const f = /<fifths>(-?\d+)/.exec(m[2]);
    if (f) fifths = Number(f[1]);
    const notes: N[] = [];
    for (const x of m[2].match(/<note>[\s\S]*?<\/note>/g) ?? []) {
      const step = /<step>(\w)/.exec(x)?.[1];
      if (!step || x.includes('<rest')) continue;
      notes.push({ step, alter: Number(/<alter>(-?\d)/.exec(x)?.[1] ?? 0), oct: Number(/<octave>(-?\d)/.exec(x)?.[1] ?? 4), staff: /<staff>(\d)/.exec(x)?.[1] ?? '1', voice: /<voice>(\w+)/.exec(x)?.[1] ?? '1' });
    }
    notes.forEach((n, i) => {
      if (Math.abs(n.alter) !== 2) return;
      const sign = Math.sign(n.alter);
      const inKey = sign > 0 ? SHARPS.slice(0, Math.max(0, fifths)).includes(n.step) : fifths < 0 && FLATS.slice(0, -fifths).includes(n.step);
      const earlier = notes.slice(0, i).some((e) => e.step === n.step && e.alter === sign);
      const voice = notes.filter((e) => e.staff === n.staff && e.voice === n.voice);
      const at = voice.indexOf(n);
      const pc = (e: N) => 12 * (e.oct + 1) + SEMI[e.step] + e.alter;
      const neighbour = [at - 1, at + 1].some((k) => {
        const e = voice[k];
        if (!e) return false;
        const letters = (LET.indexOf(e.step) - LET.indexOf(n.step) + 7) % 7;
        return Math.abs(pc(e) - pc(n)) === 1 && (letters === 1 || letters === 6);
      });
      if (!inKey && !earlier && !neighbour) out.push(`bar ${m[1]} ${n.step}${n.alter > 0 ? '##' : 'bb'}${n.oct}`);
    });
  }
  return out;
}

const files = [...readdirSync(DIR).filter((f) => f.endsWith('.musicxml')).map((f) => `${DIR}/${f}`), ...readdirSync(`${DIR}/guitar`).filter((f) => f.endsWith('.musicxml')).map((f) => `${DIR}/guitar/${f}`)];

/** Found by the guard, for a person to look at: left as the edition has it until a scan says otherwise. */
// schubert-d899-3 bar 80: the bass E double flat (sounds D) sits in bars 79-80, which carry a C key signature inside a piece
// in G flat, as the same bass in bar 76 (key of 6 flats, where it is explained). Not verified against a scan.
const CHECKED: Record<string, string[]> = {
  'schubert-d899-3.musicxml': ['bar 80 Ebb2'],
};

describe('library scores: every double sharp / double flat is explained', () => {
  it('the rule sees the Chopin bar 16 mistake (G## where G natural is the dim. 7th), and not the correct bar', () => {
    const bar = (g: string) => `<measure number="16"><attributes><key><fifths>1</fifths></key></attributes><note><pitch><step>A</step><alter>1</alter><octave>4</octave></pitch></note><note><pitch>${g}</pitch></note><note><pitch><step>F</step><alter>1</alter><octave>5</octave></pitch></note></measure>`;
    expect(unexplainedDoubles(bar('<step>G</step><alter>2</alter><octave>5</octave>'))).toEqual(['bar 16 G##5']);
    expect(unexplainedDoubles(bar('<step>G</step><octave>5</octave>'))).toEqual([]);
  });
  it('a leading tone and a raised sharp are explained', () => {
    const k = (fifths: number, notes: string) => `<measure number="1"><attributes><key><fifths>${fifths}</fifths></key></attributes>${notes}</measure>`;
    const nt = (step: string, alter: number, octave = 5) => `<note><pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ''}<octave>${octave}</octave></pitch></note>`;
    expect(unexplainedDoubles(k(4, nt('F', 2) + nt('G', 1)))).toEqual([]); // C# minor: F## is in the key, and a leading tone
    expect(unexplainedDoubles(k(1, nt('C', 2) + nt('D', 1)))).toEqual([]); // C## to D#: the semitone above
    expect(unexplainedDoubles(k(1, nt('C', 1) + nt('C', 2)))).toEqual([]); // C# then C##
    expect(unexplainedDoubles(k(1, nt('C', 2) + nt('E', 0)))).toEqual(['bar 1 C##5']);
  });
  it('no library score holds one that nothing explains, but those looked at by hand', () => {
    const found: Record<string, string[]> = {};
    for (const f of files) {
      const u = unexplainedDoubles(readFileSync(f, 'utf-8'));
      if (u.length) found[f.slice(f.lastIndexOf('/') + 1)] = u;
    }
    expect(found).toEqual(CHECKED);
  });
});
