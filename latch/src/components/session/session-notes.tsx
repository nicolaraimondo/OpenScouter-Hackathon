"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, AlertTriangle, Info, AlertCircle } from "lucide-react";
import { SEVERITY_VARIANT } from "@/lib/utils";
import type { SessionNote } from "@/types/database";

interface SessionNotesProps {
  notes: SessionNote[];
  sessionId: string;
}

const severityIcon = {
  critical: AlertCircle,
  major: AlertTriangle,
  minor: Info,
  info: Info,
};

export function SessionNotes({ notes, sessionId }: SessionNotesProps) {
  const [newNote, setNewNote] = useState("");
  const supabase = createClient();

  async function addNote() {
    if (!newNote.trim()) return;

    await supabase.from("session_notes").insert({
      session_id: sessionId,
      author_type: "tester",
      content: newNote.trim(),
    });

    setNewNote("");
  }

  return (
    <div className="flex h-full flex-col border-t border-border">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
          Session Notes
        </h3>
        <span className="font-mono text-xs text-muted-foreground">
          {notes.length}
        </span>
      </div>

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {notes.map((note) => {
          const Icon = note.severity
            ? severityIcon[note.severity]
            : Info;
          return (
            <div
              key={note.id}
              className="space-y-1 border-b border-border pb-2 last:border-0"
            >
              <div className="flex items-center gap-1.5">
                {note.severity && (
                  <Badge
                    variant={SEVERITY_VARIANT[note.severity]}
                    className="text-[10px] gap-1"
                  >
                    <Icon className="h-2.5 w-2.5" />
                    {note.severity}
                  </Badge>
                )}
                <Badge variant="outline" className="text-[10px]">
                  {note.author_type}
                </Badge>
                {note.wcag_criterion && (
                  <span className="text-[10px] font-mono text-primary">
                    {note.wcag_criterion}
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed">{note.content}</p>
            </div>
          );
        })}
        {notes.length === 0 && (
          <p className="text-xs text-muted-foreground py-4 text-center">
            Notes will appear here as you test
          </p>
        )}
      </div>

      {/* Add note */}
      <div className="flex gap-2 border-t border-border p-3">
        <Input
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addNote()}
          placeholder="Add a note..."
          className="flex-1 text-xs"
          aria-label="Add session note"
        />
        <Button size="icon" variant="outline" onClick={addNote} className="h-9 w-9">
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
