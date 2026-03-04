/**
 * Feedback Overlay CSS — Injected into Shadow DOM for complete style isolation.
 * ND-friendly: calm colours, clear labels, minimal questions.
 */

export const FEEDBACK_CSS = `
  :host {
    all: initial;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }

  .latch-feedback-overlay {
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

  .latch-feedback-card {
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-radius: 16px;
    padding: 32px;
    width: 420px;
    max-width: 90vw;
    color: #e2e8f0;
    box-shadow: 0 8px 40px rgba(0, 0, 0, 0.5);
  }

  .latch-feedback-header {
    text-align: center;
    margin-bottom: 24px;
  }

  .latch-feedback-header h2 {
    font-size: 20px;
    font-weight: 700;
    margin: 0 0 6px;
    color: #f1f5f9;
  }

  .latch-feedback-header p {
    font-size: 14px;
    color: #94a3b8;
    margin: 0;
  }

  .latch-feedback-section {
    margin-bottom: 20px;
  }

  .latch-feedback-label {
    display: block;
    font-size: 14px;
    font-weight: 600;
    color: #e2e8f0;
    margin-bottom: 10px;
  }

  /* Emoji rating */
  .latch-feedback-emojis {
    display: flex;
    gap: 8px;
    justify-content: center;
  }

  .latch-feedback-emoji {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    border: 2px solid #2d3548;
    background: #0f1219;
    font-size: 24px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: border-color 0.15s ease, transform 0.15s ease;
  }

  .latch-feedback-emoji:hover {
    border-color: #475569;
    transform: scale(1.08);
  }

  .latch-feedback-emoji.selected {
    border-color: #64b5f6;
    background: #1e293b;
    transform: scale(1.1);
  }

  .latch-feedback-emoji:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  /* Text area */
  .latch-feedback-textarea {
    width: 100%;
    padding: 10px 12px;
    background: #0f1219;
    border: 1px solid #2d3548;
    border-radius: 8px;
    color: #e2e8f0;
    font-size: 14px;
    font-family: inherit;
    resize: vertical;
    min-height: 60px;
    box-sizing: border-box;
  }

  .latch-feedback-textarea:focus {
    outline: none;
    border-color: #64b5f6;
  }

  .latch-feedback-textarea::placeholder {
    color: #64748b;
  }

  /* Toggle */
  .latch-feedback-toggle {
    display: flex;
    gap: 12px;
  }

  .latch-feedback-toggle-btn {
    flex: 1;
    padding: 10px 16px;
    border-radius: 8px;
    border: 2px solid #2d3548;
    background: #0f1219;
    color: #94a3b8;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    text-align: center;
  }

  .latch-feedback-toggle-btn:hover {
    border-color: #475569;
  }

  .latch-feedback-toggle-btn.selected {
    border-color: #059669;
    background: #064e3b;
    color: #6ee7b7;
  }

  .latch-feedback-toggle-btn.selected-no {
    border-color: #dc2626;
    background: #450a0a;
    color: #fca5a5;
  }

  .latch-feedback-toggle-btn:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  /* Submit */
  .latch-feedback-submit {
    width: 100%;
    padding: 14px 20px;
    background: #059669;
    color: #fff;
    border: none;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    margin-top: 8px;
  }

  .latch-feedback-submit:hover {
    background: #047857;
  }

  .latch-feedback-submit:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  .latch-feedback-submit:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Success state */
  .latch-feedback-success {
    text-align: center;
    padding: 20px 0;
  }

  .latch-feedback-success-icon {
    font-size: 48px;
    margin-bottom: 12px;
  }

  .latch-feedback-success h3 {
    font-size: 18px;
    font-weight: 700;
    margin: 0 0 6px;
    color: #6ee7b7;
  }

  .latch-feedback-success p {
    font-size: 14px;
    color: #94a3b8;
    margin: 0;
  }
`;
