// The app chrome's one icon style (IA 2026-12-07, .claude/docs-src/ia-preview.html): thin line icons, 24 × 24, stroke
// 1.8, round caps, current colour. Used by the bottom nav, the side menu and the tiles of Today, Practice, Progress and
// Me (inside a soft square, `.c2-g`). Exercises keep their own design language and never use these.

const P: Record<string, string> = {
  today: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="4"/>',
  practice: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
  progress: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  community: '<circle cx="9" cy="9" r="3.4"/><path d="M3 20c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2M16 5.8a3 3 0 0 1 0 6M17.4 14.9c2.2.5 3.6 2.2 3.6 5.1"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  rep: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6M9 18h4"/>',
  improv: '<path d="M3 15c3 0 3-6 6-6s3 8 6 8 3-6 6-6"/>',
  drills: '<path d="M3 17h18M3 12h18M3 7h18"/><circle cx="8" cy="12" r="2.2" fill="currentColor"/>',
  encore: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  games: '<rect x="3" y="8" width="18" height="10" rx="4"/><path d="M8 11v4M6 13h4"/><circle cx="16" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="14" r="1" fill="currentColor"/>',
  lessons: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M7 9v5c3 2 7 2 10 0V9"/>',
  exams: '<path d="M6 3h12v18H6z"/><path d="M9 8l2 2 4-4M9 15h6"/>',
  prog: '<path d="M4 18l5-6 4 4 7-9"/>',
  lick: '<path d="M4 16c2-6 4-6 6 0s4 6 6 0 3-4 4-4"/>',
  mine: '<path d="M12 3l2.5 6H21l-5 4 2 7-6-4-6 4 2-7-5-4h6.5z"/>',
  classical: '<path d="M7 20V8l10-3v12"/><path d="M7 12l10-3"/><circle cx="5" cy="20" r="2"/><circle cx="15" cy="17" r="2"/>',
  level: '<path d="M4 20h4v-5H4zM10 20h4V9h-4zM16 20h4V4h-4z"/>',
  next: '<path d="M5 12h12M13 7l5 5-5 5"/>',
  diary: '<path d="M6 3h11a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2z"/><path d="M6 17a2 2 0 0 1 2-2h11M10 7h6"/>',
  insights: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M8.5 11h5M11 8.5v5"/>',
  log: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  rec: '<path d="M4 12h2M8 8v8M12 5v14M16 8v8M20 11v2"/>',
  badge: '<circle cx="12" cy="9" r="5"/><path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5L15 13.5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  check: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  find: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  promote: '<path d="M12 20V6M6 11l6-6 6 6"/><path d="M5 20h14"/>',
  theory: '<path d="M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z"/>',
  challenge: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  tools: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  alltools: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  eraser: '<path d="M16 4l4 4-9.5 9.5H6.5L4 15z"/><path d="M12.5 7.5l4 4M10.5 20H20"/>',
  tuner: '<path d="M4 17a8 8 0 0 1 16 0"/><path d="M12 17l4-6"/><circle cx="12" cy="17" r="1.2" fill="currentColor"/>',
  metronome: '<path d="M9 3h6l3 18H6z"/><path d="M12 16l5-9M8.5 16h7"/>',
  drone: '<path d="M3 12h4l2-5 3 10 3-8 2 3h4"/>',
  groove: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 9v6M12 9v6M17 9v6"/>',
  slowdown: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l-3 2M10 2h4"/>',
  mixer: '<path d="M6 4v16M12 4v16M18 4v16"/><rect x="4" y="13" width="4" height="3" rx="1"/><rect x="10" y="7" width="4" height="3" rx="1"/><rect x="16" y="11" width="4" height="3" rx="1"/>',
  chordfinder: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M15 3v18M5 9h14M5 15h14"/>',
  chordbuilder: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 6v8M12 6v8M16 6v8"/>',
  chev: '<path d="M15 6l-6 6 6 6"/>',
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
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
};

export type LineIconKind = keyof typeof P;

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
      dangerouslySetInnerHTML={{ __html: d }}
    />
  );
}
