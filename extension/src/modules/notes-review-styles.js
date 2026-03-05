/**
 * Notes Review Overlay CSS — Injected into Shadow DOM for complete style isolation.
 * ND-friendly: warm tone, no jargon, large tap targets, easy editing.
 *
 * Severity is shown as friendly colour dots:
 *   critical → "Big deal" (red)
 *   major    → "Worth fixing" (orange)
 *   minor    → "Small thing" (yellow-green)
 *   info     → "Just a thought" (blue)
 */

export const NOTES_REVIEW_CSS = `
  :host {
    all: initial;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }

  /* Overlay backdrop */
  .latch-notes-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(10, 14, 26, 0.92);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2147483647;
    padding: 20px;
  }

  /* Main card */
  .latch-notes-card {
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-radius: 16px;
    padding: 28px 28px 24px;
    width: 520px;
    max-width: 92vw;
    max-height: 85vh;
    overflow-y: auto;
    color: #e2e8f0;
    box-shadow: 0 8px 40px rgba(0, 0, 0, 0.5);
  }

  /* Scrollbar styling */
  .latch-notes-card::-webkit-scrollbar {
    width: 6px;
  }
  .latch-notes-card::-webkit-scrollbar-track {
    background: transparent;
  }
  .latch-notes-card::-webkit-scrollbar-thumb {
    background: #2d3548;
    border-radius: 3px;
  }

  /* Header */
  .latch-notes-header {
    text-align: center;
    margin-bottom: 22px;
  }

  .latch-notes-header h2 {
    font-size: 20px;
    font-weight: 700;
    margin: 0 0 6px;
    color: #f1f5f9;
  }

  .latch-notes-header p {
    font-size: 14px;
    color: #94a3b8;
    margin: 0;
    line-height: 1.4;
  }

  /* Note list */
  .latch-notes-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  /* Individual note card — big tap target */
  .latch-notes-item {
    background: #0f1219;
    border: 1px solid #2d3548;
    border-radius: 12px;
    padding: 16px;
    cursor: pointer;
    transition: border-color 0.15s ease;
    min-height: 44px;
  }

  .latch-notes-item:hover {
    border-color: #475569;
  }

  .latch-notes-item.editing {
    border-color: #64b5f6;
    cursor: default;
  }

  /* Note header row: colour dot + importance label */
  .latch-notes-item-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }

  /* Friendly colour dot */
  .latch-notes-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .latch-notes-dot.critical { background: #ef4444; }
  .latch-notes-dot.major    { background: #f97316; }
  .latch-notes-dot.minor    { background: #a3e635; }
  .latch-notes-dot.info     { background: #60a5fa; }

  /* Friendly importance label */
  .latch-notes-importance {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.3px;
  }
  .latch-notes-importance.critical { color: #fca5a5; }
  .latch-notes-importance.major    { color: #fdba74; }
  .latch-notes-importance.minor    { color: #d9f99d; }
  .latch-notes-importance.info     { color: #93c5fd; }

  /* Edited badge */
  .latch-notes-edited {
    font-size: 11px;
    color: #6ee7b7;
    margin-left: auto;
  }

  /* Note content text (tap to edit) */
  .latch-notes-text {
    font-size: 14px;
    line-height: 1.55;
    color: #e2e8f0;
    margin: 0;
  }

  .latch-notes-hint {
    font-size: 11px;
    color: #64748b;
    margin-top: 6px;
  }

  /* Editable textarea (appears on tap) */
  .latch-notes-textarea {
    width: 100%;
    padding: 10px 12px;
    background: #1a1f2e;
    border: 1px solid #475569;
    border-radius: 8px;
    color: #f1f5f9;
    font-size: 14px;
    font-family: inherit;
    line-height: 1.55;
    resize: vertical;
    min-height: 50px;
    box-sizing: border-box;
  }

  .latch-notes-textarea:focus {
    outline: none;
    border-color: #64b5f6;
    box-shadow: 0 0 0 2px rgba(100, 181, 246, 0.15);
  }

  .latch-notes-textarea::placeholder {
    color: #64748b;
  }

  /* "Something else I noticed" add button */
  .latch-notes-add {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border: 2px dashed #2d3548;
    border-radius: 12px;
    padding: 16px;
    margin-top: 12px;
    cursor: pointer;
    color: #94a3b8;
    font-size: 14px;
    transition: border-color 0.15s ease, color 0.15s ease;
    min-height: 44px;
  }

  .latch-notes-add:hover {
    border-color: #475569;
    color: #e2e8f0;
  }

  .latch-notes-add:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  /* New note form (inline, with importance picker) */
  .latch-notes-new {
    background: #0f1219;
    border: 2px solid #059669;
    border-radius: 12px;
    padding: 16px;
    margin-top: 10px;
  }

  .latch-notes-new-label {
    font-size: 13px;
    font-weight: 600;
    color: #6ee7b7;
    margin-bottom: 8px;
    display: block;
  }

  /* Importance picker (4 friendly buttons) */
  .latch-notes-importance-picker {
    display: flex;
    gap: 6px;
    margin-top: 10px;
    flex-wrap: wrap;
  }

  .latch-notes-importance-btn {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 6px 12px;
    border-radius: 20px;
    border: 1px solid #2d3548;
    background: #1a1f2e;
    color: #94a3b8;
    font-size: 12px;
    cursor: pointer;
    transition: border-color 0.15s ease;
    white-space: nowrap;
    min-height: 32px;
  }

  .latch-notes-importance-btn:hover {
    border-color: #475569;
    color: #e2e8f0;
  }

  .latch-notes-importance-btn.selected {
    border-color: #64b5f6;
    color: #f1f5f9;
    background: #1e293b;
  }

  .latch-notes-importance-btn:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  /* Action buttons row */
  .latch-notes-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 22px;
  }

  .latch-notes-btn-confirm {
    flex: 1;
    padding: 14px 20px;
    background: #059669;
    color: #fff;
    border: none;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    min-height: 48px;
    transition: background 0.15s ease;
  }

  .latch-notes-btn-confirm:hover {
    background: #047857;
  }

  .latch-notes-btn-confirm:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  .latch-notes-btn-skip {
    padding: 14px 16px;
    background: transparent;
    color: #64748b;
    border: none;
    font-size: 13px;
    cursor: pointer;
    min-height: 48px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .latch-notes-btn-skip:hover {
    color: #94a3b8;
  }

  .latch-notes-btn-skip:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  /* Loading state */
  .latch-notes-loading {
    text-align: center;
    padding: 40px 20px;
    color: #94a3b8;
    font-size: 14px;
  }

  .latch-notes-loading p {
    margin: 0;
  }

  /* Spinner */
  .latch-notes-spinner {
    display: inline-block;
    width: 24px;
    height: 24px;
    border: 3px solid #2d3548;
    border-top-color: #64b5f6;
    border-radius: 50%;
    animation: latch-spin 0.8s linear infinite;
    margin-bottom: 12px;
  }

  @keyframes latch-spin {
    to { transform: rotate(360deg); }
  }

  /* Progress bar */
  .latch-notes-progress-bar {
    width: 200px;
    height: 6px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
    margin: 12px auto 0;
    overflow: hidden;
  }

  .latch-notes-progress-fill {
    height: 100%;
    background: #6C63FF;
    border-radius: 3px;
    transition: width 1s linear;
  }

  /* Empty state */
  .latch-notes-empty {
    text-align: center;
    padding: 20px;
    color: #94a3b8;
    font-size: 14px;
    line-height: 1.5;
  }
`;
