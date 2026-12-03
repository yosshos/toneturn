// SPEC-SUNG-TIME §12.5 / §16.2: the run review rungs live on this device (a new device starts again at 60 %).

import { parseRunRungs, type RunRungs } from '../engine/runRung';

export const RUN_RUNG_KEY = 'toneturn.runRung.v1';

export function loadRunRungs(): RunRungs {
  try {
    return parseRunRungs(JSON.parse(localStorage.getItem(RUN_RUNG_KEY) ?? '{}'));
  } catch {
    return {};
  }
}

export function saveRunRungs(r: RunRungs): void {
  try {
    localStorage.setItem(RUN_RUNG_KEY, JSON.stringify(r));
  } catch {
    /* private mode */
  }
}
