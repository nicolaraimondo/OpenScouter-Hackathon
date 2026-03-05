var API_URL = 'https://www.openscouter.com';

// Demo session credentials (pre-configured)
var DEMO_SESSION_ID = 'b94ce9f4-dfbf-4426-acd7-6bc717da4970';
var DEMO_TOKEN = 'test-token-12345';

var statusEl = document.getElementById('status');
var startControls = document.getElementById('start-controls');
var activeControls = document.getElementById('active-controls');
var errorEl = document.getElementById('error');

// Check current session state
chrome.runtime.sendMessage({ type: 'GET_SESSION' }, function (response) {
  if (chrome.runtime.lastError) return;
  if (response && response.session) {
    showActiveSession(response.session);
  }
});

// Start Test Session button
document.getElementById('btn-start').addEventListener('click', function () {
  var sid = document.getElementById('session-id').value.trim();
  var tok = document.getElementById('session-token').value.trim();
  if (!sid || !tok) {
    showError('Please enter both Session ID and Token');
    return;
  }
  startSession(sid, tok);
});

// Quick Demo button
document.getElementById('btn-demo').addEventListener('click', function () {
  startSession(DEMO_SESSION_ID, DEMO_TOKEN);
});

// Stop Session button
document.getElementById('btn-stop').addEventListener('click', function () {
  chrome.runtime.sendMessage({ type: 'STOP_SESSION' }, function () {
    statusEl.className = 'status';
    statusEl.innerHTML = '<span class="dot gray"></span>Session stopped';
    activeControls.style.display = 'none';
    startControls.style.display = 'block';
  });
});

function startSession(sessionId, token) {
  errorEl.style.display = 'none';
  statusEl.innerHTML = '<span class="dot green"></span>Loading session...';

  // Fetch session details from API
  chrome.runtime.sendMessage(
    {
      type: 'FETCH_SESSION_DETAILS',
      sessionId: sessionId,
      token: token,
      apiUrl: API_URL,
    },
    function (response) {
      if (chrome.runtime.lastError) {
        showError('Extension error: ' + chrome.runtime.lastError.message);
        return;
      }
      if (!response || !response.success) {
        showError('API error: ' + ((response && response.error) || 'Unknown'));
        return;
      }

      var data = response.data;

      // Get current active tab and inject + start
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        if (!tabs || !tabs[0]) {
          showError('No active tab found');
          return;
        }
        var tabId = tabs[0].id;

        // Tell background to start the full session
        chrome.runtime.sendMessage(
          {
            type: 'DETECT_SESSION_PARAMS',
            sessionId: sessionId,
            token: token,
            startSession: true,
            voiceEnabled: true,
            faceEnabled: true,
          },
          function (startResponse) {
            if (chrome.runtime.lastError) {
              showError('Start error: ' + chrome.runtime.lastError.message);
              return;
            }
            if (!startResponse || !startResponse.success) {
              showError('Start failed: ' + ((startResponse && startResponse.error) || 'Unknown'));
              return;
            }

            // Show briefing overlay on the page
            chrome.scripting.executeScript(
              {
                target: { tabId: tabId },
                func: showBriefingOnPage,
                args: [data, sessionId, token, API_URL],
              },
              function () {
                if (chrome.runtime.lastError) {
                  showError('Inject error: ' + chrome.runtime.lastError.message);
                  return;
                }
                showActiveSession({ jobTitle: data.job_title, steps: data.tasks });
                window.close();
              }
            );
          }
        );
      });
    }
  );
}

function showActiveSession(session) {
  statusEl.className = 'status active';
  statusEl.innerHTML =
    '<span class="dot red"></span>Recording session' +
    (session.jobTitle ? ': ' + session.jobTitle : '...');
  startControls.style.display = 'none';
  activeControls.style.display = 'block';
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.style.display = 'block';
  statusEl.innerHTML = '<span class="dot gray"></span>No active session';
}

// This function is injected into the page to show briefing overlay
function showBriefingOnPage(data, sessionId, token, apiUrl) {
  // Check if briefing already showing
  if (document.getElementById('latch-briefing-root')) return;

  var tasks = data.tasks || [];
  var taskHtml = '';
  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var title = (t && (t.title || t.description || t)) || 'Task ' + (i + 1);
    taskHtml +=
      '<li style="display:flex;gap:10px;align-items:flex-start;margin-bottom:8px;">' +
      '<span style="background:#00D4AA;color:#0B1D3A;border-radius:50%;min-width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">' +
      (i + 1) +
      '</span><span>' +
      (typeof title === 'string' ? title : JSON.stringify(title)) +
      '</span></li>';
  }

  var host = document.createElement('div');
  host.id = 'latch-briefing-root';
  var shadow = host.attachShadow({ mode: 'closed' });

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
    '.recording span.dot { display:inline-block;width:8px;height:8px;border-radius:50%;background:#00D4AA;margin-right:8px; }' +
    '.btn-start { width:100%;padding:14px;background:#00D4AA;color:#0B1D3A;border:none;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer;margin-bottom:10px; }' +
    '.btn-start:hover { opacity:0.9; }' +
    '.btn-decline { width:100%;padding:10px;background:transparent;color:#6B7B8D;border:1px solid rgba(107,123,141,0.3);border-radius:10px;font-size:13px;cursor:pointer; }' +
    '.note { font-size:11px;color:#6B7B8D;text-align:center;margin-top:16px;line-height:1.6; }' +
    '.note a { color:#00D4AA; }' +
    '</style>' +
    '<div class="overlay"><div class="card" role="dialog">' +
    '<div class="logo">LATCH</div>' +
    '<h2>' + (data.job_title || 'Accessibility Test') + '</h2>' +
    '<div class="meta">' +
    '<span>&#9202; ~<b>' + (data.estimated_duration || 20) + '</b> min</span>' +
    '<span>&#163; <b>' + (data.pay_amount || '\u2014') + '</b></span>' +
    '<span>&#9745; <b>' + tasks.length + '</b> steps</span>' +
    '</div>' +
    '<h3>What you\'ll do</h3><ol>' + taskHtml + '</ol>' +
    '<h3>What we record</h3>' +
    '<div class="recording">' +
    '<div><span class="dot"></span>Mouse movements and clicks</div>' +
    '<div><span class="dot"></span>Your voice (think aloud)</div>' +
    '<div><span class="dot"></span>Facial expressions</div>' +
    '</div>' +
    '<button class="btn-start" id="latch-go">I consent \u2014 let\'s start</button>' +
    '<button class="btn-decline" id="latch-no">No thanks</button>' +
    '<p class="note">Data is only used for accessibility improvement.<br><a href="https://openscouter.com/privacy" target="_blank">Privacy Policy</a></p>' +
    '</div></div>';

  document.body.appendChild(host);

  shadow.getElementById('latch-go').addEventListener('click', function () {
    host.remove();
  });
  shadow.getElementById('latch-no').addEventListener('click', function () {
    host.remove();
  });
}
