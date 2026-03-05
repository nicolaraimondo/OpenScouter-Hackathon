/**
 * Latch — Lightweight Session Param Detector
 *
 * Runs as a separate content script (unbundled, plain JS).
 * Detects _os_session and _os_token URL params and triggers
 * the full content script injection via the background service worker.
 *
 * This exists as a failsafe — if the main bundled content script
 * doesn't load for any reason, this tiny script will still work.
 */
(function () {
  'use strict';

  console.log('[Latch Detector] Running on:', window.location.href);

  try {
    var url = new URL(window.location.href);
    var sessionId = url.searchParams.get('_os_session');
    var token = url.searchParams.get('_os_token');

    if (!sessionId || !token) {
      console.log('[Latch Detector] No session params found');
      return;
    }

    console.log('[Latch Detector] Found session params!', sessionId);

    // Tell background to handle this session
    chrome.runtime.sendMessage(
      {
        type: 'DETECT_SESSION_PARAMS',
        sessionId: sessionId,
        token: token,
        tabUrl: window.location.href,
      },
      function (response) {
        if (chrome.runtime.lastError) {
          console.error('[Latch Detector] Background error:', chrome.runtime.lastError.message);
          showFallbackMessage('Extension error: ' + chrome.runtime.lastError.message);
          return;
        }
        if (response && response.success) {
          console.log('[Latch Detector] Background acknowledged, session loading...');
        } else {
          console.error('[Latch Detector] Background failed:', response);
          showFallbackMessage(response ? response.error : 'No response from extension');
        }
      }
    );
  } catch (err) {
    console.error('[Latch Detector] Error:', err);
  }

  function showFallbackMessage(error) {
    var div = document.createElement('div');
    div.style.cssText =
      'position:fixed;top:20px;right:20px;z-index:2147483647;background:#1a1a2e;color:#fff;padding:16px 24px;border-radius:12px;font-family:system-ui,sans-serif;font-size:14px;box-shadow:0 4px 20px rgba(0,0,0,0.3);border:1px solid #00D4AA;max-width:360px;';
    div.innerHTML =
      '<strong style="color:#00D4AA">Latch</strong><br>' +
      '<span style="opacity:0.8">Session loading failed: ' +
      error +
      '</span><br><small style="opacity:0.5">Check extension console for details</small>';
    document.body.appendChild(div);
    setTimeout(function () {
      div.remove();
    }, 8000);
  }
})();
