// The app chrome's one icon style (IA 2026-12-07, .claude/docs-src/ia-preview.html): thin line icons, 24 × 24, stroke
// 1.8, round caps, current colour. Used by the bottom nav, the side menu and the tiles of Today, Practice, Progress and
// Me (inside a soft square, `.c2-g`). Exercises keep their own design language and never use these.

const P: Record<string, string> = {
  today: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="4"/>',
  practice: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
  progress: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  community: '<circle cx="9" cy="9" r="3.4"/><path d="M3 20c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2M16 5.8a3 3 0 0 1 0 6M17.4 14.9c2.2.5 3.6 2.2 3.6 5.1"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  rep: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><circle cx="10.5" cy="16.5" r="1.8" fill="currentColor"/><path d="M12.3 16.5V10l3 1"/>',
  improv: '<circle cx="5" cy="19" r="1.9" fill="currentColor"/><circle cx="5" cy="14.5" r="1.9" fill="currentColor"/><circle cx="5" cy="10" r="1.9" fill="currentColor"/><path d="M8 14.5c3.5 0 3.5-5 7-5 2.6 0 2.8-3 4-4.3"/><circle cx="19.5" cy="5" r="2"/>',
  drills: '<circle cx="4.5" cy="19" r="2" fill="currentColor"/><circle cx="9.5" cy="14.7" r="2" fill="currentColor"/><circle cx="14.5" cy="10.4" r="2" fill="currentColor"/><circle cx="19.5" cy="6" r="2" fill="currentColor"/><path d="M3 22h18"/>',
  encore: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M17.8 3v3.8H14"/><circle cx="10.8" cy="15" r="1.9" fill="currentColor"/><path d="M12.7 15V8.8"/>',
  games: '<rect x="3" y="8" width="18" height="10" rx="4"/><path d="M8 11v4M6 13h4"/><circle cx="16" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="14" r="1" fill="currentColor"/>',
  lessons: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M7 9v5c3 2 7 2 10 0V9"/>',
  exams: '<path d="M6 3h12v18H6z"/><path d="M9 8l2 2 4-4M9 15h6"/>',
  classical: '<path d="M12 8.5c-2.3 0-3.6 1.3-3.6 3 0 1.2.9 1.8.9 2.7s-1.4 1.6-1.4 3.3c0 1.9 1.8 3.5 4.1 3.5s4.1-1.6 4.1-3.5c0-1.7-1.4-2.4-1.4-3.3s.9-1.5.9-2.7c0-1.7-1.3-3-3.6-3z"/><path d="M12 8.5V4"/><circle cx="12" cy="3" r="1"/><path d="M4 21L20 9"/>',
  level: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
  next: '<path d="M5 12h12M13 7l5 5-5 5"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  // docs/mock-closed-step.html: a step closed by its Harmony step (chrome, not an exercise glyph) and the line when it opens
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
  unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.7"/><path d="M12 14.5v2.5"/>',
  diary: '<path d="M6 3h11a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2z"/><path d="M6 17a2 2 0 0 1 2-2h11M10 7h6"/>',
  insights: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M8.5 11h5M11 8.5v5"/>',
  log: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  rec: '<path d="M4 12h2M8 8v8M12 5v14M16 8v8M20 11v2"/>',
  badge: '<circle cx="12" cy="9" r="5"/><path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5L15 13.5"/>',
  settings: '<path d="M18.3 10.2 L20.9 10.5 L20.9 13.5 L18.3 13.8 L17.8 15.2 L19.3 17.2 L17.2 19.3 L15.2 17.8 L13.8 18.3 L13.5 20.9 L10.5 20.9 L10.2 18.3 L8.8 17.8 L6.8 19.3 L4.7 17.2 L6.2 15.2 L5.7 13.8 L3.1 13.5 L3.1 10.5 L5.7 10.2 L6.2 8.8 L4.7 6.8 L6.8 4.7 L8.8 6.2 L10.2 5.7 L10.5 3.1 L13.5 3.1 L13.8 5.7 L15.2 6.2 L17.2 4.7 L19.3 6.8 L17.8 8.8Z"/><circle cx="12" cy="12" r="2.8"/>',
  check: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.3l2.8 2.8 5.4-5.5"/>',
  find: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  promote: '<path d="M12 20V6M6 11l6-6 6 6"/><path d="M5 20h14"/>',
  theory: '<path d="M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z"/>',
  challenge: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  tools: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  alltools: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  eraser: '<path d="M16 4l4 4-9.5 9.5H6.5L4 15z"/><path d="M12.5 7.5l4 4M10.5 20H20"/>',
  tuner: '<path d="M4 17a8 8 0 0 1 16 0"/><path d="M12 17l4-6"/><circle cx="12" cy="17" r="1.2" fill="currentColor"/>',
  metronome: '<path d="M9 3h6l3 18H6z"/><path d="M12 16l5-9M8.5 16h7"/>',
  drone: '<ellipse cx="6" cy="15.5" rx="3.2" ry="2.3" transform="rotate(-20 6 15.5)"/><path d="M9.6 15.5H21"/><path d="M5 10.5c4.5-4.5 11.5-4.5 16 0"/>',
  groove: '<ellipse cx="10.5" cy="11.5" rx="7.5" ry="2.8"/><path d="M3 11.5v6c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8v-6"/><path d="M13.5 9.2L21 3.2"/>',
  slowdown: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l-3 2M10 2h4"/>',
  mixer: '<path d="M6 4v16M12 4v16M18 4v16"/><rect x="4" y="13" width="4" height="3" rx="1"/><rect x="10" y="7" width="4" height="3" rx="1"/><rect x="16" y="11" width="4" height="3" rx="1"/>',
  chordfinder: '<path d="M5.5 4h13"/><path d="M6 4v16M10 4v16M14 4v16M18 4v16M6 9.5h12M6 15h12"/><circle cx="10" cy="12.2" r="1.7" fill="currentColor"/><circle cx="14" cy="6.8" r="1.7" fill="currentColor"/>',
  // Play-along (a chart played with a band, SPEC-IMPROV-FOLD: a Tools row): the chart's bars and a play mark
  charts: '<path d="M4 7h8M4 12h6M4 17h8"/><path d="M15 8.5l5 3.5-5 3.5z"/>',
  chordbuilder: '<circle cx="8" cy="18.5" r="2" fill="currentColor"/><circle cx="8" cy="13.5" r="2" fill="currentColor"/><circle cx="8" cy="8.5" r="2"/><path d="M10 18.5V3.5"/><path d="M17.5 5v7M14 8.5h7"/>',
  chev: '<path d="M15 6l-6 6 6 6"/>',
  // SPEC-PRESENTATION-MODES (mock-presentation-modes.html): the take's mode word in the run header
  mstaff: '<path d="M3 7h18M3 10.5h18M3 14h18M3 17.5h18"/><circle cx="9" cy="15.8" r="1.9" fill="currentColor"/><path d="M10.9 15.8V7.5"/>',
  msymbol: '<path d="M7 18V6h4a3 3 0 0 1 0 6H7"/><path d="M15 9h5M15 13h5"/>',
  mkeys: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M8 5v14M13 5v14M18 5v14"/><path d="M6.5 5v8M11.5 5v8M16.5 5v8" stroke-width="3"/>',
  mear: '<path d="M7 10a5 5 0 1 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5 2"/><path d="M10 10a2 2 0 1 1 4 0"/>',
  minfo: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  x: '<path d="M7 7l10 10M17 7L7 17"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  // the design pass (SPEC-DESIGN-PASS §4.10): chrome glyphs for chart heads, Me, Settings and Instruments & devices
  table: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M3.5 14.5h17M9 5v14"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M7 6v7M12 6v7M17 6v7M5.5 13h3M10.5 13h3M15.5 13h3"/>',
  speaker: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  speech: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8"/>',
  narrator: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.8-3.6 3-5.5 6-5.5s5.2 1.9 6 5.5M17 8.5a3 3 0 0 1 0 4M19.5 6.5a6 6 0 0 1 0 8"/>',
  account: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-3.6 3.6-5.5 7-5.5s6 1.9 7 5.5"/><rect x="2.5" y="2.5" width="19" height="19" rx="5"/>',
  privacy: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.5"/>',
  display: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  about: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>',
  devices: '<rect x="3" y="6" width="11" height="13" rx="2"/><path d="M6 15h5"/><rect x="15.5" y="9" width="5.5" height="10" rx="1.5"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
  support: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M6 6l3.5 3.5M14.5 14.5L18 18M18 6l-3.5 3.5M9.5 14.5L6 18"/>',
  styles: '<rect x="3.5" y="9" width="12" height="12" rx="2"/><path d="M7 9V7.5A1.5 1.5 0 0 1 8.5 6h9A1.5 1.5 0 0 1 19 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-2"/><path d="M10.5 6V4.5A1.5 1.5 0 0 1 12 3h7.5A1.5 1.5 0 0 1 21 4.5V12a1.5 1.5 0 0 1-1.5 1.5H19"/><path d="M3.5 15.5h12v3.5a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z" fill="currentColor"/>',
  puzzle: '<path d="M4.5 8h4a2.2 2.2 0 1 1 4.4 0h4v4a2.2 2.2 0 1 1 0 4.4v4h-12.4v-4a2.2 2.2 0 1 0 0-4.4z"/>',
  plans: '<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.6"/>',
  admin: '<circle cx="8" cy="15.5" r="4.2"/><path d="M11 12.5L19.5 4M16 7.5l2.5 2.5M13.8 9.7l2 2"/>',
  guitar: '<path d="M20.5 3.5l-7 7"/><path d="M19 2.5l2.5 2.5"/><path d="M13.6 10.4c-1.6-1.2-3.8-1-4.9.3-.7.9-.6 1.9-1.6 2.5-1.5.9-3.6.7-4.2 2.7-.6 2 .7 4.1 2.7 4.7 2 .5 2.7-.9 3.5-2.3.6-1 1.7-1 2.5-1.7 1.2-1.1 1.4-3.2.4-4.6z"/><circle cx="9.3" cy="14.8" r="1.4"/>',
  bass: '<path d="M4 9a5 5 0 0 1 10 .5C14 15 9.5 18.5 4 20.5"/><circle cx="5.8" cy="9.3" r="1.7" fill="currentColor"/><circle cx="18.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12.5" r="1.2" fill="currentColor"/>',
  drums: '<circle cx="12" cy="15" r="6"/><circle cx="12" cy="15" r="2"/><path d="M2.5 5.5h6M15.5 5.5h6M5.5 5.5v4M18.5 5.5v4"/>',
  language: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-3.2 3.2-3.2 13.8 0 17M12 3.5c3.2 3.2 3.2 13.8 0 17"/>',
  piano: '<path d="M4 20.5V6a3 3 0 0 1 3-3h4.5c2 0 2.5 2 2.5 3.5S15 10 17 10s3 1.5 3 4.5v6z"/><path d="M4 16.5h16M8 16.5v4M12 16.5v4M16 16.5v4"/>',
  voice: '<path d="M14 20.5v-3h2.5a1.5 1.5 0 0 0 1.5-1.5v-2.5l1.8-.7-1.8-3.3C18 5.5 15.5 3 12 3S5.5 5.8 5.5 9.3c0 2.2 1 3.7 2.5 4.7v6.5"/><path d="M21 6.5c.9 1 .9 2.5 0 3.5"/>',
  note: '<ellipse cx="8.5" cy="17.5" rx="3.2" ry="2.4" transform="rotate(-20 8.5 17.5)"/><path d="M11.6 16.8V3.5c2.6 1.4 5.2 2.6 6.4 5.6"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
};

export type LineIconKind = keyof typeof P;
/** Every line icon's drawing by name (tests/iconUnique.test.ts: no two names draw alike). */
export const LINE_ICON_SVG: Readonly<Record<string, string>> = P;

/** A thin line icon; `chev` points toward the reading end (it flips in LTR via CSS `.c2-chev`). */
export function LineIcon({ k, size = 24, className }: { k: string; size?: number; className?: string }) {
  const d = P[k] ?? P.next;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={P[k] ? k : 'next'}
      dangerouslySetInnerHTML={{ __html: d }}
    />
  );
}
