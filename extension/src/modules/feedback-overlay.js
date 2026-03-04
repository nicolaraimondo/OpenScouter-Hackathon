/**
 * FeedbackOverlay — Post-session feedback in the extension.
 *
 * Replaces /session/[id]/feedback. Shows 3 quick questions:
 * 1. Emoji experience rating (1-5)
 * 2. Optional text box for comments
 * 3. Yes/No toggle: "Would you do this again?"
 *
 * Uses Shadow DOM for complete CSS isolation from the target page.
 */

import { FEEDBACK_CSS } from './feedback-styles.js';

let host = null;
let shadow = null;

const EMOJIS = [
  { value: 1, emoji: '\u{1F629}', label: 'Terrible' },
  { value: 2, emoji: '\u{1F615}', label: 'Difficult' },
  { value: 3, emoji: '\u{1F610}', label: 'Okay' },
  { value: 4, emoji: '\u{1F642}', label: 'Good' },
  { value: 5, emoji: '\u{1F60A}', label: 'Great' },
];

/**
 * Show the feedback overlay.
 * @param {Object} sessionConfig - The finished session config
 * @param {Function} onSubmit - Called with feedback data when submitted
 */
export function show(sessionConfig, onSubmit) {
  if (host) unmount();

  let selectedRating = null;
  let selectedWouldRepeat = null;

  host = document.createElement('div');
  host.id = 'latch-feedback-host';
  shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = FEEDBACK_CSS;
  shadow.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'latch-feedback-overlay';

  const card = document.createElement('div');
  card.className = 'latch-feedback-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Session feedback');

  card.innerHTML = `
    <div class="latch-feedback-header">
      <h2>Nice work!</h2>
      <p>Quick feedback before you go (takes 10 seconds)</p>
    </div>

    <div class="latch-feedback-section">
      <label class="latch-feedback-label">How was the experience?</label>
      <div class="latch-feedback-emojis">
        ${EMOJIS.map(
          (e) =>
            `<button class="latch-feedback-emoji" data-value="${e.value}" title="${e.label}" aria-label="${e.label}">${e.emoji}</button>`
        ).join('')}
      </div>
    </div>

    <div class="latch-feedback-section">
      <label class="latch-feedback-label">Anything you want to share? (optional)</label>
      <textarea class="latch-feedback-textarea" placeholder="What went well? What was tricky?"></textarea>
    </div>

    <div class="latch-feedback-section">
      <label class="latch-feedback-label">Would you do a test like this again?</label>
      <div class="latch-feedback-toggle">
        <button class="latch-feedback-toggle-btn" data-value="yes">Yes</button>
        <button class="latch-feedback-toggle-btn" data-value="no">No</button>
      </div>
    </div>

    <button class="latch-feedback-submit" disabled>Submit</button>
  `;

  overlay.appendChild(card);
  shadow.appendChild(overlay);
  document.body.appendChild(host);

  // Emoji selection
  const emojiButtons = card.querySelectorAll('.latch-feedback-emoji');
  emojiButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      emojiButtons.forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedRating = parseInt(btn.dataset.value, 10);
      updateSubmitState();
    });
  });

  // Toggle selection
  const toggleButtons = card.querySelectorAll('.latch-feedback-toggle-btn');
  toggleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleButtons.forEach((b) => {
        b.classList.remove('selected', 'selected-no');
      });
      selectedWouldRepeat = btn.dataset.value === 'yes';
      btn.classList.add(selectedWouldRepeat ? 'selected' : 'selected-no');
      updateSubmitState();
    });
  });

  const submitBtn = card.querySelector('.latch-feedback-submit');

  function updateSubmitState() {
    submitBtn.disabled = selectedRating === null;
  }

  submitBtn.addEventListener('click', () => {
    const comments = card.querySelector('.latch-feedback-textarea').value.trim();

    const feedback = {
      overall_experience: selectedRating,
      comments: comments || null,
      would_repeat: selectedWouldRepeat,
    };

    // Show success state
    card.innerHTML = `
      <div class="latch-feedback-success">
        <div class="latch-feedback-success-icon">\u{2705}</div>
        <h3>Thanks for your feedback!</h3>
        <p>${sessionConfig.payAmount ? `\u{00A3}${sessionConfig.payAmount} is processing \u{2014} usually arrives within 3 days.` : 'Your session has been recorded.'}</p>
      </div>
    `;

    onSubmit(feedback);

    // Auto-dismiss after 4 seconds
    setTimeout(() => unmount(), 4000);
  });

  // Focus first emoji for keyboard accessibility
  setTimeout(() => emojiButtons[0]?.focus(), 100);
}

export function unmount() {
  host?.remove();
  host = null;
  shadow = null;
}
