"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Info, AlertCircle, Sparkles } from "lucide-react";
import { SEVERITY_VARIANT } from "@/lib/utils";
import type { SessionNote } from "@/types/database";

interface RealtimeNotesProps {
  sessionId: string;
}

const severityIcon = {
  critical: AlertCircle,
  major: AlertTriangle,
  minor: Info,
  info: Info,
};

export function RealtimeNotes({ sessionId }: RealtimeNotesProps) {
  const [notes, setNotes] = useState<SessionNote[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  // Fetch existing notes on mount
  useEffect(() => {
    supabase
      .from("session_notes")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (data) setNotes(data as SessionNote[]);
      });
  }, [sessionId, supabase]);

  // Subscribe to new notes via Realtime
  useEffect(() => {
    const channel = supabase
      .channel(`session-notes:${sessionId}`)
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

  // Auto-scroll to bottom when new notes arrive
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bottomRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  }, [notes.length]);

  const aiNotes = notes.filter((n) => n.author_type === "ai");

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <h3 className="text-sm font-semibold">
            AI Insights
          </h3>
        </div>
        <span className="text-xs text-muted-foreground">
          {aiNotes.length} findings
        </span>
      </div>

      {/* Screen reader announcement for note count */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {aiNotes.length > 0 && `${aiNotes.length} AI insight${aiNotes.length !== 1 ? "s" : ""}`}
      </div>

      {/* Notes list */}
      <div
        className="flex-1 overflow-y-auto p-3 space-y-2"
        role="log"
        aria-live="polite"
        aria-atomic="false"
        aria-relevant="additions"
        aria-label="AI accessibility insights"
      >
        {aiNotes.map((note) => {
          const Icon = note.severity
            ? severityIcon[note.severity]
            : Info;
          return (
            <div
              key={note.id}
              className="space-y-1 rounded-md border border-border bg-card/50 p-2.5 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none"
            >
              <div className="flex items-center gap-1.5 flex-wrap">
                {note.severity && (
                  <Badge
                    variant={SEVERITY_VARIANT[note.severity]}
                    className="text-xs gap-1"
                  >
                    <Icon className="h-2.5 w-2.5" />
                    {note.severity}
                  </Badge>
                )}
                {note.wcag_criterion && (
                  <span className="text-xs font-mono text-primary">
                    WCAG {note.wcag_criterion}
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed">{note.content}</p>
            </div>
          );
        })}
        {aiNotes.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Sparkles className="h-6 w-6 text-muted-foreground/50 mb-2" />
            <p className="text-xs text-muted-foreground">
              AI insights will appear here as the session progresses
            </p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
