/**
 * Latch Extension — Content Script
 * Captures user interactions on the target website:
 * - Clicks (element, position, text)
 * - Scrolls (direction, position)
 * - Navigation (page URL changes)
 * - Input focus/blur
 * - Keyboard navigation (Tab key usage)
 * - Errors (console errors, unhandled rejections)
 */

(function () {
  let isTracking = false;
  let sessionId = null;

  // Check if a session is active
  chrome.runtime.sendMessage({ type: "GET_SESSION" }, (response) => {
    if (response?.session) {
      isTracking = true;
      sessionId = response.session.sessionId;
    }
  });

  // Listen for session start/stop
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "SESSION_STARTED") {
      isTracking = true;
      sessionId = message.sessionId;
    } else if (message.type === "SESSION_STOPPED") {
      isTracking = false;
      sessionId = null;
    }
  });

  function sendEvent(eventType, data) {
    if (!isTracking) return;
    chrome.runtime.sendMessage({
      type: "TRACK_EVENT",
      event: {
        event_type: eventType,
        timestamp_ms: Date.now(),
        page_url: window.location.href,
        data,
      },
    });
  }

  function getSelector(el) {
    if (!el || el === document.body) return "body";
    if (el.id) return `#${el.id}`;
    const tag = el.tagName.toLowerCase();
    const classes = el.className
      ? `.${el.className.toString().trim().split(/\s+/).join(".")}`
      : "";
    const parent = el.parentElement;
    if (!parent) return tag + classes;
    const siblings = Array.from(parent.children).filter(
      (c) => c.tagName === el.tagName
    );
    const index = siblings.indexOf(el);
    const nth = siblings.length > 1 ? `:nth-child(${index + 1})` : "";
    return `${getSelector(parent)} > ${tag}${classes}${nth}`;
  }

  // Click tracking
  document.addEventListener("click", (e) => {
    const el = e.target;
    sendEvent("click", {
      element_selector: getSelector(el),
      element_tag: el.tagName?.toLowerCase(),
      element_text: el.textContent?.slice(0, 100),
      x: e.clientX,
      y: e.clientY,
      has_aria_label: !!el.getAttribute?.("aria-label"),
      has_role: !!el.getAttribute?.("role"),
    });
  }, true);

  // Scroll tracking (throttled)
  let scrollTimeout;
  document.addEventListener("scroll", () => {
    if (scrollTimeout) return;
    scrollTimeout = setTimeout(() => {
      sendEvent("scroll", {
        scroll_x: window.scrollX,
        scroll_y: window.scrollY,
        page_height: document.body.scrollHeight,
        viewport_height: window.innerHeight,
      });
      scrollTimeout = null;
    }, 500);
  }, true);

  // Tab key navigation tracking
  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      sendEvent("navigation", {
        navigation_type: "keyboard_tab",
        shift: e.shiftKey,
        active_element: getSelector(document.activeElement),
      });
    }
  }, true);

  // Focus tracking
  document.addEventListener("focusin", (e) => {
    const el = e.target;
    sendEvent("input", {
      action: "focus",
      element_selector: getSelector(el),
      element_tag: el.tagName?.toLowerCase(),
      element_type: el.type || null,
      has_label: !!el.labels?.length || !!el.getAttribute?.("aria-label"),
    });
  }, true);

  // Error tracking
  window.addEventListener("error", (e) => {
    sendEvent("error", {
      message: e.message,
      filename: e.filename,
      lineno: e.lineno,
    });
  });

  window.addEventListener("unhandledrejection", (e) => {
    sendEvent("error", {
      message: e.reason?.message || String(e.reason),
      type: "unhandled_rejection",
    });
  });

  // Navigation tracking (SPA)
  const originalPushState = history.pushState;
  history.pushState = function (...args) {
    originalPushState.apply(this, args);
    sendEvent("navigation", {
      navigation_type: "pushstate",
      url: window.location.href,
    });
  };

  window.addEventListener("popstate", () => {
    sendEvent("navigation", {
      navigation_type: "popstate",
      url: window.location.href,
    });
  });
})();
