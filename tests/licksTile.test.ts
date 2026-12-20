import { describe, expect, it } from 'vitest';
import { encoreHash, encoreSectionOf, ENCORE_SECTIONS, legacyLicksHash } from '../src/ui/licksHub';
import { lickShareCard, lickShareText } from '../src/ui/LickShare';
import { COURSE_ROWS, courseRows } from '../src/ui/courseRows';
import { PRACTICE_GROUPS } from '../src/ui/Arcade';
import { sectionOf } from '../src/ui/Sidebar';

// The Encore tile (IA 2026-12-07: what the Licks tile became; row id 'licks'). Owner 2026-12-19: the lick library is
// Drills › Improvisation › Vocabulary content, so the tile holds Encore's two homes and the old Licks addresses redirect.
describe('Licks tile', () => {
  it('two sections, each with its own address', () => {
    expect(ENCORE_SECTIONS).toEqual(['mine', 'challenges']);
    expect(ENCORE_SECTIONS.map(encoreHash)).toEqual(['/encore', '/challenges']);
    for (const s of ENCORE_SECTIONS) expect(encoreSectionOf(`#${encoreHash(s)}`)).toBe(s);
  });
  it('the old Licks addresses land in the new places; Encore\'s own addresses are kept', () => {
    expect(legacyLicksHash('#/licks')).toEqual({ hash: '/drills', vocab: true });
    expect(legacyLicksHash('#licks')).toEqual({ hash: '/drills', vocab: true });
    expect(legacyLicksHash('#/licks/')).toEqual({ hash: '/drills', vocab: true });
    expect(legacyLicksHash('#/licks/mine')).toEqual({ hash: '/encore' });
    expect(legacyLicksHash('#/licks/challenges')).toEqual({ hash: '/challenges' });
    expect(legacyLicksHash('#/licks/transcribe')).toEqual({ hash: '/ear-steps' });
    for (const h of ['#/encore', '#/encore/plan/x', '#/encore/run/x~0~R', '#/encore/new?take=t', '#/encore/library', '#/challenges', '#/challenges/p/ABCDEFGH', '#/challenges/gifts', '#/challenges/review', '#/arcade', '#/drills'])
      expect(legacyLicksHash(h), h).toBeNull();
  });
  it('one Licks tile on Practice, no Encore tile', () => {
    for (const c of ['keys', 'guitar', 'bass', 'voice'] as const) {
      expect(COURSE_ROWS[c]).toContain('licks');
      expect(COURSE_ROWS[c]).not.toContain('encore');
    }
    expect(PRACTICE_GROUPS.flatMap((g) => g.items)).not.toContain('encore');
    // phase 3: the four places, in order
    expect(courseRows('keys', false, 'on').slice(0, 3)).toEqual(['drills', 'licks', 'repertoire']);
    // SPEC-IMPROV-FOLD D5: no Improvise place on the piano (guitar keeps it)
    expect(courseRows('guitar', false, 'on').slice(0, 4)).toEqual(['drills', 'licks', 'repertoire', 'improv']);
  });
  it('the sidebar has no Encore item; Encore and challenge screens light Practice', () => {
    expect(sectionOf('encore')).toBe('arcade');
    expect(sectionOf('challenges')).toBe('arcade');
    expect(sectionOf('licks')).toBeNull();
  });
  it('share after a clean tempo: the lick, the key and the tempo', () => {
    const info = { title: 'Bebop line', key: 'E♭', bpm: 132, drill: { notes: [{ pitch: 63, beat: 0, dur: 0.5, hand: 'R' as const }, { pitch: 65, beat: 0.5, dur: 0.5, hand: 'R' as const }], beats: 4, meter: 4 }, by: 'Noa', level: 2 };
    expect(lickShareText(info, 'he')).toContain('♩132');
    expect(lickShareText(info, 'he')).toContain('E♭');
    expect(lickShareText(info, 'en')).toContain('Bebop line');
    const svg = lickShareCard(info, 'en');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('E♭ · ♩132');
    expect(svg).toContain('Bebop line');
    expect(svg).not.toContain('Encore challenge');
    expect(lickShareCard(info, 'he')).toContain('ליק בטמפו');
  });
});
