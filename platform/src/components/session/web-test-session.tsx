"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { ProxiedSiteFrame } from "./proxied-site-frame";
import { SessionControlBar } from "./session-control-bar";
import { SessionBriefing } from "./session-briefing";
import { NotesReview } from "./notes-review";
import { TaskPanel } from "./task-panel";
import { LatchGuide } from "./latch-guide";
import { RealtimeNotes } from "./realtime-notes";
import { VoiceCaptureWeb } from "./voice-capture-web";
import { WebcamCapture } from "./webcam-capture";
import {
  initBuffer,
  pushSessionEvents,
  pushFaceSignal,
  pushVoiceSegment,
  stopBuffer,
} from "@/lib/web-tracker/event-buffer";
import {
  startClock,
  sessionTime,
  pause as pauseClock,
  resume as resumeClock,
  reset as resetClock,
} from "@/lib/web-tracker/session-clock";
import type { TrackerEvent, ElementContext, FaceSignal, VoiceSegment, StreamStatus } from "@/lib/web-tracker/types";
import type { SessionNote } from "@/types/database";

interface JobTask {
  id: string;
  title: string;
  description?: string;
  order: number;
}

interface WebTestSessionProps {
  sessionId: string;
  token: string;
  targetUrl: string;
  tasks: JobTask[];
  jobTitle: string;
  jobDescription?: string;
  payAmount: number | null;
  estimatedDuration?: number;
  organizationName?: string;
  testerName: string;
}

type SessionPhase =
  | "briefing"
  | "active"
  | "ending"
  | "analyzing"
  | "reviewing"
  | "feedback"
  | "done";

/**
 * WebTestSession — Main orchestrator for the in-browser testing tool.
 *
 * Manages the full session lifecycle:
 * briefing → active (3 streams capturing) → ending → analyzing → reviewing → feedback → done
 *
 * Renders the split-pane layout: iframe (left) + sidebar (right) + control bar (bottom).
 */
export function WebTestSession({
  sessionId,
  token,
  targetUrl,
  tasks: initialTasks,
  jobTitle,
  jobDescription,
  payAmount,
  estimatedDuration,
  organizationName,
  testerName,
}: WebTestSessionProps) {
  // ─── State ───
  const [phase, setPhase] = useState<SessionPhase>("briefing");
  const [isRecording, setIsRecording] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [faceEnabled, setFaceEnabled] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  type TaskStatus = "pending" | "in_progress" | "completed" | "skipped";
  const [tasks, setTasks] = useState<Array<JobTask & { status: TaskStatus }>>(
    initialTasks.map((t) => ({ ...t, status: "pending" as TaskStatus }))
  );
  const [streamStatus, setStreamStatus] = useState<StreamStatus>({
    interactions: false,
    facial: false,
    voice: false,
  });
  const [aiNotes, setAiNotes] = useState<SessionNote[]>([]);
  const [sidebarTab, setSidebarTab] = useState<"tasks" | "guide" | "notes">("tasks");

  // ─── Refs ───
  const currentElementRef = useRef<ElementContext>({
    cursorX: 0,
    cursorY: 0,
    cursorSelector: "",
    pageUrl: "",
  });
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // ─── Callbacks ───

  const getCurrentElement = useCallback((): ElementContext => {
    return currentElementRef.current;
  }, []);

  const getSessionTime = useCallback((): number => {
    return sessionTime();
  }, []);

  // Handle events from the iframe tracker
  const handleTrackerEvents = useCallback((events: TrackerEvent[]) => {
    pushSessionEvents(events);
    setStreamStatus((prev) => ({ ...prev, interactions: true }));
  }, []);

  // Handle element context updates from the iframe tracker
  const handleContextUpdate = useCallback((context: ElementContext) => {
    currentElementRef.current = context;
  }, []);

  // Handle voice segment
  const handleVoiceSegment = useCallback((segment: VoiceSegment) => {
    pushVoiceSegment(segment);
    setStreamStatus((prev) => ({ ...prev, voice: true }));
  }, []);

  // Handle face signal
  const handleFaceSignal = useCallback((signal: FaceSignal) => {
    pushFaceSignal(signal);
    setStreamStatus((prev) => ({ ...prev, facial: true }));
  }, []);

  // Handle task update
  const handleTaskUpdate = useCallback(
    (index: number, status: "pending" | "in_progress" | "completed" | "skipped") => {
      setTasks((prev) =>
        prev.map((t, i) => (i === index ? { ...t, status } : t))
      );
    },
    []
  );

  // ─── Session Lifecycle ───

  // Start the session
  const handleStart = useCallback(
    (options: { voiceEnabled: boolean; faceEnabled: boolean }) => {
      setVoiceEnabled(options.voiceEnabled);
      setFaceEnabled(options.faceEnabled);

      // Initialize session clock and event buffer
      startClock();
      initBuffer(sessionId, token);

      // Start elapsed timer
      timerRef.current = setInterval(() => {
        setElapsed(sessionTime());
      }, 1000);

      setIsRecording(true);
      setStreamStatus({
        interactions: true, // Tracker starts immediately in iframe
        facial: options.faceEnabled,
        voice: options.voiceEnabled,
      });
      setPhase("active");
    },
    [sessionId, token]
  );

  // Pause/Resume
  const handlePause = useCallback(() => {
    pauseClock();
    setIsRecording(false);
  }, []);

  const handleResume = useCallback(() => {
    resumeClock();
    setIsRecording(true);
  }, []);

  // End the session
  const handleEnd = useCallback(async () => {
    setPhase("ending");
    setIsRecording(false);

    // Stop the clock
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Stop the tracker in the iframe
    if (iframeRef.current) {
      const control = (iframeRef.current as unknown as Record<string, unknown>).__osControl;
      if (control && typeof (control as Record<string, unknown>).stop === "function") {
        (control as { stop: () => void }).stop();
      }
    }

    // Final buffer flush
    await stopBuffer();

    // Complete the session
    try {
      const duration = Math.round(sessionTime() / 1000);

      await fetch(`/api/sessions/${sessionId}/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ duration_seconds: duration, token }),
      });
    } catch (err) {
      console.error("[web-test-session] Failed to complete session:", err);
    }

    // Trigger AI analysis
    setPhase("analyzing");
    try {
      await fetch(`/api/sessions/${sessionId}/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ token }),
      });

      // Fetch the generated notes
      const notesRes = await fetch(
        `/api/sessions/${sessionId}/notes?token=${token}`
      );
      if (notesRes.ok) {
        const notesData = await notesRes.json();
        setAiNotes(notesData.notes || []);
      }
    } catch (err) {
      console.error("[web-test-session] Analysis failed:", err);
    }

    setPhase("reviewing");
  }, [sessionId, token]);

  // Handle notes review
  const handleNotesConfirm = useCallback(
    async (changes: {
      updates: Array<{ id: string; content: string }>;
      additions: Array<{ content: string; severity: string }>;
    }) => {
      try {
        await fetch(`/api/sessions/${sessionId}/notes`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            token,
            updates: changes.updates,
            additions: changes.additions.map((a) => ({
              ...a,
              author_type: "tester",
            })),
          }),
        });
      } catch (err) {
        console.error("[web-test-session] Failed to update notes:", err);
      }
      setPhase("done");
    },
    [sessionId, token]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      resetClock();
    };
  }, []);

  // ─── Render ───

  // Briefing phase
  if (phase === "briefing") {
    return (
      <SessionBriefing
        jobTitle={jobTitle}
        jobDescription={jobDescription}
        tasks={initialTasks}
        payAmount={payAmount}
        estimatedDuration={estimatedDuration}
        organizationName={organizationName}
        onStart={handleStart}
        onDecline={() => {
          window.location.href = "/dashboard";
        }}
      />
    );
  }

  // Analyzing phase
  if (phase === "analyzing") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0E1A]">
        <div className="text-center space-y-4">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-white/60">Analysing your session...</p>
          <p className="text-xs text-white/30">
            AI is reviewing your interactions and identifying accessibility issues.
          </p>
        </div>
      </div>
    );
  }

  // Notes review phase
  if (phase === "reviewing") {
    return (
      <NotesReview
        notes={aiNotes}
        sessionId={sessionId}
        token={token}
        onConfirm={handleNotesConfirm}
        onSkip={() => setPhase("done")}
      />
    );
  }

  // Done phase
  if (phase === "done") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0E1A]">
        <div className="text-center space-y-4 max-w-sm">
          <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
            <span className="text-2xl" role="img" aria-label="checkmark">
              ✓
            </span>
          </div>
          <h2 className="text-lg font-semibold text-white">Session Complete</h2>
          <p className="text-sm text-white/60">
            Thank you, {testerName}! Your testing session has been submitted.
          </p>
          {payAmount && (
            <p className="text-xs text-primary">
              {"\u00A3"}{payAmount} will be added to your earnings.
            </p>
          )}
          <button
            onClick={() => { window.location.href = "/dashboard"; }}
            className="mt-4 px-6 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Active / Ending phase — the main testing UI
  return (
    <div className="fixed inset-0 flex flex-col bg-[#0A0E1A]">
      {/* Main content: iframe + sidebar */}
      <div className="flex flex-1 min-h-0">
        {/* Left: Proxied target site */}
        <div className="flex-1 min-w-0 relative">
          <ProxiedSiteFrame
            targetUrl={targetUrl}
            sessionId={sessionId}
            token={token}
            onEvents={handleTrackerEvents}
            onContextUpdate={handleContextUpdate}
          />

          {/* Webcam PiP overlay */}
          <WebcamCapture
            isActive={faceEnabled && isRecording && phase === "active"}
            onFaceSignal={handleFaceSignal}
            currentElement={currentElementRef.current.cursorSelector}
            sessionTime={getSessionTime}
          />
        </div>

        {/* Right: Sidebar */}
        <div className="w-72 md:w-80 border-l border-white/10 flex flex-col bg-[#0A0E1A]">
          {/* Sidebar tabs */}
          <div className="flex border-b border-white/10">
            {(["tasks", "guide", "notes"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSidebarTab(tab)}
                className={`flex-1 px-3 py-2 text-[10px] uppercase tracking-wider font-medium transition-colors ${
                  sidebarTab === tab
                    ? "text-primary border-b-2 border-primary"
                    : "text-white/30 hover:text-white/50"
                }`}
                aria-pressed={sidebarTab === tab}
              >
                {tab === "tasks"
                  ? `Tasks (${tasks.filter((t) => t.status === "completed").length}/${tasks.length})`
                  : tab === "guide"
                  ? "AI Guide"
                  : "Insights"}
              </button>
            ))}
          </div>

          {/* Sidebar content */}
          <div className="flex-1 overflow-hidden">
            {sidebarTab === "tasks" && (
              <TaskPanel tasks={tasks} onTaskUpdate={handleTaskUpdate} />
            )}
            {sidebarTab === "guide" && <LatchGuide sessionId={sessionId} />}
            {sidebarTab === "notes" && <RealtimeNotes sessionId={sessionId} />}
          </div>
        </div>
      </div>

      {/* Voice capture (invisible component) */}
      <VoiceCaptureWeb
        isActive={voiceEnabled && isRecording && phase === "active"}
        onVoiceSegment={handleVoiceSegment}
        getCurrentElement={getCurrentElement}
        sessionTime={getSessionTime}
      />

      {/* Bottom: Control bar */}
      <SessionControlBar
        sessionTime={elapsed}
        isRecording={isRecording}
        streamStatus={streamStatus}
        onPause={handlePause}
        onResume={handleResume}
        onEnd={handleEnd}
      />
    </div>
  );
}
