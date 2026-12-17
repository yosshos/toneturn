// EAR-UNIFY-AUDIT item 9 (no registry build): one Ear topic level is declared in seven places — TOPIC_GEN (title, skill,
// levels, inline difficulty), TOPIC_TAGS, EAR_TIER, EAR_AXIS_SKILLS (areaMap), snapshot EAR_AREAS, the path step
// catalogue and pathBonus (Ear games). This guard checks they agree for every placed Ear exercise (EAR_TIER). Since
// 2026-12-18 there is one Ear area map (earAreas.ts, item 3); the levels EAR_TIER places by content are pinned below: a
// new difference fails, and fixing one means deleting its line.
import { describe, it, expect } from 'vitest';
import { EAR_TIER, EAR_AREA_IDS } from '../../src/content/earTier';
import { TOPIC_GEN } from '../../src/engine/topicKit';
import '../../src/engine/topics';
import { TOPIC_TAGS, questionTags } from '../../src/engine/taxonomy';
import { EAR_AXIS_SKILLS } from '../../src/engine/areaMap';
import { earAreaOfSkill } from '../../src/engine/snapshot';
import { stepCatalogue } from '../../src/engine/path';
import { BONUS_GAMES } from '../../src/engine/pathBonus';
import type { Question } from '../../src/engine/lesson';

const axisOf = (skill: string) => Object.entries(EAR_AXIS_SKILLS).find(([, v]) => v.includes(skill))?.[0];
const split = (key: string): [string, number] => [key.slice(0, key.lastIndexOf(':')), Number(key.slice(key.lastIndexOf(':') + 1))];

/** EAR_TIER places these levels by their content, not by their skill's area (the one Ear area map, earAreas.ts; owner
 *  2026-12-18): melody rows kept in Pitch (dictation, contour and voice-picking items of the old Melody area), two theory
 *  rows kept by subject, and rows that keep a tier within 2 … 6. Level → the skill's area. */
const AREA_DIFF: Record<string, string> = {
  'basics-contour:1': 'memory', 'basics-contour:2': 'memory', 'basics-contour:3': 'memory', 'sight-read:2': 'reading', 'melody-change:4': 'memory',
  'figure-out:1': 'reading', 'figure-out:2': 'reading', 'figure-out:3': 'reading', 'figure-out:4': 'reading',
  'two-voice:1': 'memory', 'two-voice:2': 'memory', 'two-voice:3': 'memory',
  'three-voice:1': 'reading', 'three-voice:2': 'reading', 'three-voice:3': 'reading', 'three-voice:4': 'reading', 'three-voice:5': 'memory', 'three-voice:6': 'memory',
  'jazz-phrase:1': 'reading', 'jazz-phrase:2': 'reading', 'jazz-phrase:3': 'reading', 'jazz-phrase:4': 'reading', 'jazz-phrase:6': 'reading', 'jazz-phrase:7': 'reading',
  'function-ear:1': 'reading', 'chord-spelling:1': 'reading', 'time-signatures:2': 'reading', 'time-signatures:3': 'reading',
  'rhythm-memory:1': 'memory', 'rhythm-memory:2': 'memory', 'rhythm-memory:3': 'memory', 'rhythm-memory:4': 'memory', 'rhythm-memory:5': 'memory',
  'modulation-means:1': 'harmony', 'modulation-means:2': 'harmony', 'modulation-means:3': 'harmony', 'modulation-means:4': 'harmony', 'modulation-means:5': 'harmony',
};
/** Levels whose TOPIC_TAGS skill is not the topic's TOPIC_GEN skill (a per-level tag; the path uses the tag). */
const SKILL_DIFF: Record<string, string> = {
  'three-voice:5': 'form', 'three-voice:6': 'form', 'jazz-dictation:5': 'dictation', 'jazz-dictation:6': 'dictation',
  'function-ear:1': 'theory', 'sight-read:7': 'notes', 'sight-read:8': 'notes', 'sight-read:9': 'notes', 'sight-read:10': 'notes', 'sight-read:11': 'notes',
};

describe('Ear topic levels: the seven declarations agree', () => {
  const cat = new Map(stepCatalogue().map((s) => [s.id, s]));
  const keys = Object.keys(EAR_TIER);

  it('every placed exercise: generator, level, titles, tags, tier, both area maps, path step', () => {
    const bad: string[] = [];
    const areaDiff: Record<string, string> = {};
    const skillDiff: Record<string, string> = {};
    for (const key of keys) {
      const [topic, l] = split(key);
      const T = TOPIC_GEN[topic];
      if (!T) { bad.push(`${key}: no TOPIC_GEN`); continue; }
      if (T.gameOnly) bad.push(`${key}: game-only topic placed`);
      if (l < 1 || l > T.levels.length) bad.push(`${key}: level outside 1–${T.levels.length}`);
      if (!T.title.en || !T.title.he || !T.levels[l - 1]?.en || !T.levels[l - 1]?.he) bad.push(`${key}: title / level name missing`);
      if (!TOPIC_TAGS[topic]) bad.push(`${key}: no TOPIC_TAGS`);
      const e = EAR_TIER[key];
      if (!EAR_AREA_IDS.includes(e.area) || !(e.t >= 0 && e.t <= 8)) bad.push(`${key}: tier ${e.area}/${e.t}`);
      const q = T.gen(4242, l, 'conf') as Question;
      if (!Number.isFinite(q.difficulty)) bad.push(`${key}: no difficulty`);
      const skill = questionTags(q)[0]?.skill;
      if (!skill) { bad.push(`${key}: no tag`); continue; }
      if (skill !== T.skill) skillDiff[key] = skill;
      const axis = axisOf(skill);
      if (!axis) bad.push(`${key}: skill ${skill} in no areaMap axis`);
      else if (axis !== e.area) areaDiff[key] = axis;
      if (!earAreaOfSkill(skill)) bad.push(`${key}: skill ${skill} in no snapshot area`);
      const step = cat.get(`topic:${key}`);
      if (!step) bad.push(`${key}: no path step`);
      else {
        if (step.difficulty !== q.difficulty) bad.push(`${key}: path difficulty ${step.difficulty} vs ${q.difficulty}`);
        if (step.skill !== skill) bad.push(`${key}: path skill ${step.skill} vs ${skill}`);
      }
    }
    expect(bad).toEqual([]);
    expect(areaDiff).toEqual(AREA_DIFF);
    expect(skillDiff).toEqual(SKILL_DIFF);
  });

  it('the two area maps cover the same Ear skills', () => {
    for (const skills of Object.values(EAR_AXIS_SKILLS)) for (const s of skills) expect(earAreaOfSkill(s), s).not.toBeNull();
  });

  it('Ear bonus games (pathBonus): skill in both area maps, a path step each', () => {
    for (const g of BONUS_GAMES.filter((x) => x.course === 'ear')) {
      expect(axisOf(g.skill), g.game).toBeTruthy();
      expect(earAreaOfSkill(g.skill), g.game).not.toBeNull();
      expect(g.title.en && g.title.he, g.game).toBeTruthy();
      const step = cat.get(`bonus:ear:${g.game}`);
      expect(step?.skill, g.game).toBe(g.skill);
    }
  });
});
