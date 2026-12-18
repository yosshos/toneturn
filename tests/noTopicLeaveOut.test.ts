// Owner 2026-12-03 (SPEC-DAILY-ALLOCATION §8 / DA-LEAVE-1, PM M9): a learner may leave out practice MODES and HARDWARE
// (no singing, no mic), never curriculum topics, so the path flows without gaps. Intake and Settings offer no topic
// leave-out, the Today "keeps waiting" question and the exercise brief no "leave out" / "hide this topic", the engine
// has no leave-out input, and an old saved leave-out (pathLeaveOut / pathHidden) changes nothing the path offers.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { areaWeights, buildPath } from '../src/engine/path';
import { DEFAULT_SETTINGS, emptyProgress, migrateLeaveOut, migrateSettings, type Settings } from '../src/storage/progress';
import { pathInputFrom } from '../src/ui/Path';

const ROOT = join(__dirname, '..');
const src = (f: string) => readFileSync(join(ROOT, f), 'utf8');

describe('no topic leave-out (owner 2026-12-03)', () => {
  it('Intake and Settings offer no topic leave-out; the modes (no singing, no mic) stay', () => {
    for (const f of ['src/ui/Intake.tsx', 'src/ui/SettingsScreen.tsx', 'src/ui/Onboarding.tsx']) {
      expect(src(f), f).not.toMatch(/pathLeaveOut|pathHidden|leaveAreas|\bleaveOut\b/);
    }
    // SPEC-COURSE-ENTRY §3.4 (v0.2): the modes are each course's (Course settings); the questionnaire no longer asks (D7)
    for (const f of ['src/ui/CourseEntry.tsx']) {
      expect(src(f), f).toMatch(/noSing/);
      expect(src(f), f).toMatch(/noMic/);
    }
  });

  it('no other door: the waiting question and the exercise brief cannot take a topic off the path', () => {
    expect(src('src/ui/TodayExtras.tsx')).not.toMatch(/onLeaveOut|data-wait="out"/);
    expect(src('src/ui/Lesson.tsx')).not.toMatch(/onHideTopic|data-brief-hide|Hide this topic/);
    expect(src('src/ui/App.tsx')).not.toMatch(/pathLeaveOut|pathHidden|onHideTopic/);
    expect(src('src/ui/Path.tsx')).not.toMatch(/pathLeaveOut|pathHidden|leaveOut/);
  });

  it('the engine has no leave-out input', () => {
    for (const f of ['src/engine/path.ts', 'src/engine/workout2.ts', 'src/engine/courses.ts', 'src/engine/intake.ts']) {
      expect(src(f), f).not.toMatch(/\bleaveOut\b/);
    }
  });

  it('an old saved topic leave-out has no effect on what the path offers', () => {
    const p = emptyProgress();
    const now = new Date('2026-12-03T10:00:00Z');
    const clean: Settings = { ...DEFAULT_SETTINGS, activeCourse: 'ear', courses: ['ear'] };
    const old = { ...clean, pathLeaveOut: ['creative', 'time'], pathHidden: ['intervals-all', 'triads'] } as Settings;
    const ids = (s: Settings) => buildPath(pathInputFrom(s, p, now)).units.flatMap((u) => u.steps.map((x) => x.step.id));
    expect(ids(clean).length).toBeGreaterThan(0);
    // Read as stored (before any migration) and after the migration: the same path.
    expect(ids(old)).toEqual(ids(clean));
    expect(ids(migrateSettings(old))).toEqual(ids(clean));
    expect(pathInputFrom(old, p, now).hidden).toEqual([]);
  });

  it('the migration retires the old keys once: a "voice" entry becomes no singing, nothing else changes', () => {
    const base = { ...DEFAULT_SETTINGS, noSing: false, noMic: true, goal: 'jazz' } as Settings;
    const a = migrateLeaveOut({ ...base, pathLeaveOut: ['voice', 'time'], pathHidden: ['triads'] } as Settings) as unknown as Record<string, unknown>;
    expect('pathLeaveOut' in a).toBe(false);
    expect('pathHidden' in a).toBe(false);
    expect(a.noSing).toBe(true);
    expect(a.noMic).toBe(true);
    expect(a.goal).toBe('jazz');
    const b = migrateLeaveOut({ ...base, pathLeaveOut: ['time'] } as Settings) as unknown as Record<string, unknown>;
    expect('pathLeaveOut' in b).toBe(false);
    expect(b.noSing).toBe(false);
    expect(migrateLeaveOut(base)).toBe(base);
    // migrateSettings runs it (load and cloud merge); old data does not crash.
    const m = migrateSettings({ ...base, version: 2, pathLeaveOut: 'garbage', pathHidden: null } as unknown as Settings) as unknown as Record<string, unknown>;
    expect('pathLeaveOut' in m).toBe(false);
    expect('pathHidden' in m).toBe(false);
  });
});

describe('no zero share for a basic area (owner 2026-12-03: frequency may change, never zero)', () => {
  it('the neutral row and the exam-prep row, ranked or not, with or without less room, give every area a positive weight', () => {
    for (const examPrep of [false, true]) {
      for (const priorities of [null, ['creative', 'pitch', 'time']]) {
        for (const lessRoom of [[], ['pitch', 'time', 'memory', 'voice', 'reading', 'creative', 'instrument']]) {
          const w = areaWeights({ examPrep, priorities, lessRoom } as unknown as Parameters<typeof areaWeights>[0]);
          for (const a of ['pitch', 'time', 'memory', 'voice', 'reading', 'creative', 'instrument']) expect(w.get(a as never) ?? 0, `${examPrep} ${a}`).toBeGreaterThan(0);
        }
      }
    }
  });
});
