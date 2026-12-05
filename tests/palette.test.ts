import { describe, expect, it } from 'vitest';
import { buildIndex, searchIndex } from '../src/ui/CommandPalette';
import { COURSE_IDS } from '../src/engine/courses';

describe('search palette', () => {
  it('finds screens, topics, songs and settings in both languages', () => {
    const en = buildIndex('en');
    expect(searchIndex(en, 'metro')[0]).toMatchObject({ kind: 'nav', id: 'metronome' });
    expect(searchIndex(en, 'midi')[0]).toMatchObject({ kind: 'settings', id: 'midi' });
    expect(searchIndex(en, 'twinkle').some((h) => h.kind === 'song')).toBe(true);
    expect(searchIndex(en, 'where home').some((h) => h.kind === 'topic' && h.id === 'where-home')).toBe(true);
    const he = buildIndex('he');
    expect(searchIndex(he, 'מטרונום')[0]).toMatchObject({ kind: 'nav', id: 'metronome' });
    expect(searchIndex(he, 'tuner')[0]).toMatchObject({ id: 'tuner' }); // English words work in Hebrew too
  });
  it('every screen of a course is still found by the words the palette used before the registry (2026-12-04)', () => {
    // The app searches the course's own index (CommandPalette builds it for the active course, exam prep and jazz):
    // run the old words against that index for every course and mode, for the screens the mode has.
    const OLD: [string, string, string][] = [
      ['home', 'Today', 'היום'], ['arcade', 'Practice', 'תרגול'], ['path', 'Path', 'מסלול'], ['drills', 'Drills', 'תרגילים'],
      ['licks', 'Licks transcribe', 'ליקים תמלול'], ['repertoire', 'Repertoire charts lead sheets my pieces my song', 'רפרטואר מהלכים דפי אקורדים היצירות שלי השיר שלי'],
      ['improv', 'Improvise', 'אלתור'], ['gamelist', 'Games', 'משחקים'], ['songs', 'Songbook', 'שירון'], ['learned', 'Lessons', 'שיעורים'],
      ['puzzle', 'Progression of the day', 'מהלך היום'], ['exams', 'Exams Bagrut conservatory', 'מבחנים בגרות וקונסרבטוריון'], ['skills', 'Progress', 'התקדמות'],
      ['insights', 'Insights', 'תובנות'], ['badges', 'Badges', 'תגים'], ['friends', 'Community', 'קהילה'], ['tuner', 'Tuner', 'טיונר'],
      ['metronome', 'Metronome', 'מטרונום'], ['drone', 'Drone', 'צליל רקע'], ['groove', 'Groove trainer', 'מאמן גרוב'], ['slowdown', 'Slow down', 'האטה'],
      ['mixer', 'Mixer', 'מיקסר'], ['log', 'Practice log', 'רישום אימון'], ['placement', 'Find my level', 'בדיקת רמה'],
      ['diagnostics', 'Mic & sound check', 'בדיקת מיקרופון וצליל'], ['settings', 'Settings', 'הגדרות'],
    ];
    let checked = 0;
    for (const course of COURSE_IDS)
      for (const examPrep of [false, true])
        for (const jazz of ['off', 'on', 'focus'] as const)
          for (const lang of ['en', 'he'] as const) {
            const ix = buildIndex(lang, { course, examPrep, jazz });
            const has = new Set<string>(ix.filter((h) => h.kind === 'nav').map((h) => h.id));
            for (const [id, en, he] of OLD) {
              if (!has.has(id)) continue;
              for (const q of [en, he]) expect(searchIndex(ix, q, 50).some((h) => h.kind === 'nav' && h.id === id), `${course}${examPrep ? ' exam-prep' : ''} jazz:${jazz} ${lang}: "${q}" → ${id}`).toBe(true);
              checked++;
            }
          }
    expect(checked).toBeGreaterThan(COURSE_IDS.length * 12 * 15);
    // the owner's course: the level test by its old Hebrew name; the voice's drills by the shared name
    expect(searchIndex(buildIndex('he', { course: 'keys' }), 'בדיקת רמה')[0]).toMatchObject({ kind: 'nav', id: 'placement' });
    expect(searchIndex(buildIndex('he', { course: 'voice' }), 'תרגילים').some((h) => h.kind === 'nav' && h.id === 'drills')).toBe(true);
  });
});
