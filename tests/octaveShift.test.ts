// 0.178: octave-shift lines (MusicXML <octave-shift>: 8va / 8vb / 15ma / 15mb). MusicXML writes the sounding pitch,
// so `midi` never moves; each note under a line carries `ott` (drawn → sounding semitones) and the score draws the head
// where it is written, with the mark. Spans run from a start to the stop of the same staff and number, across bars;
// a start never stopped runs to the part's end with a warning.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { octaveShiftSemis, parseMusicXml } from '../src/engine/piece/score';
import { layoutPiece } from '../src/engine/piece/layout';
import { libraryItem, loadLibraryPiece } from '../src/content/classicalLibrary';

const n = (step: string, oct: number, staff = 1, dur = 1) => `<note><pitch><step>${step}</step><octave>${oct}</octave></pitch><duration>${dur}</duration><type>quarter</type><staff>${staff}</staff></note>`;
const shift = (type: string, staff = 1, number = '1', size = 8) => `<direction><direction-type><octave-shift type="${type}" number="${number}" size="${size}"/></direction-type><staff>${staff}</staff></direction>`;
const backup = (d: number) => `<backup><duration>${d}</duration></backup>`;
const score = (...measures: string[]) =>
  `<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>P</part-name></score-part></part-list><part id="P1">${measures
    .map((m, i) => `<measure number="${i + 1}">${i === 0 ? '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>' : ''}${m}</measure>`)
    .join('')}</part></score-partwise>`;
const otts = (xml: string, hand: 'R' | 'L' = 'R') =>
  parseMusicXml(xml)
    .notes.filter((x) => x.hand === hand)
    .map((x) => [x.midi, x.ott ?? 0]);

describe('octave-shift lines: what a mark means', () => {
  it('size and direction → drawn-to-sounding semitones', () => {
    expect(octaveShiftSemis('down', '8')).toBe(12); // 8va: drawn an octave below the sound
    expect(octaveShiftSemis('up', '8')).toBe(-12); // 8vb
    expect(octaveShiftSemis('down', '15')).toBe(24); // 15ma
    expect(octaveShiftSemis('up', '15')).toBe(-24); // 15mb
    expect(octaveShiftSemis('down', undefined)).toBe(12);
  });
  it('the sounding pitch never moves; the notes from the start up to the stop carry the shift, the stop’s own place excluded', () => {
    const xml = score(n('C', 6) + shift('down') + n('D', 6) + n('E', 6) + shift('stop') + n('F', 6));
    expect(otts(xml)).toEqual([
      [84, 0],
      [86, 12],
      [88, 12],
      [89, 0],
    ]);
    expect(parseMusicXml(xml).warnings).toBeUndefined();
  });
  it('an <offset> moves the mark inside the bar', () => {
    const xml = score(`<direction><direction-type><octave-shift type="down" size="8"/></direction-type><offset>2</offset><staff>1</staff></direction>` + n('C', 6) + n('D', 6) + n('E', 6) + n('F', 6));
    expect(otts(xml).map((x) => x[1])).toEqual([0, 0, 12, 12]);
  });
});

describe('octave-shift spans', () => {
  it('cross-measure: a line started in bar 1 covers bar 2 and ends at its stop in bar 3', () => {
    const xml = score(n('C', 6) + n('D', 6) + shift('down') + n('E', 6) + n('F', 6), n('G', 6) + n('A', 6) + n('B', 6) + n('C', 7), n('D', 7) + shift('stop') + n('E', 7) + n('F', 7) + n('G', 7));
    expect(otts(xml).map((x) => x[1])).toEqual([0, 0, 12, 12, 12, 12, 12, 12, 12, 0, 0, 0]);
  });
  it('nested numbers: a 15ma (number 2) inside an 8va (number 1) counts while it runs, then the 8va again', () => {
    const xml = score(shift('down', 1, '1') + n('C', 6) + shift('down', 1, '2', 15) + n('D', 6) + n('E', 6) + shift('stop', 1, '2', 15) + n('F', 6), n('G', 6) + shift('stop', 1, '1') + n('A', 6) + n('B', 6) + n('C', 7));
    expect(otts(xml).map((x) => x[1])).toEqual([12, 24, 24, 12, 12, 0, 0, 0]);
  });
  it('a stop matches only the start of its own number', () => {
    const xml = score(shift('down', 1, '1') + n('C', 6) + shift('stop', 1, '2') + n('D', 6) + shift('stop', 1, '1') + n('E', 6) + n('F', 6));
    const p = parseMusicXml(xml);
    expect(p.notes.map((x) => x.ott ?? 0)).toEqual([12, 12, 0, 0]);
    expect(p.warnings?.some((w) => /without a start/.test(w))).toBe(true);
  });
  it('two staves: an 8va over the right hand and an 8vb under the left, both number 1, are separate lines', () => {
    const rh = shift('down', 1) + n('C', 6) + n('D', 6) + shift('stop', 1) + n('E', 6) + n('F', 6);
    const lh = shift('up', 2) + n('C', 2, 2) + n('D', 2, 2) + n('E', 2, 2) + shift('stop', 2) + n('F', 2, 2);
    const xml = score(rh + backup(4) + lh);
    expect(otts(xml, 'R').map((x) => x[1])).toEqual([12, 12, 0, 0]);
    expect(otts(xml, 'L')).toEqual([
      [36, -12],
      [38, -12],
      [40, -12],
      [41, 0],
    ]);
  });
  it('a line on one staff leaves the other staff alone', () => {
    const xml = score(shift('down', 1) + n('C', 6) + n('D', 6) + n('E', 6) + n('F', 6) + backup(4) + n('C', 3, 2, 4));
    expect(otts(xml, 'L').map((x) => x[1])).toEqual([0]);
  });
  it('stop missing: the line runs to the end of the part, with a warning', () => {
    const xml = score(n('C', 6) + shift('down') + n('D', 6) + n('E', 6) + n('F', 6), n('G', 6) + n('A', 6) + n('B', 6) + n('C', 7));
    const p = parseMusicXml(xml);
    expect(p.notes.map((x) => x.ott ?? 0)).toEqual([0, 12, 12, 12, 12, 12, 12, 12]);
    expect(p.warnings).toHaveLength(1);
    expect(p.warnings![0]).toMatch(/staff 1.*bar 1.*never stopped.*end of the part/);
  });
  it('repeats: every played copy of a bar under the line keeps its shift', () => {
    const xml = score(`<barline location="left"><repeat direction="forward"/></barline>` + shift('down') + n('C', 6) + n('D', 6) + shift('stop') + n('E', 6) + n('F', 6) + `<barline location="right"><repeat direction="backward"/></barline>`);
    expect(parseMusicXml(xml).notes.map((x) => x.ott ?? 0)).toEqual([12, 12, 0, 0, 12, 12, 0, 0]);
  });
});

describe('the score draws the written notes under the mark', () => {
  it('the layout passes the shift to the drawn event (held and tied parts too); notes outside have none', () => {
    const xml = score(shift('down') + n('C', 6, 1, 3) + shift('stop') + n('D', 6));
    const bar = layoutPiece(parseMusicXml(xml))[0];
    const evs = bar.hands.R.filter((e) => e.midis.length);
    expect(evs[0]).toMatchObject({ midis: [84], ott: 12 });
    expect(evs.filter((e) => e.midis[0] === 84).every((e) => e.ott === 12)).toBe(true);
    expect(evs.find((e) => e.midis[0] === 86)?.ott).toBeUndefined();
  });
  it('ScoreView draws heads at midi − ott and the VexFlow 8va / 8vb / 15ma / 15mb bracket; played and missed marks use the same scale', () => {
    const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    // (a note's own written name, ExpNote.spell, rides along: staff part 4)
    expect(sv).toContain('const ek = (m: number) => vfKey(m - (e.ott ?? 0), ');
    expect(sv).toContain('e.midis.map(ek)');
    expect(sv).toMatch(/new VF\.TextBracket\(/);
    expect(sv).toContain("const sup = top ? (big ? 'ma' : 'va') : big ? 'mb' : 'vb';");
    expect(sv).toContain('place(h, n.midi - (n.ott ?? 0), i)');
    expect(sv).toContain('place(h, m - ott, i)');
  });
});

describe('the OMR études admitted with octave lines (Czerny Op. 599 Nos. 89, 91)', () => {
  it.each(['czerny-599-89', 'czerny-599-91'])('%s: loads without warnings, its lines become sounding pitch + marks', async (id) => {
    const item = libraryItem(id);
    expect(item, id).toBeTruthy();
    const p = await loadLibraryPiece(item!);
    expect(p.warnings).toBeUndefined();
    const up = p.notes.filter((x) => x.ott);
    expect(up.length).toBeGreaterThan(40);
    // right hand only, all 8va, and above the treble staff once shifted
    expect(up.every((x) => x.hand === 'R' && x.ott === 12)).toBe(true);
    expect(Math.max(...up.map((x) => x.midi))).toBeGreaterThanOrEqual(96);
    expect(p.notes.filter((x) => !x.ott).length).toBeGreaterThan(0);
  });
  it('the shipped files carry one start and one stop per edition line', () => {
    const marks = (f: string) => [...readFileSync(`src/content/library/${f}`, 'utf8').matchAll(/<octave-shift type="(\w+)"/g)].map((m) => m[1]);
    expect(marks('czerny-599-89.musicxml')).toEqual(['down', 'stop']);
    expect(marks('czerny-599-91.musicxml')).toEqual(['down', 'stop', 'down', 'stop']);
  });
});
