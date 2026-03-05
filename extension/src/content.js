/**
 * Latch Extension — Content Script (Orchestrator)
 *
 * Entry point for Tester Mode. Initializes and coordinates all capture modules:
 * - Stream 1: Cursor/mouse tracking with element correlation
 * - Stream 2: Voice/think-aloud capture with element tagging
 * - Stream 3: FaceMesh facial expression with gaze-to-element mapping
 * - Floating toolbar for session controls
 * - Batched event buffer with 30s flush
 *
 * Each data point from every stream is correlated with the specific
 * page element that caused it, via the shared ElementContext singleton.
 *
 * Graceful degradation: if camera or mic permissions are denied,
 * the session continues with the available streams.
 */

import * as SessionClock from './modules/session-clock.js';
import * as EventBuffer from './modules/event-buffer.js';
import * as CursorTracker from './modules/cursor-tracker.js';
import * as VoiceCapture from './modules/voice-capture.js';
import * as FaceTracker from './modules/face-tracker.js';
import * as Toolbar from './modules/toolbar.js';
import { detectSessionParams, fetchSessionDetails } from './modules/session-detector.js';
import * as BriefingOverlay from './modules/briefing-overlay.js';
import * as FeedbackOverlay from './modules/feedback-overlay.js';

let isActive = false;
let sessionConfig = null;

// --- Session Detection ---

// 1. Check URL for session params (from /go/{id} redirect)
const sessionParams = detectSessionParams();
if (sessionParams) {
  initFromSessionLink(sessionParams.sessionId, sessionParams.token);
}

// 2. Check for existing active session (e.g., navigating between pages during a test)
if (!sessionParams) {
  chrome.runtime.sendMessage({ type: 'GET_SESSION' }, (response) => {
    if (chrome.runtime.lastError) return;
    if (response?.session) {
      startTesterMode(response.session);
    }
  });
}

// Listen for session start/stop from background
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'SESSION_STARTED') {
    startTesterMode({
      sessionId: message.sessionId,
      steps: message.steps || [],
      targetUrl: message.targetUrl,
      apiUrl: message.apiUrl,
    });
  } else if (message.type === 'SESSION_STOPPED') {
    stopTesterMode();
  } else if (message.type === 'UPDATE_STEP') {
    Toolbar.updateStep(message.stepIndex, message.totalSteps);
  }
});

/**
 * Initialize session from a /go/{id} redirect link.
 * Shows loading -> fetches details -> shows briefing -> starts on confirmation.
 */
async function initFromSessionLink(sessionId, token) {
  BriefingOverlay.showLoading();

  try {
    const details = await fetchSessionDetails(sessionId, token);

    BriefingOverlay.show(
      details,
      // onStart
      (sessionDetails) => {
        const config = {
          sessionId: sessionDetails.session_id,
          apiUrl: sessionDetails.apiUrl,
          steps: sessionDetails.tasks || [],
          targetUrl: sessionDetails.target_url,
          jobTitle: sessionDetails.job_title,
          payAmount: sessionDetails.pay_amount,
        };

        // Tell background to start session (notifies all tabs)
        chrome.runtime.sendMessage({
          type: 'START_SESSION',
          sessionId: config.sessionId,
          apiUrl: config.apiUrl,
          steps: config.steps,
          targetUrl: config.targetUrl,
          jobTitle: config.jobTitle,
          payAmount: config.payAmount,
          sessionToken: token,
        });
      },
      // onDecline
      () => {
        console.log('Latch: Tester declined the session');
      }
    );
  } catch (err) {
    BriefingOverlay.showError(err.message || 'Could not load session details');
  }
}

// --- Tester Mode Lifecycle ---

async function startTesterMode(session) {
  if (isActive) return;
  isActive = true;
  sessionConfig = session;

  // 1. Start session clock (must be first — everything depends on timestamps)
  SessionClock.startClock();

  // 2. Start event buffer for batched uploads
  EventBuffer.startBuffering();

  // 3. Start cursor tracking (no permissions needed, always works)
  CursorTracker.start();

  // 4. Mount floating toolbar with task list
  Toolbar.mount({
    totalSteps: session.steps?.length || 0,
    currentStep: 0,
    tasks: session.steps || [],
    onEnd: () => {
      stopTesterMode();
      chrome.runtime.sendMessage({ type: 'STOP_SESSION' });
    },
  });

  // 5. Start voice capture (needs microphone — may fail gracefully)
  try {
    await VoiceCapture.start();
    console.log('Latch: Voice capture active');
  } catch (err) {
    console.warn('Latch: Voice capture unavailable:', err.message);
    // Session continues without voice data
  }

  // 6. Start face tracking (needs camera + MediaPipe load — may fail gracefully)
  try {
    await FaceTracker.start();
    console.log('Latch: Face tracking active');
  } catch (err) {
    console.warn('Latch: Face tracking unavailable:', err.message);
    // Session continues without facial expression data
  }

  // Emit session start event
  EventBuffer.pushEvent('session_start', {
    streams: {
      cursor: true,
      voice: VoiceCapture.isActive(),
      face: FaceTracker.isActive(),
    },
    user_agent: navigator.userAgent,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
    },
    timestamp_ms: SessionClock.sessionTime(),
  });

  console.log('Latch: Tester Mode active — capturing data');
}

function stopTesterMode() {
  if (!isActive) return;
  isActive = false;

  const finishedSession = sessionConfig;

  // Stop all capture streams
  CursorTracker.stop();
  VoiceCapture.stop();
  FaceTracker.stop();

  // Final buffer flush
  EventBuffer.stopBuffering();

  // Remove toolbar
  Toolbar.unmount();

  sessionConfig = null;
  console.log('Latch: Tester Mode ended');

  // Show feedback overlay instead of just ending
  if (finishedSession) {
    FeedbackOverlay.show(finishedSession, (feedback) => {
      // Feedback submitted — send to background for API upload
      chrome.runtime.sendMessage({
        type: 'SUBMIT_FEEDBACK',
        sessionId: finishedSession.sessionId,
        apiUrl: finishedSession.apiUrl,
        feedback,
      });
    });
  }
}

// --- SPA Navigation Tracking ---

const originalPushState = history.pushState;
history.pushState = function (...args) {
  originalPushState.apply(this, args);
  if (isActive) {
    EventBuffer.pushEvent('navigation', {
      navigation_type: 'pushstate',
      url: window.location.href,
      timestamp_ms: SessionClock.sessionTime(),
    });
  }
};

window.addEventListener('popstate', () => {
  if (isActive) {
    EventBuffer.pushEvent('navigation', {
      navigation_type: 'popstate',
      url: window.location.href,
      timestamp_ms: SessionClock.sessionTime(),
    });
  }
});

// --- Error Tracking ---

window.addEventListener('error', (e) => {
  if (!isActive) return;
  EventBuffer.pushEvent('error', {
    message: e.message,
    filename: e.filename,
    lineno: e.lineno,
    timestamp_ms: SessionClock.sessionTime(),
  });
});

window.addEventListener('unhandledrejection', (e) => {
  if (!isActive) return;
  EventBuffer.pushEvent('error', {
    message: e.reason?.message || String(e.reason),
    type: 'unhandled_rejection',
    timestamp_ms: SessionClock.sessionTime(),
  });
});
