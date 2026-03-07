/**
 * OpenScouter In-Browser Tracker (os-tracker.js)
 *
 * Injected into proxied iframes by the reverse proxy. Captures the same
 * interaction events as the Chrome extension's cursor-tracker.js:
 *
 * - Mouse position (30fps RAF, persisted at ~10fps)
 * - Click + rage click detection (3+ in 500ms/50px)
 * - Hover duration (>500ms threshold)
 * - Scroll position + depth (throttled 500ms)
 * - Keyboard Tab navigation
 * - Form focus events
 * - SPA navigation (pushState, popstate)
 * - JS error tracking
 * - session_start event
 *
 * Communicates with parent frame via postMessage (not chrome.runtime).
 * Parent page buffers events and flushes to the API.
 */
(function () {
  "use strict";

  // ─── Config from injected globals ───
  var SESSION_ID = window.__OS_SESSION_ID__ || "";
  var TOKEN = window.__OS_TOKEN__ || "";
  var TARGET_DOMAIN = window.__OS_TARGET_DOMAIN__ || "";

  if (!SESSION_ID) {
    console.warn("[os-tracker] No session ID, tracker disabled");
    return;
  }

  // ─── Session Clock ───
  var clockStartMs = performance.now();
  var paused = false;

  function sessionTime() {
    return paused ? 0 : Math.round(performance.now() - clockStartMs);
  }

  // ─── Element Context ───
  var context = {
    cursorX: 0,
    cursorY: 0,
    cursorSelector: "",
    pageUrl: "",
  };

  function getSelector(el) {
    if (!el || el === document.body) return "body";
    if (el.id) return "#" + el.id;
    var tag = el.tagName ? el.tagName.toLowerCase() : "";
    var classes = el.className
      ? "." +
        el.className
          .toString()
          .trim()
          .split(/\s+/)
          .join(".")
      : "";
    var parent = el.parentElement;
    if (!parent) return tag + classes;
    var siblings = Array.from(parent.children).filter(function (c) {
      return c.tagName === el.tagName;
    });
    var index = siblings.indexOf(el);
    var nth = siblings.length > 1 ? ":nth-child(" + (index + 1) + ")" : "";
    return getSelector(parent) + " > " + tag + classes + nth;
  }

  function safeElementText(el) {
    if (!el) return null;
    var tag = el.tagName ? el.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return null;
    var type = (el.type || "").toLowerCase();
    if (
      type === "password" ||
      type === "email" ||
      type === "tel" ||
      type === "number"
    )
      return null;
    if (el.hasAttribute && el.hasAttribute("data-sensitive")) return null;
    if (el.getAttribute && el.getAttribute("aria-hidden") === "true")
      return null;
    var text = el.textContent ? el.textContent.trim().slice(0, 80) : null;
    return text || null;
  }

  // ─── Event Buffer ───
  var eventBuffer = [];
  var FLUSH_INTERVAL = 500; // Send to parent every 500ms

  function pushEvent(eventType, data) {
    data.event_type = eventType;
    data.page_url = data.page_url || window.location.href;
    eventBuffer.push(data);
  }

  function flushToParent() {
    if (eventBuffer.length === 0) return;
    var events = eventBuffer.splice(0);
    try {
      window.parent.postMessage(
        {
          type: "OS_TRACKER_EVENTS",
          sessionId: SESSION_ID,
          events: events,
          context: {
            cursorX: context.cursorX,
            cursorY: context.cursorY,
            cursorSelector: context.cursorSelector,
            pageUrl: window.location.href,
          },
        },
        "*"
      );
    } catch (e) {
      // If postMessage fails, re-queue events
      eventBuffer.unshift.apply(eventBuffer, events);
    }
  }

  setInterval(flushToParent, FLUSH_INTERVAL);

  // ─── Cursor Tracking (30fps RAF, persist at ~10fps) ───
  var positions = [];
  var clickLog = [];
  var hoverElement = null;
  var hoverStartMs = 0;
  var rafId = null;
  var lastSampledX = -1;
  var lastSampledY = -1;
  var frameCount = 0;
  var scrollTimeout = null;
  var pendingX = 0;
  var pendingY = 0;
  var pendingTarget = null;
  var hasPendingMove = false;

  function onMouseMove(e) {
    pendingX = e.clientX;
    pendingY = e.clientY;
    pendingTarget = e.target;
    hasPendingMove = true;
  }

  function sampleLoop() {
    if (!paused && hasPendingMove) {
      hasPendingMove = false;

      if (pendingX !== lastSampledX || pendingY !== lastSampledY) {
        lastSampledX = pendingX;
        lastSampledY = pendingY;

        var selector = getSelector(pendingTarget);
        context.cursorX = pendingX;
        context.cursorY = pendingY;
        context.cursorSelector = selector;
        context.pageUrl = window.location.href;

        // Hover tracking
        if (pendingTarget !== hoverElement) {
          emitHoverIfNeeded();
          hoverElement = pendingTarget;
          hoverStartMs = sessionTime();
        }

        // Velocity
        var now = sessionTime();
        positions.push({ x: pendingX, y: pendingY, t: now });
        if (positions.length > 5) positions.shift();

        // Persist every 3rd frame (~10fps)
        frameCount++;
        if (frameCount % 3 === 0) {
          var velocity = computeVelocity(positions);
          pushEvent("cursor_move", {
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
      var duration = sessionTime() - hoverStartMs;
      if (duration > 500) {
        pushEvent("hover", {
          element_selector: getSelector(hoverElement),
          element_tag: hoverElement.tagName
            ? hoverElement.tagName.toLowerCase()
            : "",
          element_text: safeElementText(hoverElement),
          duration_ms: duration,
          x: lastSampledX,
          y: lastSampledY,
          timestamp_ms: hoverStartMs,
        });
      }
    }
  }

  // ─── Click + Rage Click ───
  function onClick(e) {
    if (paused) return;
    var now = sessionTime();
    var selector = getSelector(e.target);

    clickLog.push({ x: e.clientX, y: e.clientY, t: now });
    clickLog = clickLog.filter(function (c) {
      return now - c.t < 1000;
    });

    // Rage click: 3+ within 500ms in 50px radius
    var recent = clickLog.filter(function (c) {
      return now - c.t < 500;
    });
    if (recent.length >= 3) {
      var radius = maxDistance(recent);
      if (radius <= 50) {
        pushEvent("rage_click", {
          element_selector: selector,
          element_tag: e.target.tagName
            ? e.target.tagName.toLowerCase()
            : "",
          element_text: safeElementText(e.target),
          click_count: recent.length,
          radius_px: Math.round(radius),
          x: e.clientX,
          y: e.clientY,
          has_aria_label: !!(
            e.target.getAttribute && e.target.getAttribute("aria-label")
          ),
          has_role: !!(
            e.target.getAttribute && e.target.getAttribute("role")
          ),
          timestamp_ms: now,
        });
        clickLog = [];
        return;
      }
    }

    pushEvent("click", {
      element_selector: selector,
      element_tag: e.target.tagName ? e.target.tagName.toLowerCase() : "",
      element_text: safeElementText(e.target),
      x: e.clientX,
      y: e.clientY,
      has_aria_label: !!(
        e.target.getAttribute && e.target.getAttribute("aria-label")
      ),
      has_role: !!(
        e.target.getAttribute && e.target.getAttribute("role")
      ),
      timestamp_ms: now,
    });
  }

  // ─── Scroll ───
  function onScroll() {
    if (paused || scrollTimeout) return;
    scrollTimeout = setTimeout(function () {
      var now = sessionTime();
      var pageHeight = document.documentElement.scrollHeight;
      var viewportHeight = window.innerHeight;
      var scrollY = window.scrollY;
      var depthPct =
        pageHeight > viewportHeight
          ? Math.round((scrollY / (pageHeight - viewportHeight)) * 100)
          : 0;

      pushEvent("scroll", {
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

  // ─── Keyboard Navigation ───
  function onKeyDown(e) {
    if (paused) return;
    if (e.key === "Tab") {
      pushEvent("navigation", {
        navigation_type: "keyboard_tab",
        shift: e.shiftKey,
        active_element: getSelector(document.activeElement),
        timestamp_ms: sessionTime(),
      });
    }
  }

  // ─── Focus (form input tracking) ───
  function onFocusIn(e) {
    if (paused) return;
    var el = e.target;
    pushEvent("input", {
      action: "focus",
      element_selector: getSelector(el),
      element_tag: el.tagName ? el.tagName.toLowerCase() : "",
      element_type: el.type || null,
      has_label: !!(
        (el.labels && el.labels.length) ||
        (el.getAttribute && el.getAttribute("aria-label"))
      ),
      timestamp_ms: sessionTime(),
    });
  }

  // ─── SPA Navigation ───
  var originalPushState = history.pushState;
  var originalReplaceState = history.replaceState;

  history.pushState = function () {
    originalPushState.apply(this, arguments);
    pushEvent("navigation", {
      navigation_type: "pushstate",
      url: window.location.href,
      timestamp_ms: sessionTime(),
    });
  };

  history.replaceState = function () {
    originalReplaceState.apply(this, arguments);
    pushEvent("navigation", {
      navigation_type: "replacestate",
      url: window.location.href,
      timestamp_ms: sessionTime(),
    });
  };

  window.addEventListener("popstate", function () {
    pushEvent("navigation", {
      navigation_type: "popstate",
      url: window.location.href,
      timestamp_ms: sessionTime(),
    });
  });

  // ─── Error Tracking ───
  window.addEventListener("error", function (e) {
    pushEvent("error", {
      message: e.message || "Unknown error",
      filename: e.filename,
      lineno: e.lineno,
      timestamp_ms: sessionTime(),
    });
  });

  window.addEventListener("unhandledrejection", function (e) {
    pushEvent("error", {
      message: e.reason ? String(e.reason) : "Unhandled promise rejection",
      type: "unhandled_rejection",
      timestamp_ms: sessionTime(),
    });
  });

  // ─── Utility Functions ───
  function computeVelocity(pts) {
    if (pts.length < 2) return 0;
    var a = pts[pts.length - 2];
    var b = pts[pts.length - 1];
    var dist = Math.hypot(b.x - a.x, b.y - a.y);
    var dt = (b.t - a.t) / 1000;
    return dt > 0 ? Math.round(dist / dt) : 0;
  }

  function maxDistance(clicks) {
    var max = 0;
    for (var i = 0; i < clicks.length; i++) {
      for (var j = i + 1; j < clicks.length; j++) {
        max = Math.max(
          max,
          Math.hypot(clicks[j].x - clicks[i].x, clicks[j].y - clicks[i].y)
        );
      }
    }
    return max;
  }

  // ─── Listen for commands from parent ───
  window.addEventListener("message", function (e) {
    if (!e.data || typeof e.data !== "object") return;

    switch (e.data.type) {
      case "OS_TRACKER_PAUSE":
        paused = true;
        break;
      case "OS_TRACKER_RESUME":
        paused = false;
        break;
      case "OS_TRACKER_STOP":
        paused = true;
        emitHoverIfNeeded();
        flushToParent();
        if (rafId) cancelAnimationFrame(rafId);
        if (scrollTimeout) clearTimeout(scrollTimeout);
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("scroll", onScroll);
        document.removeEventListener("keydown", onKeyDown, true);
        document.removeEventListener("focusin", onFocusIn, true);
        break;
      case "OS_TRACKER_GET_CONTEXT":
        // Parent requesting current context (for voice/facial correlation)
        window.parent.postMessage(
          {
            type: "OS_TRACKER_CONTEXT",
            context: {
              cursorX: context.cursorX,
              cursorY: context.cursorY,
              cursorSelector: context.cursorSelector,
              pageUrl: window.location.href,
            },
          },
          "*"
        );
        break;
    }
  });

  // ─── Start Everything ───
  document.addEventListener("mousemove", onMouseMove, { passive: true });
  document.addEventListener("click", onClick, true);
  document.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("focusin", onFocusIn, true);
  sampleLoop();

  // Emit session_start
  pushEvent("session_start", {
    streams: { cursor: true, voice: false, face: false },
    user_agent: navigator.userAgent,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
    },
    timestamp_ms: 0,
  });

  // Immediate flush for session_start
  setTimeout(flushToParent, 100);

  console.log("[os-tracker] OpenScouter in-browser tracker active");
})();
