"use client";

import { useEffect, useRef, useCallback } from "react";
import type { VoiceSegment, ElementContext } from "@/lib/web-tracker/types";

interface VoiceCaptureWebProps {
  isActive: boolean;
  /** Called when a voice segment is ready to buffer */
  onVoiceSegment: (segment: VoiceSegment) => void;
  /** Returns the current element selector from the iframe tracker */
  getCurrentElement: () => ElementContext;
  /** Returns current session time in ms */
  sessionTime: () => number;
}

/**
 * VoiceCaptureWeb — Voice/think-aloud capture via Web Speech API.
 *
 * Port of extension/src/modules/voice-capture.js.
 * Runs in the parent page (not inside the iframe).
 * Captures continuous speech, segments every 30 seconds.
 * Tags each segment with element selectors from the iframe tracker.
 *
 * Browser support:
 * - Chrome/Edge: Full SpeechRecognition API
 * - Firefox/Safari: Falls back to no voice (shows warning)
 */
export function VoiceCaptureWeb({
  isActive,
  onVoiceSegment,
  getCurrentElement,
  sessionTime,
}: VoiceCaptureWebProps) {
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const segmentRef = useRef<{
    startMs: number;
    transcript: string;
    contextAtStart: ElementContext;
    confidence: number;
    resultCount: number;
  } | null>(null);
  const activeRef = useRef(false);
  const segmentTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const SEGMENT_FLUSH_INTERVAL = 30_000; // 30 seconds

  // Flush current segment
  const flushSegment = useCallback(() => {
    const seg = segmentRef.current;
    if (!seg || !seg.transcript.trim()) return;

    const currentContext = getCurrentElement();
    const currentTime = sessionTime();

    const voiceSegment: VoiceSegment = {
      timestamp_start_ms: seg.startMs,
      timestamp_end_ms: currentTime,
      transcript: seg.transcript.trim(),
      sentiment: null, // Computed by Agent 2
      confidence: seg.resultCount > 0 ? seg.confidence / seg.resultCount : 0,
      element_selector_start: seg.contextAtStart.cursorSelector,
      element_selector_end: currentContext.cursorSelector,
      cursor_position_start: {
        x: seg.contextAtStart.cursorX,
        y: seg.contextAtStart.cursorY,
      },
      cursor_position_end: {
        x: currentContext.cursorX,
        y: currentContext.cursorY,
      },
      page_url: currentContext.pageUrl || "",
    };

    onVoiceSegment(voiceSegment);

    // Start new segment
    segmentRef.current = {
      startMs: currentTime,
      transcript: "",
      contextAtStart: getCurrentElement(),
      confidence: 0,
      resultCount: 0,
    };
  }, [getCurrentElement, sessionTime, onVoiceSegment]);

  // Start recognition
  const startRecognition = useCallback(() => {
    // Check browser support
    const SpeechRecognitionAPI =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      console.warn("[voice-capture-web] SpeechRecognition not supported in this browser");
      return;
    }

    const recognition = new (SpeechRecognitionAPI as new () => SpeechRecognition)();
    recognition.lang = "en-GB";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      if (!segmentRef.current) return;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          segmentRef.current.transcript += result[0].transcript + " ";
          segmentRef.current.confidence += result[0].confidence;
          segmentRef.current.resultCount++;
        }
      }
    };

    recognition.onend = () => {
      // Auto-restart if still active (handles silence timeout)
      if (activeRef.current) {
        try {
          recognition.start();
        } catch {
          // May fail if already started
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === "not-allowed") {
        console.warn("[voice-capture-web] Microphone permission denied");
        activeRef.current = false;
      } else if (event.error === "no-speech") {
        // Normal — just means silence, recognition auto-restarts
      } else {
        console.warn(`[voice-capture-web] Error: ${event.error}`);
      }
    };

    recognitionRef.current = recognition;

    // Initialize first segment
    segmentRef.current = {
      startMs: sessionTime(),
      transcript: "",
      contextAtStart: getCurrentElement(),
      confidence: 0,
      resultCount: 0,
    };

    try {
      recognition.start();
    } catch {
      console.warn("[voice-capture-web] Failed to start recognition");
    }

    // Set up periodic segment flushing
    segmentTimerRef.current = setInterval(flushSegment, SEGMENT_FLUSH_INTERVAL);
  }, [sessionTime, getCurrentElement, flushSegment]);

  // Stop recognition
  const stopRecognition = useCallback(() => {
    activeRef.current = false;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    if (segmentTimerRef.current) {
      clearInterval(segmentTimerRef.current);
      segmentTimerRef.current = null;
    }

    // Flush final segment
    flushSegment();
    segmentRef.current = null;
  }, [flushSegment]);

  // React to isActive changes
  useEffect(() => {
    if (isActive && !activeRef.current) {
      activeRef.current = true;
      startRecognition();
    } else if (!isActive && activeRef.current) {
      stopRecognition();
    }

    return () => {
      if (activeRef.current) {
        stopRecognition();
      }
    };
  }, [isActive, startRecognition, stopRecognition]);

  // This component has no visual output
  return null;
}
