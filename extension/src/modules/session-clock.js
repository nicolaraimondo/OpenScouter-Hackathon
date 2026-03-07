/**
 * SessionClock — Unified session-relative timestamps.
 * All capture streams use this for consistent time correlation.
 * Uses performance.now() for sub-millisecond accuracy.
 */

let sessionStartPerf = 0;
let paused = false;
let pauseOffset = 0;
let pauseStartPerf = 0;

export function startClock() {
  sessionStartPerf = performance.now();
  paused = false;
  pauseOffset = 0;
}

/** Resume clock with a known elapsed time (for re-injection after navigation) */
export function resumeClock(elapsedMs) {
  sessionStartPerf = performance.now() - elapsedMs;
  paused = false;
  pauseOffset = 0;
}

/** Returns session-relative time in milliseconds */
export function sessionTime() {
  if (paused) {
    return Math.round(pauseStartPerf - sessionStartPerf - pauseOffset);
  }
  return Math.round(performance.now() - sessionStartPerf - pauseOffset);
}

export function pause() {
  if (!paused) {
    paused = true;
    pauseStartPerf = performance.now();
  }
}

export function resume() {
  if (paused) {
    pauseOffset += performance.now() - pauseStartPerf;
    paused = false;
  }
}

export function isPaused() {
  return paused;
}
