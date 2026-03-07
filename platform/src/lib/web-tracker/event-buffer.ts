/**
 * Event Buffer — Batches and flushes events to the platform API.
 *
 * Port of extension/src/modules/event-buffer.js.
 * Uses fetch() instead of chrome.runtime.sendMessage.
 * Flushes every 30 seconds OR when buffer exceeds 500 items.
 * Parallel POST to 3 API endpoints.
 * Retry on failure (re-queue to buffer front).
 */

import type { TrackerEvent, FaceSignal, VoiceSegment } from "./types";

const FLUSH_INTERVAL_MS = 30_000;
const MAX_BUFFER_SIZE = 500;
const MIN_FLUSH_INTERVAL_MS = 5_000;

interface BufferState {
  sessionEvents: TrackerEvent[];
  faceSignals: FaceSignal[];
  voiceSegments: VoiceSegment[];
}

let buffers: BufferState = {
  sessionEvents: [],
  faceSignals: [],
  voiceSegments: [],
};

let sessionId = "";
let sessionToken = "";
let apiBaseUrl = "";
let flushIntervalId: ReturnType<typeof setInterval> | null = null;
let lastFlushTime = 0;
let isFlushing = false;

/**
 * Initialize the event buffer with session credentials.
 */
export function initBuffer(
  id: string,
  token: string,
  baseUrl: string = ""
): void {
  sessionId = id;
  sessionToken = token;
  apiBaseUrl = baseUrl;

  // Start periodic flush
  if (flushIntervalId) clearInterval(flushIntervalId);
  flushIntervalId = setInterval(flush, FLUSH_INTERVAL_MS);
}

/**
 * Push an interaction event to the buffer.
 */
export function pushSessionEvent(event: TrackerEvent): void {
  buffers.sessionEvents.push(event);
  if (buffers.sessionEvents.length >= MAX_BUFFER_SIZE) {
    flush();
  }
}

/**
 * Push multiple interaction events (from iframe postMessage batch).
 */
export function pushSessionEvents(events: TrackerEvent[]): void {
  buffers.sessionEvents.push(...events);
  if (buffers.sessionEvents.length >= MAX_BUFFER_SIZE) {
    flush();
  }
}

/**
 * Push a facial emotion signal.
 */
export function pushFaceSignal(signal: FaceSignal): void {
  buffers.faceSignals.push(signal);
  if (buffers.faceSignals.length >= MAX_BUFFER_SIZE) {
    flush();
  }
}

/**
 * Push a voice transcript segment.
 */
export function pushVoiceSegment(segment: VoiceSegment): void {
  buffers.voiceSegments.push(segment);
}

/**
 * Get current buffer sizes (for UI status indicators).
 */
export function getBufferSizes(): { events: number; face: number; voice: number } {
  return {
    events: buffers.sessionEvents.length,
    face: buffers.faceSignals.length,
    voice: buffers.voiceSegments.length,
  };
}

/**
 * Flush all buffered data to the API.
 * Called on timer, buffer overflow, and session end.
 */
export async function flush(): Promise<void> {
  // Rate limit
  const now = Date.now();
  if (now - lastFlushTime < MIN_FLUSH_INTERVAL_MS && !isFlushing) {
    return;
  }
  if (isFlushing) return;

  isFlushing = true;
  lastFlushTime = now;

  // Splice out current data
  const events = buffers.sessionEvents.splice(0);
  const faceSignals = buffers.faceSignals.splice(0);
  const voiceSegments = buffers.voiceSegments.splice(0);

  // Skip if nothing to send
  if (events.length === 0 && faceSignals.length === 0 && voiceSegments.length === 0) {
    isFlushing = false;
    return;
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (sessionToken) {
    headers["Authorization"] = `Bearer ${sessionToken}`;
  }

  // Parallel POST to 3 endpoints
  const promises: Promise<boolean>[] = [];

  if (events.length > 0) {
    promises.push(
      postData(`${apiBaseUrl}/api/sessions/events`, {
        session_id: sessionId,
        events,
      }, headers).catch(() => {
        // Re-queue on failure
        buffers.sessionEvents.unshift(...events);
        return false;
      })
    );
  }

  if (faceSignals.length > 0) {
    promises.push(
      postData(`${apiBaseUrl}/api/sessions/facial`, {
        session_id: sessionId,
        signals: faceSignals,
      }, headers).catch(() => {
        buffers.faceSignals.unshift(...faceSignals);
        return false;
      })
    );
  }

  if (voiceSegments.length > 0) {
    promises.push(
      postData(`${apiBaseUrl}/api/sessions/voice`, {
        session_id: sessionId,
        segments: voiceSegments,
      }, headers).catch(() => {
        buffers.voiceSegments.unshift(...voiceSegments);
        return false;
      })
    );
  }

  await Promise.allSettled(promises);
  isFlushing = false;
}

/**
 * Stop the buffer (call on session end). Flushes remaining data.
 */
export async function stopBuffer(): Promise<void> {
  if (flushIntervalId) {
    clearInterval(flushIntervalId);
    flushIntervalId = null;
  }
  // Force flush remaining data (bypass rate limit)
  lastFlushTime = 0;
  await flush();
}

/**
 * Reset the buffer (clear all data without flushing).
 */
export function resetBuffer(): void {
  if (flushIntervalId) {
    clearInterval(flushIntervalId);
    flushIntervalId = null;
  }
  buffers = {
    sessionEvents: [],
    faceSignals: [],
    voiceSegments: [],
  };
  isFlushing = false;
}

// ─── Internal ───

async function postData(
  url: string,
  body: Record<string, unknown>,
  headers: Record<string, string>
): Promise<boolean> {
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    console.warn(`[event-buffer] POST ${url} failed: ${response.status}`);
    throw new Error(`HTTP ${response.status}`);
  }
  return true;
}
