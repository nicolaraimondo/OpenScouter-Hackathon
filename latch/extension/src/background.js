/**
 * Latch Extension — Background Service Worker
 * Manages session state and relays events from content script to OpenScouter.
 */

let activeSession = null;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case "START_SESSION":
      activeSession = {
        sessionId: message.sessionId,
        apiUrl: message.apiUrl,
        startedAt: Date.now(),
      };
      // Notify all tabs
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach((tab) => {
          if (tab.id) {
            chrome.tabs.sendMessage(tab.id, {
              type: "SESSION_STARTED",
              sessionId: message.sessionId,
            }).catch(() => {});
          }
        });
      });
      sendResponse({ success: true });
      break;

    case "STOP_SESSION":
      activeSession = null;
      sendResponse({ success: true });
      break;

    case "GET_SESSION":
      sendResponse({ session: activeSession });
      break;

    case "TRACK_EVENT":
      if (activeSession) {
        // Send event to OpenScouter API
        fetch(`${activeSession.apiUrl}/api/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: activeSession.sessionId,
            ...message.event,
          }),
        }).catch((err) => console.error("Latch: Failed to send event:", err));
      }
      sendResponse({ success: !!activeSession });
      break;
  }

  return true; // Keep sendResponse channel open for async
});
