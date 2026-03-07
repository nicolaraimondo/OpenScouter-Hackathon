/**
 * Latch — Self-Contained Session Detector + Briefing
 *
 * Runs as a static content script on every page.
 * Detects _os_session/_os_token URL params, fetches session details
 * via the background service worker, and renders the briefing overlay
 * entirely on its own (no bundle injection needed).
 */
(function () {
  'use strict';

  var url;
  try {
    url = new URL(window.location.href);
  } catch (e) {
    return;
  }

  var sessionId = url.searchParams.get('_os_session');
  var token = url.searchParams.get('_os_token');

  if (!sessionId || !token) return;

  // Read API URL from storage (supports localhost during dev)
  chrome.storage.local.get('latch_api_url', function (result) {
    if (chrome.runtime.lastError) {
      console.error('[Latch] Storage error:', chrome.runtime.lastError.message);
    }
    var apiUrl = (result && result.latch_api_url) || 'https://www.openscouter.com';
    console.log('[Latch] Using API URL:', apiUrl);

    chrome.runtime.sendMessage(
      {
        type: 'FETCH_SESSION_DETAILS',
        sessionId: sessionId,
        token: token,
        apiUrl: apiUrl,
      },
      function (response) {
        if (chrome.runtime.lastError) {
          console.error('[Latch] BG error:', chrome.runtime.lastError.message);
          showError(chrome.runtime.lastError.message);
          return;
        }
        if (!response || !response.success) {
          console.error('[Latch] API error:', response && response.error);
          showError((response && response.error) || 'Could not load session');
          return;
        }
        console.log('[Latch] Got session details, showing briefing');
        showBriefing(response.data, sessionId, token);
      }
    );
  });

  function showBriefing(data, sid, tok) {
    var host = document.createElement('div');
    host.id = 'latch-briefing-root';
    var shadow = host.attachShadow({ mode: 'closed' });

    var tasks = data.tasks || [];
    var taskHtml = '';
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i];
      var title = (t && (t.title || t.description || t)) || 'Task ' + (i + 1);
      taskHtml +=
        '<li style="display:flex;gap:10px;align-items:flex-start;margin-bottom:8px;">' +
        '<span style="background:#00D4AA;color:#0B1D3A;border-radius:50%;min-width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">' +
        (i + 1) +
        '</span>' +
        '<span>' +
        escapeHtml(typeof title === 'string' ? title : JSON.stringify(title)) +
        '</span></li>';
    }

    shadow.innerHTML =
      '<style>' +
      '*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }' +
      '.overlay { position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.75);z-index:2147483647;display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#E5E9F0; }' +
      '.card { background:#0B1D3A;border:1px solid rgba(0,212,170,0.3);border-radius:16px;padding:32px;max-width:520px;width:90vw;max-height:90vh;overflow-y:auto; }' +
      '.logo { color:#00D4AA;font-size:13px;font-weight:700;letter-spacing:2px;margin-bottom:4px; }' +
      'h2 { font-size:22px;font-weight:700;margin-bottom:16px;color:#fff; }' +
      '.meta { display:flex;gap:20px;margin-bottom:20px;font-size:13px;color:#8899AA; }' +
      '.meta b { color:#E5E9F0; }' +
      'h3 { font-size:14px;font-weight:600;color:#00D4AA;margin-bottom:10px; }' +
      'ol { list-style:none;margin-bottom:20px; }' +
      '.recording { font-size:13px;color:#8899AA;margin-bottom:20px;line-height:1.8; }' +
      '.recording span { display:inline-block;width:8px;height:8px;border-radius:50%;background:#00D4AA;margin-right:8px; }' +
      '.btn-start { width:100%;padding:14px;background:#00D4AA;color:#0B1D3A;border:none;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer;margin-bottom:10px;transition:opacity 0.2s; }' +
      '.btn-start:hover { opacity:0.9; }' +
      '.btn-decline { width:100%;padding:10px;background:transparent;color:#6B7B8D;border:1px solid rgba(107,123,141,0.3);border-radius:10px;font-size:13px;cursor:pointer;transition:opacity 0.2s; }' +
      '.btn-decline:hover { opacity:0.7; }' +
      '.note { font-size:11px;color:#6B7B8D;text-align:center;margin-top:16px;line-height:1.6; }' +
      '.note a { color:#00D4AA; }' +
      '.toggle-row { display:flex;align-items:center;gap:8px;margin-bottom:6px; }' +
      '.toggle-row input { accent-color:#00D4AA;width:16px;height:16px; }' +
      '</style>' +
      '<div class="overlay">' +
      '<div class="card" role="dialog" aria-label="Testing session briefing">' +
      '<div class="logo">LATCH</div>' +
      '<h2>' +
      escapeHtml((data.job_title || 'Accessibility Test').replace(/\s*[-\u2014\u2013]\s*.*OpenClaw.*/i, '').trim() || 'Accessibility Test') +
      '</h2>' +
      '<div class="meta">' +
      '<span>&#9202; ~<b>' +
      (data.estimated_duration || 20) +
      '</b> min</span>' +
      '<span>&#163; <b>' +
      (data.pay_amount || '—') +
      '</b></span>' +
      '<span>&#9745; <b>' +
      tasks.length +
      '</b> steps</span>' +
      '</div>' +
      '<h3>What you\'ll do</h3>' +
      '<ol>' +
      taskHtml +
      '</ol>' +
      '<h3>What we record</h3>' +
      '<div class="recording">' +
      '<div><span></span>Mouse movements and clicks</div>' +
      '<div class="toggle-row"><input type="checkbox" id="latch-voice" checked><span></span>Your voice (think aloud)</div>' +
      '<div class="toggle-row"><input type="checkbox" id="latch-face" checked><span></span>Facial expressions</div>' +
      '</div>' +
      '<button class="btn-start" id="latch-start">I consent — let\'s start</button>' +
      '<button class="btn-decline" id="latch-decline">No thanks</button>' +
      '<p class="note">You can take breaks at any time.<br>Data is only used for accessibility improvement.<br><a href="https://openscouter.com/privacy" target="_blank">Privacy Policy</a></p>' +
      '</div></div>';

    document.body.appendChild(host);

    shadow.getElementById('latch-start').addEventListener('click', function () {
      var voiceEnabled = shadow.getElementById('latch-voice').checked;
      var faceEnabled = shadow.getElementById('latch-face').checked;

      host.remove();

      // Tell background to start the session + inject full content script
      chrome.runtime.sendMessage({
        type: 'DETECT_SESSION_PARAMS',
        sessionId: sid,
        token: tok,
        startSession: true,
        voiceEnabled: voiceEnabled,
        faceEnabled: faceEnabled,
      });
    });

    shadow.getElementById('latch-decline').addEventListener('click', function () {
      host.remove();
    });

    // Focus start button
    setTimeout(function () {
      shadow.getElementById('latch-start').focus();
    }, 100);
  }

  function showError(msg) {
    var div = document.createElement('div');
    div.style.cssText =
      'position:fixed;top:20px;right:20px;z-index:2147483647;background:#1a1a2e;color:#fff;padding:16px 24px;border-radius:12px;font-family:system-ui,sans-serif;font-size:14px;box-shadow:0 4px 20px rgba(0,0,0,0.3);border:1px solid #FF6B6B;max-width:360px;';
    div.innerHTML =
      '<strong style="color:#FF6B6B">Latch — Session Error</strong><br>' +
      '<span style="opacity:0.8">' +
      escapeHtml(msg) +
      '</span>';
    document.body.appendChild(div);
    setTimeout(function () {
      div.remove();
    }, 8000);
  }

  function escapeHtml(str) {
    var d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  }
})();
