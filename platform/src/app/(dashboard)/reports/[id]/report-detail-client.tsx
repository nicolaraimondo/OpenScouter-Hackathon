"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Share2 } from "lucide-react";
import { SEVERITY_VARIANT } from "@/lib/utils";
import type { ReportInsight } from "@/types/database";

type ActionStatus = "todo" | "in_progress" | "done";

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
          <div className="flex items-center gap-2 mb-1">
            <Badge variant={SEVERITY_VARIANT[insight.severity]}>
              {insight.severity}
            </Badge>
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
          <p className="text-sm text-muted-foreground mt-1">
            {insight.description}
          </p>
          <p className="text-sm text-primary/80 mt-2">
            Recommendation: {insight.recommendation}
          </p>
        </div>

        {/* Action tracker buttons */}
        <div className="flex items-center gap-1 shrink-0 pt-1">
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
