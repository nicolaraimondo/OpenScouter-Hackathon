/**
 * SessionDetector — Detects session URLs and bootstraps the extension session flow.
 *
 * When a tester clicks a session link from Telegram/WhatsApp, the /go/{sessionId}
 * redirect page appends ?_os_session={id}&_os_token={token} to the target URL.
 *
 * This module:
 * 1. Detects those URL params on page load
 * 2. Strips them via history.replaceState (so the target site doesn't see them)
 * 3. Fetches session details from the platform API (via background.js)
 * 4. Returns the session config for the briefing overlay
 */

const API_URL_KEY = 'latch_api_url';
const DEFAULT_API_URL = 'https://www.openscouter.com';

/**
 * Check the current URL for session params.
 * Returns { sessionId, token } if found, null otherwise.
 */
export function detectSessionParams() {
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get('_os_session');
  const token = params.get('_os_token');

  if (!sessionId || !token) return null;

  // Strip session params from URL so the target site doesn't see them
  const cleanUrl = new URL(window.location.href);
  cleanUrl.searchParams.delete('_os_session');
  cleanUrl.searchParams.delete('_os_token');

  // Use replaceState to avoid polluting browser history
  const cleanHref = cleanUrl.searchParams.toString()
    ? `${cleanUrl.pathname}?${cleanUrl.searchParams.toString()}${cleanUrl.hash}`
    : `${cleanUrl.pathname}${cleanUrl.hash}`;
  history.replaceState(null, '', cleanHref);

  return { sessionId, token };
}

/**
 * Fetch session details from the platform API.
 * Delegates to background.js to avoid CORS issues.
 */
export function fetchSessionDetails(sessionId, token) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(API_URL_KEY, (result) => {
      const apiUrl = result[API_URL_KEY] || DEFAULT_API_URL;

      chrome.runtime.sendMessage(
        {
          type: 'FETCH_SESSION_DETAILS',
          sessionId,
          token,
          apiUrl,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          if (!response?.success) {
            reject(new Error(response?.error || 'Failed to fetch session details'));
            return;
          }
          resolve({ ...response.data, apiUrl });
        }
      );
    });
  });
}
