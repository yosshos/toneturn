// SPEC-SUNG-TIME §4.4 / §12.1: the app's own click blanks the microphone frames it can reach. A frame is stamped when
// it is analysed, about `latMs` after the sound was heard, and the click stays in the analysis window until the window
// has moved past it: so the blank is asymmetric, [heard + lat − 10, heard + lat + window + 30] ms. Pure.

/** Is a frame analysed at `framePerf` (performance.now() ms) within the blank of any click heard at `clicks`? */
export function blankedAt(framePerf: number, clicks: readonly number[], latMs: number, windowMs: number): boolean {
  for (const c of clicks) {
    const d = framePerf - (c + latMs);
    if (d >= -10 && d <= windowMs + 30) return true;
  }
  return false;
}
