import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, getScoreBoxClasses } from "@/lib/utils";
import type { ReportWithRelations, ReportInsight } from "@/types/database";
import {
  ExecutiveSummary,
  InsightWithAction,
  ExportActions,
  SentimentTimeline,
} from "./report-detail-client";

export default async function ReportDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const [{ data: report }, { data: insights }] = await Promise.all([
    supabase
      .from("reports")
      .select("*, jobs(title), organizations(name)")
      .eq("id", params.id)
      .single() as unknown as Promise<{ data: ReportWithRelations | null }>,
    supabase
      .from("report_insights")
      .select("*")
      .eq("report_id", params.id),
  ]);

  if (!report) notFound();

  const severityOrder = { critical: 0, major: 1, minor: 2, info: 3 };
  const sortedInsights = insights?.sort(
    (a, b) =>
      (severityOrder[a.severity as keyof typeof severityOrder] ?? 4) -
      (severityOrder[b.severity as keyof typeof severityOrder] ?? 4)
  ) as ReportInsight[] | undefined;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{report.organizations?.name}</span>
          <span>/</span>
          <span>{report.jobs?.title}</span>
        </div>
        <h2 className="text-b2b-h2">
          {report.title}
        </h2>
        <p className="text-sm text-muted-foreground">
          Generated {formatDate(report.created_at)}
        </p>
      </div>

      {/* Executive Summary */}
      <ExecutiveSummary
        summary={report.summary}
        insights={sortedInsights ?? []}
      />

      {/* Score */}
      <Card className="latch-glow">
        <CardContent className="p-6 flex items-center gap-6">
          <div
            className={`flex h-20 w-20 items-center justify-center rounded-lg text-3xl font-bold ${getScoreBoxClasses(report.accessibility_score)}`}
          >
            {report.accessibility_score}
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider">
              Accessibility Score
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {report.summary}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Sentiment Timeline */}
      {report.sentiment_timeline && (
        <SentimentTimeline timeline={report.sentiment_timeline} />
      )}

      {/* Insights with Action Tracker */}
      <Card>
        <CardHeader>
          <CardTitle>Findings ({sortedInsights?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sortedInsights && sortedInsights.length > 0 ? (
              sortedInsights.map((insight) => (
                <InsightWithAction key={insight.id} insight={insight} />
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No insights</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Export Actions */}
      <ExportActions />
    </div>
  );
}
