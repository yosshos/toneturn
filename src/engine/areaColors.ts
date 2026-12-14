// One fixed hue per course area for every chart (docs/SPEC-PROGRESS-CHARTS.md §0): colour follows the area, never
// its rank, the same on the radar, the minutes chart and the trends. The hues are the validated eight-slot
// categorical palette in its validated order (dataviz validate_palette.js, 2026-11-22: light — worst adjacent CVD ΔE
// 9.1, normal 19.6, three slots under 3:1 on the light surface → every chart carries names beside the marks and a
// table view; dark — all checks pass). Areas map onto slots; a course never shows more than its own sections.

// SPEC-DESIGN-PASS §4.8 (2026-12-08): the chart kit's palette (kit/charts/palette.ts AREA_PALETTE) — the SPEC-REDESIGN
// domain hues darkened for marks; no green (#1BAF7A, #008300 dropped), no lemon (#EDA100 dropped); every slot ≥ 3:1 on
// the card in light and dark (tests/chartPalette.test.ts).
export const AREA_SLOTS = {
  light: ['#1F7FC4', '#C2560E', '#6D28D9', '#56607A', '#D63F84', '#0B8F80', '#8B5CF6', '#A3264F'],
  dark: ['#5FB4F0', '#F0915A', '#B794F6', '#A5B0C4', '#F27BB0', '#3CC4B4', '#A78BFA', '#F47394'],
} as const;

/** Area id (areaMap.ts) → palette slot. Equivalent areas across courses share a slot. Piano has nine ranked areas for
 *  eight slots: Solo piano shares Comping's hue (the nearest kin; every chart names its marks). */
const SLOT: Record<string, number> = {
  technique: 0,
  harmony: 1,
  lines: 1,
  improv: 2,
  time: 3,
  rhythm: 3,
  grooves: 3,
  byear: 4,
  comping: 5,
  solo: 5,
  coord: 5,
  form: 6,
  touch: 6,
  chordmelody: 6,
  reading: 7,
  // the Ear course's areas (snapshot.EAR_AREAS: ear:pitch, ear:harmony, ear:rhythm, ear:memory, ear:reading,
  // ear:expression, ear:improv) — distinct slots within the course, harmony / rhythm / reading / improv as everywhere
  pitch: 4,
  memory: 6,
  expression: 0,
  // the minutes chart's kinds of practice (snapshot.minuteArea): technique and improvisation keep their area's hue
  repertoire: 1,
  ear: 4,
  games: 3,
};
/** The lick book's area shares the improvisation hue. */
export const NEUTRAL = { light: '#8a8f98', dark: '#9aa0a8' } as const;

/** The hue of an area key ("keys:technique", "lick", or a bare section id). */
export function areaColor(area: string, mode: 'light' | 'dark' = 'light'): string {
  const id = area === 'lick' ? 'improv' : area.includes(':') ? area.split(':')[1] : area;
  const s = SLOT[id];
  return s === undefined ? NEUTRAL[mode] : AREA_SLOTS[mode][s];
}
