// Real music on the guitar and the bass (content/realMusic.ts, engine/realTunes.ts): comp a tune's whole chart.
//   guitar  g-chords `rm-strum~<id>`: the tune's chords as strummed shapes, one down-strum a beat, in the drill's key
//           (spec.key = the tonic; every chord a triad or 7th chord — realTunes.guitarStrummable).
//   bass    b-walk `rm-bass~<id>`: the tune's changes as a line — walking in 4 for a swing tune, roots and fifths in
//           halves otherwise (feelLine), judged by the chart's rules; spec.key = an offset from the chart's key.
// Chords only: no melody is used. Imports guitar.ts / bass.ts helpers inside functions only (they import this module).

import type { Drill, DrillSpec } from './types';
import type { Tuning } from '../fretboard';
import { chordShape, finish, strumNotes, type Ev } from './guitar';
import { alt, drillOf, feelLine, rootOf, rulesFromText } from './bass';
import { ruleSafe } from './bassRuleSafe';
import { parseChart } from '../charts';
import { keyLabel, moved, transposeTextIn, type Home } from '../stdKey';
import { realTuneText } from '../../content/realMusic';
import { strumQualityOf, tuneOfKind } from '../realTunes';
import { writtenStartBpm } from '../tempo/start';

const mod = (n: number) => ((n % 12) + 12) % 12;
const SIGS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const sigOf = (h: Home) => SIGS[mod(h.minor ? h.key + 3 : h.key)];
const grooveOf = (style: string) => (style === 'rock' ? 'rock-8' : style === 'swing' ? 'swing' : style === 'ballad' ? 'ballad-brush' : 'pop-1');

/** The guitar strum drill of a tune (null when the kind is not one). */
export function realStrum(s: DrillSpec, tu: Tuning): Drill | null {
  const t = tuneOfKind(s.kind);
  if (!t || !s.kind.startsWith('rm-strum~')) return null;
  const tonic: Home = { key: mod(s.key), ...(t.home.minor ? { minor: true } : {}) };
  const shift = mod(s.key - t.home.key);
  const text = transposeTextIn(realTuneText(t), shift, tonic);
  const p = parseChart(text);
  const evs: Ev[] = [];
  for (const c of p.chords) {
    const sh = chordShape(c.root, strumQualityOf(c.iv) ?? (c.iv.includes(3) ? 'm' : 'M'));
    const start = c.bar * 4 + c.at;
    for (let b = start; b < start + c.beats - 1e-6; b += 1) evs.push({ beat: b, dur: 1, notes: strumNotes(sh, 'strum-down', 'D', b === start) });
  }
  const bars = text.split('|').map((x) => x.trim());
  const k = keyLabel(tonic);
  const d = finish(s, tu, evs, {
    title: { en: `${t.title.en} · chords, one strum a beat · ${k}`, he: `${t.title.he} · אקורדים, פריטה בכל פעמה · ${k}` },
    bpm: Math.max(60, writtenStartBpm(t.bpm, 0.7)),
    evenness: true,
    keySig: sigOf(tonic),
  });
  const groove = grooveOf(t.style);
  return { ...d, tonic, chart: bars, drums: { groove }, band: { style: t.style === 'swing' ? 'swing' : t.style === 'ballad' ? 'ballad' : t.style === 'rock' ? 'rock' : 'pop', bass: true } };
}

/** The bass line of a tune (null when the kind is not one). */
export function realBass(s: DrillSpec, tu: Tuning): Drill | null {
  const t = tuneOfKind(s.kind);
  if (!t || !s.kind.startsWith('rm-bass~')) return null;
  const tonic = moved(t.home, s.key);
  const text = transposeTextIn(realTuneText(t), s.key, tonic);
  const feel = t.style === 'swing' ? 'walk' : t.style === 'ballad' ? 'ballad' : 'two';
  const rules = rulesFromText(text, feel === 'walk' ? 'walk' : 'chordTones');
  const sk = mod(s.key) ? `:${mod(s.key)}` : '';
  const line = ruleSafe((k) => feelLine(tu, text, feel, `rm-bass:${t.id}${sk}${k ? `:${k}` : ''}`), rules, 4);
  const bars = text.split('|').map((x) => x.trim());
  line.push({ b: bars.length * 4, d: 2, p: rootOf(tu, tonic.key), ct: true });
  const what = feel === 'walk' ? { en: 'walking in 4', he: 'בס מהלך בארבע' } : { en: 'roots and fifths in halves', he: 'שורשים וקווינטות בחצאים' };
  return {
    ...drillOf(s, tu, alt(line), {
      en: `${t.title.en}, ${what.en}`,
      he: `${t.title.he}, ${what.he}`,
      keyName: keyLabel(tonic),
      keySig: sigOf(tonic),
      chart: bars,
      modes: ['symbol'],
      evenness: feel === 'walk',
      bass: { rules },
      drums: { groove: grooveOf(t.style) },
    }),
    tonic,
  };
}
