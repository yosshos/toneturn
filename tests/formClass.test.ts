// REVIEW-IMPROV-LADDER B7 (AUDIT-IMPROV-FINAL item 2, §2.5): the blues / modal classifier reads the chords, never a
// chart's name. Every chart and standard in the app gets its expected class; a blues I7 and IV7 are tonic and
// subdominant colour (never a non-resolving V, never Lydian dominant); modal vamps are Dorian / Mixolydian.
import { describe, expect, it } from 'vitest';
import { classifyForm, harmonyOf, menuFor, type FormClass } from '../src/engine/rotation';
import { parseChart, transposeChart, CHART_TEMPLATES, IMPROV_LEVELS } from '../src/engine/charts';
import { STAGES } from '../src/engine/improv/stageLadder';
import { blueNotesAllowed, genImprovStage } from '../src/engine/improv/stageGen';
import { spansOfChart } from '../src/engine/ruleCards';
import type { DrillSpec } from '../src/engine/drills/types';
import { STANDARDS, standardById, chartText } from '../src/engine/standardsLib';

const spansOf = (text: string, meter = 4) => {
  const p = parseChart(text, meter);
  return spansOfChart(p, meter, p.bars);
};

/** Every chart in the app with its meter (standards, chart templates, the studio levels, the ladder's own charts). */
function allCharts(): { id: string; text: string; meter: number }[] {
  const out: { id: string; text: string; meter: number }[] = [];
  for (const s of STANDARDS) out.push({ id: `std:${s.id}`, text: chartText(s), meter: s.style === 'waltz' ? 3 : 4 });
  for (const s of CHART_TEMPLATES) out.push({ id: `tpl:${s.id}`, text: s.text, meter: s.style === 'waltz' ? 3 : 4 });
  for (const s of IMPROV_LEVELS) out.push({ id: `lvl:${s.id}`, text: s.text, meter: 4 });
  for (const st of STAGES) {
    const f = st.form as { text?: string; minorText?: string; texts?: string[]; minorTexts?: string[] };
    const m = st.meter ?? 4;
    if (f.text) out.push({ id: `st:${st.code}`, text: f.text, meter: m });
    if (f.minorText) out.push({ id: `st:${st.code}:min`, text: f.minorText, meter: m });
    (f.texts ?? []).forEach((t, k) => out.push({ id: `st:${st.code}:r${k}`, text: t, meter: m }));
    (f.minorTexts ?? []).forEach((t, k) => out.push({ id: `st:${st.code}:mr${k}`, text: t, meter: m }));
  }
  return out;
}

const B: FormClass = 'blues', MB: FormClass = 'minor-blues', MO: FormClass = 'modal', F: FormClass = 'functional', O: FormClass = 'other';
/** The expected class of every chart (a new chart must be added here). */
const EXPECTED: Record<string, FormClass> = {
  // standards
  'std:blues-f': B, 'std:blues-bb': B, 'std:blues-basic': B, 'std:minor-blues': MB, 'std:bird-blues': B, 'std:blues-waltz': B,
  'std:rhythm-full': F, 'std:rhythm-a': F, 'std:rhythm-bridge': F, 'std:autumn': F, 'std:fly': F, 'std:a-train': F, 'std:satin': F,
  'std:attya': F, 'std:tune-up': F, 'std:never-another': F, 'std:miss-jones': F, 'std:stella': F, 'std:misty': F, 'std:valentine': F,
  'std:ballad-ii-v': F, 'std:blue-bossa': F, 'std:ipanema': F, 'std:song-father': F, 'std:minor-bossa': F, 'std:so-what': MO,
  'std:cantaloupe': MO, 'std:maiden': MO, 'std:chameleon': MO, 'std:dorian-vamp': MO, 'std:solar': F, 'std:ladybird': F,
  'std:two-five-keys': F, 'std:minor-two-five-keys': F, 'std:giant': F, 'std:turnarounds-f': F, 'std:backdoor-g': F,
  'std:sec-dominants-c': F, 'std:modal-a': MO, 'std:giant-slow': F, 'std:fast-aaba-cycle': F, 'std:bebop-form': F,
  'std:coltrane-subs': F, 'std:ballad-cliche': F, 'std:ballad-backcycle': F,
  // added in the 2026-12-16 gap fill
  'std:gut-bucket-blues': B, 'std:really-the-blues': B, 'std:impressions': MO, 'std:joy-spring': F, 'std:donna-lee': F, 'std:groovin-high': F,
  'std:confirmation': F, 'std:cherokee': F, 'std:countdown': F,
  'std:blue-seven': B, 'std:con-alma': F, 'std:along-came-betty': F, 'std:ko-ko': F,
  // the two PD tunes with a melody (2026-12-16)
  'std:what-is-this-thing-called-love': F, 'std:i-got-rhythm-1930': F,
  // PD tunes with a melody, 2026-12-17
  'std:dinah': F, 'std:rose-room': F, 'std:softly-as-in-a-morning-sunrise': F,
  // the second batch of PD tunes with a melody, 2026-12-17
  'std:the-man-i-love': F, 'std:after-youve-gone': F, 'std:star-dust': F, 'std:embraceable-you': F, 'std:blue-skies': F, 'std:lover-come-back-to-me': F, 'std:avalon': F, 'std:oh-lady-be-good': F, 'std:more-than-you-know': F, 'std:tea-for-two': F, 'std:but-not-for-me': F,
  // the Creole Jazz Band tunes with a melody, 2026-12-17 (classified from the chords, as every other)
  'std:arkansas-blues': B, 'std:st-louis-blues': B, 'std:aunt-hagars-blues': B, 'std:under-the-bamboo-tree': F, 'std:when-the-saints': F, 'std:down-by-the-riverside': F, 'std:careless-love': F, 'std:i-shall-not-be-moved': F, 'std:over-in-the-glory-land': F, 'std:when-ragtime-rosie-ragged-the-rosary': F,
  // chart templates
  'tpl:blues-f': B, 'tpl:jazz-blues': B, 'tpl:minor-blues': MB, 'tpl:rhythm-a': F, 'tpl:two-five-cycle': F, 'tpl:minor-two-five': F,
  'tpl:turnaround': F, 'tpl:pop-four': O, 'tpl:fifties': O, 'tpl:andalusian': O, 'tpl:rock-mixo': O, 'tpl:bossa': F, 'tpl:canon': O,
  'tpl:waltz': F,
  // the studio's improvisation levels
  'lvl:vamp-dorian': MO, 'lvl:two-chords': MO, 'lvl:blues': B, 'lvl:two-five-one': F, 'lvl:minor-two-five': F, 'lvl:turnaround': F,
  'lvl:tritone-subs': F, 'lvl:extensions': F, 'lvl:rhythm-changes': F, 'lvl:backdoor': F, 'lvl:keys-cycle': F, 'lvl:altered-chain': F,
  'lvl:coltrane': F, 'lvl:coltrane-fast': F,
  // the ladder's own charts (triad I–IV–V charts read chord by chord: "other")
  'st:0a': MO, 'st:0a:min': MO, 'st:0b': MO, 'st:0b:min': MO, 'st:0c': O, 'st:1a:r0': MO, 'st:1a:r1': MO, 'st:1a:r2': MO, 'st:1a:r3': MO,
  'st:1c': O, 'st:1c:min': F, 'st:1d': O, 'st:2a': B, 'st:2b': O, 'st:2c': O, 'st:2c:min': O, 'st:3a': B, 'st:3b': O,
  'st:3c:r0': MO, 'st:3c:r1': MO, 'st:3c:mr0': MO, 'st:3d': F, 'st:4a': B, 'st:4b': F, 'st:4c': F, 'st:4d': B, 'st:4d:min': MB,
  'st:5a': F, 'st:6c': F, 'st:6d': F, 'st:6e': F, 'st:7e': F, 'st:7f': F, 'st:8d': MO, 'st:8d:min': O, 'st:v2': B, 'st:v3': F,
  'st:v4': F, 'st:v5': F, 'st:5e': F,
};

describe('classifyForm: every chart in the app', () => {
  const charts = allCharts();
  it('every chart has an expected class (new charts are classified here)', () => {
    expect(charts.filter((c) => !(c.id in EXPECTED)).map((c) => c.id)).toEqual([]);
  });
  for (const c of charts)
    it(`${c.id} is ${EXPECTED[c.id]}`, () => {
      expect(classifyForm(spansOf(c.text, c.meter), c.meter).kind).toBe(EXPECTED[c.id]);
    });
  it('the class reads the chords, not the name: every blues stays a blues in all 12 keys, its tonic moving with it', () => {
    for (const c of charts.filter((x) => EXPECTED[x.id] === B || EXPECTED[x.id] === MB))
      for (let n = 0; n < 12; n++) {
        const k = classifyForm(spansOf(transposeChart(c.text, n), c.meter), c.meter);
        expect(k.kind).toBe(EXPECTED[c.id]);
        expect(k.tonic).toBe((parseChart(c.text, c.meter).chords[0].root + n) % 12);
      }
  });
  it('near misses are not a blues: a 12-bar form with a major IV, or with no V in bars 9–10', () => {
    expect(classifyForm(spansOf('C7 | F7 | C7 | C7 | Fmaj7 | F7 | C7 | C7 | G7 | F7 | C7 | G7')).kind).not.toBe('blues');
    expect(classifyForm(spansOf('C7 | F7 | C7 | C7 | F7 | F7 | C7 | C7 | F7 | F7 | C7 | C7')).kind).not.toBe('blues');
  });
});

describe('harmonyOf: the blues I7 and IV7 are tonic and subdominant colour', () => {
  const blues = allCharts().filter((c) => EXPECTED[c.id] === B);
  it('no blues I7 / IV7 is a non-resolving V, and none opens Lydian dominant at any tier', () => {
    for (const c of blues) {
      const s = spansOf(c.text, c.meter);
      const k = classifyForm(s, c.meter);
      const h = harmonyOf(s, k.tonic, c.meter);
      // bar 1 (I7, or the Bird blues' Imaj7) and bar 5 (IV7) are never V-free
      const bar5 = h.find((x) => x.at === 4 * c.meter)!;
      expect(bar5.fn).toBe('IV7');
      expect(h[0].fn === 'I7' || h[0].fn === 'I').toBe(true);
      for (const x of h.filter((y) => y.fn === 'I7' || y.fn === 'IV7' || y.fn === 'V7')) for (let t = 0; t <= 5; t++) expect(menuFor(x, t)).not.toContain('lydian-dominant');
    }
  });
  it('a basic blues: I7 IV7 V7 only, the last V falling into I7', () => {
    const h = harmonyOf(spansOf('C7 | F7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | G7'), 0);
    expect(h.map((x) => x.fn)).toEqual(['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7']);
  });
  it('a jazz blues keeps its ii–Vs and secondary dominants functional: | Cm7 F7 | → B♭7 is V of IV, Gm7 C7 → F7 is V → I', () => {
    const h = harmonyOf(spansOf(chartText(standardById('blues-f')!)), 5);
    expect(h.map((x) => x.fn)).toEqual(['I7', 'IV7', 'I7', 'ii', 'V-sec', 'IV7', 'dim', 'I7', 'V-min', 'ii', 'V-maj', 'I7', 'V-min', 'ii', 'V-maj']);
  });
  it('a minor blues: i and iv Dorian, its own tonic as the key whatever the caller passes', () => {
    const h = harmonyOf(spansOf('Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7'), 7);
    expect(h.filter((x) => x.root === 0).every((x) => x.fn === 'i7' && x.key?.tonic === 0 && x.key.minor)).toBe(true);
    expect(h.filter((x) => x.root === 5).every((x) => x.fn === 'iv7')).toBe(true);
  });
});

describe('modal vamps: Dorian or Mixolydian, each held chord its own centre', () => {
  it('a held minor 7th is Dorian, a held dominant Mixolydian (never Lydian dominant), the dorian vamp’s IV7 Mixolydian', () => {
    for (const text of ['Dm7 | Dm7 | Dm7 | Dm7 | Dm7 | Dm7 | Dm7 | Dm7', 'G7 | G7 | G7 | G7 | G7 | G7 | G7 | G7', 'Dm7 | G7 | Dm7 | G7', 'Bbm7 Eb7 | Bbm7 Eb7 | Bbm7 Eb7 | Bbm7 Eb7']) {
      const h = harmonyOf(spansOf(text), 0);
      for (const x of h) {
        expect(menuFor(x, 0)[0]).toBe(x.q === 'm7' ? 'dorian' : 'mixolydian');
        for (let t = 0; t <= 5; t++) expect(menuFor(x, t)).not.toContain('lydian-dominant');
      }
    }
    expect(harmonyOf(spansOf('Dm7 | G7 | Dm7 | G7'), 0).map((x) => x.fn)).toEqual(['i7', 'IV7', 'i7', 'IV7']);
  });
  it('So What: both sections Dorian on their own root', () => {
    const h = harmonyOf(spansOf(chartText(standardById('so-what')!)), 2);
    expect(h.every((x) => x.fn === 'i7' && x.key?.tonic === x.root)).toBe(true);
  });
});

describe('functional ii–V charts keep the key-area analysis', () => {
  it('ii–V–I through the keys: ii, V→major, I', () => {
    const h = harmonyOf(spansOf('Dm7 | G7 | Cmaj7 | Cmaj7'), 0);
    expect(h.map((x) => x.fn)).toEqual(['ii', 'V-maj', 'I', 'I']);
  });
});

describe('stageGen: the blues notes follow the chords, not the stage name', () => {
  const spec = (code: string, key = 0): DrillSpec => {
    const i = STAGES.findIndex((s) => s.code === code);
    return { family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, salt: 'b7' };
  };
  it('a jazz blues: the ♭3 is in scale on the form’s I7 and IV7, not on its ii–V', () => {
    for (const key of [0, 5, 10]) {
      const g = genImprovStage(spec('4a', key)).goal.stage!;
      const b3 = (key + 3) % 12;
      const onI = g.scales.filter((x) => x.root === key && x.cts.includes((key + 10) % 12));
      expect(onI.length).toBeGreaterThan(0);
      expect(onI.every((x) => x.pcs.includes(b3))).toBe(true);
      const ii = g.scales.filter((x) => x.root === (key + 2) % 12);
      expect(ii.length).toBeGreaterThan(0);
      expect(ii.some((x) => x.pcs.includes(b3))).toBe(false);
    }
  });
  it('a blues take gets its blue notes from the chords, not the stage name; Harris stages (7d, 8a, v8) get none; v6 is not Harris and keeps them', () => {
    // the take whose rotating standard is the F blues (in C here)
    const at0 = (code: string) => {
      for (let k = 0; k < 40; k++) {
        const d = genImprovStage({ ...spec(code), salt: `b7-${k}` });
        if (d.chart![0] === 'C7') return d.goal.stage!.scales.find((x) => x.at === 0)!;
      }
      throw new Error(`no blues take for ${code}`);
    };
    for (const code of ['6b', 'v6']) {
      expect(STAGES.find((s) => s.code === code)!.cards.includes('harris'), code).toBe(false);
      expect(at0(code).pcs, code).toEqual(expect.arrayContaining([3, 6]));
    }
    // owner rule: Harris material takes no modes or scale overlays, so no blue notes (the same gate as the subs)
    for (const code of ['7d', '8a', 'v8']) {
      expect(STAGES.find((s) => s.code === code)!.cards.includes('harris'), code).toBe(true);
      const sc = at0(code);
      expect(sc.pcs.includes(3) || sc.pcs.includes(6), code).toBe(false);
    }
    expect(blueNotesAllowed({ harris: true })).toBe(false);
    expect(blueNotesAllowed({ harris: false })).toBe(true);
  });
  it('a ii–V–I stage gets no blue notes', () => {
    const g = genImprovStage(spec('4c')).goal.stage!;
    expect(g.scales.some((x) => x.pcs.includes(3) && x.pcs.includes(6))).toBe(false);
  });
});
