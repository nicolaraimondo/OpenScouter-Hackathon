/**
 * Shared types for the web-based tracker.
 * Matches the data formats used by the Chrome extension and expected by the API.
 */

export interface TrackerEvent {
  event_type: string;
  timestamp_ms: number;
  page_url: string;
  element_selector?: string;
  // All other fields stored in a flat object (matches extension format)
  [key: string]: unknown;
}

export interface FaceSignal {
  timestamp: number; // seconds (session-relative ms / 1000)
  emotions: {
    angry: number;
    disgust: number;
    fear: number;
    happy: number;
    sad: number;
    surprise: number;
    neutral: number;
  };
  dominant_emotion: string;
  element_selector: string;
}

export interface VoiceSegment {
  timestamp_start_ms: number;
  timestamp_end_ms: number;
  transcript: string;
  sentiment: string | null;
  confidence: number;
  element_selector_start: string;
  element_selector_end: string;
  cursor_position_start: { x: number; y: number };
  cursor_position_end: { x: number; y: number };
  page_url: string;
}

export interface ElementContext {
  cursorX: number;
  cursorY: number;
  cursorSelector: string;
  pageUrl: string;
}

export interface StreamStatus {
  interactions: boolean;
  facial: boolean;
  voice: boolean;
}

export interface TrackerMessage {
  type: string;
  sessionId?: string;
  events?: TrackerEvent[];
  context?: ElementContext;
}
