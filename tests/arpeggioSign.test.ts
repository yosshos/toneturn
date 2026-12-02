// The arpeggio sign (MusicXML <arpeggiate/>): a rolled chord carries it from the parse to the score layout and the
// take's staff items, and both staff renderers draw VexFlow's directionless arpeggio stroke for it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { layoutPiece } from '../src/engine/piece/layout';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { lineItems } from '../src/engine/staffItems';

const note = (step: string, oct: number, extra = '', chord = false) => `<note>${chord ? '<chord/>' : ''}<pitch><step>${step}</step><octave>${oct}</octave></pitch><duration>4</duration><type>whole</type>${extra}</note>`;
const xml = (arp: boolean) => {
  const n = arp ? '<notations><arpeggiate/></notations>' : '';
  return `<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>P</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>${note('C', 4, n)}${note('E', 4, n, true)}${note('G', 4, n, true)}</measure><measure number="2">${note('C', 4)}</measure></part></score-partwise>`;
};

describe('the arpeggio sign', () => {
  it('a rolled chord is flagged in the layout; a plain chord and a single note are not', () => {
    const rolled = layoutPiece(parseMusicXml(xml(true)));
    expect(rolled[0].hands.R[0]).toMatchObject({ midis: [60, 64, 67], arpeggiate: true });
    expect(rolled[1].hands.R[0].arpeggiate).toBeUndefined();
    expect(layoutPiece(parseMusicXml(xml(false)))[0].hands.R[0].arpeggiate).toBeUndefined();
  });
  it('the take carries it to the staff item that draws the chord', () => {
    const p = parseMusicXml(xml(true));
    const d = chunkDrill(p, 't', 0, 0, 60);
    expect(d.notes.every((n) => n.arp)).toBe(true);
    const all = d.notes;
    const { items } = lineItems({ xs: all, all, ns: all, lineStart: 0, lineEnd: 4, barEnd: () => 4, qk: 1, shift: 0, ornCode: new Map() } as unknown as Parameters<typeof lineItems>[0]);
    const head = items.find((x) => x.n)!;
    expect(head.n!.arp).toBe(true);
    expect(head.extra?.length).toBe(2);
    expect(chunkDrill(parseMusicXml(xml(false)), 't', 0, 0, 60).notes.some((n) => n.arp)).toBe(false);
  });
  it('both staff renderers draw the directionless arpeggio stroke for it', () => {
    const score = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(score).toMatch(/e\.arpeggiate && !rest\) sn\.addModifier\(new VF\.Stroke\(VF\.Stroke\.Type\.ARPEGGIO_DIRECTIONLESS\)/);
    const staff = readFileSync('src/ui/NoteViews.tsx', 'utf8');
    expect(staff).toMatch(/arps\?\.\[i\] && !rest && extra\?\.\[i\]\?\.length\) s\.addModifier\(new VF\.Stroke\(VF\.Stroke\.Type\.ARPEGGIO_DIRECTIONLESS\)/);
    expect(readFileSync('src/ui/DrillTake.tsx', 'utf8')).toContain('arps={items.some((x) => x.n?.arp && x.extra?.length)');
  });
});
