"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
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
import { Video, Pause, Square, Mic, MicOff } from "lucide-react";
import type { SessionWithJob, SessionNote, JobTask } from "@/types/database";

interface LiveTask extends JobTask {
  status: "pending" | "in_progress" | "completed" | "skipped";
}

export default function LiveSessionPage() {
  const params = useParams();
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
    if (isRecording && !isPaused) {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording, isPaused]);

  const startSession = useCallback(async () => {
    setIsRecording(true);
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
  }, [sessionId, supabase, elapsed]);

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Top bar — session controls */}
      <header className="flex h-12 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-7 w-7 items-center justify-center bg-primary text-primary-foreground font-mono font-bold text-xs">
            OS
          </div>
          <span className="font-mono text-xs font-semibold tracking-wider text-foreground">
            OPENSCOUTER
          </span>
          <span className="text-xs text-muted-foreground">
            {session?.jobs?.title ?? "Loading..."}
          </span>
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
            >
              {isMuted ? (
                <MicOff className="h-4 w-4 text-destructive" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>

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
                >
                  <Pause className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={endSession}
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
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup orientation="horizontal">
          {/* Left: Video + Tasks */}
          <ResizablePanel defaultSize={65} minSize={40}>
            <ResizablePanelGroup orientation="vertical">
              {/* Video / Screen recording area */}
              <ResizablePanel defaultSize={65} minSize={30}>
                <SessionVideo
                  targetUrl={session?.target_url}
                  isRecording={isRecording}
                />
              </ResizablePanel>

              <ResizableHandle />

              {/* Task panel */}
              <ResizablePanel defaultSize={35} minSize={20}>
                <TaskPanel
                  tasks={tasks}
                  onTaskUpdate={(taskIndex, status) => {
                    setTasks((prev) =>
                      prev.map((t, i) =>
                        i === taskIndex ? { ...t, status } : t
                      )
                    );
                  }}
                />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>

          <ResizableHandle />

          {/* Right: Latch Guide + Notes */}
          <ResizablePanel defaultSize={35} minSize={25}>
            <ResizablePanelGroup orientation="vertical">
              {/* Latch Guide AI chat */}
              <ResizablePanel defaultSize={55} minSize={30}>
                <LatchGuide sessionId={sessionId} />
              </ResizablePanel>

              <ResizableHandle />

              {/* Session notes */}
              <ResizablePanel defaultSize={45} minSize={20}>
                <SessionNotes notes={notes} sessionId={sessionId} />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
