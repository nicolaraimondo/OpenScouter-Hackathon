/**
 * ElementContext — Shared singleton tracking what the user is focused on.
 *
 * Updated by cursor-tracker (mousemove) and face-tracker (gaze).
 * Read by voice-capture and face-tracker when tagging data points.
 *
 * This is the core element correlation engine: every data point from
 * any stream can call getElementSelector() to know which page element
 * the user was interacting with at that moment.
 */

const context = {
  cursorX: 0,
  cursorY: 0,
  cursorElement: null,
  cursorSelector: '',
  gazeX: null,
  gazeY: null,
  gazeElement: null,
  gazeSelector: '',
  pageUrl: '',
  currentStepIndex: -1,
  lastUpdatedMs: 0,
};

/**
 * Generate a CSS selector for a DOM element.
 * Builds a path from the element to its nearest identifiable ancestor.
 */
export function getSelector(el) {
  if (!el || el === document.body) return 'body';
  if (el.id) return `#${el.id}`;
  const tag = el.tagName.toLowerCase();
  const classes = el.className
    ? `.${el.className.toString().trim().split(/\s+/).join('.')}`
    : '';
  const parent = el.parentElement;
  if (!parent) return tag + classes;
  const siblings = Array.from(parent.children).filter(
    (c) => c.tagName === el.tagName
  );
  const index = siblings.indexOf(el);
  const nth = siblings.length > 1 ? `:nth-child(${index + 1})` : '';
  return `${getSelector(parent)} > ${tag}${classes}${nth}`;
}

/** Called by cursor-tracker at 30fps */
export function updateCursor(x, y, element, selector) {
  context.cursorX = x;
  context.cursorY = y;
  context.cursorElement = element;
  context.cursorSelector = selector;
  context.pageUrl = window.location.href;
  context.lastUpdatedMs = performance.now();
}

/** Called by face-tracker when gaze position is estimated */
export function updateGaze(x, y) {
  context.gazeX = x;
  context.gazeY = y;
  try {
    const el = document.elementFromPoint(x, y);
    if (el) {
      context.gazeElement = el;
      context.gazeSelector = getSelector(el);
    }
  } catch (_) {
    // elementFromPoint can fail if coords are outside viewport
  }
}

export function updateStep(stepIndex) {
  context.currentStepIndex = stepIndex;
}

/** Returns a snapshot copy of the current context */
export function getContext() {
  return {
    cursorX: context.cursorX,
    cursorY: context.cursorY,
    cursorSelector: context.cursorSelector,
    gazeX: context.gazeX,
    gazeY: context.gazeY,
    gazeSelector: context.gazeSelector,
    pageUrl: context.pageUrl || window.location.href,
    currentStepIndex: context.currentStepIndex,
  };
}

/**
 * Returns the best available element selector.
 * Prefers gaze-tracked element, falls back to cursor element.
 */
export function getElementSelector() {
  return context.gazeSelector || context.cursorSelector;
}

/**
 * Safely extract visible text from an element, filtering out sensitive content.
 * Returns null for form inputs, password fields, and sensitive elements.
 */
export function safeElementText(el) {
  if (!el) return null;
  const tag = el.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return null;
  const type = (el.type || '').toLowerCase();
  if (type === 'password' || type === 'email' || type === 'tel' || type === 'number') return null;
  if (el.getAttribute?.('data-sensitive') !== null && el.hasAttribute?.('data-sensitive')) return null;
  if (el.getAttribute?.('aria-hidden') === 'true') return null;
  const text = el.textContent?.trim().slice(0, 80);
  return text || null;
}

/** Returns the best available position (gaze preferred, cursor fallback) */
export function getPosition() {
  if (context.gazeX !== null) {
    return { x: context.gazeX, y: context.gazeY };
  }
  return { x: context.cursorX, y: context.cursorY };
}
