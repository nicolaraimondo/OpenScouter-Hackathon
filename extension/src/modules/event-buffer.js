/**
 * EventBuffer — Batched event collection and flush.
 *
 * Collects events from all 3 capture streams into typed arrays.
 * Flushes to background.js every 30s, on step transition, or when
 * buffer exceeds MAX_BUFFER_SIZE.
 *
 * Background.js then POSTs batches to the platform API.
 */

import { sessionTime } from './session-clock.js';

const buffers = {
  session_events: [],
  face_signals: [],
  voice_segments: [],
};

const FLUSH_INTERVAL_MS = 30000;
const MAX_BUFFER_SIZE = 500;

let flushTimer = null;

export function startBuffering() {
  flushTimer = setInterval(flush, FLUSH_INTERVAL_MS);
}

export function stopBuffering() {
  clearInterval(flushTimer);
  flushTimer = null;
}

/** Push a session event (cursor, click, scroll, rage_click, hover, flag, etc.) */
export function pushEvent(eventType, data) {
  buffers.session_events.push({
    event_type: eventType,
    timestamp_ms: data.timestamp_ms || sessionTime(),
    page_url: data.page_url || window.location.href,
    element_selector: data.element_selector || null,
    data,
  });
  checkOverflow();
}

/** Push a DeepFace emotion signal */
export function pushFaceSignal(signal) {
  buffers.face_signals.push(signal);
  checkOverflow();
}

/** Push a voice transcript segment */
export function pushVoiceSegment(segment) {
  buffers.voice_segments.push(segment);
}

function checkOverflow() {
  if (
    buffers.session_events.length >= MAX_BUFFER_SIZE ||
    buffers.face_signals.length >= MAX_BUFFER_SIZE
  ) {
    flush();
  }
}

/** Flush all buffers to background service worker. Returns a promise. */
export function flush() {
  return new Promise((resolve) => {
    const payload = {
      session_events: buffers.session_events.splice(0),
      face_signals: buffers.face_signals.splice(0),
      voice_segments: buffers.voice_segments.splice(0),
    };

    const total =
      payload.session_events.length +
      payload.face_signals.length +
      payload.voice_segments.length;

    if (total === 0) { resolve(); return; }

    chrome.runtime.sendMessage(
      { type: 'FLUSH_BATCH', payload },
      (response) => {
        if (chrome.runtime.lastError || !response?.success) {
          // Re-queue failed events for retry
          buffers.session_events.unshift(...payload.session_events);
          buffers.face_signals.unshift(...payload.face_signals);
          buffers.voice_segments.unshift(...payload.voice_segments);
        }
        resolve();
      }
    );
  });
}

/** Returns current buffer sizes for debugging */
export function getBufferStats() {
  return {
    events: buffers.session_events.length,
    facial: buffers.face_signals.length,
    voice: buffers.voice_segments.length,
  };
}
