/**
 * Toolbar — Floating, draggable overlay for Tester Mode.
 *
 * Uses Shadow DOM for complete CSS isolation from the target page.
 * Controls: LATCH label | Step indicator | Timer | Flag | Break | End
 *
 * ND-friendly: no flashing, calm colours, clear text labels, keyboard navigable.
 */

import { pause, resume, sessionTime, isPaused } from './session-clock.js';
import { flush, pushEvent } from './event-buffer.js';
import { getContext, getElementSelector, getSelector } from './element-context.js';
import { captureScreenshot } from './screenshot.js';
import { TOOLBAR_CSS } from './toolbar-styles.js';
import * as MiniChat from './mini-chat.js';

let shadow = null;
let host = null;
let timerInterval = null;
let promptTimeout = null;
let onEndCallback = null;
let totalSteps = 0;
let currentStep = 0;
let tasks = [];
let isBrowseMode = false;

// WCAG code suggestions based on element context
const WCAG_SUGGESTIONS = {
  input: '4.1.2',
  select: '4.1.2',
  textarea: '4.1.2',
  button: '4.1.2',
  a: '2.4.4',
  img: '1.1.1',
  video: '1.2.1',
  audio: '1.2.1',
  form: '3.3.2',
  label: '1.3.1',
  default: '1.4.3',
};

export function mount(options = {}) {
  onEndCallback = options.onEnd;
  totalSteps = options.totalSteps || 0;
  currentStep = options.currentStep || 0;
  tasks = options.tasks || [];
  isBrowseMode = options.browseMode || false;

  host = document.createElement('div');
  host.id = 'latch-toolbar-host';
  shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = TOOLBAR_CSS;
  shadow.appendChild(style);

  // Current task description
  const currentTaskText = getTaskText(currentStep);

  const bar = document.createElement('div');
  bar.className = 'latch-toolbar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', isBrowseMode ? 'Latch browsing controls' : 'Latch testing controls');

  if (isBrowseMode) {
    bar.innerHTML = `
      <div class="latch-drag-handle" title="Drag to reposition">LATCH</div>
      <span class="latch-step" aria-live="polite">Browsing</span>
      <span class="latch-timer" aria-live="off">00:00</span>
      <button class="latch-btn latch-flag" title="Flag an accessibility issue" aria-label="Flag issue">Flag</button>
      <button class="latch-btn latch-end" title="Stop browsing" aria-label="Stop browsing">Stop</button>
      <div class="latch-recording-dot" aria-hidden="true"></div>
    `;
  } else {
    bar.innerHTML = `
      <div class="latch-drag-handle" title="Drag to reposition">LATCH</div>
      <span class="latch-step" aria-live="polite">Step ${currentStep + 1} / ${totalSteps || '?'}</span>
      <span class="latch-timer" aria-live="off">00:00</span>
      <button class="latch-btn latch-flag" title="Flag an accessibility issue" aria-label="Flag issue">Flag</button>
      <button class="latch-btn latch-done" title="Mark current step as done" aria-label="Step done">Done</button>
      <button class="latch-btn latch-break" title="Take a break — pauses all recording" aria-label="Take a break">Break</button>
      <button class="latch-btn latch-end" title="End this testing session" aria-label="End session">End</button>
      <div class="latch-recording-dot" aria-hidden="true"></div>
    `;
  }
  shadow.appendChild(bar);

  // Task description bar (below main toolbar) — only for testing mode
  const taskBar = document.createElement('div');
  taskBar.className = 'latch-task-bar';
  taskBar.setAttribute('aria-live', 'polite');
  if (!isBrowseMode) {
    taskBar.innerHTML = currentTaskText
      ? `<span class="latch-task-label">Step ${currentStep + 1}:</span><span class="latch-task-text">${escapeHtml(currentTaskText)}</span>`
      : '';
  }
  shadow.appendChild(taskBar);

  // Think-aloud prompt element
  const prompt = document.createElement('div');
  prompt.className = 'latch-prompt';
  prompt.textContent = 'What are you noticing right now?';
  shadow.appendChild(prompt);

  // Mini-chat: create and add toggle button to toolbar
  const chatToggle = MiniChat.create(shadow);
  bar.insertBefore(chatToggle, bar.querySelector('.latch-recording-dot'));

  // Session start summary overlay — show all steps before tester begins
  if (!isBrowseMode && tasks.length > 0 && currentStep === 0) {
    const summaryOverlay = document.createElement('div');
    summaryOverlay.className = 'latch-summary-overlay';

    const taskItems = tasks
      .map((task, i) => {
        const text = typeof task === 'string' ? task : task?.title || task?.description || '';
        return `<li><span class="latch-summary-num">${i + 1}</span><span>${escapeHtml(text)}</span></li>`;
      })
      .join('');

    summaryOverlay.innerHTML = `
      <div class="latch-summary-card" role="dialog" aria-label="Session overview">
        <h2>Here's what you'll do</h2>
        <ol class="latch-summary-tasks">${taskItems}</ol>
        <p class="latch-summary-reassure">
          Each step will appear again one at a time as you go.<br>Take your time!
        </p>
        <button class="latch-summary-btn">Got it, let's go!</button>
      </div>
    `;

    shadow.appendChild(summaryOverlay);

    summaryOverlay.querySelector('.latch-summary-btn').addEventListener('click', () => {
      summaryOverlay.classList.add('fade-out');
      setTimeout(() => summaryOverlay.remove(), 300);
    });

    // Focus the button for keyboard accessibility
    setTimeout(() => summaryOverlay.querySelector('.latch-summary-btn')?.focus(), 100);
  }

  document.body.appendChild(host);

  // Make draggable
  makeDraggable(bar, bar.querySelector('.latch-drag-handle'));

  // Event bindings
  bar.querySelector('.latch-flag').addEventListener('click', handleFlag);
  if (!isBrowseMode) {
    bar.querySelector('.latch-done').addEventListener('click', handleStepDone);
    bar.querySelector('.latch-break').addEventListener('click', handleBreak);
  }
  bar.querySelector('.latch-end').addEventListener('click', handleEnd);

  // Timer update
  timerInterval = setInterval(updateTimer, 1000);

  // Think-aloud prompt every 90 seconds
  scheduleThinkAloudPrompt();

  // Set initial mini-chat context
  MiniChat.updateContext({
    stepIndex: currentStep,
    currentTask: currentTaskText,
  });
}

function updateTimer() {
  const ms = sessionTime();
  const s = Math.floor(ms / 1000);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  const el = shadow?.querySelector('.latch-timer');
  if (el) el.textContent = `${mm}:${ss}`;
}

function scheduleThinkAloudPrompt() {
  promptTimeout = setTimeout(() => {
    const prompt = shadow?.querySelector('.latch-prompt');
    if (prompt && !isPaused()) {
      prompt.classList.add('visible');
      setTimeout(() => prompt.classList.remove('visible'), 5000);
    }
    scheduleThinkAloudPrompt();
  }, 90000);
}

async function handleFlag() {
  const ctx = getContext();
  const screenshotUrl = await captureScreenshot();

  // Determine WCAG suggestion from current element
  const el = document.elementFromPoint(ctx.cursorX, ctx.cursorY);
  const tag = el?.tagName?.toLowerCase() || 'default';
  const suggestedWcag = WCAG_SUGGESTIONS[tag] || WCAG_SUGGESTIONS.default;

  showFlagModal(screenshotUrl, suggestedWcag, ctx);
}

function showFlagModal(screenshotUrl, suggestedWcag, ctx) {
  const overlay = document.createElement('div');
  overlay.className = 'latch-flag-overlay';

  const modal = document.createElement('div');
  modal.className = 'latch-flag-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-label', 'Flag an accessibility issue');

  modal.innerHTML = `
    <h3>Flag Issue</h3>
    ${screenshotUrl ? `<img class="latch-screenshot-preview" src="${screenshotUrl}" alt="Screenshot of current page" />` : ''}
    <label for="latch-severity">Severity</label>
    <select id="latch-severity">
      <option value="major" selected>Major</option>
      <option value="critical">Critical</option>
      <option value="minor">Minor</option>
    </select>
    <label for="latch-wcag">WCAG Code (suggested: ${suggestedWcag})</label>
    <select id="latch-wcag">
      <option value="${suggestedWcag}" selected>${suggestedWcag}</option>
      <option value="1.1.1">1.1.1 — Non-text Content</option>
      <option value="1.3.1">1.3.1 — Info and Relationships</option>
      <option value="1.4.3">1.4.3 — Contrast (Minimum)</option>
      <option value="2.1.1">2.1.1 — Keyboard</option>
      <option value="2.4.4">2.4.4 — Link Purpose</option>
      <option value="3.3.2">3.3.2 — Labels or Instructions</option>
      <option value="4.1.2">4.1.2 — Name, Role, Value</option>
    </select>
    <label for="latch-desc">Description (optional)</label>
    <textarea id="latch-desc" placeholder="Describe the issue..."></textarea>
    <div class="latch-flag-actions">
      <button class="latch-btn-cancel">Cancel</button>
      <button class="latch-btn-submit">Submit Flag</button>
    </div>
  `;

  overlay.appendChild(modal);
  shadow.appendChild(overlay);

  // Focus the severity dropdown
  setTimeout(() => modal.querySelector('#latch-severity')?.focus(), 50);

  modal.querySelector('.latch-btn-cancel').addEventListener('click', () => {
    overlay.remove();
  });

  modal.querySelector('.latch-btn-submit').addEventListener('click', () => {
    const severity = modal.querySelector('#latch-severity').value;
    const wcagCode = modal.querySelector('#latch-wcag').value;
    const description = modal.querySelector('#latch-desc').value;

    pushEvent('flag', {
      element_selector: ctx.cursorSelector || getElementSelector(),
      severity,
      wcag_code: wcagCode,
      description: description || null,
      screenshot_base64: screenshotUrl || null,
      step_index: ctx.currentStepIndex,
      cursor_x: ctx.cursorX,
      cursor_y: ctx.cursorY,
      page_url: ctx.pageUrl,
      timestamp_ms: sessionTime(),
    });

    // Immediately flush flags (not batched)
    flush();
    overlay.remove();
  });

  // Close on backdrop click
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });

  // Close on Escape
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') overlay.remove();
  });
}

function handleBreak() {
  const breakBtn = shadow?.querySelector('.latch-break');
  const dot = shadow?.querySelector('.latch-recording-dot');

  if (isPaused()) {
    resume();
    breakBtn.textContent = 'Break';
    breakBtn.classList.remove('paused');
    dot?.classList.remove('paused');
    // Remove break overlay
    shadow?.querySelector('.latch-break-overlay')?.remove();
  } else {
    pause();
    breakBtn.textContent = 'Resume';
    breakBtn.classList.add('paused');
    dot?.classList.add('paused');

    // Show break overlay
    const overlay = document.createElement('div');
    overlay.className = 'latch-break-overlay';
    overlay.innerHTML = `
      <h2>Taking a break</h2>
      <p>All recording is paused. Click Resume when you're ready.</p>
    `;
    shadow.appendChild(overlay);

    pushEvent('break_start', { timestamp_ms: sessionTime() });
  }
}

function handleEnd() {
  // Show a gentle in-extension confirmation instead of the jarring native confirm()
  const existing = shadow?.querySelector('.latch-end-confirm');
  if (existing) { existing.remove(); return; }

  const overlay = document.createElement('div');
  overlay.className = 'latch-end-confirm';
  overlay.innerHTML = `
    <div class="latch-end-confirm-card" role="alertdialog" aria-label="End session confirmation">
      <p style="font-size:15px;font-weight:600;margin:0 0 6px;">All done?</p>
      <p style="font-size:13px;opacity:0.8;margin:0 0 14px;">Your data is saved. You'll review AI notes next.</p>
      <div style="display:flex;gap:8px;justify-content:center;">
        <button class="latch-end-no" style="padding:8px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:transparent;color:#fff;cursor:pointer;font-size:13px;">Keep going</button>
        <button class="latch-end-yes" style="padding:8px 18px;border-radius:8px;border:none;background:#00D4AA;color:#0A0E1A;cursor:pointer;font-weight:600;font-size:13px;">Yes, finish up</button>
      </div>
    </div>
  `;
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.5);';
  overlay.querySelector('.latch-end-confirm-card').style.cssText = 'background:#1a1f2e;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:20px 24px;text-align:center;color:#fff;font-family:system-ui,sans-serif;max-width:300px;';

  shadow.appendChild(overlay);
  setTimeout(() => overlay.querySelector('.latch-end-yes')?.focus(), 50);

  overlay.querySelector('.latch-end-no').addEventListener('click', () => overlay.remove());
  overlay.querySelector('.latch-end-yes').addEventListener('click', () => {
    overlay.remove();
    const durationMs = sessionTime();
    pushEvent('session_end', { timestamp_ms: durationMs });
    flush();

    chrome.runtime.sendMessage({
      type: 'COMPLETE_SESSION',
      durationSeconds: Math.round(durationMs / 1000),
    });

    onEndCallback?.();
  });

  // Close on Escape
  overlay.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') overlay.remove();
  });
}

function handleStepDone() {
  if (currentStep < totalSteps - 1) {
    updateStep(currentStep + 1, totalSteps);
  } else {
    // Last step — end the session
    handleEnd();
  }
}

function getTaskText(stepIndex) {
  if (!tasks || stepIndex >= tasks.length) return '';
  const task = tasks[stepIndex];
  return typeof task === 'string' ? task : task?.title || task?.description || '';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

export function updateStep(index, total) {
  currentStep = index;
  if (total !== undefined) totalSteps = total;
  const el = shadow?.querySelector('.latch-step');
  if (el) el.textContent = `Step ${index + 1} / ${totalSteps}`;

  // Update task description
  const taskBar = shadow?.querySelector('.latch-task-bar');
  const taskText = getTaskText(index);
  if (taskBar) {
    taskBar.innerHTML = taskText
      ? `<span class="latch-task-label">Step ${index + 1}:</span><span class="latch-task-text">${escapeHtml(taskText)}</span>`
      : '';
  }

  // Update mini-chat context
  MiniChat.updateContext({ stepIndex: index, currentTask: taskText });

  // Persist current step to session state so it survives navigation
  chrome.runtime.sendMessage({ type: 'UPDATE_CURRENT_STEP', stepIndex: index });

  // Flush buffer on step transition
  flush();
  pushEvent('step_transition', {
    step_index: index,
    timestamp_ms: sessionTime(),
  });
}

export function unmount() {
  clearInterval(timerInterval);
  clearTimeout(promptTimeout);
  MiniChat.destroy();
  host?.remove();
  host = null;
  shadow = null;
}

/** Make an element draggable by a handle */
function makeDraggable(element, handle) {
  let isDragging = false;
  let startX, startY, origRight, origBottom;

  handle.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = element.getBoundingClientRect();
    origRight = window.innerWidth - rect.right;
    origBottom = window.innerHeight - rect.bottom;
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    element.style.right = `${Math.max(0, origRight - dx)}px`;
    element.style.bottom = `${Math.max(0, origBottom - dy)}px`;
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
  });
}
