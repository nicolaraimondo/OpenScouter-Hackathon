/**
 * CursorTracker — Stream 1: Enhanced cursor/mouse tracking.
 *
 * Captures:
 * - Mouse position at 30fps (updates element-context every frame)
 * - Persists cursor_move events at ~10fps (every 3rd frame)
 * - Click events with full element metadata
 * - Rage click detection (3+ clicks within 500ms in 50px radius)
 * - Hover duration tracking (emits on element change if >500ms)
 * - Scroll position + depth (throttled 500ms)
 *
 * Every data point includes element_selector so the platform knows
 * exactly which page element the user was interacting with.
 */

import { updateCursor, getSelector, safeElementText } from './element-context.js';
import { pushEvent } from './event-buffer.js';
import { sessionTime, isPaused } from './session-clock.js';

// --- State ---
let positions = []; // ring buffer for velocity calc
let clickLog = [];  // recent clicks for rage detection
let hoverElement = null;
let hoverStartMs = 0;
let rafId = null;
let lastSampledX = -1;
let lastSampledY = -1;
let frameCount = 0;
let scrollTimeout = null;

// Pending mousemove (raw, not yet sampled)
let pendingX = 0;
let pendingY = 0;
let pendingTarget = null;
let hasPendingMove = false;

export function start() {
  document.addEventListener('mousemove', onMouseMove, { passive: true });
  document.addEventListener('click', onClick, true);
  document.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('focusin', onFocusIn, true);
  sampleLoop();
}

export function stop() {
  document.removeEventListener('mousemove', onMouseMove, { passive: true });
  document.removeEventListener('click', onClick, true);
  document.removeEventListener('scroll', onScroll, { passive: true });
  document.removeEventListener('keydown', onKeyDown, true);
  document.removeEventListener('focusin', onFocusIn, true);
  if (rafId) cancelAnimationFrame(rafId);
  if (scrollTimeout) clearTimeout(scrollTimeout);
  // Emit final hover if active
  emitHoverIfNeeded();
}

function onMouseMove(e) {
  pendingX = e.clientX;
  pendingY = e.clientY;
  pendingTarget = e.target;
  hasPendingMove = true;
}

/** RAF loop at ~30fps: read pending position, compute derived values */
function sampleLoop() {
  if (!isPaused() && hasPendingMove) {
    hasPendingMove = false;

    // Skip if position unchanged
    if (pendingX !== lastSampledX || pendingY !== lastSampledY) {
      lastSampledX = pendingX;
      lastSampledY = pendingY;

      const selector = getSelector(pendingTarget);
      updateCursor(pendingX, pendingY, pendingTarget, selector);

      // Hover tracking: detect element change
      if (pendingTarget !== hoverElement) {
        emitHoverIfNeeded();
        hoverElement = pendingTarget;
        hoverStartMs = sessionTime();
      }

      // Velocity calculation
      const now = sessionTime();
      positions.push({ x: pendingX, y: pendingY, t: now });
      if (positions.length > 5) positions.shift();

      // Persist every 3rd frame (~10fps to DB)
      frameCount++;
      if (frameCount % 3 === 0) {
        const velocity = computeVelocity(positions);
        pushEvent('cursor_move', {
          element_selector: selector,
          x: pendingX,
          y: pendingY,
          velocity_px_s: velocity,
          timestamp_ms: now,
        });
      }
    }
  }

  rafId = requestAnimationFrame(sampleLoop);
}

function emitHoverIfNeeded() {
  if (hoverElement) {
    const duration = sessionTime() - hoverStartMs;
    if (duration > 500) {
      pushEvent('hover', {
        element_selector: getSelector(hoverElement),
        element_tag: hoverElement.tagName?.toLowerCase(),
        element_text: safeElementText(hoverElement),
        duration_ms: duration,
        x: lastSampledX,
        y: lastSampledY,
        timestamp_ms: hoverStartMs,
      });
    }
  }
}

function onClick(e) {
  if (isPaused()) return;
  const now = sessionTime();
  const selector = getSelector(e.target);

  // Track for rage click detection
  clickLog.push({ x: e.clientX, y: e.clientY, t: now });
  clickLog = clickLog.filter((c) => now - c.t < 1000);

  // Rage click: 3+ clicks within 500ms within 50px radius
  const recent = clickLog.filter((c) => now - c.t < 500);
  if (recent.length >= 3) {
    const radius = maxDistance(recent);
    if (radius <= 50) {
      pushEvent('rage_click', {
        element_selector: selector,
        element_tag: e.target.tagName?.toLowerCase(),
        element_text: safeElementText(e.target),
        click_count: recent.length,
        radius_px: Math.round(radius),
        x: e.clientX,
        y: e.clientY,
        has_aria_label: !!e.target.getAttribute?.('aria-label'),
        has_role: !!e.target.getAttribute?.('role'),
        timestamp_ms: now,
      });
      clickLog = [];
      return;
    }
  }

  // Normal click
  pushEvent('click', {
    element_selector: selector,
    element_tag: e.target.tagName?.toLowerCase(),
    element_text: safeElementText(e.target),
    x: e.clientX,
    y: e.clientY,
    has_aria_label: !!e.target.getAttribute?.('aria-label'),
    has_role: !!e.target.getAttribute?.('role'),
    timestamp_ms: now,
  });
}

function onScroll() {
  if (isPaused() || scrollTimeout) return;
  scrollTimeout = setTimeout(() => {
    const now = sessionTime();
    const pageHeight = document.documentElement.scrollHeight;
    const viewportHeight = window.innerHeight;
    const scrollY = window.scrollY;
    const depthPct =
      pageHeight > viewportHeight
        ? Math.round((scrollY / (pageHeight - viewportHeight)) * 100)
        : 0;

    pushEvent('scroll', {
      scroll_x: window.scrollX,
      scroll_y: scrollY,
      page_height: pageHeight,
      viewport_height: viewportHeight,
      depth_pct: depthPct,
      timestamp_ms: now,
    });
    scrollTimeout = null;
  }, 500);
}

function onKeyDown(e) {
  if (isPaused()) return;
  if (e.key === 'Tab') {
    pushEvent('navigation', {
      navigation_type: 'keyboard_tab',
      shift: e.shiftKey,
      active_element: getSelector(document.activeElement),
      timestamp_ms: sessionTime(),
    });
  }
}

function onFocusIn(e) {
  if (isPaused()) return;
  const el = e.target;
  pushEvent('input', {
    action: 'focus',
    element_selector: getSelector(el),
    element_tag: el.tagName?.toLowerCase(),
    element_type: el.type || null,
    has_label: !!el.labels?.length || !!el.getAttribute?.('aria-label'),
    timestamp_ms: sessionTime(),
  });
}

function computeVelocity(pts) {
  if (pts.length < 2) return 0;
  const a = pts[pts.length - 2];
  const b = pts[pts.length - 1];
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const dt = (b.t - a.t) / 1000;
  return dt > 0 ? Math.round(dist / dt) : 0;
}

function maxDistance(clicks) {
  let max = 0;
  for (let i = 0; i < clicks.length; i++) {
    for (let j = i + 1; j < clicks.length; j++) {
      max = Math.max(
        max,
        Math.hypot(clicks[j].x - clicks[i].x, clicks[j].y - clicks[i].y)
      );
    }
  }
  return max;
}
