/**
 * NotesReviewOverlay — Post-session AI notes review in the extension.
 *
 * Shows after session ends, before feedback overlay. Lets testers:
 * 1. See what the AI spotted during their session
 * 2. Tap any note to edit it in plain language
 * 3. Add notes the AI missed
 * 4. Confirm and move on to feedback
 *
 * Uses Shadow DOM for complete CSS isolation from the target page.
 * All language is tester-friendly — no jargon, no WCAG codes, no "severity".
 */

import { NOTES_REVIEW_CSS } from './notes-review-styles.js';

let host = null;
let shadow = null;
let loadingTimer = null;

/**
 * Map technical severity to friendly labels testers understand.
 */
const IMPORTANCE_MAP = {
  critical: { dot: 'critical', label: 'Big deal',       emoji: '\u{1F534}' },
  major:    { dot: 'major',    label: 'Worth fixing',   emoji: '\u{1F7E0}' },
  minor:    { dot: 'minor',    label: 'Small thing',    emoji: '\u{1F7E1}' },
  info:     { dot: 'info',     label: 'Just a thought', emoji: '\u{1F535}' },
};

/**
 * Escape HTML to prevent XSS from note content.
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Show the notes review overlay.
 * @param {Array} notes - Array of AI note objects from the API
 * @param {Function} onConfirm - Called with { updates: [...], additions: [...] }
 * @param {Function} onSkip - Called when tester skips review
 */
export function show(notes, onConfirm, onSkip) {
  if (host) unmount();

  // Track edits and new notes
  const editedNotes = new Map(); // noteId → new content string
  const newNotes = []; // Array of { content, severity }

  host = document.createElement('div');
  host.id = 'latch-notes-review-host';
  shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = NOTES_REVIEW_CSS;
  shadow.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'latch-notes-overlay';

  const card = document.createElement('div');
  card.className = 'latch-notes-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Review what the AI found');

  // --- Header ---
  const header = document.createElement('div');
  header.className = 'latch-notes-header';
  const count = notes.length;
  header.innerHTML = `
    <h2>Here's what our AI spotted \u{1F440}</h2>
    <p>${count === 1
      ? 'We found 1 thing during your session. Tap it to edit, or just confirm.'
      : `We found ${count} things during your session. Tap any to edit, or just confirm.`
    }</p>
  `;
  card.appendChild(header);

  // --- Notes list ---
  const notesList = document.createElement('div');
  notesList.className = 'latch-notes-list';

  notes.forEach((note) => {
    const item = createNoteItem(note, editedNotes);
    notesList.appendChild(item);
  });

  card.appendChild(notesList);

  // --- Add note button ---
  const addBtn = document.createElement('div');
  addBtn.className = 'latch-notes-add';
  addBtn.setAttribute('role', 'button');
  addBtn.setAttribute('tabindex', '0');
  addBtn.innerHTML = '\u{FF0B} Something else I noticed';
  addBtn.addEventListener('click', () => {
    const form = createNewNoteForm(newNotes);
    notesList.appendChild(form);
    // Scroll card to show new form
    setTimeout(() => form.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
  });
  addBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      addBtn.click();
    }
  });
  card.appendChild(addBtn);

  // --- Action buttons ---
  const actions = document.createElement('div');
  actions.className = 'latch-notes-actions';

  const skipBtn = document.createElement('button');
  skipBtn.className = 'latch-notes-btn-skip';
  skipBtn.textContent = 'Skip for now';

  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'latch-notes-btn-confirm';
  confirmBtn.textContent = 'Looks good! \u{2713}';

  actions.appendChild(skipBtn);
  actions.appendChild(confirmBtn);
  card.appendChild(actions);

  overlay.appendChild(card);
  shadow.appendChild(overlay);
  document.body.appendChild(host);

  // --- Event bindings ---

  confirmBtn.addEventListener('click', () => {
    // Collect all edits
    const updates = [];
    editedNotes.forEach((content, id) => {
      updates.push({ id, content });
    });

    // Collect new notes (filter out empty ones)
    const additions = newNotes
      .filter((n) => n.content && n.content.trim().length > 0)
      .map((n) => ({ content: n.content.trim(), severity: n.severity || 'info' }));

    unmount();
    onConfirm({ updates, additions });
  });

  skipBtn.addEventListener('click', () => {
    unmount();
    onSkip?.();
  });

  // Close on Escape
  const handleKeydown = (e) => {
    if (e.key === 'Escape') {
      unmount();
      onSkip?.();
    }
  };
  card.addEventListener('keydown', handleKeydown);

  // Focus the confirm button (most common action)
  setTimeout(() => confirmBtn.focus(), 100);
}

/**
 * Create a single note card with tap-to-edit behaviour.
 */
function createNoteItem(note, editedNotes) {
  const severity = note.severity || 'info';
  const importance = IMPORTANCE_MAP[severity] || IMPORTANCE_MAP.info;

  const item = document.createElement('div');
  item.className = 'latch-notes-item';
  item.setAttribute('tabindex', '0');
  item.setAttribute('role', 'button');
  item.setAttribute('aria-label', `${importance.label}: ${note.content.slice(0, 60)}`);

  // Header: colour dot + friendly label
  const headerRow = document.createElement('div');
  headerRow.className = 'latch-notes-item-header';

  const dot = document.createElement('span');
  dot.className = `latch-notes-dot ${severity}`;
  headerRow.appendChild(dot);

  const label = document.createElement('span');
  label.className = `latch-notes-importance ${severity}`;
  label.textContent = importance.label;
  headerRow.appendChild(label);

  // Edited indicator (hidden initially)
  const editedBadge = document.createElement('span');
  editedBadge.className = 'latch-notes-edited';
  editedBadge.textContent = '';
  headerRow.appendChild(editedBadge);

  item.appendChild(headerRow);

  // Content text
  const textEl = document.createElement('p');
  textEl.className = 'latch-notes-text';
  textEl.textContent = note.content;
  item.appendChild(textEl);

  // Hint
  const hint = document.createElement('div');
  hint.className = 'latch-notes-hint';
  hint.textContent = 'Tap to edit';
  item.appendChild(hint);

  // Tap-to-edit behaviour
  function enterEditMode() {
    item.classList.add('editing');

    const textarea = document.createElement('textarea');
    textarea.className = 'latch-notes-textarea';
    textarea.value = editedNotes.get(note.id) || note.content;
    // Auto-size rows
    const lines = textarea.value.split('\n').length;
    textarea.rows = Math.max(2, Math.min(6, lines + 1));

    textEl.replaceWith(textarea);
    hint.textContent = 'Tap outside to save';
    textarea.focus();
    // Place cursor at end
    textarea.selectionStart = textarea.selectionEnd = textarea.value.length;

    textarea.addEventListener('blur', () => {
      const newContent = textarea.value.trim();
      const changed = newContent && newContent !== note.content;

      if (changed) {
        editedNotes.set(note.id, newContent);
      } else {
        editedNotes.delete(note.id);
      }

      // Switch back to text display
      const newText = document.createElement('p');
      newText.className = 'latch-notes-text';
      newText.textContent = newContent || note.content;
      textarea.replaceWith(newText);

      // Re-bind tap-to-edit on the new text element
      newText.addEventListener('click', (e) => {
        e.stopPropagation();
        textEl.replaceWith?.(null); // no-op, just reassign reference
        enterEditModeOnElement(newText);
      });

      item.classList.remove('editing');
      editedBadge.textContent = editedNotes.has(note.id) ? 'Edited \u{2713}' : '';
      hint.textContent = editedNotes.has(note.id) ? 'Edited' : 'Tap to edit';
    });

    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation(); // Don't close the whole overlay
        textarea.blur();
      }
    });
  }

  function enterEditModeOnElement(el) {
    item.classList.add('editing');

    const textarea = document.createElement('textarea');
    textarea.className = 'latch-notes-textarea';
    textarea.value = editedNotes.get(note.id) || note.content;
    const lines = textarea.value.split('\n').length;
    textarea.rows = Math.max(2, Math.min(6, lines + 1));

    el.replaceWith(textarea);
    hint.textContent = 'Tap outside to save';
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = textarea.value.length;

    textarea.addEventListener('blur', () => {
      const newContent = textarea.value.trim();
      const changed = newContent && newContent !== note.content;

      if (changed) {
        editedNotes.set(note.id, newContent);
      } else {
        editedNotes.delete(note.id);
      }

      const newText = document.createElement('p');
      newText.className = 'latch-notes-text';
      newText.textContent = newContent || note.content;
      textarea.replaceWith(newText);

      newText.addEventListener('click', (e) => {
        e.stopPropagation();
        enterEditModeOnElement(newText);
      });

      item.classList.remove('editing');
      editedBadge.textContent = editedNotes.has(note.id) ? 'Edited \u{2713}' : '';
      hint.textContent = editedNotes.has(note.id) ? 'Edited' : 'Tap to edit';
    });

    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        textarea.blur();
      }
    });
  }

  // Bind initial tap-to-edit
  item.addEventListener('click', () => {
    if (!item.classList.contains('editing')) {
      enterEditMode();
    }
  });

  item.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !item.classList.contains('editing')) {
      e.preventDefault();
      enterEditMode();
    }
  });

  return item;
}

/**
 * Create an inline form for adding a new tester note.
 */
function createNewNoteForm(newNotes) {
  const noteEntry = { content: '', severity: 'info' };
  newNotes.push(noteEntry);

  const form = document.createElement('div');
  form.className = 'latch-notes-new';

  const label = document.createElement('span');
  label.className = 'latch-notes-new-label';
  label.textContent = 'Your note';
  form.appendChild(label);

  const textarea = document.createElement('textarea');
  textarea.className = 'latch-notes-textarea';
  textarea.placeholder = 'What did you notice? E.g. "The menu was hard to find" or "Text was too small to read"';
  textarea.rows = 3;
  form.appendChild(textarea);

  // Importance picker
  const picker = document.createElement('div');
  picker.className = 'latch-notes-importance-picker';

  const levels = [
    { severity: 'info',     label: '\u{1F535} Just a thought' },
    { severity: 'minor',    label: '\u{1F7E1} Small thing' },
    { severity: 'major',    label: '\u{1F7E0} Worth fixing' },
    { severity: 'critical', label: '\u{1F534} Big deal' },
  ];

  levels.forEach((level, i) => {
    const btn = document.createElement('button');
    btn.className = 'latch-notes-importance-btn' + (i === 0 ? ' selected' : '');
    btn.textContent = level.label;
    btn.type = 'button';

    btn.addEventListener('click', () => {
      picker.querySelectorAll('.latch-notes-importance-btn').forEach((b) => {
        b.classList.remove('selected');
      });
      btn.classList.add('selected');
      noteEntry.severity = level.severity;
    });

    picker.appendChild(btn);
  });

  form.appendChild(picker);

  // Track content
  textarea.addEventListener('input', () => {
    noteEntry.content = textarea.value;
  });

  // Auto-focus the textarea
  setTimeout(() => textarea.focus(), 50);

  return form;
}

/**
 * Show a loading spinner with countdown timer and progress bar while AI analyses the session.
 * @param {number} maxSeconds - Estimated max time in seconds (default 30)
 */
export function showLoading(maxSeconds = 30) {
  if (host) unmount();

  host = document.createElement('div');
  host.id = 'latch-notes-review-host';
  shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = NOTES_REVIEW_CSS;
  shadow.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'latch-notes-overlay';

  const loading = document.createElement('div');
  loading.className = 'latch-notes-loading';
  loading.innerHTML = `
    <div class="latch-notes-spinner"></div>
    <p>Our AI is looking through your session...</p>
    <p class="latch-notes-timer" style="font-size:13px;opacity:0.7;margin-top:6px;">About ${maxSeconds}s left</p>
    <div class="latch-notes-progress-bar">
      <div class="latch-notes-progress-fill" style="width:0%"></div>
    </div>
  `;
  overlay.appendChild(loading);

  shadow.appendChild(overlay);
  document.body.appendChild(host);

  // Start countdown timer + progress bar
  const startTime = Date.now();
  const timerEl = shadow.querySelector('.latch-notes-timer');
  const fillEl = shadow.querySelector('.latch-notes-progress-fill');
  loadingTimer = setInterval(() => {
    const elapsed = Math.round((Date.now() - startTime) / 1000);
    const remaining = Math.max(0, maxSeconds - elapsed);
    const pct = Math.min(100, Math.round((elapsed / maxSeconds) * 100));

    if (timerEl) {
      timerEl.textContent = remaining > 0
        ? `About ${remaining}s left`
        : 'Almost there...';
    }
    if (fillEl) {
      fillEl.style.width = `${pct}%`;
    }
  }, 1000);
}

/**
 * Briefly show a "done" message before transitioning to notes review.
 */
export function showDone(elapsedSeconds) {
  if (loadingTimer) {
    clearInterval(loadingTimer);
    loadingTimer = null;
  }
  const loadingEl = shadow?.querySelector('.latch-notes-loading');
  if (loadingEl) {
    loadingEl.innerHTML = `
      <div style="font-size:32px;margin-bottom:8px;">\u2705</div>
      <p>Notes ready in ${elapsedSeconds}s</p>
    `;
  }
}

/**
 * Remove the overlay from the page.
 */
export function unmount() {
  if (loadingTimer) {
    clearInterval(loadingTimer);
    loadingTimer = null;
  }
  host?.remove();
  host = null;
  shadow = null;
}
