// The level numeral disc (docs/SPEC-PROGRESS-MODEL.md §2.1, §6.1, §6.4, §6.11; prototype slide 2): Paper sheets — a
// purple disc on its darker edge, the numeral in lemon on a tangerine edge (the logo's colours). Level 0 draws an empty
// ring (First steps has no numeral). Decorative: the level's words are always beside it (LevelName).

export function LevelMark({ n, size = 22, light = false }: { n: number | null; size?: number; light?: boolean }) {
  const first = n === null || n <= 0;
  return (
    <svg className="level-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" data-level-mark={first ? 0 : n}>
      <circle cx="32" cy="34" r="29" fill={light ? '#4f1f9c' : '#150a28'} />
      <circle cx="32" cy="32" r="29" fill={light ? '#6d28d9' : '#34206a'} />
      {first ? (
        <circle cx="32" cy="32" r="13" fill="none" stroke="#ffd43b" strokeWidth="5" />
      ) : (
        <>
          <text x="32" y="45.6" textAnchor="middle" fontFamily="Rubik, Segoe UI, system-ui, sans-serif" fontWeight="800" fontSize="36" fill="#ff8a3d">
            {n}
          </text>
          <text x="32" y="43.6" textAnchor="middle" fontFamily="Rubik, Segoe UI, system-ui, sans-serif" fontWeight="800" fontSize="36" fill="#ffd43b">
            {n}
          </text>
        </>
      )}
    </svg>
  );
}
