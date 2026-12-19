// The course opener follows the learner's track (owner 2026-12-19: the classical-only pianist was shown the jazz blues
// hook and the jazz ladder). One source: courseStart TRACK_ENTRY (ladderOf), the PD score for the hook.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { courseOpener, openerLadder, sndEvents, TRACK_OPENERS, COURSE_OPENERS } from '../src/content/openers';
import { entryGaps, ladderOf } from '../src/engine/courseStart';
import { courseTrackIds, TRACK_COURSES } from '../src/engine/styles';
import { pdNotes, pdPiece } from '../src/content/classicalPD';

const JAZZ_WORD = /jazz|blues|standard|swing|comping|comp |shell|harris|ג׳אז|בלוז|סטנדרט|סווינג|ליווי|האריס|reharm/i;
const texts = (v: unknown): string[] => {
  if (!v || typeof v !== 'object') return [];
  const o = v as Record<string, unknown>;
  if ('he' in o && 'en' in o && typeof o.en === 'string') return [o.en as string, o.he as string];
  return Object.values(o).flatMap(texts);
};

describe('the course opener follows the learner track', () => {
  it('every track of a course with tracks has an opener (the default track reads the course own)', () => {
    for (const course of TRACK_COURSES) for (const track of courseTrackIds(course)) {
      const d = courseOpener(course, true, track);
      expect(d.hook.cards, `${course}/${track}`).toHaveLength(4);
      expect(d.rungs, `${course}/${track}`).toHaveLength(ladderOf(course, track).length);
      expect(openerLadder(course, track)).toEqual(ladderOf(course, track));
    }
    expect(entryGaps()).toEqual([]);
  });

  it('the classical piano opener has no jazz or blues text anywhere, even with the jazz pack open', () => {
    const d = courseOpener('keys', true, 'classical');
    const all = [...texts(d.hook), ...texts(d.road), ...texts(d.rungs), ...texts(openerLadder('keys', 'classical'))];
    expect(all.length).toBeGreaterThan(30);
    for (const t of all) expect(JAZZ_WORD.test(t), t).toBe(false);
    for (const s of d.road.stations) expect(s.ref.family === 'k-comp', s.name.en).toBe(false);
  });

  it('the classical hook is real public-domain music already in the app: the theme of Ode to Joy', () => {
    const d = courseOpener('keys', false, 'classical');
    const p = pdPiece('ode-to-joy')!;
    const rh = pdNotes(p).filter((n) => n.hand === 'R').slice(0, 4).map((n) => n.midi);
    expect(d.hook.cards.map((c) => sndEvents(c.snd).events[0].midi)).toEqual(rh);
    expect(rh).toEqual([64, 64, 65, 67]);
    expect(p.source.licence).toBe('Public Domain');
  });

  it('the jazz track and a course without tracks keep the course own opener', () => {
    expect(courseOpener('keys', false, 'jazz')).toBe(COURSE_OPENERS.keys);
    expect(courseOpener('keys', false)).toBe(COURSE_OPENERS.keys);
    expect(courseOpener('ear', false, null)).toBe(COURSE_OPENERS.ear);
    expect(courseOpener('keys', true, 'jazz').road.stations[4].ref.family).toBe('k-comp');
  });

  it('the track opener rows name only tracks the course has', () => {
    for (const [course, row] of Object.entries(TRACK_OPENERS)) for (const t of Object.keys(row)) expect(courseTrackIds(course as 'keys'), `${course}/${t}`).toContain(t);
  });

  it('Opener.tsx reads the ladder through the one source, never the course table', () => {
    const src = readFileSync('src/ui/Opener.tsx', 'utf8');
    expect(src).not.toMatch(/\bLADDER\b/);
    expect(src).toMatch(/openerLadder\(spec\.course, spec\.track\)/);
  });
});

