/**
 * Briefing Overlay CSS — Injected into Shadow DOM for complete style isolation.
 * ND-friendly: calm colours, clear labels, high contrast, no animations.
 * Matches the Latch design language (dark navy #1a1f2e).
 */

export const BRIEFING_CSS = `
  :host {
    all: initial;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }

  .latch-briefing-overlay {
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

  .latch-briefing-card {
    background: #1a1f2e;
    border: 1px solid #2d3548;
    border-radius: 16px;
    padding: 32px;
    width: 480px;
    max-width: 90vw;
    max-height: 85vh;
    overflow-y: auto;
    color: #e2e8f0;
    box-shadow: 0 8px 40px rgba(0, 0, 0, 0.5);
  }

  .latch-briefing-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 20px;
  }

  .latch-briefing-logo {
    background: #64b5f6;
    color: #0a0e1a;
    font-weight: 800;
    font-size: 14px;
    letter-spacing: 1px;
    padding: 6px 10px;
    border-radius: 8px;
  }

  .latch-briefing-title {
    font-size: 20px;
    font-weight: 700;
    margin: 0;
    color: #f1f5f9;
  }

  .latch-briefing-meta {
    display: flex;
    gap: 16px;
    margin-bottom: 20px;
    flex-wrap: wrap;
  }

  .latch-briefing-meta-item {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: #94a3b8;
  }

  .latch-briefing-meta-icon {
    font-size: 16px;
  }

  .latch-briefing-meta-value {
    color: #e2e8f0;
    font-weight: 600;
  }

  .latch-briefing-section {
    margin-bottom: 20px;
  }

  .latch-briefing-section h3 {
    font-size: 14px;
    font-weight: 600;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin: 0 0 10px;
  }

  .latch-briefing-tasks {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .latch-briefing-tasks li {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px solid #2d3548;
    font-size: 14px;
    line-height: 1.4;
  }

  .latch-briefing-tasks li:last-child {
    border-bottom: none;
  }

  .latch-briefing-step-num {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #2d3548;
    color: #64b5f6;
    font-size: 12px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .latch-briefing-recording-info {
    background: #0f1219;
    border: 1px solid #2d3548;
    border-radius: 10px;
    padding: 14px;
  }

  .latch-briefing-recording-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 0;
    font-size: 13px;
    color: #94a3b8;
  }

  .latch-briefing-recording-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #059669;
    flex-shrink: 0;
  }

  .latch-briefing-actions {
    display: flex;
    gap: 12px;
    margin-top: 24px;
  }

  .latch-briefing-btn-start {
    flex: 1;
    padding: 12px 20px;
    background: #059669;
    color: #fff;
    border: none;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    letter-spacing: 0.3px;
  }

  .latch-briefing-btn-start:hover {
    background: #047857;
  }

  .latch-briefing-btn-start:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  .latch-briefing-btn-decline {
    padding: 12px 20px;
    background: transparent;
    color: #94a3b8;
    border: 1px solid #2d3548;
    border-radius: 10px;
    font-size: 14px;
    cursor: pointer;
  }

  .latch-briefing-btn-decline:hover {
    border-color: #475569;
    color: #e2e8f0;
  }

  .latch-briefing-btn-decline:focus-visible {
    outline: 2px solid #64b5f6;
    outline-offset: 2px;
  }

  .latch-briefing-note {
    margin-top: 16px;
    font-size: 12px;
    color: #64748b;
    line-height: 1.5;
    text-align: center;
  }

  .latch-briefing-error {
    background: #1a1f2e;
    border: 1px solid #dc2626;
    border-radius: 12px;
    padding: 24px;
    color: #f87171;
    text-align: center;
    max-width: 400px;
  }

  .latch-briefing-error h3 {
    margin: 0 0 8px;
    font-size: 16px;
    color: #f87171;
  }

  .latch-briefing-error p {
    margin: 0;
    font-size: 14px;
    color: #94a3b8;
  }

  .latch-briefing-loading {
    text-align: center;
    padding: 40px;
    color: #94a3b8;
    font-size: 14px;
  }

  .latch-briefing-loading .dot-pulse {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #64b5f6;
    margin: 0 3px;
    opacity: 0.4;
  }
`;
