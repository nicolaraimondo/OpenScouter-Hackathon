/**
 * Toolbar CSS — Injected into Shadow DOM for complete style isolation.
 * ND-friendly: no animations, calm colours, clear labels, high contrast.
 */

export const TOOLBAR_CSS = `
  :host {
    all: initial;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }

  .latch-toolbar {
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 2147483647;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
    color: #e2e8f0;
    font-size: 13px;
    opacity: 0.85;
    transition: opacity 0.2s ease;
    cursor: default;
    user-select: none;
  }

  .latch-toolbar:hover {
    opacity: 1;
  }

  .latch-drag-handle {
    font-weight: 700;
    font-size: 11px;
    letter-spacing: 1.5px;
    color: #64b5f6;
    cursor: grab;
    padding: 2px 6px;
    border-right: 1px solid #2d3548;
    margin-right: 4px;
  }

  .latch-drag-handle:active {
    cursor: grabbing;
  }

  .latch-step {
    color: #94a3b8;
    font-size: 12px;
    white-space: nowrap;
  }

  .latch-timer {
    font-variant-numeric: tabular-nums;
    color: #94a3b8;
    font-size: 12px;
    min-width: 40px;
    text-align: center;
  }

  .latch-btn {
    border: none;
    border-radius: 6px;
    padding: 5px 10px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    line-height: 1.2;
  }

  .latch-btn:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  .latch-flag {
    background: #dc2626;
    color: #fff;
  }
  .latch-flag:hover {
    background: #ef4444;
  }

  .latch-break {
    background: #2d3548;
    color: #e2e8f0;
  }
  .latch-break:hover {
    background: #374151;
  }
  .latch-break.paused {
    background: #059669;
    color: #fff;
  }

  .latch-end {
    background: #2d3548;
    color: #f87171;
  }
  .latch-end:hover {
    background: #374151;
  }

  .latch-recording-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #dc2626;
    flex-shrink: 0;
  }
  .latch-recording-dot.paused {
    background: #94a3b8;
  }

  /* Flag modal overlay */
  .latch-flag-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2147483647;
  }

  .latch-flag-modal {
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-radius: 12px;
    padding: 20px;
    width: 360px;
    max-width: 90vw;
    color: #e2e8f0;
  }

  .latch-flag-modal h3 {
    margin: 0 0 12px;
    font-size: 16px;
    font-weight: 600;
  }

  .latch-flag-modal label {
    display: block;
    margin: 8px 0 4px;
    font-size: 12px;
    color: #94a3b8;
  }

  .latch-flag-modal select,
  .latch-flag-modal textarea {
    width: 100%;
    padding: 6px 8px;
    background: #0f1219;
    border: 1px solid #2d3548;
    border-radius: 6px;
    color: #e2e8f0;
    font-size: 13px;
    font-family: inherit;
  }

  .latch-flag-modal textarea {
    resize: vertical;
    min-height: 60px;
  }

  .latch-flag-modal .latch-flag-actions {
    display: flex;
    gap: 8px;
    margin-top: 12px;
    justify-content: flex-end;
  }

  .latch-flag-modal .latch-btn-cancel {
    background: #2d3548;
    color: #e2e8f0;
    border: none;
    border-radius: 6px;
    padding: 6px 14px;
    font-size: 13px;
    cursor: pointer;
  }

  .latch-flag-modal .latch-btn-submit {
    background: #dc2626;
    color: #fff;
    border: none;
    border-radius: 6px;
    padding: 6px 14px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .latch-screenshot-preview {
    width: 100%;
    border-radius: 6px;
    border: 1px solid #2d3548;
    margin-bottom: 8px;
    max-height: 150px;
    object-fit: contain;
    background: #0f1219;
  }

  /* Break overlay */
  .latch-break-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(15, 18, 25, 0.85);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 2147483646;
    color: #e2e8f0;
  }

  .latch-break-overlay h2 {
    font-size: 24px;
    margin: 0 0 8px;
  }

  .latch-break-overlay p {
    font-size: 14px;
    color: #94a3b8;
    margin: 0;
  }

  /* Think-aloud prompt */
  .latch-prompt {
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-radius: 8px;
    padding: 8px 16px;
    color: #94a3b8;
    font-size: 13px;
    z-index: 2147483646;
    opacity: 0;
    transition: opacity 0.3s ease;
    pointer-events: none;
  }

  .latch-prompt.visible {
    opacity: 1;
  }

  /* Done button (step progression) */
  .latch-done {
    background: #059669;
    color: #fff;
  }
  .latch-done:hover {
    background: #047857;
  }

  /* Task description bar */
  .latch-task-bar {
    position: fixed;
    bottom: 60px;
    right: 20px;
    z-index: 2147483646;
    max-width: 420px;
    padding: 10px 16px;
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-left: 3px solid #64b5f6;
    border-radius: 8px;
    color: #e2e8f0;
    font-size: 14px;
    line-height: 1.5;
  }
  .latch-task-bar:empty {
    display: none;
  }
  .latch-task-label {
    color: #64b5f6;
    font-weight: 700;
    font-size: 11px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    margin-right: 6px;
  }
  .latch-task-text {
    color: #e2e8f0;
  }

  /* Session start summary overlay */
  .latch-summary-overlay {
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
    color: #e2e8f0;
  }
  .latch-summary-overlay.fade-out {
    opacity: 0;
    transition: opacity 0.3s ease;
  }
  .latch-summary-card {
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-radius: 16px;
    padding: 32px 36px;
    max-width: 480px;
    width: 90vw;
    text-align: center;
  }
  .latch-summary-card h2 {
    font-size: 20px;
    font-weight: 700;
    margin: 0 0 20px;
    color: #e2e8f0;
  }
  .latch-summary-tasks {
    list-style: none;
    padding: 0;
    margin: 0 0 20px;
    text-align: left;
  }
  .latch-summary-tasks li {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 8px 0;
    border-bottom: 1px solid #2d3548;
    font-size: 14px;
    line-height: 1.5;
  }
  .latch-summary-tasks li:last-child {
    border-bottom: none;
  }
  .latch-summary-num {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: #2d3548;
    color: #64b5f6;
    font-size: 13px;
    font-weight: 700;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .latch-summary-reassure {
    font-size: 13px;
    color: #94a3b8;
    margin: 0 0 24px;
    line-height: 1.5;
  }
  .latch-summary-btn {
    background: #059669;
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 12px 32px;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    letter-spacing: 0.3px;
  }
  .latch-summary-btn:hover {
    background: #047857;
  }
  .latch-summary-btn:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  /* Chat toggle button */
  .latch-chat-toggle {
    background: #1e3a5f;
    color: #64b5f6;
  }
  .latch-chat-toggle:hover {
    background: #1e40af;
    color: #fff;
  }
  .latch-chat-toggle.active {
    background: #2563eb;
    color: #fff;
  }

  /* Mini-chat panel */
  .latch-chat-panel {
    position: fixed;
    bottom: 60px;
    right: 20px;
    z-index: 2147483646;
    width: 300px;
    max-height: 400px;
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
    display: none;
    flex-direction: column;
    overflow: hidden;
  }
  .latch-chat-panel.open {
    display: flex;
  }

  .latch-chat-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 14px;
    border-bottom: 1px solid #2d3548;
  }
  .latch-chat-title {
    font-size: 13px;
    font-weight: 700;
    color: #64b5f6;
    letter-spacing: 0.5px;
  }
  .latch-chat-close {
    background: none;
    border: none;
    color: #94a3b8;
    font-size: 18px;
    cursor: pointer;
    padding: 0 4px;
  }
  .latch-chat-close:hover {
    color: #e2e8f0;
  }

  .latch-chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 10px 14px;
    max-height: 280px;
  }

  .latch-chat-msg {
    margin-bottom: 8px;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 13px;
    line-height: 1.4;
    word-wrap: break-word;
  }
  .latch-chat-msg-user {
    background: #1e3a5f;
    color: #e2e8f0;
    margin-left: 30px;
  }
  .latch-chat-msg-ai {
    background: #0f1219;
    color: #94a3b8;
    margin-right: 30px;
    border: 1px solid #2d3548;
  }

  .latch-chat-input-row {
    display: flex;
    gap: 6px;
    padding: 8px 10px;
    border-top: 1px solid #2d3548;
  }
  .latch-chat-input {
    flex: 1;
    padding: 6px 10px;
    background: #0f1219;
    border: 1px solid #2d3548;
    border-radius: 6px;
    color: #e2e8f0;
    font-size: 13px;
    font-family: inherit;
  }
  .latch-chat-input:focus {
    outline: none;
    border-color: #64b5f6;
  }
  .latch-chat-input::placeholder {
    color: #64748b;
  }
  .latch-chat-send {
    background: #2563eb;
    color: #fff;
    border: none;
    border-radius: 6px;
    padding: 6px 10px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }
  .latch-chat-send:hover {
    background: #1d4ed8;
  }
`;
