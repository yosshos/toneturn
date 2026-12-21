// The arpeggio sign (MusicXML <arpeggiate/>): a rolled chord carries it from the parse to the score layout and the
// take's piece (the drill take's staff is the shared one: drillPiece → ScoreView), which draws VexFlow's directionless
// arpeggio stroke for it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { layoutPiece } from '../src/engine/piece/layout';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { drillPiece } from '../src/engine/notation/drillPiece';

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
    const head = layoutPiece(drillPiece(d).piece)[0].hands.R.find((e) => e.midis.length)!;
    expect(head).toMatchObject({ midis: [60, 64, 67], arpeggiate: true });
    expect(chunkDrill(parseMusicXml(xml(false)), 't', 0, 0, 60).notes.some((n) => n.arp)).toBe(false);
  });
  it('the one staff renderer draws the directionless arpeggio stroke for it', () => {
    const score = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(score).toMatch(/e\.arpeggiate && !rest\) sn\.addModifier\(new VF\.Stroke\(VF\.Stroke\.Type\.ARPEGGIO_DIRECTIONLESS\)/);
  });
});
