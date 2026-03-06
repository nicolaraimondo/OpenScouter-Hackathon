"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Share2 } from "lucide-react";
import { SEVERITY_VARIANT } from "@/lib/utils";
import type { ReportInsight, SentimentBucket } from "@/types/database";

type ActionStatus = "todo" | "in_progress" | "done";
type ToneView = "plain" | "technical";

const CONFIDENCE_STYLES: Record<string, string> = {
  high: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  low: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
};

/* ───── Executive Summary ───── */

export function ExecutiveSummary({
  summary,
  insights,
}: {
  summary: string;
  insights: ReportInsight[];
}) {
  const counts = { critical: 0, major: 0, minor: 0 };
  for (const i of insights) {
    if (i.severity === "critical") counts.critical++;
    else if (i.severity === "major") counts.major++;
    else if (i.severity === "minor") counts.minor++;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Executive Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">{summary}</p>
        <div className="flex items-center gap-2">
          <Badge variant="destructive">{counts.critical} Critical</Badge>
          <Badge variant="warning">{counts.major} Major</Badge>
          <Badge variant="default">{counts.minor} Minor</Badge>
        </div>
      </CardContent>
    </Card>
  );
}

/* ───── Sentiment Timeline ───── */

const EMOTION_COLOURS: Record<string, string> = {
  neutral: "bg-slate-400",
  happy: "bg-emerald-400",
  confused: "bg-amber-400",
  frustrated: "bg-orange-400",
  angry: "bg-red-400",
  fear: "bg-purple-400",
  sad: "bg-blue-400",
  surprise: "bg-cyan-400",
  disgust: "bg-rose-400",
};

export function SentimentTimeline({
  timeline,
}: {
  timeline: SentimentBucket[];
}) {
  if (!timeline || timeline.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tester Sentiment During Session</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-1 h-16">
          {timeline.map((bucket, i) => {
            const colour = EMOTION_COLOURS[bucket.dominant_emotion] || "bg-slate-400";
            const height = Math.max(8, Math.round(bucket.intensity * 100));
            return (
              <div
                key={i}
                className="group relative flex-1"
                role="img"
                aria-label={`${bucket.timestamp_bucket}: ${bucket.dominant_emotion} at ${Math.round(bucket.intensity * 100)}% intensity`}
              >
                <div
                  className={`${colour} rounded-sm w-full transition-all`}
                  style={{ height: `${height}%` }}
                  aria-hidden="true"
                />
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 hidden group-hover:block bg-popover text-popover-foreground text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap border z-10" aria-hidden="true">
                  {bucket.timestamp_bucket}: {bucket.dominant_emotion}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-3 mt-3">
          {Object.entries(EMOTION_COLOURS)
            .filter(([emotion]) =>
              timeline.some((b) => b.dominant_emotion === emotion)
            )
            .map(([emotion, colour]) => (
              <div key={emotion} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className={`w-2.5 h-2.5 rounded-full ${colour}`} />
                {emotion}
              </div>
            ))}
        </div>
      </CardContent>
    </Card>
  );
}

/* ───── Dual-Tone Toggle ───── */

function DualToneSection({
  plain,
  technical,
}: {
  plain: string | null;
  technical: string;
}) {
  const [view, setView] = useState<ToneView>(plain ? "plain" : "technical");

  if (!plain) {
    return (
      <p className="text-sm text-muted-foreground mt-1">{technical}</p>
    );
  }

  return (
    <div className="mt-1">
      <div className="flex items-center gap-1 mb-1">
        <button
          onClick={() => setView("plain")}
          aria-pressed={view === "plain"}
          className={`text-[11px] px-2 py-0.5 rounded-full transition-colors ${
            view === "plain"
              ? "bg-primary/15 text-primary font-medium"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          In Plain English
        </button>
        <button
          onClick={() => setView("technical")}
          aria-pressed={view === "technical"}
          className={`text-[11px] px-2 py-0.5 rounded-full transition-colors ${
            view === "technical"
              ? "bg-primary/15 text-primary font-medium"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Technical Details
        </button>
      </div>
      <p className="text-sm text-muted-foreground">
        {view === "plain" ? plain : technical}
      </p>
    </div>
  );
}

/* ───── Action Tracker per Insight ───── */

const STATUS_CONFIG: Record<
  ActionStatus,
  { label: string; variant: "outline" | "secondary" | "success" }
> = {
  todo: { label: "Todo", variant: "outline" },
  in_progress: { label: "In Progress", variant: "secondary" },
  done: { label: "Done", variant: "success" },
};

export function InsightWithAction({
  insight,
}: {
  insight: ReportInsight;
}) {
  const [status, setStatus] = useState<ActionStatus>("todo");

  return (
    <div className="border-b border-border pb-4 last:border-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge variant={SEVERITY_VARIANT[insight.severity]}>
              {insight.severity}
            </Badge>
            {insight.confidence && (
              <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${CONFIDENCE_STYLES[insight.confidence] || ""}`}>
                {insight.confidence} confidence
              </span>
            )}
            <span className="text-xs font-mono text-muted-foreground">
              {insight.category}
            </span>
            {insight.wcag_criterion && (
              <span className="text-xs font-mono text-primary">
                {insight.wcag_criterion}
              </span>
            )}
          </div>
          <h4 className="font-medium text-sm">{insight.title}</h4>

          <DualToneSection
            plain={insight.plain_description}
            technical={insight.description}
          />

          <div className="mt-2">
            <span className="text-xs font-medium text-primary/80">Recommendation:</span>
            <DualToneSection
              plain={insight.plain_recommendation}
              technical={insight.recommendation}
            />
          </div>
        </div>

        {/* Action tracker buttons */}
        <div className="flex items-center gap-1 shrink-0 pt-1" role="group" aria-label="Issue status">
          {(Object.keys(STATUS_CONFIG) as ActionStatus[]).map((s) => {
            const cfg = STATUS_CONFIG[s];
            const isActive = status === s;
            return (
              <Button
                key={s}
                variant={isActive ? cfg.variant : "ghost"}
                size="sm"
                className={`text-xs px-2 h-7 ${
                  isActive ? "" : "opacity-50"
                }`}
                onClick={() => setStatus(s)}
                aria-pressed={isActive}
              >
                {cfg.label}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ───── Export Buttons ───── */

export function ExportActions() {
  return (
    <div className="flex items-center gap-3">
      <Button
        variant="outline"
        onClick={() => window.alert("Coming soon")}
      >
        <Download className="h-4 w-4" />
        Export PDF
      </Button>
      <Button
        variant="outline"
        onClick={() => window.alert("Coming soon")}
      >
        <Share2 className="h-4 w-4" />
        Share with team
      </Button>
    </div>
  );
}
