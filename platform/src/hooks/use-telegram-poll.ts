"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface UseTelegramPollOptions {
  userId: string | null;
  initialConnected?: boolean;
}

interface UseTelegramPollReturn {
  isConnected: boolean;
  isPolling: boolean;
  hasTimedOut: boolean;
  startPolling: () => void;
}

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_DURATION_MS = 300000; // 5 minutes (was 2 min — too short for mobile)

/**
 * Polls for Telegram connection status using a server-side API route.
 * Mobile-resilient: pauses when tab is hidden, resumes + polls immediately
 * when the user returns from Telegram.
 */
export function useTelegramPoll({
  userId,
  initialConnected = false,
}: UseTelegramPollOptions): UseTelegramPollReturn {
  const [isConnected, setIsConnected] = useState(initialConnected);
  const [isPolling, setIsPolling] = useState(false);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsedRef = useRef(0); // tracks active polling time (not background)
  const lastTickRef = useRef(Date.now());
  const isPollingRef = useRef(false); // ref mirror for visibility handler

  // Sync external initialConnected changes (e.g. settings page DB load)
  useEffect(() => {
    if (initialConnected) {
      setIsConnected(true);
    }
  }, [initialConnected]);

  // Check connection on mount — detects if user already connected in a previous session
  useEffect(() => {
    if (userId && !initialConnected) {
      poll().then((connected) => {
        if (connected) setIsConnected(true);
      });
    }
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/telegram/check-connection");
      if (!res.ok) return;
      const json = await res.json();
      if (json.connected) {
        setIsConnected(true);
        return true; // signal: connected
      }
    } catch {
      // Network error — ignore, will retry next interval
    }
    return false;
  }, []);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stopPolling = useCallback(() => {
    clearTimers();
    setIsPolling(false);
    isPollingRef.current = false;
    elapsedRef.current = 0;
  }, [clearTimers]);

  const startInterval = useCallback(() => {
    clearTimers();
    lastTickRef.current = Date.now();

    intervalRef.current = setInterval(async () => {
      // Track elapsed active time
      const now = Date.now();
      elapsedRef.current += now - lastTickRef.current;
      lastTickRef.current = now;

      if (elapsedRef.current >= MAX_POLL_DURATION_MS) {
        stopPolling();
        setHasTimedOut(true);
        return;
      }

      const connected = await poll();
      if (connected) {
        stopPolling();
      }
    }, POLL_INTERVAL_MS);
  }, [clearTimers, poll, stopPolling]);

  const startPolling = useCallback(() => {
    if (!userId || isConnected) return;

    setHasTimedOut(false);
    setIsPolling(true);
    isPollingRef.current = true;
    elapsedRef.current = 0;

    // Poll immediately, then start interval
    poll().then((connected) => {
      if (connected) {
        stopPolling();
      } else {
        startInterval();
      }
    });
  }, [userId, isConnected, poll, stopPolling, startInterval]);

  // Visibility change handler: pause when hidden, resume + poll when visible
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && isPollingRef.current) {
        // User returned from Telegram — poll immediately and restart interval
        lastTickRef.current = Date.now();
        poll().then((connected) => {
          if (connected) {
            stopPolling();
          } else if (isPollingRef.current) {
            startInterval();
          }
        });
      } else if (document.visibilityState === "hidden") {
        // Tab going to background — pause the interval (don't count bg time)
        clearTimers();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [poll, stopPolling, startInterval, clearTimers]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      isPollingRef.current = false;
    };
  }, [clearTimers]);

  return { isConnected, isPolling, hasTimedOut, startPolling };
}
