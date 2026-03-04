/**
 * VoiceCapture — Stream 2: Think-aloud voice capture with element correlation.
 *
 * Two-stage pipeline:
 * 1. Web Speech API (SpeechRecognition) for real-time transcription in-browser
 * 2. MediaRecorder for audio chunks (30s segments in audio/webm)
 *
 * Each transcript segment is tagged with the page element under cursor
 * at both the start and end of the segment, enabling correlation between
 * what the tester said and what they were looking at.
 */

import { getContext } from './element-context.js';
import { pushVoiceSegment } from './event-buffer.js';
import { sessionTime, isPaused } from './session-clock.js';

let recognition = null;
let audioStream = null;
let segmentInterval = null;
let isRunning = false;

let currentSegment = {
  startMs: 0,
  transcript: '',
  interimTranscript: '',
  contextAtStart: null,
  confidence: 0,
  resultCount: 0,
};

export async function start() {
  // Get microphone access
  audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });

  // Start SpeechRecognition
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    console.warn('Latch: Web Speech API not available in this browser');
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-GB'; // UK English default; can be configured
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    if (isPaused()) return;

    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalText += result[0].transcript + ' ';
        currentSegment.confidence += result[0].confidence;
        currentSegment.resultCount++;
      }
    }
    if (finalText.trim()) {
      currentSegment.transcript += finalText.trim() + ' ';
    }
  };

  recognition.onerror = (event) => {
    // 'no-speech' is expected during silent periods; don't log it
    if (event.error !== 'no-speech') {
      console.warn('Latch: SpeechRecognition error:', event.error);
    }
  };

  recognition.onend = () => {
    // Auto-restart if still running (SpeechRecognition stops after silence)
    if (isRunning && audioStream?.active) {
      try {
        recognition.start();
      } catch (_) {
        // May throw if already started
      }
    }
  };

  isRunning = true;
  recognition.start();
  beginNewSegment();

  // Start audio recording via offscreen document
  chrome.runtime.sendMessage({ type: 'START_AUDIO_RECORDING' });

  // Flush segments every 30 seconds
  segmentInterval = setInterval(flushSegment, 30000);
}

function beginNewSegment() {
  currentSegment = {
    startMs: sessionTime(),
    transcript: '',
    interimTranscript: '',
    contextAtStart: getContext(),
    confidence: 0,
    resultCount: 0,
  };
}

function flushSegment() {
  if (!currentSegment.transcript.trim()) {
    // No speech in this segment; just start a new one
    beginNewSegment();
    return;
  }

  const endMs = sessionTime();
  const contextAtEnd = getContext();
  const avgConfidence =
    currentSegment.resultCount > 0
      ? Math.round(
          (currentSegment.confidence / currentSegment.resultCount) * 1000
        ) / 1000
      : 0.5;

  pushVoiceSegment({
    timestamp_start_ms: currentSegment.startMs,
    timestamp_end_ms: endMs,
    transcript: currentSegment.transcript.trim(),
    sentiment: null, // computed server-side by Agent 2's LLM
    confidence: Math.min(avgConfidence, 1),
    element_selector_start: currentSegment.contextAtStart.cursorSelector,
    element_selector_end: contextAtEnd.cursorSelector,
    cursor_position_start: {
      x: currentSegment.contextAtStart.cursorX,
      y: currentSegment.contextAtStart.cursorY,
    },
    cursor_position_end: {
      x: contextAtEnd.cursorX,
      y: contextAtEnd.cursorY,
    },
    page_url: contextAtEnd.pageUrl,
  });

  beginNewSegment();
}

export function stop() {
  isRunning = false;
  flushSegment(); // flush final segment
  clearInterval(segmentInterval);

  try {
    recognition?.stop();
  } catch (_) {}
  recognition = null;

  audioStream?.getTracks().forEach((t) => t.stop());
  audioStream = null;

  chrome.runtime.sendMessage({ type: 'STOP_AUDIO_RECORDING' });
}

/** Returns whether voice capture is actively running */
export function isActive() {
  return isRunning;
}
