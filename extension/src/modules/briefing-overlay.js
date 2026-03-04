/**
 * BriefingOverlay — Full-page Shadow DOM overlay for session briefing.
 *
 * Replaces the web app's /session/[id]/brief page. Shows:
 * - Job title, estimated duration, pay
 * - Task list summary
 * - What's being recorded (mouse, voice, facial)
 * - Permission request for microphone
 * - "I understand, let's start" button
 *
 * Uses Shadow DOM for complete CSS isolation from the target page.
 */

import { BRIEFING_CSS } from './briefing-styles.js';

let host = null;
let shadow = null;

/**
 * Show the briefing overlay with session details.
 * @param {Object} sessionDetails - Session config from API
 * @param {Function} onStart - Called when tester clicks "Start"
 * @param {Function} onDecline - Called when tester declines
 */
export function show(sessionDetails, onStart, onDecline) {
  if (host) unmount();

  host = document.createElement('div');
  host.id = 'latch-briefing-host';
  shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = BRIEFING_CSS;
  shadow.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'latch-briefing-overlay';

  const tasks = sessionDetails.tasks || [];
  const taskListHtml = tasks
    .map(
      (task, i) => `
      <li>
        <span class="latch-briefing-step-num">${i + 1}</span>
        <span>${escapeHtml(task.title || task.description || task)}</span>
      </li>
    `
    )
    .join('');

  const card = document.createElement('div');
  card.className = 'latch-briefing-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Testing session briefing');
  card.innerHTML = `
    <div class="latch-briefing-header">
      <span class="latch-briefing-logo">LATCH</span>
      <h2 class="latch-briefing-title">${escapeHtml(sessionDetails.job_title || 'Accessibility Test')}</h2>
    </div>

    <div class="latch-briefing-meta">
      <div class="latch-briefing-meta-item">
        <span class="latch-briefing-meta-icon">&#9202;</span>
        <span>~<span class="latch-briefing-meta-value">${sessionDetails.estimated_duration || 20}</span> min</span>
      </div>
      <div class="latch-briefing-meta-item">
        <span class="latch-briefing-meta-icon">&#163;</span>
        <span class="latch-briefing-meta-value">${sessionDetails.pay_amount || '—'}</span>
      </div>
      <div class="latch-briefing-meta-item">
        <span class="latch-briefing-meta-icon">&#9745;</span>
        <span><span class="latch-briefing-meta-value">${tasks.length}</span> steps</span>
      </div>
    </div>

    <div class="latch-briefing-section">
      <h3>What you'll do</h3>
      <ol class="latch-briefing-tasks">
        ${taskListHtml}
      </ol>
    </div>

    <div class="latch-briefing-section">
      <h3>What we record</h3>
      <div class="latch-briefing-recording-info">
        <div class="latch-briefing-recording-item">
          <span class="latch-briefing-recording-dot"></span>
          <span>Mouse movements and clicks — so we can see where you look</span>
        </div>
        <div class="latch-briefing-recording-item">
          <span class="latch-briefing-recording-dot"></span>
          <span>Your voice — talk through what you notice (think aloud)</span>
        </div>
        <div class="latch-briefing-recording-item">
          <span class="latch-briefing-recording-dot"></span>
          <span>Facial expressions — helps us understand your reactions</span>
        </div>
      </div>
    </div>

    <div class="latch-briefing-actions">
      <button class="latch-briefing-btn-start">I understand, let's start</button>
      <button class="latch-briefing-btn-decline">No thanks</button>
    </div>

    <p class="latch-briefing-note">
      You can take breaks at any time and flag anything that feels off.<br>
      Your data is only used for accessibility improvement.
    </p>
  `;

  overlay.appendChild(card);
  shadow.appendChild(overlay);
  document.body.appendChild(host);

  // Focus the start button for keyboard accessibility
  setTimeout(() => card.querySelector('.latch-briefing-btn-start')?.focus(), 100);

  // Event bindings
  card.querySelector('.latch-briefing-btn-start').addEventListener('click', async () => {
    // Request microphone permission before starting
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Stop the stream immediately — we just needed the permission
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      // Mic denied — session continues without voice (graceful degradation)
      console.warn('Latch: Microphone permission denied — continuing without voice');
    }

    unmount();
    onStart(sessionDetails);
  });

  card.querySelector('.latch-briefing-btn-decline').addEventListener('click', () => {
    unmount();
    onDecline?.();
  });

  // Close on Escape
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      unmount();
      onDecline?.();
    }
  });
}

/**
 * Show a loading state while fetching session details.
 */
export function showLoading() {
  if (host) unmount();

  host = document.createElement('div');
  host.id = 'latch-briefing-host';
  shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = BRIEFING_CSS;
  shadow.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'latch-briefing-overlay';
  overlay.innerHTML = `
    <div class="latch-briefing-loading">
      <p>Loading session details<span class="dot-pulse"></span><span class="dot-pulse"></span><span class="dot-pulse"></span></p>
    </div>
  `;
  shadow.appendChild(overlay);
  document.body.appendChild(host);
}

/**
 * Show an error message if session details fail to load.
 */
export function showError(message) {
  if (host) unmount();

  host = document.createElement('div');
  host.id = 'latch-briefing-host';
  shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = BRIEFING_CSS;
  shadow.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'latch-briefing-overlay';
  overlay.innerHTML = `
    <div class="latch-briefing-error">
      <h3>Session unavailable</h3>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
  shadow.appendChild(overlay);
  document.body.appendChild(host);

  // Auto-dismiss after 5 seconds
  setTimeout(() => unmount(), 5000);
}

export function unmount() {
  host?.remove();
  host = null;
  shadow = null;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}
