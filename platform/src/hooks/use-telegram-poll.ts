"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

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
const MAX_POLL_DURATION_MS = 120000; // 2 minutes

export function useTelegramPoll({
  userId,
  initialConnected = false,
}: UseTelegramPollOptions): UseTelegramPollReturn {
  const [isConnected, setIsConnected] = useState(initialConnected);
  const [isPolling, setIsPolling] = useState(false);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync external initialConnected changes (e.g. settings page DB load)
  useEffect(() => {
    if (initialConnected) {
      setIsConnected(true);
    }
  }, [initialConnected]);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const startPolling = useCallback(() => {
    if (!userId || isConnected) return;

    // Reset timeout state on new attempt
    setHasTimedOut(false);
    setIsPolling(true);
    const supabase = createClient();

    const poll = async () => {
      const { data } = await supabase
        .from("tester_profiles")
        .select("telegram_chat_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (data?.telegram_chat_id) {
        setIsConnected(true);
        stopPolling();
      }
    };

    // Poll immediately, then every 3s
    poll();
    intervalRef.current = setInterval(poll, POLL_INTERVAL_MS);

    // Stop after timeout and flag it
    timeoutRef.current = setTimeout(() => {
      stopPolling();
      setHasTimedOut(true);
    }, MAX_POLL_DURATION_MS);
  }, [userId, isConnected, stopPolling]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return { isConnected, isPolling, hasTimedOut, startPolling };
}
