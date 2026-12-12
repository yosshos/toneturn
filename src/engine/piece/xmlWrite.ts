// A Piece written back as MusicXML (score-partwise, one part, a staff per hand), with its performance marks: dynamics,
// hairpins, staccato / accent / tenuto, fermatas, slurs, the sustain pedal, octave-shift lines and clef changes. The
// bars are written in performance order (repeats already played out), so reading the file again (score.ts
// parseMusicXml) gives the same notes and marks — the round trip the marks' tests check (owner 2026-12-12). Pure.
//
// Positions are written with <forward> / <backup> (no rests), each staff in its own pass of the bar; directions sit in
// document order just before (or, for a stop, just after) the notes they belong to, as the reader takes them.

import type { Piece, PieceNote } from './score';

const DIV = 48;
const STEPS = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'];
const ALTER = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const d = (q: number) => Math.round(q * DIV);

function pitchXml(m: number): string {
  const pc = ((m % 12) + 12) % 12;
  const oct = Math.floor(m / 12) - 1;
  return `<pitch><step>${STEPS[pc]}</step>${ALTER[pc] ? `<alter>${ALTER[pc]}</alter>` : ''}<octave>${oct}</octave></pitch>`;
}

interface Seg {
  n: PieceNote;
  /** Inside the bar (quarters). */
  at: number;
  dur: number;
  tieStart: boolean;
  tieStop: boolean;
  /** The note's first segment (its marks are written here). */
  first: boolean;
  last: boolean;
}

export function pieceToMusicXml(p: Piece): string {
  const two = p.notes.some((n) => n.hand === 'L');
  // each note cut at the bar lines it crosses (tied)
  const segs: Seg[][] = p.bars.map(() => []);
  for (const n of p.notes) {
    let t = n.start;
    const end = n.start + n.dur;
    let k = n.bar;
    let first = true;
    while (t < end - 1e-6 && k < p.bars.length) {
      const b = p.bars[k];
      const bEnd = b.start + b.beats;
      const segEnd = Math.min(end, bEnd);
      segs[k].push({ n, at: t - b.start, dur: segEnd - t, tieStart: segEnd < end - 1e-6, tieStop: !first, first, last: segEnd >= end - 1e-6 });
      first = false;
      t = segEnd;
      k++;
    }
  }
  // slurs: each id's first and last note (written order: time, then pitch)
  const slurFirst = new Map<number, PieceNote>();
  const slurLast = new Map<number, PieceNote>();
  for (const n of [...p.notes].sort((a, b) => a.start - b.start || a.midi - b.midi)) {
    if (n.slur === undefined) continue;
    if (!slurFirst.has(n.slur)) slurFirst.set(n.slur, n);
    slurLast.set(n.slur, n);
  }
  const out: string[] = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push('<score-partwise version="3.1">');
  out.push(`<work><work-title>${esc(p.title)}</work-title></work>`);
  if (p.composer) out.push(`<identification><creator type="composer">${esc(p.composer)}</creator></identification>`);
  out.push('<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>');
  out.push('<part id="P1">');
  // the reader's state, simulated so each mark is written where the reader will take it
  let dynNow: string | undefined;
  const clefNow: Record<number, 'treble' | 'bass'> = { 1: 'treble', 2: 'bass' };
  const ottOpen: Record<number, number> = { 1: 0, 2: 0 };
  const hairOpen: Record<number, string | undefined> = { 1: undefined, 2: undefined };
  const slurNum = new Map<number, number>();
  let sigPrev = '';
  p.bars.forEach((b, k) => {
    const full = (b.sig[0] * 4) / b.sig[1];
    out.push(`<measure number="${esc(b.number)}"${b.beats < full - 1e-6 ? ' implicit="yes"' : ''}>`);
    const attrs: string[] = [];
    if (k === 0) attrs.push(`<divisions>${DIV}</divisions><key><fifths>${p.fifths}</fifths></key>`);
    if (b.sig.join('/') !== sigPrev) attrs.push(`<time><beats>${b.sig[0]}</beats><beat-type>${b.sig[1]}</beat-type></time>`);
    sigPrev = b.sig.join('/');
    if (k === 0) attrs.push(two ? '<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>' : '<clef><sign>G</sign><line>2</line></clef>');
    if (attrs.length) out.push(`<attributes>${attrs.join('')}</attributes>`);
    if (k === 0 && p.tempo) out.push(`<direction placement="above"><direction-type><words>♩ = ${p.tempo}</words></direction-type><sound tempo="${p.tempo}"/></direction>`);
    // the sustain pedal of this bar (at the bar's start, each with its offset; in time order)
    const pedEv: { at: number; type: 'start' | 'stop' | 'change' }[] = [];
    const ped = p.pedal ?? [];
    const inBar = (t: number) => t >= b.start - 1e-6 && t < b.start + b.beats - 1e-6;
    const lastB = p.bars[p.bars.length - 1];
    const total = lastB ? lastB.start + lastB.beats : 0;
    ped.forEach((s, i) => {
      const changeIn = i > 0 && Math.abs(ped[i - 1].end - s.start) < 1e-6;
      const next = ped[i + 1];
      const change = !!next && Math.abs(next.start - s.end) < 1e-6;
      if (!changeIn && inBar(s.start)) pedEv.push({ at: s.start - b.start, type: 'start' });
      // the end: in the bar holding it (one on a bar line goes at the next bar's start; the piece's end in its last bar)
      if (s.end >= total - 1e-6 ? k === p.bars.length - 1 : inBar(s.end)) pedEv.push({ at: Math.min(b.beats, s.end - b.start), type: change ? 'change' : 'stop' });
    });
    pedEv.sort((x, y) => x.at - y.at || (x.type === 'stop' ? -1 : 1));
    for (const e of pedEv) out.push(`<direction><direction-type><pedal type="${e.type}"/></direction-type>${e.at > 1e-6 ? `<offset>${d(e.at)}</offset>` : ''}</direction>`);
    let cur = 0;
    const move = (to: number) => {
      if (to > cur + 1e-6) out.push(`<forward><duration>${d(to - cur)}</duration></forward>`);
      else if (to < cur - 1e-6) out.push(`<backup><duration>${d(cur - to)}</duration></backup>`);
      cur = to;
    };
    for (const staff of two ? [1, 2] : [1]) {
      const hand = staff === 2 ? 'L' : 'R';
      const mine = segs[k].filter((s) => s.n.hand === hand).sort((x, y) => (x.n.voice ?? 1) - (y.n.voice ?? 1) || x.at - y.at || x.n.midi - y.n.midi);
      // chord groups: same voice, same onset
      const groups: Seg[][] = [];
      for (const s of mine) {
        const g = groups[groups.length - 1];
        if (g && (g[0].n.voice ?? 1) === (s.n.voice ?? 1) && Math.abs(g[0].at - s.at) < 1e-6) g.push(s);
        else groups.push([s]);
      }
      for (const g of groups) {
        move(g[0].at);
        const lead = g[0];
        const ln = lead.n;
        const voice = ln.voice ?? 1;
        const st = two ? `<staff>${staff}</staff>` : '';
        // (voice 1 owns the staff's clef, octave line, hairpin and dynamic; voice 2 follows them)
        if (voice === 1 && lead.first) {
          const clef = ln.clef ?? (hand === 'L' ? 'bass' : 'treble');
          if (clef !== clefNow[staff]) {
            out.push(`<attributes><clef number="${staff}"><sign>${clef === 'bass' ? 'F' : 'G'}</sign><line>${clef === 'bass' ? 4 : 2}</line></clef></attributes>`);
            clefNow[staff] = clef;
          }
        }
        if (voice === 1) {
          const ott = ln.ott ?? 0;
          if (ott !== ottOpen[staff]) {
            if (ottOpen[staff]) out.push(`<direction><direction-type><octave-shift type="stop" size="${Math.abs(ottOpen[staff]) >= 24 ? 15 : 8}"/></direction-type>${st}</direction>`);
            if (ott) out.push(`<direction><direction-type><octave-shift type="${ott > 0 ? 'down' : 'up'}" size="${Math.abs(ott) >= 24 ? 15 : 8}"/></direction-type>${st}</direction>`);
            ottOpen[staff] = ott;
          }
        }
        // the hairpin: the reader applies it by document order on the staff, so each voice states its own (voice 2 comes
        // after voice 1 in the bar: a start / stop around its notes leaves voice 1 untouched)
        {
          const hair = lead.first ? ln.hair : hairOpen[staff];
          if (hair !== hairOpen[staff]) {
            if (hairOpen[staff]) out.push(`<direction><direction-type><wedge type="stop"/></direction-type>${st}</direction>`);
            if (hair) out.push(`<direction><direction-type><wedge type="${hair === 'cresc' ? 'crescendo' : 'diminuendo'}"/></direction-type>${st}</direction>`);
            hairOpen[staff] = hair;
          }
        }
        // the dynamic in force (the reader keeps one for every staff): written where the next note's differs
        if (lead.first && ln.dyn && ln.dyn !== dynNow) {
          out.push(`<direction placement="below"><direction-type><dynamics><${ln.dyn}/></dynamics></direction-type>${st}</direction>`);
          dynNow = ln.dyn;
        }
        g.forEach((s, j) => {
          const n = s.n;
          const nots: string[] = [];
          if (s.tieStart) nots.push('<tied type="start"/>');
          if (s.tieStop) nots.push('<tied type="stop"/>');
          if (s.first) {
            const arts = `${n.staccato ? '<staccato/>' : ''}${n.accent ? '<accent/>' : ''}${n.tenuto ? '<tenuto/>' : ''}`;
            if (arts) nots.push(`<articulations>${arts}</articulations>`);
            if (n.fermata) nots.push('<fermata type="upright"/>');
            if (n.finger) nots.push(`<technical><fingering>${n.finger}</fingering></technical>`);
            if (n.slur !== undefined && slurFirst.get(n.slur) === n && j === 0) {
              const used = new Set(slurNum.values());
              let num = 1;
              while (used.has(num)) num++;
              slurNum.set(n.slur, num);
              nots.push(`<slur type="start" number="${num}"/>`);
            }
          }
          // a slur stops on the last segment of its last note, on the chord's last head (the reader keeps the slur for the
          // heads before the stop)
          const stopHere = s.last && j === g.length - 1 && g.some((x) => x.n.slur !== undefined && slurLast.get(x.n.slur) === x.n && x.last);
          if (stopHere) {
            const id = g.map((x) => x.n.slur).find((x) => x !== undefined && slurNum.has(x));
            if (id !== undefined) {
              nots.push(`<slur type="stop" number="${slurNum.get(id)}"/>`);
              slurNum.delete(id);
            }
          }
          out.push(`<note>${j > 0 ? '<chord/>' : ''}${pitchXml(n.midi)}<duration>${d(s.dur)}</duration>${s.tieStart ? '<tie type="start"/>' : ''}${s.tieStop ? '<tie type="stop"/>' : ''}<voice>${voice}</voice>${st}${nots.length ? `<notations>${nots.join('')}</notations>` : ''}</note>`);
        });
        cur += lead.dur;
        // a hairpin / octave line ending on this note stops right after it (before the next onset)
        if (lead.last) {
          const nextSame = mine.find((x) => (x.n.voice ?? 1) === voice && x.at > lead.at + 1e-6);
          const nextNote = nextSame?.n ?? p.notes.find((x) => x.hand === hand && (x.voice ?? 1) === voice && x.start > ln.start + 1e-6);
          if (hairOpen[staff] && (!nextNote || nextNote.hair !== hairOpen[staff] || (voice === 1 && !nextSame && segs[k].some((s) => s.n.hand === hand && (s.n.voice ?? 1) === 2)))) {
            out.push(`<direction><direction-type><wedge type="stop"/></direction-type>${st}</direction>`);
            hairOpen[staff] = undefined;
          }
        }
        if (voice === 1 && lead.last) {
          const nextSame = mine.find((x) => (x.n.voice ?? 1) === 1 && x.at > lead.at + 1e-6);
          const nextNote = nextSame?.n ?? p.notes.find((x) => x.hand === hand && (x.voice ?? 1) === 1 && x.start > ln.start + 1e-6);
          if (ottOpen[staff] && (!nextNote || (nextNote.ott ?? 0) !== ottOpen[staff])) {
            out.push(`<direction><direction-type><octave-shift type="stop" size="${Math.abs(ottOpen[staff]) >= 24 ? 15 : 8}"/></direction-type>${st}</direction>`);
            ottOpen[staff] = 0;
          }
        }
      }
      move(b.beats);
      if (two && staff === 1) move(0);
    }
    out.push('</measure>');
  });
  out.push('</part>');
  out.push('</score-partwise>');
  return out.join('\n');
}
