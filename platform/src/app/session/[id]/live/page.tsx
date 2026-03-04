"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/session/resizable";
import { SessionVideo } from "@/components/session/session-video";
import { TaskPanel } from "@/components/session/task-panel";
import { LatchGuide } from "@/components/session/latch-guide";
import { SessionNotes } from "@/components/session/session-notes";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/utils";
import { Video, Pause, Square, Mic, MicOff, Flag, Coffee, Play, X } from "lucide-react";
import type { SessionWithJob, SessionNote, JobTask } from "@/types/database";

interface LiveTask extends JobTask {
  status: "pending" | "in_progress" | "completed" | "skipped";
}

// Think-aloud prompts
const THINK_ALOUD_INTERVAL = 90; // seconds
const THINK_ALOUD_DISPLAY = 10; // seconds visible
const STEP_STUCK_THRESHOLD = 180; // 3 minutes
const LONG_SESSION_THRESHOLD = 2700; // 45 minutes

export default function LiveSessionPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;
  const supabase = createClient();

  const [session, setSession] = useState<SessionWithJob | null>(null);
  const [tasks, setTasks] = useState<LiveTask[]>([]);
  const [notes, setNotes] = useState<SessionNote[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // New feature state
  const [showThinkAloud, setShowThinkAloud] = useState(false);
  const [thinkAloudEnabled, setThinkAloudEnabled] = useState(true);
  const [showBreakOverlay, setShowBreakOverlay] = useState(false);
  const [flags, setFlags] = useState<{ time: number; label: string }[]>([]);
  const [showStepStuck, setShowStepStuck] = useState(false);
  const [showLongSession, setShowLongSession] = useState(false);
  const [longSessionDismissed, setLongSessionDismissed] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [currentStepStartTime, setCurrentStepStartTime] = useState(0);

  // Load session data
  useEffect(() => {
    async function load() {
      const { data: s } = await supabase
        .from("sessions")
        .select("*, jobs(title, target_url, tasks)")
        .eq("id", sessionId)
        .single();

      if (s) {
        const typed = s as SessionWithJob;
        setSession(typed);
        const jobTasks = typed.jobs?.tasks ?? [];
        setTasks(
          jobTasks.map((t, i) => ({
            ...t,
            order: i + 1,
            status: "pending" as const,
          }))
        );
      }

      const { data: n } = await supabase
        .from("session_notes")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at");

      if (n) setNotes(n as SessionNote[]);
    }
    load();
  }, [sessionId, supabase]);

  // Subscribe to realtime notes
  useEffect(() => {
    const channel = supabase
      .channel(`session-notes-${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "session_notes",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          setNotes((prev) => [...prev, payload.new as SessionNote]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId, supabase]);

  // Timer
  useEffect(() => {
    if (isRecording && !isPaused && !showBreakOverlay) {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording, isPaused, showBreakOverlay]);

  // Think-aloud prompts
  useEffect(() => {
    if (!isRecording || isPaused || showBreakOverlay || !thinkAloudEnabled) return;

    if (elapsed > 0 && elapsed % THINK_ALOUD_INTERVAL === 0) {
      setShowThinkAloud(true);
      const dismissTimer = setTimeout(() => setShowThinkAloud(false), THINK_ALOUD_DISPLAY * 1000);
      return () => clearTimeout(dismissTimer);
    }
  }, [elapsed, isRecording, isPaused, showBreakOverlay, thinkAloudEnabled]);

  // 45-minute prompt
  useEffect(() => {
    if (elapsed >= LONG_SESSION_THRESHOLD && !longSessionDismissed && isRecording) {
      setShowLongSession(true);
    }
  }, [elapsed, longSessionDismissed, isRecording]);

  // Step stuck detection
  useEffect(() => {
    if (!isRecording || isPaused || showBreakOverlay) return;

    const stepTime = elapsed - currentStepStartTime;
    if (stepTime >= STEP_STUCK_THRESHOLD && !showStepStuck) {
      setShowStepStuck(true);
    }
  }, [elapsed, currentStepStartTime, isRecording, isPaused, showBreakOverlay, showStepStuck]);

  const startSession = useCallback(async () => {
    setIsRecording(true);
    setCurrentStepStartTime(0);
    await supabase
      .from("sessions")
      .update({ status: "in_progress", started_at: new Date().toISOString() })
      .eq("id", sessionId);
  }, [sessionId, supabase]);

  const endSession = useCallback(async () => {
    setIsRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
    await supabase
      .from("sessions")
      .update({
        status: "completed",
        ended_at: new Date().toISOString(),
        duration_seconds: elapsed,
      })
      .eq("id", sessionId);
    router.push(`/session/${sessionId}/feedback`);
  }, [sessionId, supabase, elapsed, router]);

  function handleFlag() {
    setFlags((prev) => [...prev, { time: elapsed, label: "Something felt off here" }]);
  }

  function handleBreak() {
    setShowBreakOverlay(true);
  }

  function handleResumeFromBreak() {
    setShowBreakOverlay(false);
  }

  function handleSkipStep() {
    setShowStepStuck(false);
    setCurrentStepStartTime(elapsed);
    // Skip current in-progress task
    setTasks((prev) =>
      prev.map((t) =>
        t.status === "in_progress" ? { ...t, status: "skipped" as const } : t
      )
    );
  }

  // Count completed and total
  const currentStep = tasks.findIndex((t) => t.status === "in_progress" || t.status === "pending");
  const allComplete = tasks.length > 0 && tasks.every((t) => t.status === "completed" || t.status === "skipped");

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Top bar — session controls */}
      <header className="flex h-12 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground font-semibold text-xs">
            OS
          </div>
          <span className="text-xs font-semibold text-foreground">
            OpenScouter
          </span>
          <span className="text-xs text-muted-foreground">
            {session?.jobs?.title ?? "Loading..."}
          </span>
          {/* Step counter */}
          {tasks.length > 0 && (
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
              Step {Math.min(currentStep + 1, tasks.length)} of {tasks.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Recording indicator */}
          {isRecording && (
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive" />
              </span>
              <span className="font-mono text-xs text-destructive">
                REC {formatDuration(elapsed)}
              </span>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setIsMuted(!isMuted)}
              className="h-8 w-8"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? (
                <MicOff className="h-4 w-4 text-destructive" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>

            {isRecording && (
              <>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleFlag}
                  className="h-8 w-8 relative"
                  title="Flag this moment"
                >
                  <Flag className="h-4 w-4 text-warning" />
                  {flags.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-warning text-[10px] font-bold flex items-center justify-center text-warning-foreground">
                      {flags.length}
                    </span>
                  )}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleBreak}
                  className="h-8 w-8"
                  title="Take a break"
                >
                  <Coffee className="h-4 w-4" />
                </Button>
              </>
            )}

            {!isRecording ? (
              <Button size="sm" onClick={startSession}>
                <Video className="h-3 w-3 mr-1" />
                Start Session
              </Button>
            ) : (
              <>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => setIsPaused(!isPaused)}
                  className="h-8 w-8"
                  title={isPaused ? "Resume" : "Pause"}
                >
                  {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setShowEndConfirm(true)}
                >
                  <Square className="h-3 w-3 mr-1" />
                  End
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main content — resizable panels */}
      <div className="flex-1 overflow-hidden relative">
        <ResizablePanelGroup orientation="horizontal">
          {/* Left: Video + Tasks */}
          <ResizablePanel defaultSize={65} minSize={40}>
            <ResizablePanelGroup orientation="vertical">
              <ResizablePanel defaultSize={65} minSize={30}>
                <SessionVideo
                  targetUrl={session?.target_url}
                  isRecording={isRecording}
                />
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel defaultSize={35} minSize={20}>
                <TaskPanel
                  tasks={tasks}
                  onTaskUpdate={(taskIndex, status) => {
                    setTasks((prev) =>
                      prev.map((t, i) =>
                        i === taskIndex ? { ...t, status } : t
                      )
                    );
                    setCurrentStepStartTime(elapsed);
                    setShowStepStuck(false);
                  }}
                />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>

          <ResizableHandle />

          {/* Right: Latch Guide + Notes */}
          <ResizablePanel defaultSize={35} minSize={25}>
            <ResizablePanelGroup orientation="vertical">
              <ResizablePanel defaultSize={55} minSize={30}>
                <LatchGuide sessionId={sessionId} />
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel defaultSize={45} minSize={20}>
                <SessionNotes notes={notes} sessionId={sessionId} />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>

        {/* Think-aloud prompt */}
        {showThinkAloud && thinkAloudEnabled && (
          <div
            className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-card border border-border rounded-lg px-4 py-3 shadow-lg flex items-center gap-3 animate-fade-in cursor-pointer z-50"
            onClick={() => setShowThinkAloud(false)}
          >
            <span className="text-sm text-foreground">What are you noticing right now?</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setThinkAloudEnabled(false);
                setShowThinkAloud(false);
              }}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Turn off
            </button>
          </div>
        )}

        {/* All tasks complete prompt */}
        {allComplete && isRecording && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-success/10 border border-success/25 rounded-lg px-4 py-3 shadow-lg z-50">
            <p className="text-sm text-success font-medium">
              All tasks complete! You can explore freely or finish now.
            </p>
          </div>
        )}

        {/* Step stuck prompt */}
        {showStepStuck && isRecording && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-card border border-warning/50 rounded-lg px-4 py-3 shadow-lg flex items-center gap-3 z-50">
            <span className="text-sm">Having trouble? You can skip this step and move on.</span>
            <Button size="sm" variant="outline" onClick={handleSkipStep}>
              Skip step
            </Button>
            <button onClick={() => setShowStepStuck(false)} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* 45-minute prompt */}
        {showLongSession && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-card border border-warning/50 rounded-lg px-4 py-3 shadow-lg flex items-center gap-3 z-50">
            <span className="text-sm">You&apos;ve been testing for 45 minutes. Want to take a break?</span>
            <Button size="sm" variant="outline" onClick={() => { setShowLongSession(false); handleBreak(); }}>
              Take a break
            </Button>
            <button onClick={() => { setShowLongSession(false); setLongSessionDismissed(true); }} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Break overlay */}
        {showBreakOverlay && (
          <div className="absolute inset-0 bg-background/95 flex items-center justify-center z-50">
            <div className="text-center space-y-4 max-w-sm">
              <Coffee className="h-12 w-12 text-primary mx-auto" />
              <h2 className="text-lg font-semibold">Take as long as you need.</h2>
              <p className="text-sm text-muted-foreground">Your progress is saved.</p>
              <div className="flex gap-3 justify-center">
                <Button onClick={handleResumeFromBreak}>
                  <Play className="h-4 w-4 mr-1" />
                  Resume
                </Button>
                <Button variant="outline" onClick={() => { setShowBreakOverlay(false); endSession(); }}>
                  End test
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* End confirmation */}
        {showEndConfirm && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-50">
            <div className="bg-card border border-border rounded-lg p-6 max-w-sm space-y-4 shadow-lg">
              <h2 className="text-sm font-semibold">End this test?</h2>
              <p className="text-sm text-muted-foreground">Your progress so far will be saved.</p>
              <div className="flex gap-3">
                <Button variant="destructive" onClick={() => { setShowEndConfirm(false); endSession(); }}>
                  End test
                </Button>
                <Button variant="outline" onClick={() => setShowEndConfirm(false)}>
                  Continue testing
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Paused overlay */}
        {isPaused && !showBreakOverlay && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-40">
            <div className="text-center space-y-3">
              <Pause className="h-10 w-10 text-muted-foreground mx-auto" />
              <p className="text-sm font-medium">Paused</p>
              <p className="text-xs text-muted-foreground">Take as long as you need. Your progress is saved.</p>
              <Button onClick={() => setIsPaused(false)}>
                <Play className="h-4 w-4 mr-1" />
                Resume
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
