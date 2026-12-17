// EAR-UNIFY-AUDIT item 1: one chord-quality name table (src/engine/voicing/qualities.ts). Every Ear topic reads its
// quality names from it, one name per quality in both languages; no Ear file keeps a quality-name table of its own.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { QUALITIES, qualityName, qualityWord, type QualityId } from '../../src/engine/voicing/qualities';
import { JQ, jqSym, type JQId } from '../../src/engine/topicsJazzEar';
import { TOPIC_GEN } from '../../src/engine/topicKit';
import '../../src/engine/topics';
import type { ChoiceQuestion } from '../../src/engine/lesson';

const ENGINE = join(__dirname, '../../src/engine');
/** The Ear topic files (every topics*.ts) and the theory lessons. */
const EAR_FILES = [...readdirSync(ENGINE).filter((f) => /^topics.*\.ts$/.test(f)), 'theoryLessons.ts'];
const strip = (s: string) => s.replace(/[⁦⁧⁨⁩]/g, '');

describe('one chord-quality name table', () => {
  it('one name per quality, both languages; a Latin symbol in Hebrew is isolated', () => {
    const seenEn = new Map<string, QualityId>();
    for (const q of Object.keys(QUALITIES) as QualityId[]) {
      const n = qualityName(q);
      expect(n.en && n.he, q).toBeTruthy();
      expect(seenEn.get(n.en), `${q} shares its name`).toBeUndefined();
      seenEn.set(n.en, q);
      // every Latin run of the Hebrew name sits inside an isolate
      expect(n.he.split(/⁦[^⁩]*⁩/).join('')).not.toMatch(/[A-Za-z♭♯°]/);
      expect(qualityWord(q).he.split(/⁦[^⁩]*⁩/).join('')).not.toMatch(/[A-Za-z]/);
    }
    expect(qualityName('m7b5')).toEqual({ en: 'm7♭5 (half-diminished)', he: '⁦m7♭5⁩ (חצי מוקטן)' });
  });

  it('the jazz qualities keep their symbols (chord symbols and choice keys unchanged)', () => {
    const want: Record<JQId, string> = {
      maj7: 'maj7', dom7: '7', m7: 'm7', m7b5: 'm7♭5', dim7: '°7', mmaj7: 'm(maj7)', maj7s5: 'maj7♯5', m6: 'm6', six: '6', maj9: 'maj9',
      nine: '9', m9: 'm9', six9: '6/9', m11: 'm11', m69: 'm6/9', thirteen: '13', sus9: '9sus4', maj7s11: 'maj7♯11', b9: '7♭9', s9: '7♯9',
      s11: '7♯11', alt: '7alt', t13b9: '13♭9',
    };
    for (const k of Object.keys(JQ) as JQId[]) {
      expect(jqSym(k), k).toBe(want[k]);
      // the table's intervals are the voicing's pitch classes (the jazz voicing may double or drop the 5th)
      const pcs = new Set([0, ...JQ[k].up].map((x) => x % 12));
      for (const x of QUALITIES[JQ[k].q].iv) if (x !== 7) expect(pcs.has(x % 12), `${k} ${x}`).toBe(true);
    }
  });

  it('every generated Ear choice that names a quality shows the table name', () => {
    const byName = new Map<string, string>();
    for (const q of Object.keys(QUALITIES) as QualityId[]) {
      const n = qualityName(q);
      byName.set(strip(n.he), n.en);
    }
    const topics: Record<string, string[]> = { triads: [], 'seventh-chords': [], 'jazz-quality': [], extensions: [] };
    for (const t of Object.keys(topics)) {
      const T = TOPIC_GEN[t];
      if (!T) continue;
      for (let l = 1; l <= T.levels.length; l++)
        for (let s = 1; s <= 8; s++) {
          const q = T.gen(s * 104729, l, 'sw') as ChoiceQuestion;
          if (q.kind !== 'choice') continue;
          for (const c of q.choices) {
            const n = q.names[c];
            // a Hebrew name equal to a table name carries the same English name (one name per quality)
            if (byName.has(strip(n.he))) expect(n.en, `${t}:${l} ${c}`).toBe(byName.get(strip(n.he)));
          }
        }
    }
  });

  it('no Ear file defines its own quality-name table', () => {
    // Whole string literals only (a level title or a sentence that mentions a chord is not a name table): a quality symbol
    // given as a display name (nm('m7♭5' …), en: 'maj7'), a seventh / sixth / extended chord's Hebrew word as a literal
    // ('חצי מוקטן'), an old long English name ('Half-diminished (m7♭5)'), or a triad word keyed by its quality.
    const esc = (x: string) => x.replace(/[()+\-]/g, '\\$&');
    // bare numbers ('9', '13') are tension labels as often as chord symbols: not checked
    const syms = [...new Set(Object.values(QUALITIES).map((d) => d.sym).filter((x) => x.length > 1 && !/^\d+$/.test(x)))].map(esc);
    const heWords = Object.values(QUALITIES).flatMap((d) => (d.word && !d.triad ? [d.word.he] : [])).map(esc);
    const symName = new RegExp(`(?:nm\\(|\\ben: )'(?:${syms.join('|')})(?: \\([^']*\\))?'`);
    const heName = new RegExp(`['"](?:${heWords.join('|')})(?: \\([^']*\\))?['"]`);
    const longName = /'(?:Half-diminished|Major 7th|Minor 7th|Dominant 7th?|Diminished 7th|Major 6|Minor 6|Major 7|Major 9|Minor-major 7th|Augmented major 7th|Dominant 7 sus4|ספט מז׳ור|ספט מינור|ספט דומיננטי|ספט מוקטן|ספטאקורד מוקטן)(?: \([^']*\))?'/;
    const triadName = /(?:\b(?:maj|min|dim|aug): \{|(?:q|id): '(?:maj|min|dim|aug)').*he: ['"](?:מז׳ור|מינור|מוקטן|מוגדל)['"]/;
    /** Not quality names: voicing descriptions (a symbol with its voiced degrees), tension labels, scales, tonality. */
    const NOT_A_QUALITY_NAME = [
      /nm\('(?:maj9|m9|13|7alt) \((?:3|♭3) /, // topicsJazzEar RL: rootless voicings with their degrees
      /nm\('m7♭5 \(bass a minor 3rd below\)'/, // topicsHarris2: which chord the bass makes
      /'7': nm\('7 only'/, // extensions L1: the top note's tension (7 / 9 / 13)
      /m6dim: nm\('Minor 6th-dim'/, // topicsHarrisLines: Barry's chromatic scales (major / dominant / minor 6th-dim)
      /\{ id: '(?:maj|min)', en: '(?:major|minor)', he: /, // topicsStageC: the piece's tonality (major / minor key)
      /'1': \{ en: 'Root', he: 'שורש' \}/, // topicsReharmColor DEG_NAME: chord degrees (maj7 = the major 7th)
      /m6: nm\('Minor 6 \(bass on the root\)'/, // topicsHarris2: which chord the bass makes
      /dom: nm\('A (?:brother )?dominant/, // topicsBorrow: Barry's relations of the diminished (a brother dominant / a minor 6th)
      /\b(?:qualityNm|qualityWord|qualityName|sev)\(/, // reads the table (a spoken alias may repeat the word)
    ];
    const bad: string[] = [];
    for (const f of EAR_FILES) {
      readFileSync(join(ENGINE, f), 'utf8').split(/\r?\n/).forEach((line, i) => {
        if (NOT_A_QUALITY_NAME.some((r) => r.test(line))) return;
        if (symName.test(line) || heName.test(line) || triadName.test(line) || longName.test(line)) bad.push(`${f}:${i + 1}: ${line.trim().slice(0, 110)}`);
      });
    }
    expect(bad).toEqual([]);
  });
});
