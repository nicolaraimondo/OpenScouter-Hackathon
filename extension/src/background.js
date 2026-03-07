/**
 * Latch Extension — Background Service Worker
 *
 * Manages session state, relays batched events from content script
 * to the OpenScouter platform API, handles screenshot capture,
 * and manages the offscreen document for audio recording.
 *
 * Session state is persisted in chrome.storage.session to survive
 * service worker restarts (MV3).
 *
 * Content script is injected programmatically (not declaratively)
 * only when a testing session is active.
 */

let offscreenCreated = false;
let lastFlushTime = 0;
const MIN_FLUSH_INTERVAL_MS = 5000;

// --- Session Persistence Helpers ---

async function getSession() {
  const result = await chrome.storage.session.get('activeSession');
  return result.activeSession || null;
}

async function setSession(session) {
  if (!session.startedAt) session.startedAt = Date.now();
  await chrome.storage.session.set({ activeSession: session });
}

async function clearSession() {
  await chrome.storage.session.remove('activeSession');
}

// --- Auth Header Helper ---

function authHeaders(sessionToken) {
  const headers = { 'Content-Type': 'application/json' };
  if (sessionToken) {
    headers['Authorization'] = `Bearer ${sessionToken}`;
  }
  return headers;
}

// --- Content Script Injection ---

async function injectContentScript(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['dist/content.bundle.js'],
    });
    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ['src/content.css'],
    });
  } catch (err) {
    console.warn('Latch: Content script injection failed:', err.message);
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#FF4444' });
    chrome.action.setTitle({ title: `Latch: Cannot run on this page (${err.message})` });
  }
}

// --- Capture _os_session params BEFORE redirects strip them ---
// webNavigation fires before the server redirect, so we stash params in storage.
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return; // Only top-level navigations
  try {
    // Don't capture params if a session is already active
    const activeSession = await getSession();
    if (activeSession) return;

    const url = new URL(details.url);
    const sessionId = url.searchParams.get('_os_session');
    const token = url.searchParams.get('_os_token');
    if (sessionId && token) {
      console.log('Latch: Captured session params before redirect:', sessionId.slice(0, 8) + '...');
      await chrome.storage.session.set({
        pendingSessionParams: { sessionId, token, tabId: details.tabId, capturedAt: Date.now() },
      });
    }
  } catch {
    // Not a valid URL, ignore
  }
});

// --- Helper: initiate session from captured params ---
async function initiateSessionFromParams(tabId, sessionId, token) {
  // Don't double-trigger if we already have this session active
  const existing = await getSession();
  if (existing?.sessionId === sessionId) return;

  const stored = await chrome.storage.local.get('latch_api_url');
  const apiUrl = stored.latch_api_url || 'https://www.openscouter.com';

  try {
    const res = await fetch(
      `${apiUrl}/api/sessions/${sessionId}/details?token=${encodeURIComponent(token)}`,
      { headers: { 'Content-Type': 'application/json' } }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    await injectContentScript(tabId);
    await new Promise((r) => setTimeout(r, 300));

    try {
      await chrome.tabs.sendMessage(tabId, {
        type: 'INIT_FROM_BACKGROUND',
        sessionId,
        token,
        apiUrl,
        sessionDetails: { ...data, apiUrl },
      });
    } catch {
      await new Promise((r) => setTimeout(r, 500));
      chrome.tabs.sendMessage(tabId, {
        type: 'INIT_FROM_BACKGROUND',
        sessionId,
        token,
        apiUrl,
        sessionDetails: { ...data, apiUrl },
      }).catch((retryErr) => {
        console.error('Latch: Failed to send session details to content script:', retryErr);
        chrome.action.setBadgeText({ text: '!' });
        chrome.action.setBadgeBackgroundColor({ color: '#FF4444' });
      });
    }
  } catch (err) {
    console.error('Latch: Session init failed:', err);
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#FF4444' });
    chrome.action.setTitle({ title: `Latch: Session load failed (${err.message})` });
  }
}

// Re-inject content script on navigation during active session,
// AND detect _os_session params for new session initiation.
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;

  // --- Check for pending session params (captured before redirect) ---
  const { pendingSessionParams } = await chrome.storage.session.get('pendingSessionParams');
  if (pendingSessionParams && pendingSessionParams.tabId === tabId) {
    const existingSession = await getSession();
    if (existingSession) {
      // Session already active — don't re-initiate, clear stale params
      await chrome.storage.session.remove('pendingSessionParams');
    } else if (Date.now() - pendingSessionParams.capturedAt < 30000) {
      // No active session — initiate from captured params
      console.log('Latch: Initiating session from captured params');
      await chrome.storage.session.remove('pendingSessionParams');
      await initiateSessionFromParams(tabId, pendingSessionParams.sessionId, pendingSessionParams.token);
      return;
    } else {
      await chrome.storage.session.remove('pendingSessionParams');
    }
  }

  // --- Re-inject on navigation during active session ---
  const session = await getSession();
  if (!session) return;

  // Session was completed (user ended it) — clean up and don't re-inject
  if (session.completed) {
    await clearSession();
    return;
  }

  if (session.activeTabId && tabId === session.activeTabId) {
    await injectContentScript(tabId);
    const elapsedMs = session.startedAt ? Date.now() - session.startedAt : 0;
    chrome.tabs.sendMessage(tabId, {
      type: 'SESSION_CONTINUE',
      sessionId: session.sessionId,
      apiUrl: session.apiUrl,
      steps: session.steps || [],
      targetUrl: session.targetUrl,
      voiceEnabled: session.voiceEnabled,
      faceEnabled: session.faceEnabled,
      sessionToken: session.sessionToken,
      currentStep: session.currentStep || 0,
      browseMode: session.browseMode || false,
      elapsedMs,
    }).catch(() => {});
  }
});

// Clean up session if the active tab is closed (e.g., during notes review)
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const session = await getSession();
  if (session && session.activeTabId === tabId) {
    await clearSession();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Wrap in async handler for session persistence
  handleMessage(message, sender, sendResponse);
  return true; // Keep sendResponse channel open
});

async function handleMessage(message, sender, sendResponse) {
  switch (message.type) {
    // --- Session Lifecycle ---

    case 'START_SESSION': {
      const session = {
        sessionId: message.sessionId,
        apiUrl: message.apiUrl,
        startedAt: Date.now(),
        steps: message.steps || [],
        targetUrl: message.targetUrl || null,
        jobTitle: message.jobTitle || null,
        payAmount: message.payAmount || null,
        sessionToken: message.sessionToken || null,
        activeTabId: message.tabId || sender.tab?.id || null,
        voiceEnabled: message.voiceEnabled !== false,
        faceEnabled: message.faceEnabled !== false,
      };
      await setSession(session);

      // Request host permission for the target URL
      if (session.targetUrl) {
        try {
          const url = new URL(session.targetUrl);
          const origin = `${url.protocol}//${url.host}/*`;
          await chrome.permissions.request({ origins: [origin] });
        } catch (err) {
          console.warn('Latch: Host permission request failed:', err.message);
        }
      }

      // Inject content script into the active tab
      if (session.activeTabId) {
        await injectContentScript(session.activeTabId);
        chrome.tabs.sendMessage(session.activeTabId, {
          type: 'SESSION_STARTED',
          sessionId: session.sessionId,
          apiUrl: session.apiUrl,
          steps: session.steps || [],
          targetUrl: session.targetUrl,
          voiceEnabled: session.voiceEnabled,
          faceEnabled: session.faceEnabled,
          sessionToken: session.sessionToken,
        }).catch(() => {});
      }

      sendResponse({ success: true });
      break;
    }

    case 'STOP_SESSION': {
      const session = await getSession();
      await clearSession();

      // Release host permission
      if (session?.targetUrl) {
        try {
          const url = new URL(session.targetUrl);
          const origin = `${url.protocol}//${url.host}/*`;
          await chrome.permissions.remove({ origins: [origin] });
        } catch {
          // Permission removal is best-effort
        }
      }

      // Notify the active tab
      if (session?.activeTabId) {
        chrome.tabs.sendMessage(session.activeTabId, { type: 'SESSION_STOPPED' }).catch(() => {});
      }

      // Close offscreen document if open
      if (offscreenCreated) {
        chrome.offscreen.closeDocument().catch(() => {});
        offscreenCreated = false;
      }
      sendResponse({ success: true });
      break;
    }

    case 'GET_SESSION': {
      const session = await getSession();
      // Don't expose completed sessions — prevents toolbar remount
      sendResponse({ session: session?.completed ? null : session });
      break;
    }

    // --- Batched Event Upload ---

    case 'FLUSH_BATCH': {
      const session = await getSession();
      if (!session) {
        sendResponse({ success: false });
        break;
      }

      // Rate limiting
      const now = Date.now();
      if (now - lastFlushTime < MIN_FLUSH_INTERVAL_MS) {
        sendResponse({ success: false, error: 'Rate limited' });
        break;
      }
      lastFlushTime = now;

      const { session_events, face_signals, voice_segments } = message.payload;
      const apiUrl = session.apiUrl;
      const sessionId = session.sessionId;
      const headers = authHeaders(session.sessionToken);
      const promises = [];

      if (session_events?.length > 0) {
        // For browse mode: include ND profile + extension_id on first flush
        const eventPayload = { session_id: sessionId, events: session_events };
        if (session.browseMode && !session.ndProfileSent && session.ndProfile) {
          eventPayload.nd_profile = session.ndProfile;
          eventPayload.extension_id = session.extensionId;
          session.ndProfileSent = true;
          await setSession(session);
        }

        promises.push(
          fetch(`${apiUrl}/api/sessions/events`, {
            method: 'POST',
            headers,
            body: JSON.stringify(eventPayload),
          }).catch((err) => console.error('Latch: events upload failed:', err))
        );
      }

      if (face_signals?.length > 0) {
        promises.push(
          fetch(`${apiUrl}/api/sessions/facial`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ session_id: sessionId, signals: face_signals }),
          }).catch((err) => console.error('Latch: facial upload failed:', err))
        );
      }

      if (voice_segments?.length > 0) {
        promises.push(
          fetch(`${apiUrl}/api/sessions/voice`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ session_id: sessionId, segments: voice_segments }),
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
      break;
    }

    // --- Legacy single event (backward compat) ---

    case 'TRACK_EVENT': {
      const session = await getSession();
      if (session) {
        fetch(`${session.apiUrl}/api/sessions`, {
          method: 'POST',
          headers: authHeaders(session.sessionToken),
          body: JSON.stringify({ session_id: session.sessionId, ...message.event }),
        }).catch((err) => console.error('Latch: event send failed:', err));
      }
      sendResponse({ success: !!session });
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
      break;
    }

    // --- Offscreen Document for Audio Recording ---

    case 'START_AUDIO_RECORDING': {
      try {
        await ensureOffscreenDocument();
        chrome.runtime.sendMessage({ type: 'START_AUDIO_RECORDING' });
        sendResponse({ success: true });
      } catch (err) {
        console.warn('Latch: Offscreen creation failed:', err.message);
        sendResponse({ success: false });
      }
      break;
    }

    case 'STOP_AUDIO_RECORDING': {
      chrome.runtime.sendMessage({ type: 'STOP_AUDIO_RECORDING' });
      sendResponse({ success: true });
      break;
    }

    case 'AUDIO_CHUNK_READY': {
      const session = await getSession();
      if (session) {
        const blob = new Blob(
          [new Uint8Array(message.buffer)],
          { type: message.mimeType }
        );
        console.log(`Latch: Audio chunk received (${(blob.size / 1024).toFixed(1)}KB)`);
        // TODO: Upload blob to Supabase Storage bucket
      }
      sendResponse({ success: true });
      break;
    }

    // --- Session Details Fetch (for briefing overlay) ---

    case 'FETCH_SESSION_DETAILS': {
      const { sessionId: detailsId, token, apiUrl: detailsApiUrl } = message;
      const detailsUrl = `${detailsApiUrl}/api/sessions/${detailsId}/details?token=${encodeURIComponent(token)}`;

      const fetchDetails = () =>
        fetch(detailsUrl, {
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(10000),
        }).then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        });

      fetchDetails()
        .catch((err) => {
          // Retry once on network failure
          if (err instanceof TypeError || err.name === 'AbortError') {
            console.warn('Latch: Session fetch failed, retrying...', err.message);
            return new Promise((r) => setTimeout(r, 1000)).then(fetchDetails);
          }
          throw err;
        })
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => {
          console.error('Latch: Session fetch error:', err.message, detailsUrl);
          const userMsg = err instanceof TypeError
            ? `Cannot reach API server (${detailsApiUrl})`
            : err.name === 'AbortError'
              ? 'Request timed out — server may be down'
              : err.message;
          sendResponse({ success: false, error: userMsg });
        });
      break;
    }

    // --- Session Completion ---

    case 'COMPLETE_SESSION': {
      const session = await getSession();
      if (!session) {
        sendResponse({ success: false, error: 'No active session' });
        break;
      }

      // Idempotent: second call from content.js after toolbar already sent one
      if (session.completed) {
        sendResponse({ success: true });
        break;
      }

      // Mark completed BEFORE the API call so navigation handlers see it immediately
      session.completed = true;
      await setSession(session);

      const durationSeconds = message.durationSeconds || Math.round((Date.now() - session.startedAt) / 1000);
      fetch(`${session.apiUrl}/api/sessions/${session.sessionId}/complete`, {
        method: 'POST',
        headers: authHeaders(session.sessionToken),
        body: JSON.stringify({ duration_seconds: durationSeconds, token: session.sessionToken }),
      })
        .then((res) => res.json())
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => {
          console.error('Latch: session complete failed:', err);
          sendResponse({ success: false, error: err.message });
        });
      break;
    }

    // --- Trigger AI Analysis (via platform API) ---

    case 'ANALYZE_SESSION': {
      const session = await getSession();
      const apiUrl = message.apiUrl || session?.apiUrl;
      const sessionToken = message.sessionToken || session?.sessionToken;
      const sessionId = message.sessionId || session?.sessionId;

      if (!apiUrl || !sessionId) {
        sendResponse({ success: false, error: 'No active session' });
        break;
      }

      fetch(`${apiUrl}/api/sessions/${sessionId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: sessionToken }),
      })
        .then((res) => res.json())
        .then((data) => {
          console.log('Latch: Analyze response:', data.status);
          sendResponse({ success: true, data });
        })
        .catch((err) => {
          console.error('Latch: analyze trigger failed:', err);
          sendResponse({ success: false, error: err.message });
        });
      break;
    }

    // --- Session Notes (fetch + update for end-of-session review) ---

    case 'FETCH_SESSION_NOTES': {
      const session = await getSession();
      const apiUrl = message.apiUrl || session?.apiUrl;
      const sessionToken = message.sessionToken || session?.sessionToken;
      const sessionId = message.sessionId || session?.sessionId;

      if (!apiUrl || !sessionId) {
        console.warn('Latch: FETCH_SESSION_NOTES — no apiUrl or sessionId');
        sendResponse({ success: false, error: 'No active session', notes: [] });
        break;
      }

      if (!sessionToken) {
        console.warn('Latch: FETCH_SESSION_NOTES — no session token available');
        sendResponse({ success: false, error: 'No session token', notes: [] });
        break;
      }

      const notesUrl = `${apiUrl}/api/sessions/${sessionId}/notes?token=${encodeURIComponent(sessionToken)}`;
      console.log('Latch: Fetching notes from', notesUrl.replace(/token=.*/, 'token=***'));

      fetch(notesUrl, {
        headers: { 'Content-Type': 'application/json' },
      })
        .then((res) => {
          console.log('Latch: Notes API response status:', res.status);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          console.log('Latch: Got', (data.notes || []).length, 'notes from API');
          sendResponse({ success: true, notes: data.notes || [] });
        })
        .catch((err) => {
          console.error('Latch: fetch notes failed:', err);
          sendResponse({ success: false, error: err.message, notes: [] });
        });
      break;
    }

    case 'UPDATE_SESSION_NOTES': {
      const session = await getSession();
      const apiUrl = message.apiUrl || session?.apiUrl;
      const sessionToken = message.sessionToken || session?.sessionToken;
      const sessionId = message.sessionId || session?.sessionId;

      if (!apiUrl || !sessionId) {
        sendResponse({ success: false, error: 'No active session' });
        break;
      }

      fetch(`${apiUrl}/api/sessions/${sessionId}/notes`, {
        method: 'PATCH',
        headers: authHeaders(sessionToken),
        body: JSON.stringify({
          token: sessionToken,
          updates: message.updates || [],
          additions: message.additions || [],
        }),
      })
        .then((res) => res.json())
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => {
          console.error('Latch: update notes failed:', err);
          sendResponse({ success: false, error: err.message });
        });
      break;
    }

    // --- Feedback Submission ---

    case 'SUBMIT_FEEDBACK': {
      const session = await getSession();
      const fbUrl = message.apiUrl || session?.apiUrl;
      if (!fbUrl) {
        sendResponse({ success: false, error: 'No API URL' });
        break;
      }
      const sessionToken = session?.sessionToken;
      fetch(`${fbUrl}/api/sessions/${message.sessionId}/feedback`, {
        method: 'POST',
        headers: authHeaders(sessionToken),
        body: JSON.stringify(message.feedback),
      })
        .then((res) => res.json())
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => {
          console.error('Latch: feedback submit failed:', err);
          sendResponse({ success: false, error: err.message });
        });
      break;
    }

    // --- Latch Guide AI Chat (from extension mini-chat) ---

    case 'LATCH_GUIDE_CHAT': {
      const session = await getSession();
      const chatApiUrl = message.apiUrl || session?.apiUrl;
      if (!chatApiUrl) {
        sendResponse({ success: false, error: 'No API URL' });
        break;
      }
      fetch(`${chatApiUrl}/api/ai`, {
        method: 'POST',
        headers: authHeaders(session?.sessionToken),
        body: JSON.stringify({
          messages: message.messages,
          sessionId: message.sessionId || session?.sessionId,
        }),
      })
        .then((res) => res.json())
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) => sendResponse({ success: false, error: err.message }));
      break;
    }

    // --- DeepFace Proxy (cloud-hosted by default, configurable override) ---

    case 'DEEPFACE_PING': {
      // Pre-flight check routed through background (content scripts can't fetch localhost)
      const DEFAULT_DEEPFACE_PING = 'https://deepface-hosting-openscouter-production.up.railway.app';
      const pingConfig = await chrome.storage.local.get('latch_deepface_url');
      const pingUrl = (pingConfig.latch_deepface_url || DEFAULT_DEEPFACE_PING).replace(/\/analyze\/?$/, '');
      fetch(pingUrl, { method: 'GET', signal: AbortSignal.timeout(5000) })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          sendResponse({ success: true });
        })
        .catch((err) => sendResponse({ success: false, error: err.message }));
      break;
    }

    case 'DEEPFACE_ANALYZE': {
      const DEFAULT_DEEPFACE_ANALYZE = 'https://deepface-hosting-openscouter-production.up.railway.app/analyze';
      const config = await chrome.storage.local.get('latch_deepface_url');
      const rawUrl = config.latch_deepface_url || DEFAULT_DEEPFACE_ANALYZE;

      // Ensure URL ends with /analyze
      const analyzeUrl = rawUrl.endsWith('/analyze') ? rawUrl : rawUrl.replace(/\/$/, '') + '/analyze';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      fetch(analyzeUrl, {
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
      break;
    }

    // --- Lightweight detector found URL params ---

    case 'DETECT_SESSION_PARAMS': {
      const { sessionId: detectedSessionId, token: detectedToken, startSession: shouldStart } = message;
      let detectedTabId = sender.tab?.id;

      // If called from popup, sender.tab is undefined — get active tab
      if (!detectedTabId) {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        detectedTabId = activeTab?.id;
      }

      if (shouldStart) {
        // User clicked "Start" on the briefing — inject full content script and start session
        console.log('Latch BG: Starting session after briefing consent');
        const storedUrl = await chrome.storage.local.get('latch_api_url');
        const apiUrl = storedUrl.latch_api_url || 'https://www.openscouter.com';

        try {
          // Fetch session details again for the full start
          const res = await fetch(
            `${apiUrl}/api/sessions/${detectedSessionId}/details?token=${encodeURIComponent(detectedToken)}`,
            { headers: { 'Content-Type': 'application/json' } }
          );
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();

          // Save session state
          const session = {
            sessionId: detectedSessionId,
            apiUrl,
            startedAt: Date.now(),
            steps: data.tasks || [],
            targetUrl: data.target_url || '',
            jobTitle: data.job_title || '',
            payAmount: data.pay_amount || null,
            sessionToken: detectedToken,
            activeTabId: detectedTabId,
            voiceEnabled: message.voiceEnabled !== false,
            faceEnabled: message.faceEnabled !== false,
          };
          await setSession(session);
          await chrome.storage.session.remove('pendingSessionParams');

          // Inject full content script bundle
          await injectContentScript(detectedTabId);
          await new Promise((r) => setTimeout(r, 300));

          // Tell content script to start tester mode
          chrome.tabs.sendMessage(detectedTabId, {
            type: 'SESSION_STARTED',
            sessionId: session.sessionId,
            apiUrl: session.apiUrl,
            steps: session.steps,
            targetUrl: session.targetUrl,
            voiceEnabled: session.voiceEnabled,
            faceEnabled: session.faceEnabled,
            sessionToken: session.sessionToken,
          }).catch(() => {});

          sendResponse({ success: true });
        } catch (err) {
          console.error('Latch BG: Session start failed:', err);
          sendResponse({ success: false, error: err.message });
        }
        break;
      }

      // Legacy path: just acknowledge (briefing is now rendered by session-detect.js directly)
      sendResponse({ success: true });
      break;
    }

    // --- Popup: Initiate Session from Extension Icon ---

    case 'INITIATE_SESSION': {
      // Called from popup when user clicks a session link
      // or from the platform redirect flow
      const { sessionId, token, apiUrl, targetUrl, tabId } = message;

      // First fetch session details
      try {
        const res = await fetch(
          `${apiUrl}/api/sessions/${sessionId}/details?token=${encodeURIComponent(token)}`,
          { headers: { 'Content-Type': 'application/json' } }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        // Request host permission for target URL
        const url = new URL(targetUrl || data.target_url);
        const origin = `${url.protocol}//${url.host}/*`;
        await chrome.permissions.request({ origins: [origin] });

        // Inject content script and send session details
        await injectContentScript(tabId);
        chrome.tabs.sendMessage(tabId, {
          type: 'INIT_FROM_BACKGROUND',
          sessionId,
          token,
          apiUrl,
          sessionDetails: { ...data, apiUrl },
        }).catch(() => {});

        sendResponse({ success: true });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
      break;
    }

    case 'START_BROWSE_MODE': {
      // Fetch ND profile and extension ID for ML data labeling
      const ndData = await chrome.storage.local.get(['latch_nd_profile', 'latch_extension_id']);
      const extensionId = ndData.latch_extension_id || null;
      const ndProfile = ndData.latch_nd_profile || null;

      const browseSession = {
        sessionId: 'browse-' + Date.now(),
        apiUrl: 'https://www.openscouter.com',
        startedAt: Date.now(),
        steps: [],
        targetUrl: null,
        jobTitle: null,
        sessionToken: null,
        activeTabId: message.tabId || sender.tab?.id || null,
        voiceEnabled: false,
        faceEnabled: false,
        browseMode: true,
        extensionId,
        ndProfile,
        ndProfileSent: false, // Track if we've sent the profile this session
      };
      await setSession(browseSession);

      // Inject content script for passive tracking (cursor, clicks, scrolls, navigation)
      if (browseSession.activeTabId) {
        await injectContentScript(browseSession.activeTabId);
        chrome.tabs.sendMessage(browseSession.activeTabId, {
          type: 'SESSION_STARTED',
          sessionId: browseSession.sessionId,
          apiUrl: browseSession.apiUrl,
          steps: [],
          targetUrl: null,
          voiceEnabled: false,
          faceEnabled: false,
          sessionToken: browseSession.sessionToken,
          browseMode: true,
          showNdConsent: !ndProfile, // Tell content script to show consent if no profile yet
        }).catch(() => {});
      }

      sendResponse({ success: true });
      break;
    }

    case 'SAVE_ND_PROFILE': {
      // Called from content script when user completes ND profile consent
      const currentSession = await getSession();
      if (currentSession) {
        const savedProfile = message.profile;
        currentSession.ndProfile = savedProfile;
        await setSession(currentSession);
      }
      sendResponse({ success: true });
      break;
    }

    case 'UPDATE_CURRENT_STEP': {
      const session = await getSession();
      if (session) {
        session.currentStep = message.stepIndex;
        await setSession(session);
      }
      sendResponse({ success: true });
      break;
    }

    default:
      sendResponse({ success: false, error: 'Unknown message type' });
      break;
  }
}

/**
 * Ensure the offscreen document exists for audio recording.
 * Only one offscreen document can exist at a time in MV3.
 */
async function ensureOffscreenDocument() {
  if (offscreenCreated) return;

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
