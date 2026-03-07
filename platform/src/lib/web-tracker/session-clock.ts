/**
 * Session Clock — Unified timestamp system for the web-based tracker.
 *
 * Port of extension/src/modules/session-clock.js.
 * Uses performance.now() for sub-millisecond accuracy.
 * All timestamps are session-relative (0 = session start).
 */

let startMs = 0;
let pausedAt = 0;
let totalPausedMs = 0;
let paused = false;
let started = false;

export function startClock(): void {
  startMs = performance.now();
  pausedAt = 0;
  totalPausedMs = 0;
  paused = false;
  started = true;
}

export function sessionTime(): number {
  if (!started) return 0;
  if (paused) return Math.round(pausedAt - startMs - totalPausedMs);
  return Math.round(performance.now() - startMs - totalPausedMs);
}

export function pause(): void {
  if (!started || paused) return;
  paused = true;
  pausedAt = performance.now();
}

export function resume(): void {
  if (!started || !paused) return;
  totalPausedMs += performance.now() - pausedAt;
  paused = false;
}

export function isPaused(): boolean {
  return paused;
}

export function isStarted(): boolean {
  return started;
}

export function reset(): void {
  startMs = 0;
  pausedAt = 0;
  totalPausedMs = 0;
  paused = false;
  started = false;
}
