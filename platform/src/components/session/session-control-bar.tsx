"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Pause, Play, Square, Clock } from "lucide-react";
import type { StreamStatus } from "@/lib/web-tracker/types";

interface SessionControlBarProps {
  /** Elapsed time in milliseconds */
  sessionTime: number;
  /** Whether actively recording */
  isRecording: boolean;
  /** Status of each data stream */
  streamStatus: StreamStatus;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

function StreamDot({
  active,
  label,
}: {
  active: boolean;
  label: string;
}) {
  return (
    <div className="flex items-center gap-1.5" title={`${label}: ${active ? "active" : "off"}`}>
      <div
        className={`h-2 w-2 rounded-full ${
          active ? "bg-green-400 animate-pulse" : "bg-white/20"
        }`}
        aria-hidden="true"
      />
      <span className="text-[10px] text-white/50 uppercase tracking-wider hidden sm:inline">
        {label}
      </span>
      <span className="sr-only">
        {label} {active ? "active" : "inactive"}
      </span>
    </div>
  );
}

/**
 * SessionControlBar — Bottom toolbar for the testing session.
 *
 * Displays elapsed time, stream health indicators, and control buttons.
 * Keyboard accessible with role="toolbar".
 */
export function SessionControlBar({
  sessionTime: elapsed,
  isRecording,
  streamStatus,
  onPause,
  onResume,
  onEnd,
}: SessionControlBarProps) {
  const [showConfirmEnd, setShowConfirmEnd] = useState(false);

  const handleEnd = () => {
    if (showConfirmEnd) {
      onEnd();
      setShowConfirmEnd(false);
    } else {
      setShowConfirmEnd(true);
      // Auto-close confirmation after 5 seconds
      setTimeout(() => setShowConfirmEnd(false), 5000);
    }
  };

  return (
    <div
      className="flex items-center justify-between px-4 py-2 bg-[#0A0E1A] border-t border-white/10"
      role="toolbar"
      aria-label="Session controls"
    >
      {/* Left: Timer */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-white/50" aria-hidden="true" />
          <span
            className="text-sm font-mono text-white/80 tabular-nums"
            aria-label={`Session time: ${formatTime(elapsed)}`}
          >
            {formatTime(elapsed)}
          </span>
        </div>

        {/* Recording indicator */}
        {isRecording && (
          <div className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
            <span className="text-[10px] text-red-400 uppercase tracking-wider">REC</span>
          </div>
        )}
      </div>

      {/* Center: Stream indicators */}
      <div className="flex items-center gap-4">
        <StreamDot active={streamStatus.interactions} label="Clicks" />
        <StreamDot active={streamStatus.voice} label="Voice" />
        <StreamDot active={streamStatus.facial} label="Face" />
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-2">
        {/* Pause/Resume */}
        <Button
          variant="ghost"
          size="sm"
          onClick={isRecording ? onPause : onResume}
          className="text-white/60 hover:text-white hover:bg-white/10 h-8 px-3"
          aria-label={isRecording ? "Pause recording" : "Resume recording"}
        >
          {isRecording ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
        </Button>

        {/* End Session */}
        <Button
          variant={showConfirmEnd ? "destructive" : "outline"}
          size="sm"
          onClick={handleEnd}
          className={`h-8 px-3 text-xs ${
            showConfirmEnd
              ? ""
              : "border-white/20 text-white/60 hover:text-white hover:bg-white/10"
          }`}
          aria-label={showConfirmEnd ? "Confirm end session" : "End session"}
        >
          <Square className="h-3 w-3 mr-1" aria-hidden="true" />
          {showConfirmEnd ? "Confirm End" : "End"}
        </Button>
      </div>
    </div>
  );
}
