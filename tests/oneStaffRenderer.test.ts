import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Owner rule: one shared engine per concern. ScoreView (src/ui/ScoreView.tsx) is the one staff renderer: no other module
// constructs a VexFlow renderer or stave. Short lines in question cards go through LineScore (engine/notation/linePiece).
//
// Not yet moved (an exact count each, so the list only shrinks):
//  - src/ui/NoteViews.tsx: NoteStaff — the drill take's staff (DrillTake / DrillStaff: the take's live marks, timing
//    ticks, cue, preview light, chord row, touch marks, tuplets, two voices, hands-together systems…) and the studio
//    elements gallery; and the guitar tab (TabLine, GuitarTab: a TabStave).
// Moved: sight-reading (staff part 3): a reading item's take is drawn by ReadingStaff → ScoreView (tests/readingStaff.test.ts),
// never by DrillStaff / NoteStaff.
// Moved: the rhythm lessons' one-line rhythm staff (RhythmStaff) is RhythmScore → LineScore `perc`, its triplets and
// cross-rhythm brackets real tuplets of the shared layout (engine/piece/layout `tup`).
// Out of scope: KitStaff (drums) and SingLane (the voice lane) draw their own SVG, not a VexFlow staff.

const SRC = join(__dirname, '..', 'src');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
const rel = (p: string) => relative(join(__dirname, '..'), p).replace(/\\/g, '/');
const CONSTRUCT = /new\s+VF\.(Renderer|Stave|TabStave)\s*\(/g;

const ALLOWED: Record<string, number | 'engine'> = {
  'src/ui/ScoreView.tsx': 'engine',
  'src/ui/NoteViews.tsx': 6,
};

describe('one staff renderer', () => {
  const all = files(SRC).map((p) => ({ path: rel(p), text: readFileSync(p, 'utf8') }));

  it('no module outside ScoreView constructs a VexFlow renderer or stave (the not-yet-moved ones only shrink)', () => {
    const found: Record<string, number> = {};
    for (const f of all) {
      const n = (f.text.match(CONSTRUCT) ?? []).length;
      if (n) found[f.path] = n;
    }
    for (const [path, n] of Object.entries(found)) {
      const a = ALLOWED[path];
      expect(a, `${path} draws its own VexFlow staff: draw it with ScoreView`).toBeDefined();
      if (typeof a === 'number') expect(n, `${path}: ${n} VexFlow constructions, the allowance is ${a} (lower it when one moves)`).toBeLessThanOrEqual(a);
    }
    // an allowance that is no longer used is removed (the list only shrinks)
    for (const [path, a] of Object.entries(ALLOWED)) if (typeof a === 'number') expect(found[path] ?? 0, `${path}: lower its allowance to ${found[path] ?? 0}`).toBe(a);
  });

  it('VexFlow is loaded only through the shared loader (a type-only `typeof import` is fine)', () => {
    const direct = all.filter((f) => f.path !== 'src/ui/vexflowLoad.ts' && /from\s+['"]vexflow|(?<!typeof )import\(\s*['"]vexflow/.test(f.text)).map((f) => f.path);
    expect(direct).toEqual([]);
  });

  it('GrandStaff is gone: a grand-staff chord is a ScoreView grand staff (LineScore `grand`)', () => {
    const left = all.filter((f) => /\bGrandStaff\b/.test(f.text)).map((f) => f.path);
    expect(left).toEqual([]);
    expect(all.every((f) => !/\.grand-staff\b/.test(f.text))).toBe(true);
  });

  it('the moved screens draw their lines with LineScore, not NoteStaff', () => {
    for (const p of ['src/ui/Rush.tsx', 'src/ui/TranscribeRace.tsx', 'src/ui/VoiceLeadScore.tsx', 'src/ui/TranscribeCoach.tsx', 'src/ui/VoiceTimed.tsx', 'src/ui/NotesView.tsx', 'src/ui/StaffRunner.tsx', 'src/ui/Lesson.tsx']) {
      const t = all.find((f) => f.path === p)!.text;
      expect(t, p).toMatch(/<LineScore\b/);
      expect(t, p).not.toMatch(/\bNoteStaff\b/);
    }
    const lesson = all.find((f) => f.path === 'src/ui/Lesson.tsx')!.text;
    // the shown line (choice questions), the given notes (place questions, grand staff included), the answer staffs
    expect(lesson).toMatch(/q\.show && <LineScore/);
    expect(lesson).toMatch(/<LineScore line=\{\{ notes: q\.given\.midis[^}]*grand: !!q\.given\.grand/);
    expect(lesson.match(/<LineScore line=\{staffOf\(c\)!\} \/>/g)).toHaveLength(2);
    // the lesson aid under a question (NoteViews' NoteViews): its staff is a LineScore too
    const nv = all.find((f) => f.path === 'src/ui/NoteViews.tsx')!.text;
    expect(nv).toMatch(/views\.includes\('staff'\) && <LineScore/);
    // NoteStaff's callers: only the drill take remains (the studio elements gallery draws a LineScore)
    const callers = all.filter((f) => f.path !== 'src/ui/NoteViews.tsx' && /<NoteStaff\b/.test(f.text)).map((f) => f.path).sort();
    expect(callers).toEqual(['src/ui/DrillTake.tsx']);
    expect(all.find((f) => f.path === 'src/ui/studio/ElementsGallery.tsx')!.text).toMatch(/<LineScore\b/);
  });

  it('RhythmStaff is gone: the rhythm lessons draw RhythmScore (a ScoreView percussion line), its CSS layer with it', () => {
    expect(all.filter((f) => /\bRhythmStaff\b|\bLiveRhythmStaff\b|from '\.\/RhythmStaff'/.test(f.text)).map((f) => f.path)).toEqual([]);
    for (const p of ['src/ui/Lesson.tsx', 'src/ui/MiniLesson.tsx']) expect(all.find((f) => f.path === p)!.text, p).toMatch(/<RhythmScore\b/);
    const rs = all.find((f) => f.path === 'src/ui/RhythmScore.tsx')!.text;
    expect(rs).toMatch(/<LineScore line=\{line\} perc=\{look\}/);
    // the old drawing's colour override (every SVG node in the ink colour) is gone with it
    const css = readdirSync(SRC).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(SRC, f), 'utf8')).join('\n');
    expect(css).not.toMatch(/\.rhythm-staff svg \*/);
  });
});
