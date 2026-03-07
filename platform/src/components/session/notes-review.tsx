"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Plus, Check, ArrowRight, Pencil } from "lucide-react";
import { SEVERITY_VARIANT } from "@/lib/utils";
import type { SessionNote } from "@/types/database";

interface NotesReviewProps {
  notes: SessionNote[];
  sessionId: string;
  token: string;
  onConfirm: (changes: {
    updates: Array<{ id: string; content: string }>;
    additions: Array<{ content: string; severity: string }>;
  }) => void;
  onSkip: () => void;
}

/**
 * NotesReview — Post-test overlay for reviewing AI-generated notes.
 *
 * Testers can edit AI notes, add their own, then confirm or skip.
 */
export function NotesReview({
  notes,
  onConfirm,
  onSkip,
}: NotesReviewProps) {
  const [editedNotes, setEditedNotes] = useState<Record<string, string>>({});
  const [newNotes, setNewNotes] = useState<Array<{ content: string; severity: string }>>([]);
  const [newNoteText, setNewNoteText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const aiNotes = notes.filter((n) => n.author_type === "ai");

  // Focus trap: keep focus within the modal
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onSkip();
        return;
      }

      if (e.key !== "Tab" || !dialogRef.current) return;

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [onSkip]
  );

  // Store previous focus and auto-focus dialog on mount
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement;

    // Focus the first interactive element inside the dialog
    const timer = setTimeout(() => {
      const firstFocusable = dialogRef.current?.querySelector<HTMLElement>(
        'button, [href], input, textarea'
      );
      firstFocusable?.focus();
    }, 50);

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      clearTimeout(timer);
      // Return focus to the element that opened the modal
      previousFocusRef.current?.focus();
    };
  }, [handleKeyDown]);

  const handleEditNote = (noteId: string, content: string) => {
    setEditedNotes((prev) => ({ ...prev, [noteId]: content }));
    setEditingId(null);
  };

  const handleAddNote = () => {
    if (!newNoteText.trim()) return;
    setNewNotes((prev) => [
      ...prev,
      { content: newNoteText.trim(), severity: "info" },
    ]);
    setNewNoteText("");
  };

  const handleConfirm = () => {
    const updates = Object.entries(editedNotes).map(([id, content]) => ({
      id,
      content,
    }));
    onConfirm({ updates, additions: newNotes });
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notes-review-title"
      aria-describedby="notes-review-desc"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0E1A]/95 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <Card className="w-full max-w-lg border-white/10 bg-[#0F1420] my-8">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <CardTitle id="notes-review-title" className="text-base text-white">
              Review AI Findings
            </CardTitle>
          </div>
          <p id="notes-review-desc" className="text-xs text-white/40 mt-1">
            The AI identified these accessibility issues. You can edit, add notes, or skip.
          </p>
        </CardHeader>

        <CardContent className="space-y-3 max-h-[50vh] overflow-y-auto">
          {/* AI Notes */}
          {aiNotes.map((note) => (
            <div
              key={note.id}
              className="rounded-lg border border-white/10 bg-white/5 p-3 space-y-2"
            >
              <div className="flex items-center gap-1.5 flex-wrap">
                {note.severity && (
                  <Badge variant={SEVERITY_VARIANT[note.severity]} className="text-xs">
                    {note.severity}
                  </Badge>
                )}
                {note.wcag_criterion && (
                  <span className="text-xs font-mono text-primary">
                    WCAG {note.wcag_criterion}
                  </span>
                )}
                <button
                  onClick={() =>
                    setEditingId(editingId === note.id ? null : note.id)
                  }
                  className="ml-auto text-white/30 hover:text-white/60 p-0.5"
                  aria-label={`Edit note: ${note.content?.slice(0, 30)}`}
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>

              {editingId === note.id ? (
                <div className="space-y-2">
                  <textarea
                    defaultValue={editedNotes[note.id] || note.content || ""}
                    className="w-full rounded bg-white/5 border border-white/10 p-2 text-xs text-white/80 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                    rows={3}
                    aria-label="Edit note content"
                    onBlur={(e) => handleEditNote(note.id, e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs text-primary h-6 px-2"
                    onClick={() => setEditingId(null)}
                  >
                    <Check className="h-3 w-3 mr-1" />
                    Done
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-white/60 leading-relaxed">
                  {editedNotes[note.id] || note.content}
                </p>
              )}
            </div>
          ))}

          {aiNotes.length === 0 && (
            <div className="text-center py-6">
              <p className="text-xs text-white/30">
                No AI findings yet. You can still add your own notes below.
              </p>
            </div>
          )}

          {/* Tester-added notes */}
          {newNotes.map((note, i) => (
            <div
              key={`new-${i}`}
              className="rounded-lg border border-primary/20 bg-primary/5 p-3"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Badge variant="outline" className="text-xs">
                  Your note
                </Badge>
              </div>
              <p className="text-xs text-white/60">{note.content}</p>
            </div>
          ))}

          {/* Add new note */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
              placeholder="Add your own observation..."
              className="flex-1 rounded bg-white/5 border border-white/10 px-3 py-2 text-xs text-white/80 placeholder:text-white/20 focus:outline-none focus:ring-1 focus:ring-primary"
              aria-label="Add a new note"
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={handleAddNote}
              disabled={!newNoteText.trim()}
              className="text-primary hover:text-primary/80 h-8 w-8 p-0"
              aria-label="Add note"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>

        <CardFooter className="flex gap-3 pt-3">
          <Button
            variant="ghost"
            onClick={onSkip}
            className="flex-1 text-white/40 text-xs"
          >
            Skip
          </Button>
          <Button onClick={handleConfirm} className="flex-1 gap-2 text-xs">
            Confirm & Submit
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
