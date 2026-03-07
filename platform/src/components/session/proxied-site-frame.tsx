"use client";

import { useEffect, useRef, useCallback } from "react";
import type { TrackerEvent, ElementContext, TrackerMessage } from "@/lib/web-tracker/types";

interface ProxiedSiteFrameProps {
  targetUrl: string;
  sessionId: string;
  token: string;
  /** Called when interaction events arrive from the iframe tracker */
  onEvents: (events: TrackerEvent[]) => void;
  /** Called when the tracker reports updated element context */
  onContextUpdate: (context: ElementContext) => void;
  /** Called when the user navigates to a new page within the iframe */
  onNavigate?: (newUrl: string) => void;
}

/**
 * ProxiedSiteFrame — Renders the proxied target website in an iframe.
 *
 * The proxy injects os-tracker.js into the target page, which sends
 * interaction events to this component via window.postMessage.
 * Events are forwarded to the parent WebTestSession orchestrator.
 */
export function ProxiedSiteFrame({
  targetUrl,
  sessionId,
  token,
  onEvents,
  onContextUpdate,
  onNavigate,
}: ProxiedSiteFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Build the proxy URL
  const proxyUrl = `/api/proxy?url=${encodeURIComponent(targetUrl)}&session_id=${sessionId}&token=${token}`;

  // Handle postMessage events from the tracker
  const handleMessage = useCallback(
    (event: MessageEvent) => {
      // Only accept messages from our own origin (proxied pages are same-origin)
      if (event.origin !== window.location.origin) return;

      const data = event.data as TrackerMessage;
      if (!data || typeof data !== "object" || !data.type) return;

      switch (data.type) {
        case "OS_TRACKER_EVENTS":
          if (data.events && data.events.length > 0) {
            onEvents(data.events);
          }
          if (data.context) {
            onContextUpdate(data.context);
          }
          break;

        case "OS_TRACKER_CONTEXT":
          if (data.context) {
            onContextUpdate(data.context);
          }
          break;

        case "OS_TRACKER_NAVIGATE":
          if (onNavigate && data.context?.pageUrl) {
            onNavigate(data.context.pageUrl);
          }
          break;
      }
    },
    [onEvents, onContextUpdate, onNavigate]
  );

  useEffect(() => {
    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [handleMessage]);

  // Send commands to the tracker in the iframe
  const sendToTracker = useCallback(
    (command: string) => {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: command },
          window.location.origin
        );
      }
    },
    []
  );

  // Expose methods via ref-compatible pattern
  useEffect(() => {
    // Store sendToTracker on the iframe element for parent access
    const iframe = iframeRef.current;
    if (iframe) {
      (iframe as unknown as Record<string, unknown>).__osControl = {
        pause: () => sendToTracker("OS_TRACKER_PAUSE"),
        resume: () => sendToTracker("OS_TRACKER_RESUME"),
        stop: () => sendToTracker("OS_TRACKER_STOP"),
        getContext: () => sendToTracker("OS_TRACKER_GET_CONTEXT"),
      };
    }
  }, [sendToTracker]);

  return (
    <iframe
      ref={iframeRef}
      src={proxyUrl}
      title="Target website under test"
      className="w-full h-full border-0"
      sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
      // Allow necessary features for the target site to work
      allow="clipboard-read; clipboard-write"
    />
  );
}
