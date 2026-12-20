// The daily allocation's floors (DA §1), in minutes: the least an area is given in a session. One module so the planner
// (areaMap.ts daRow) and the running workout (workout2.ts blockFloorMin) read the same numbers: a block that has less
// than its floor left is never started on its own (it joins its neighbour).

export const DA_FLOOR = {
  /** A classical Repertoire (a piece) area. */
  piece: 4,
  /** By ear and Sight-reading. */
  light: 2,
  /** Every other content area (improvisation included). */
  content: 3,
} as const;
