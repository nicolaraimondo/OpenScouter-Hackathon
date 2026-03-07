"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera, Mic, ArrowRight, X, CheckCircle } from "lucide-react";

interface JobTask {
  id: string;
  title: string;
  description?: string;
  order: number;
}

interface SessionBriefingProps {
  jobTitle: string;
  jobDescription?: string;
  tasks: JobTask[];
  payAmount: number | null;
  estimatedDuration?: number;
  organizationName?: string;
  onStart: (options: { voiceEnabled: boolean; faceEnabled: boolean }) => void;
  onDecline: () => void;
}

/**
 * SessionBriefing — Full-screen overlay shown before testing begins.
 *
 * Shows job details, tasks, and lets the tester opt in/out of camera and mic.
 */
export function SessionBriefing({
  jobTitle,
  jobDescription,
  tasks,
  payAmount,
  estimatedDuration,
  organizationName,
  onStart,
  onDecline,
}: SessionBriefingProps) {
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [faceEnabled, setFaceEnabled] = useState(true);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0E1A]/95 backdrop-blur-sm p-4">
      <Card className="w-full max-w-lg border-white/10 bg-[#0F1420]">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              {organizationName && (
                <p className="text-xs text-white/40 uppercase tracking-wider">
                  {organizationName}
                </p>
              )}
              <CardTitle className="text-lg text-white">{jobTitle}</CardTitle>
            </div>
            <button
              onClick={onDecline}
              className="text-white/30 hover:text-white/60 transition-colors p-1"
              aria-label="Close briefing"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {jobDescription && (
            <p className="text-sm text-white/60 mt-2 leading-relaxed">
              {jobDescription}
            </p>
          )}
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Meta row */}
          <div className="flex gap-3 flex-wrap">
            {estimatedDuration && (
              <Badge variant="secondary" className="text-xs">
                ~{estimatedDuration} min
              </Badge>
            )}
            {payAmount && (
              <Badge variant="default" className="text-xs">
                {"\u00A3"}{payAmount} per session
              </Badge>
            )}
            <Badge variant="outline" className="text-xs">
              {tasks.length} task{tasks.length !== 1 ? "s" : ""}
            </Badge>
          </div>

          {/* Tasks preview */}
          {tasks.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">
                Tasks
              </h3>
              <ol className="space-y-1.5">
                {tasks.map((task, i) => (
                  <li key={task.id} className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-sm text-white/70">{task.title}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Permission toggles */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">
              Recording Options
            </h3>

            <button
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                voiceEnabled
                  ? "border-primary/30 bg-primary/5"
                  : "border-white/10 bg-white/5"
              }`}
              role="switch"
              aria-checked={voiceEnabled}
              aria-label="Enable microphone for think-aloud"
            >
              <Mic
                className={`h-4 w-4 ${voiceEnabled ? "text-primary" : "text-white/30"}`}
                aria-hidden="true"
              />
              <span className="flex-1 text-left text-sm text-white/70">
                Microphone (think-aloud)
              </span>
              {voiceEnabled && (
                <CheckCircle className="h-4 w-4 text-primary" aria-hidden="true" />
              )}
            </button>

            <button
              onClick={() => setFaceEnabled(!faceEnabled)}
              className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                faceEnabled
                  ? "border-primary/30 bg-primary/5"
                  : "border-white/10 bg-white/5"
              }`}
              role="switch"
              aria-checked={faceEnabled}
              aria-label="Enable camera for emotion tracking"
            >
              <Camera
                className={`h-4 w-4 ${faceEnabled ? "text-primary" : "text-white/30"}`}
                aria-hidden="true"
              />
              <span className="flex-1 text-left text-sm text-white/70">
                Camera (emotion tracking)
              </span>
              {faceEnabled && (
                <CheckCircle className="h-4 w-4 text-primary" aria-hidden="true" />
              )}
            </button>

            <p className="text-[11px] text-white/30 leading-relaxed">
              Your camera and microphone are used only during the test session.
              Raw video/audio is never stored — only emotion scores and
              transcripts are kept.
            </p>
          </div>
        </CardContent>

        <CardFooter className="flex gap-3 pt-2">
          <Button variant="ghost" onClick={onDecline} className="flex-1 text-white/40">
            Decline
          </Button>
          <Button
            onClick={() => onStart({ voiceEnabled, faceEnabled })}
            className="flex-1 gap-2"
          >
            Start Testing
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
