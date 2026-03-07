/**
 * Latch Extension — Content Script (Orchestrator)
 *
 * Entry point for Tester Mode. Injected programmatically by background.js
 * only when a testing session is active.
 *
 * Initializes and coordinates all capture modules:
 * - Stream 1: Cursor/mouse tracking with element correlation
 * - Stream 2: Voice/think-aloud capture with element tagging
 * - Stream 3: FaceMesh facial expression with gaze-to-element mapping
 * - Floating toolbar for session controls
 * - Batched event buffer with 30s flush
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
import * as BriefingOverlay from './modules/briefing-overlay.js';
import * as NotesReviewOverlay from './modules/notes-review-overlay.js';

// --- Error Boundary: wrap all runtime logic ---
try {
  init();
} catch (err) {
  console.error('Latch: Fatal error, extension disabled on this page:', err);
}

function init() {
  // Guard against duplicate injection
  if (window.__latchInjected) return;
  window.__latchInjected = true;

  console.log('Latch: Content script loaded on', window.location.href);

  let isActive = false;
  let sessionConfig = null;

  // Check for existing active session first (e.g., navigating between pages during a test)
  // Only detect URL params if NO session is already running — prevents briefing overlay re-trigger
  chrome.runtime.sendMessage({ type: 'GET_SESSION' }, (response) => {
    if (chrome.runtime.lastError) {
      // No active session, try URL param detection
      detectSessionParams();
      return;
    }
    if (response?.session) {
      startTesterMode({ ...response.session, currentStep: response.session.currentStep || 0 });
    } else {
      detectSessionParams();
    }
  });

  // Listen for session start/stop from background
  chrome.runtime.onMessage.addListener((message) => {
    try {
      if (message.type === 'SESSION_STARTED') {
        startTesterMode({
          sessionId: message.sessionId,
          steps: message.steps || [],
          targetUrl: message.targetUrl,
          apiUrl: message.apiUrl,
          voiceEnabled: message.voiceEnabled,
          faceEnabled: message.faceEnabled,
          sessionToken: message.sessionToken || null,
          currentStep: message.currentStep || 0,
          browseMode: message.browseMode || false,
        });
      } else if (message.type === 'SESSION_CONTINUE') {
        resumeTesterMode({
          sessionId: message.sessionId,
          steps: message.steps || [],
          targetUrl: message.targetUrl,
          apiUrl: message.apiUrl,
          voiceEnabled: message.voiceEnabled,
          faceEnabled: message.faceEnabled,
          sessionToken: message.sessionToken || null,
          currentStep: message.currentStep || 0,
          browseMode: message.browseMode || false,
          elapsedMs: message.elapsedMs || 0,
        });
      } else if (message.type === 'SESSION_STOPPED') {
        stopTesterMode();
      } else if (message.type === 'UPDATE_STEP') {
        Toolbar.updateStep(message.stepIndex, message.totalSteps);
      } else if (message.type === 'INIT_FROM_BACKGROUND') {
        initFromBackground(message);
      }
    } catch (err) {
      console.error('Latch: Error handling message:', err);
    }
  });

  /**
   * Self-detect _os_session and _os_token URL params.
   * This runs directly in the content script (most reliable — no service worker dependency).
   */
  function detectSessionParams() {
    try {
      const url = new URL(window.location.href);
      const sessionId = url.searchParams.get('_os_session');
      const token = url.searchParams.get('_os_token');

      if (!sessionId || !token) return;

      console.log('Latch: Detected session params', { sessionId, token: token.slice(0, 8) + '...' });

      // Determine API URL from storage or default
      chrome.storage.local.get('latch_api_url', (result) => {
        if (chrome.runtime.lastError) {
          console.error('Latch: storage error', chrome.runtime.lastError);
          return;
        }
        const apiUrl = result.latch_api_url || 'https://www.openscouter.com';

        // Ask background to fetch session details (handles CORS properly from SW)
        chrome.runtime.sendMessage(
          { type: 'FETCH_SESSION_DETAILS', sessionId, token, apiUrl },
          (response) => {
            if (chrome.runtime.lastError) {
              console.error('Latch: Failed to fetch session details', chrome.runtime.lastError);
              BriefingOverlay.showError('Could not connect to Latch service. Please reload.');
              return;
            }

            if (!response?.success) {
              console.error('Latch: Session details error', response?.error);
              BriefingOverlay.showError(response?.error || 'Could not load session details');
              return;
            }

            console.log('Latch: Session details received, showing briefing');
            showBriefing(sessionId, token, apiUrl, { ...response.data, apiUrl });
          }
        );
      });
    } catch (err) {
      console.error('Latch: detectSessionParams error', err);
    }
  }

  /**
   * Show the briefing overlay and wire up start/decline actions.
   */
  function showBriefing(sessionId, token, apiUrl, sessionDetails) {
    BriefingOverlay.show(
      sessionDetails,
      // onStart
      (details) => {
        const config = {
          sessionId: details.session_id || sessionId,
          apiUrl: details.apiUrl || apiUrl,
          steps: details.tasks || [],
          targetUrl: details.target_url,
          jobTitle: details.job_title,
          payAmount: details.pay_amount,
        };

        chrome.runtime.sendMessage({
          type: 'START_SESSION',
          sessionId: config.sessionId,
          apiUrl: config.apiUrl,
          steps: config.steps,
          targetUrl: config.targetUrl,
          jobTitle: config.jobTitle,
          payAmount: config.payAmount,
          sessionToken: token,
          voiceEnabled: details._voiceEnabled !== false,
          faceEnabled: details._faceEnabled !== false,
        });
      },
      // onDecline
      () => {
        console.log('Latch: Tester declined the session');
      }
    );
  }

  /**
   * Initialize session when background.js sends session details directly.
   * Fallback path — primary detection is now in detectSessionParams().
   */
  function initFromBackground(message) {
    // Skip if session already active or briefing already shown by session-detect.js
    if (isActive || document.getElementById('latch-briefing-root')) return;
    const { sessionId, token, apiUrl, sessionDetails } = message;
    showBriefing(sessionId, token, apiUrl, sessionDetails);
  }

  // --- Tester Mode Lifecycle ---

  async function startTesterMode(session) {
    if (isActive) return;
    isActive = true;
    sessionConfig = session;

    SessionClock.startClock();
    EventBuffer.startBuffering();
    CursorTracker.start();

    Toolbar.mount({
      totalSteps: session.steps?.length || 0,
      currentStep: session.currentStep || 0,
      tasks: session.steps || [],
      browseMode: session.browseMode || false,
      onEnd: () => {
        // stopTesterMode handles the entire end-of-session flow:
        // notes review → feedback → then finally clears background session state
        stopTesterMode();
      },
    });

    if (session.voiceEnabled !== false) {
      try {
        await VoiceCapture.start();
      } catch (err) {
        console.warn('Latch: Voice capture unavailable:', err.message);
      }
    }

    if (session.faceEnabled !== false) {
      try {
        await FaceTracker.start();
      } catch (err) {
        console.warn('Latch: Face tracking unavailable:', err.message);
      }
    }

    EventBuffer.pushEvent('session_start', {
      streams: {
        cursor: true,
        voice: VoiceCapture.isActive(),
        face: FaceTracker.isActive(),
      },
      page_url: window.location.href,
      user_agent: navigator.userAgent,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      timestamp_ms: SessionClock.sessionTime(),
    });
  }

  async function resumeTesterMode(session) {
    // Re-activate capture modules after navigation without resetting clock/toolbar
    isActive = true;
    sessionConfig = session;

    SessionClock.resumeClock(session.elapsedMs || 0);
    EventBuffer.startBuffering();
    CursorTracker.start();

    Toolbar.mount({
      totalSteps: session.steps?.length || 0,
      currentStep: session.currentStep || 0,
      tasks: session.steps || [],
      browseMode: session.browseMode || false,
      onEnd: () => {
        stopTesterMode();
      },
    });

    if (session.voiceEnabled !== false) {
      try {
        await VoiceCapture.start();
      } catch (err) {
        console.warn('Latch: Voice capture unavailable:', err.message);
      }
    }

    if (session.faceEnabled !== false) {
      try {
        await FaceTracker.start();
      } catch (err) {
        console.warn('Latch: Face tracking unavailable:', err.message);
      }
    }

    EventBuffer.pushEvent('navigation', {
      page_url: window.location.href,
      timestamp_ms: SessionClock.sessionTime(),
    });
  }

  async function stopTesterMode() {
    if (!isActive) return;
    isActive = false;

    const finishedSession = sessionConfig;

    // 1. Stop all capture modules immediately
    CursorTracker.stop();
    VoiceCapture.stop();
    FaceTracker.stop();
    EventBuffer.stopBuffering();
    Toolbar.unmount();

    sessionConfig = null;

    if (!finishedSession) return;

    // 2. Flush remaining events — await to ensure all data is uploaded before analysis
    try {
      await EventBuffer.flush();
    } catch (err) {
      console.warn('Latch: Final flush failed:', err);
    }

    // 3. Complete the session (mark as completed in DB)
    chrome.runtime.sendMessage({
      type: 'COMPLETE_SESSION',
      durationSeconds: Math.round((Date.now() - (finishedSession.startedAt || Date.now())) / 1000),
    }, () => {
      // Fire and forget — don't block the flow
      if (chrome.runtime.lastError) {
        console.warn('Latch: COMPLETE_SESSION callback error:', chrome.runtime.lastError.message);
      }
    });

    // 4. Show loading spinner with live timer while waiting for AI notes
    NotesReviewOverlay.showLoading();

    // 5. Await AI analysis directly (returns notes in ~6s)
    console.log('Latch: Triggering AI analysis for session', finishedSession.sessionId);
    const analyzeStart = Date.now();

    const analyzePromise = new Promise((resolve) => {
      chrome.runtime.sendMessage({
        type: 'ANALYZE_SESSION',
        sessionId: finishedSession.sessionId,
        apiUrl: finishedSession.apiUrl,
        sessionToken: finishedSession.sessionToken,
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.warn('Latch: ANALYZE_SESSION error:', chrome.runtime.lastError.message);
          resolve(null);
        } else {
          resolve(response);
        }
      });
    });

    const analyzeResponse = await analyzePromise;
    const elapsed = ((Date.now() - analyzeStart) / 1000).toFixed(1);

    // Check if analyze returned notes directly
    const directNotes = (analyzeResponse?.data?.notes || []).filter((n) => n.author_type === 'ai');
    if (directNotes.length > 0) {
      console.log(`Latch: Got ${directNotes.length} AI notes directly in ${elapsed}s`);
      NotesReviewOverlay.showDone(elapsed);
      setTimeout(() => showNotesReview(directNotes, finishedSession), 800);
      return;
    }

    // 6. Fallback: poll for notes (in case analyze didn't return them inline)
    console.log(`Latch: No inline notes after ${elapsed}s, falling back to polling`);
    const MAX_ATTEMPTS = 12;
    const POLL_INTERVAL = 2000;
    let attempts = 0;

    function pollForNotes() {
      chrome.runtime.sendMessage(
        {
          type: 'FETCH_SESSION_NOTES',
          sessionId: finishedSession.sessionId,
          apiUrl: finishedSession.apiUrl,
          sessionToken: finishedSession.sessionToken,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            console.warn('Latch: Poll error:', chrome.runtime.lastError.message);
          }

          const allNotes = (response?.notes || []);
          const aiNotes = allNotes.filter((n) => n.author_type === 'ai');
          console.log(`Latch: Poll ${attempts + 1}/${MAX_ATTEMPTS} — ${aiNotes.length} AI notes found`);

          if (aiNotes.length > 0) {
            const totalElapsed = ((Date.now() - analyzeStart) / 1000).toFixed(1);
            NotesReviewOverlay.showDone(totalElapsed);
            setTimeout(() => showNotesReview(aiNotes, finishedSession), 800);
          } else if (++attempts < MAX_ATTEMPTS) {
            setTimeout(pollForNotes, POLL_INTERVAL);
          } else {
            console.log('Latch: AI notes timeout, ending session');
            NotesReviewOverlay.unmount();
            chrome.runtime.sendMessage({ type: 'STOP_SESSION' });
          }
        }
      );
    }

    // Start first poll immediately (analyze already waited)
    pollForNotes();
  }

  /**
   * Show the Notes Review overlay with AI-generated notes.
   * Extracted to keep stopTesterMode readable.
   */
  function showNotesReview(aiNotes, finishedSession) {
    NotesReviewOverlay.show(
      aiNotes,
      // onConfirm: save any edits/additions, then end session
      (changes) => {
        if (changes.updates.length > 0 || changes.additions.length > 0) {
          chrome.runtime.sendMessage({
            type: 'UPDATE_SESSION_NOTES',
            sessionId: finishedSession.sessionId,
            apiUrl: finishedSession.apiUrl,
            sessionToken: finishedSession.sessionToken,
            updates: changes.updates,
            additions: changes.additions,
          });
        }
        chrome.runtime.sendMessage({ type: 'STOP_SESSION' });
      },
      // onSkip: end session without saving changes
      () => {
        chrome.runtime.sendMessage({ type: 'STOP_SESSION' });
      }
    );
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
}
