// Owner 2026-12-01 (docs/ANALYSIS-TECHNIQUE-NAME.md): the container of every instrument drill is "Drills / תרגילים".
// "Technique" stays only as the narrow skill-map area (scales, arpeggios, fingers, both hands at speed — SPEC-SKILL-MAP
// §2.1) and a few narrow uses listed below; old release notes (src/version.ts) stay as written.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STRINGS } from '../src/i18n/strings';
import { AREA_NAME } from '../src/engine/ranks';
import { SUB_BY_ID } from '../src/engine/taxonomy';
import { areasOf } from '../src/engine/areaMap';
import { DRILLS_BLURB, drillAreaName, drillAreaOf, drillAreaOrder } from '../src/ui/drillAreas';
import { practicePlaces } from '../src/ui/navRegistry';
import { buildIndex } from '../src/ui/CommandPalette';

const ROOT = join(__dirname, '..');
const WORD = /Technique|טכניק/;

/**
 * Every string literal in src that still says "Technique" / "טכניקה", per file, with why. A new one fails this test:
 * a container or navigation label must say Drills / תרגילים instead.
 */
const ALLOWED: Record<string, { n: number; why: string }> = {
  'src/engine/dailyAllocation.ts': { n: 3, why: 'the coach tilt lines name the Technique and Improvisation areas (the narrow area)' },
  'src/engine/courseContent.ts': { n: 3, why: 'the narrow skill-map area name (SPEC-SKILL-MAP v7 axes, the one area map)' },
  'src/ui/ProgressOverTime.tsx': { n: 2, why: 'the Technique area series of the over-time chart' },
  'src/ui/ClassicalLibrary.tsx': { n: 4, why: 'the library\'s technique tag filter (what a piece trains), not the container' },
  'src/ui/Pieces.tsx': { n: 3, why: 'the library browses by technique tag (the narrow area); P4 "Technique in this piece" lists the piece\'s technique figures (scales, arpeggios… each a technique drill), the narrow area' },
  'src/ui/TeacherRep.tsx': { n: 2, why: 'P7: the fallback name of a technique family a piece feeds (the narrow area)' },
  'src/content/openers.ts': { n: 8, why: 'unit openers naming the skill (technique, ear and reading); +2 classical-track opener lines (owner 2026-12-19)' },
  'src/content/mini/bassNiche2.ts': { n: 2, why: 'lesson text: extended techniques on the bass' },
  'src/content/mini/drumsMore.ts': { n: 1, why: 'lesson text: the slide technique' },
  'src/content/mini/familyBass.ts': { n: 1, why: 'lesson text: each playing technique' },
  'src/content/mini/familyKeysGuitar.ts': { n: 10, why: 'lesson titles and text: advanced, lead and flamenco technique' },
  'src/content/mini/instrument.ts': { n: 3, why: 'recorded lesson lines (voice files): a technique level, the technique drills' },
  'src/content/mini/postTonal.ts': { n: 2, why: 'the title of Messiaen’s book' },
  'src/engine/badges.ts': { n: 6, why: 'family / skill names (advanced, speed, lead, vocal technique) and a badge title' },
  'src/engine/drills/bassNiche2.ts': { n: 1, why: 'family name: extended techniques' },
  'src/engine/drills/guitar.ts': { n: 1, why: 'family name: lead techniques' },
  'src/engine/courseStart.ts': { n: 2, why: 'classical track promise and ladder rung name the Technique area itself (owner 2026-12-19 track entry), not the Drills container' },
  'src/engine/drills/guitarTop.ts': { n: 1, why: 'family name: speed technique' },
  'src/engine/improv/challengeTake.ts': { n: 2, why: 'why the piano cannot grade two rule cards: double stops and octave shapes are guitar playing techniques' },
  'src/engine/topicsTheoryPlay.ts': { n: 2, why: 'Hebrew for a reharmonization device' },
  'src/i18n/strings.ts': { n: 2, why: 'the vocal-technique skill name and the voice area hint' },
  'src/ui/dev/XpGallery.tsx': { n: 2, why: 'dev sample: a level-up line for the Technique area itself (keys:technique), not the Drills container' },
  'src/ui/Workout.tsx': { n: 2, why: 'the plan note names the Technique AREA that stays in today (with reading and ear), not the Drills container' },
  'src/ui/dev/GraphGallery.tsx': { n: 3, why: 'dev sample: the workout map and the next-session line name the Technique area itself' },
  'src/ui/DrillCreator.tsx': { n: 2, why: 'a note’s playing technique (hammer-on, slide…)' },
};

function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}
const LIT = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g;
function hits(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const p of files(join(ROOT, 'src'))) {
    const rel = relative(ROOT, p).split(/[\\/]/).join('/');
    if (rel === 'src/version.ts') continue; // old release notes stay as written
    const code = readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of code.matchAll(LIT)) if (WORD.test(m[0]) && !m[0].includes('GuitarTechnique')) (out[rel] ??= []).push(m[0]);
  }
  return out;
}

describe('Drills / תרגילים: the container never says Technique', () => {
  it('only the listed sites say "Technique" / "טכניקה"', () => {
    const h = hits();
    const extra = Object.entries(h).filter(([f, xs]) => xs.length > (ALLOWED[f]?.n ?? 0)).map(([f, xs]) => `${f}: ${xs.join(' | ').slice(0, 300)}`);
    expect(extra).toEqual([]);
  });

  it('the hub, the Sidebar, the Practice rows and the other container labels say Drills', () => {
    const src = (f: string) => readFileSync(join(ROOT, f), 'utf8');
    // 2026-12-04: the side menu, the Practice card and the palette read one registry (navRegistry.ts).
    for (const course of ['keys', 'guitar', 'bass', 'drums'] as const) expect(practicePlaces({ course }).find((e) => e.id === 'drills')?.label).toEqual({ en: 'Drills', he: 'תרגילים' });
    expect(practicePlaces({ course: 'voice' }).find((e) => e.id === 'drills')?.label).toEqual({ en: STRINGS.en.vocalTitle, he: STRINGS.he.vocalTitle });
    expect(buildIndex('en', { course: 'keys' }).find((h) => h.kind === 'nav' && h.id === 'drills')?.title).toBe('Drills');
    expect(buildIndex('he', { course: 'keys' }).find((h) => h.kind === 'nav' && h.id === 'drills')?.title).toBe('תרגילים');
    expect(src('src/ui/Drills.tsx')).toMatch(/title: 'Drills', today:/);
    expect(src('src/ui/Drills.tsx')).toMatch(/title: 'תרגילים', today:/);
    expect(src('src/engine/drills/todayPlan.ts')).toContain(`{ en: "Today's drills", he: 'התרגילים של היום' }`);
    expect(src('src/ui/Workout.tsx')).toContain("keys: 'Key work'");
    expect(src('src/ui/Workout.tsx')).toContain("keys: 'עבודה בסולם'");
    expect(AREA_NAME.technique).toEqual({ en: 'Drills', he: 'תרגילים' });
    expect(STRINGS.en.vocalTitle).toBe('Voice drills');
    expect(STRINGS.he.vocalTitle).toBe('תרגילי קול');
    expect(['piano-tech', 'guitar-tech', 'bass-tech', 'drum-tech'].map((id) => SUB_BY_ID[`instrument/${id}`]?.en)).toEqual(['Piano drills', 'Guitar drills', 'Bass drills', 'Drum drills']);
  });

  it('each course says what its drills hold; drums keep Rudiments', () => {
    for (const b of Object.values(DRILLS_BLURB)) {
      expect(b.en).not.toMatch(WORD);
      expect(b.he).not.toMatch(WORD);
    }
    expect(areasOf('drums')[0].name).toBe('Rudiments');
  });

  it('the topic chips are the skill-map areas', () => {
    expect(drillAreaOf('piano', 'scales')).toBe('technique');
    expect(drillAreaOf('piano', 'voicings')).toBe('harmony');
    expect(drillAreaOf('piano', 'k-comp')).toBe('comping');
    expect(drillAreaOf('piano', 'k-tune')).toBe('repertoire');
    expect(drillAreaOf('piano', 'k-ear')).toBe('byear');
    expect(drillAreaOf('guitar', 'g-scales')).toBe('technique');
    expect(drillAreaOf('bass', 'b-walk')).toBe('lines');
    expect(drillAreaOf('drums', 'd-strokes')).toBe('technique');
    expect(drillAreaName('drums', 'technique').en).toBe('Rudiments');
    expect(drillAreaName('piano', 'technique').en).toBe('Technique');
    expect(drillAreaOrder('piano').slice(0, 1)).toEqual(['technique']);
    expect(drillAreaOrder('piano')).toContain('repertoire');
  });
});

/** The new labels, and the locale's own word for "technique" that their translation must not use. */
const LABELS = ['Drills', 'My drills', 'Voice drills', "Today's drills", 'Key work', 'Drill', 'drills', 'Drill level', 'Other drills', 'Practice it in Drills', 'Piano drills', 'Guitar drills', 'Bass drills', 'Drum drills', 'Drills · {0} of {1} min left', 'Your playing level is set', 'Rudiments'];
const TECH_WORD: Record<string, RegExp> = { es: /técnica/i, pt: /técnica/i, fr: /technique/i, de: /technik/i, it: /tecnica/i, ja: /テクニック/, ko: /테크닉/, zh: /技巧|技术/ };

describe('the translated catalogs follow', () => {
  const source = new Set(JSON.parse(readFileSync(join(ROOT, 'i18n/source.json'), 'utf8')) as string[]);
  for (const [loc, word] of Object.entries(TECH_WORD)) {
    it(`${loc}: every container label is translated without the word for technique`, () => {
      const cat = JSON.parse(readFileSync(join(ROOT, 'public/i18n', `${loc}.json`), 'utf8')) as Record<string, string>;
      for (const k of LABELS) {
        expect(source.has(k), k).toBe(true);
        expect(cat[k], `${loc}: ${k}`).toBeTruthy();
        expect(cat[k], `${loc}: ${k}`).not.toMatch(word);
      }
    });
  }
});
