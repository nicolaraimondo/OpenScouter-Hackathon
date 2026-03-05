/**
 * Latch Extension — Background Service Worker
 *
 * Manages session state, relays batched events from content script
 * to the OpenScouter platform API, handles screenshot capture,
 * and manages the offscreen document for audio recording.
 *
 * Message types:
 * - START_SESSION / STOP_SESSION / GET_SESSION: session lifecycle
 * - FLUSH_BATCH: batched event upload (session_events + facial + voice)
 * - FETCH_SESSION_DETAILS: fetch session config from platform API (token auth)
 * - COMPLETE_SESSION: mark session as completed in API
 * - SUBMIT_FEEDBACK: post-session feedback from extension overlay
 * - LATCH_GUIDE_CHAT: AI chat from extension mini-chat
 * - CAPTURE_SCREENSHOT: tab screenshot for flag workflow
 * - START_AUDIO_RECORDING / STOP_AUDIO_RECORDING: offscreen doc relay
 * - AUDIO_CHUNK_READY: audio blob from offscreen doc (for future upload)
 */

let activeSession = null;
let offscreenCreated = false;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    // --- Session Lifecycle ---

    case 'START_SESSION': {
      activeSession = {
        sessionId: message.sessionId,
        apiUrl: message.apiUrl,
        startedAt: Date.now(),
        steps: message.steps || [],
        targetUrl: message.targetUrl || null,
        jobTitle: message.jobTitle || null,
        payAmount: message.payAmount || null,
        sessionToken: message.sessionToken || null,
      };
      // Notify all tabs
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach((tab) => {
          if (tab.id) {
            chrome.tabs
              .sendMessage(tab.id, {
                type: 'SESSION_STARTED',
                sessionId: message.sessionId,
                apiUrl: message.apiUrl,
                steps: message.steps || [],
                targetUrl: message.targetUrl,
              })
              .catch(() => {});
          }
        });
      });
      sendResponse({ success: true });
      break;
    }

    case 'STOP_SESSION': {
      activeSession = null;
      // Notify all tabs
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach((tab) => {
          if (tab.id) {
            chrome.tabs
              .sendMessage(tab.id, { type: 'SESSION_STOPPED' })
              .catch(() => {});
          }
        });
      });
      // Close offscreen document if open
      if (offscreenCreated) {
        chrome.offscreen.closeDocument().catch(() => {});
        offscreenCreated = false;
      }
      sendResponse({ success: true });
      break;
    }

    case 'GET_SESSION': {
      sendResponse({ session: activeSession });
      break;
    }

    // --- Batched Event Upload ---

    case 'FLUSH_BATCH': {
      if (!activeSession) {
        sendResponse({ success: false });
        break;
      }

      const { session_events, face_signals, voice_segments } =
        message.payload;
      const apiUrl = activeSession.apiUrl;
      const sessionId = activeSession.sessionId;

      const promises = [];

      // Batch insert session events
      if (session_events?.length > 0) {
        promises.push(
          fetch(`${apiUrl}/api/sessions/events`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              session_id: sessionId,
              events: session_events,
            }),
          }).catch((err) => console.error('Latch: events upload failed:', err))
        );
      }

      // Batch insert face signals (DeepFace emotions)
      if (face_signals?.length > 0) {
        promises.push(
          fetch(`${apiUrl}/api/sessions/facial`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              session_id: sessionId,
              signals: face_signals,
            }),
          }).catch((err) => console.error('Latch: facial upload failed:', err))
        );
      }

      // Batch insert voice segments
      if (voice_segments?.length > 0) {
        promises.push(
          fetch(`${apiUrl}/api/sessions/voice`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              session_id: sessionId,
              segments: voice_segments,
            }),
          }).catch((err) => console.error('Latch: voice upload failed:', err))
        );
      }

      if (promises.length === 0) {
        sendResponse({ success: true });
        break;
      }

      Promise.all(promises)
        .then(() => sendResponse({ success: true }))
        .catch(() => sendResponse({ success: false }));

      return true; // async sendResponse
    }

    // --- Legacy single event (backward compat) ---

    case 'TRACK_EVENT': {
      if (activeSession) {
        fetch(`${activeSession.apiUrl}/api/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: activeSession.sessionId,
            ...message.event,
          }),
        }).catch((err) => console.error('Latch: event send failed:', err));
      }
      sendResponse({ success: !!activeSession });
      break;
    }

    // --- Screenshot Capture ---

    case 'CAPTURE_SCREENSHOT': {
      if (!sender.tab?.id) {
        sendResponse({ dataUrl: null });
        break;
      }
      chrome.tabs
        .captureVisibleTab(null, { format: 'png', quality: 80 })
        .then((dataUrl) => sendResponse({ dataUrl }))
        .catch((err) => {
          console.warn('Latch: Screenshot failed:', err.message);
          sendResponse({ dataUrl: null });
        });
      return true; // async sendResponse
    }

    // --- Offscreen Document for Audio Recording ---

    case 'START_AUDIO_RECORDING': {
      ensureOffscreenDocument()
        .then(() => {
          // Forward to offscreen document
          chrome.runtime.sendMessage({ type: 'START_AUDIO_RECORDING' });
          sendResponse({ success: true });
        })
        .catch((err) => {
          console.warn('Latch: Offscreen creation failed:', err.message);
          sendResponse({ success: false });
        });
      return true;
    }

    case 'STOP_AUDIO_RECORDING': {
      // Forward to offscreen document
      chrome.runtime.sendMessage({ type: 'STOP_AUDIO_RECORDING' });
      sendResponse({ success: true });
      break;
    }

    case 'AUDIO_CHUNK_READY': {
      // Audio chunk from offscreen doc — store for later upload
      // For now, log it; full upload to Supabase Storage is Phase 6 work
      if (activeSession) {
        const blob = new Blob(
          [new Uint8Array(message.buffer)],
          { type: message.mimeType }
        );
        console.log(
          `Latch: Audio chunk received (${(blob.size / 1024).toFixed(1)}KB)`
        );
        // TODO: Upload blob to Supabase Storage bucket
      }
      sendResponse({ success: true });
      break;
    }

    // --- Session Details Fetch (for briefing overlay) ---

    case 'FETCH_SESSION_DETAILS': {
      const { sessionId: detailsId, token, apiUrl: detailsApiUrl } = message;
      fetch(`${detailsApiUrl}/api/sessions/${detailsId}/details?token=${encodeURIComponent(token)}`, {
        headers: { 'Content-Type': 'application/json' },
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => sendResponse({ success: false, error: err.message }));
      return true;
    }

    // --- Session Completion ---

    case 'COMPLETE_SESSION': {
      if (!activeSession) {
        sendResponse({ success: false, error: 'No active session' });
        break;
      }
      const durationSeconds = message.durationSeconds || Math.round((Date.now() - activeSession.startedAt) / 1000);
      fetch(`${activeSession.apiUrl}/api/sessions/${activeSession.sessionId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duration_seconds: durationSeconds, token: activeSession.sessionToken }),
      })
        .then((res) => res.json())
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => {
          console.error('Latch: session complete failed:', err);
          sendResponse({ success: false, error: err.message });
        });
      return true;
    }

    // --- Feedback Submission ---

    case 'SUBMIT_FEEDBACK': {
      const { sessionId: fbSessionId, apiUrl: fbApiUrl, feedback } = message;
      const fbUrl = fbApiUrl || activeSession?.apiUrl;
      if (!fbUrl) {
        sendResponse({ success: false, error: 'No API URL' });
        break;
      }
      fetch(`${fbUrl}/api/sessions/${fbSessionId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedback),
      })
        .then((res) => res.json())
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => {
          console.error('Latch: feedback submit failed:', err);
          sendResponse({ success: false, error: err.message });
        });
      return true;
    }

    // --- Latch Guide AI Chat (from extension mini-chat) ---

    case 'LATCH_GUIDE_CHAT': {
      const chatApiUrl = message.apiUrl || activeSession?.apiUrl;
      if (!chatApiUrl) {
        sendResponse({ success: false, error: 'No API URL' });
        break;
      }
      fetch(`${chatApiUrl}/api/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: message.messages,
          sessionId: message.sessionId || activeSession?.sessionId,
        }),
      })
        .then((res) => res.json())
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => sendResponse({ success: false, error: err.message }));
      return true;
    }

    // --- DeepFace Proxy (bypasses CORS from content script) ---

    case 'DEEPFACE_ANALYZE': {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      fetch('http://localhost:5005/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ img: message.img, actions: ['emotion'], enforce_detection: false }),
        signal: controller.signal,
      })
        .then((res) => {
          clearTimeout(timeoutId);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => {
          clearTimeout(timeoutId);
          sendResponse({ success: false, error: err.message });
        });

      return true; // async sendResponse
    }

    default:
      break;
  }

  return true; // Keep sendResponse channel open
});

/**
 * Ensure the offscreen document exists for audio recording.
 * Only one offscreen document can exist at a time in MV3.
 */
async function ensureOffscreenDocument() {
  if (offscreenCreated) return;

  // Check if already exists
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
  });

  if (existingContexts.length > 0) {
    offscreenCreated = true;
    return;
  }

  await chrome.offscreen.createDocument({
    url: 'src/offscreen/offscreen.html',
    reasons: ['USER_MEDIA'],
    justification: 'Audio recording for think-aloud accessibility testing',
  });

  offscreenCreated = true;
}
