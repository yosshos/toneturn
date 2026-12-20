// The Mutopia/LilyPond importer used to skip \ottava, so the pieces typed with an octave line (Für Elise, The Entertainer,
// Chopin 10-2 ...) drew their high notes on ledger lines. Now \ottava becomes an <octave-shift> like the MusicXML path:
// the notes stay the SOUNDING pitches as typed, only the notes under a line carry the shift (score.ts `ott`).
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';

const PY = ['python3', 'python'].find((c) => spawnSync(c, ['--version']).status === 0);
const dir = mkdtempSync(join(tmpdir(), 'ottava-'));
let seq = 0;
/** The converter (scripts/mutopia/ly2xml.py) on one piano score: right hand `up`, left hand `lo`. */
function convert(up: string, lo = 'c,4 d e f | g a b c') {
  const f = join(dir, `t${seq++}.ly`);
  writeFileSync(
    f,
    `\\version "2.18.2"\n\\score { \\new PianoStaff << \\new Staff = "up" { \\relative c''' { ${up} } } \\new Staff = "lo" { \\clef bass \\relative c { ${lo} } } >> \\layout {} \\midi {} }\n`,
  );
  const r = spawnSync(PY!, ['-I', 'scripts/mutopia/ly2xml.py', f], { encoding: 'utf8' });
  expect(r.status, r.stderr).toBe(0);
  const [head, ...rest] = r.stdout.split('\n');
  const info = JSON.parse(head) as { notes: [string, number, number][]; octaveLines: number };
  return { ...info, xml: rest.join('\n') };
}
const shifts = (xml: string) => [...xml.matchAll(/<octave-shift type="(\w+)" number="1" size="(\d+)"\/><\/direction-type><staff>(\d)<\/staff>/g)].map((m) => `${m[1]}${m[2]}@${m[3]}`);
const otts = (xml: string, hand: 'R' | 'L' = 'R') => parseMusicXml(xml).notes.filter((n) => n.hand === hand).map((n) => n.ott ?? 0);

describe('the LilyPond importer keeps \\ottava as an octave line', () => {
  it('python is there', () => expect(PY).toBeTruthy());

  it('\\ottava #1 ... #0: a start and a stop on the right hand; the notes under it carry +12, the stop note does not', () => {
    const a = convert('c4 d \\ottava #1 e f | g a \\ottava #0 b c');
    expect(shifts(a.xml)).toEqual(['down8@1', 'stop8@1']);
    expect(otts(a.xml)).toEqual([0, 0, 12, 12, 12, 12, 0, 0]);
    expect(otts(a.xml, 'L')).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('the sounding pitches are the typed ones: the same score without \\ottava has exactly the same notes', () => {
    const a = convert('c4 d \\ottava #1 e f | g a \\ottava #0 b c');
    const b = convert('c4 d e f | g a b c');
    expect(a.notes).toEqual(b.notes);
    expect(b.octaveLines).toBe(0);
    expect(shifts(b.xml)).toEqual([]);
    expect(parseMusicXml(a.xml).notes.map((n) => n.midi)).toEqual(parseMusicXml(b.xml).notes.map((n) => n.midi));
  });

  it('the argument forms: #1, 1, #2 (15ma), #-1 (8vb on the left hand), -2', () => {
    expect(shifts(convert('c4 \\ottava 1 d e f | \\ottava 0 g a b c').xml)).toEqual(['down8@1', 'stop8@1']);
    expect(shifts(convert('c4 \\ottava#2 d e f | \\ottava#0 g a b c').xml)).toEqual(['down15@1', 'stop15@1']);
    const lh = convert('c4 d e f | g a b c', 'c,4 \\ottava #-1 d e f | \\ottava #0 g a b c');
    expect(shifts(lh.xml)).toEqual(['up8@2', 'stop8@2']);
    expect(otts(lh.xml, 'L')).toEqual([0, -12, -12, -12, 0, 0, 0, 0]);
    expect(shifts(convert('c4 \\ottava -2 d e f | \\ottava 0 g a b c').xml)).toEqual(['up15@1', 'stop15@1']);
  });

  it('8va straight into 15ma: one stop, one start at the same place; a line never closed is closed at the end of the piece', () => {
    const a = convert('c4 \\ottava #1 d e f | \\ottava #2 g a b c');
    expect(shifts(a.xml)).toEqual(['down8@1', 'stop8@1', 'down15@1', 'stop15@1']);
    expect(otts(a.xml)).toEqual([0, 12, 12, 12, 24, 24, 24, 24]);
    expect(parseMusicXml(a.xml).warnings).toBeUndefined();
  });

  it('a line carries on over the bar line, and the last word at one place wins', () => {
    const a = convert('c4 \\ottava #1 d e f | g a b c');
    expect(otts(a.xml)).toEqual([0, 12, 12, 12, 12, 12, 12, 12]);
    const b = convert('c4 d \\ottava #0 \\ottava #1 e f | g a b c');
    expect(otts(b.xml)).toEqual([0, 0, 12, 12, 12, 12, 12, 12]);
    expect(shifts(b.xml)).toEqual(['down8@1', 'stop8@1']);
  });
});

// The shipped pieces regenerated with the octave lines (the notes are unchanged: scripts/mutopia/ottIdentity.ts).
const SHIPPED: Record<string, number> = {
  'fur-elise-full': 13, 'joplin-entertainer': 174, 'debussy-arabesque-1': 14, 'debussy-clair-de-lune': 81, 'kuhlau-20-1-iii': 5,
  'liszt-consolation-3': 60, 'grieg-54-3': 144, 'turpin-harlem-rag': 4, 'turpin-st-louis-rag': 20,
  'burgmuller-100-05': 44, 'burgmuller-100-08': 22, 'burgmuller-100-11': 44, 'burgmuller-100-15': 4,
  'chopin-10-02': 81, 'chopin-10-09': 63, 'chopin-25-01': 45,
  'czerny-821-01': 12, 'czerny-821-07': 8, 'czerny-821-09': 41, 'czerny-821-11': 48, 'czerny-821-12': 36, 'czerny-821-14': 30,
  'czerny-821-16': 18, 'czerny-821-17': 20, 'czerny-821-19': 21,
  'czerny-840-01': 24, 'czerny-840-02': 34, 'czerny-840-04': 21, 'czerny-840-05': 9, 'czerny-840-06': 12, 'czerny-840-07': 12,
  'czerny-840-08': 30, 'czerny-840-09': 31,
};
describe('the library pieces typed with \\ottava draw an octave line', () => {
  it.each(Object.entries(SHIPPED))('%s: right-hand notes under a line, no warnings, lines balanced', (id, count) => {
    const xml = readFileSync(`src/content/library/${id}.musicxml`, 'utf8');
    const starts = (xml.match(/<octave-shift type="(down|up)"/g) ?? []).length;
    const stops = (xml.match(/<octave-shift type="stop"/g) ?? []).length;
    expect(starts).toBeGreaterThan(0);
    expect(stops).toBe(starts);
    const p = parseMusicXml(xml);
    expect(p.warnings).toBeUndefined();
    const under = p.notes.filter((n) => n.ott);
    expect(under.length).toBe(count);
    expect(under.every((n) => n.hand === 'R' && n.ott === 12)).toBe(true);
    // what the line is for: once shifted, no head sits far above the treble staff
    expect(Math.max(...under.map((n) => n.midi - (n.ott ?? 0)))).toBeLessThanOrEqual(96);
  });
});
