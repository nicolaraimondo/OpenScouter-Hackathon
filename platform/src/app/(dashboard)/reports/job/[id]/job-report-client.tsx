"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SEVERITY_VARIANT } from "@/lib/utils";
import { SentimentTimeline } from "../../[id]/report-detail-client";
import type { JobReportWithRelations, JobReportFinding } from "@/types/database";

type ToneView = "plain" | "technical";
type ActionStatus = "todo" | "in_progress" | "done";

const CONFIDENCE_STYLES: Record<string, string> = {
  high: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  low: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
};

const STATUS_CONFIG: Record<
  ActionStatus,
  { label: string; variant: "outline" | "secondary" | "success" }
> = {
  todo: { label: "Todo", variant: "outline" },
  in_progress: { label: "In Progress", variant: "secondary" },
  done: { label: "Done", variant: "success" },
};

function DualToneSection({
  plain,
  technical,
}: {
  plain: string | null;
  technical: string;
}) {
  const [view, setView] = useState<ToneView>(plain ? "plain" : "technical");

  if (!plain) {
    return <p className="text-sm text-muted-foreground mt-1">{technical}</p>;
  }

  return (
    <div className="mt-1">
      <div className="flex items-center gap-1 mb-1">
        <button
          onClick={() => setView("plain")}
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

function FindingCard({ finding }: { finding: JobReportFinding }) {
  const [status, setStatus] = useState<ActionStatus>("todo");

  return (
    <div className="border-b border-border pb-4 last:border-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge variant={SEVERITY_VARIANT[finding.severity]}>
              {finding.severity}
            </Badge>
            {finding.confidence && (
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${CONFIDENCE_STYLES[finding.confidence] || ""}`}
              >
                {finding.confidence} confidence
              </span>
            )}
            <span className="text-xs font-mono text-muted-foreground">
              {finding.category}
            </span>
            {finding.wcag_criterion && (
              <span className="text-xs font-mono text-primary">
                {finding.wcag_criterion}
              </span>
            )}
            {finding.tester_frequency > 1 && (
              <span className="text-xs bg-blue-500/15 text-blue-400 px-1.5 py-0.5 rounded font-medium">
                {finding.tester_frequency} testers found this
              </span>
            )}
          </div>
          <h4 className="font-medium text-sm">{finding.title}</h4>

          <DualToneSection
            plain={finding.plain_description}
            technical={finding.description}
          />

          <div className="mt-2">
            <span className="text-xs font-medium text-primary/80">
              Recommendation:
            </span>
            <DualToneSection
              plain={finding.plain_recommendation}
              technical={finding.recommendation}
            />
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 pt-1">
          {(Object.keys(STATUS_CONFIG) as ActionStatus[]).map((s) => {
            const cfg = STATUS_CONFIG[s];
            const isActive = status === s;
            return (
              <Button
                key={s}
                variant={isActive ? cfg.variant : "ghost"}
                size="sm"
                className={`text-xs px-2 h-7 ${isActive ? "" : "opacity-50"}`}
                onClick={() => setStatus(s)}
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

export function JobReportClient({
  report,
  findings,
}: {
  report: JobReportWithRelations;
  findings: JobReportFinding[];
}) {
  const counts = { critical: 0, major: 0, minor: 0 };
  for (const f of findings) {
    if (f.severity === "critical") counts.critical++;
    else if (f.severity === "major") counts.major++;
    else if (f.severity === "minor") counts.minor++;
  }

  return (
    <>
      {/* Summary badges */}
      <Card>
        <CardHeader>
          <CardTitle>Executive Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            {report.summary}
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="destructive">{counts.critical} Critical</Badge>
            <Badge variant="warning">{counts.major} Major</Badge>
            <Badge variant="default">{counts.minor} Minor</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Sentiment Timeline */}
      {report.sentiment_timeline && (
        <SentimentTimeline timeline={report.sentiment_timeline} />
      )}

      {/* Findings */}
      <Card>
        <CardHeader>
          <CardTitle>
            Findings ({findings.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {findings.length > 0 ? (
              findings.map((finding) => (
                <FindingCard key={finding.id} finding={finding} />
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No findings yet
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
