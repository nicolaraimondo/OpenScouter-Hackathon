import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, getScoreBoxClasses, SEVERITY_VARIANT } from "@/lib/utils";
import type { ReportWithRelations } from "@/types/database";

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
  );

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{report.organizations?.name}</span>
          <span>/</span>
          <span>{report.jobs?.title}</span>
        </div>
        <h2 className="font-mono text-xl font-semibold tracking-wider">
          {report.title}
        </h2>
        <p className="text-sm text-muted-foreground">
          Generated {formatDate(report.created_at)}
        </p>
      </div>

      {/* Score */}
      <Card className="latch-glow">
        <CardContent className="p-6 flex items-center gap-6">
          <div
            className={`flex h-20 w-20 items-center justify-center font-mono text-3xl font-bold ${getScoreBoxClasses(report.accessibility_score)}`}
          >
            {report.accessibility_score}
          </div>
          <div>
            <p className="font-mono text-sm font-semibold uppercase tracking-wider">
              Accessibility Score
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {report.summary}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Findings ({sortedInsights?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sortedInsights?.map((insight) => (
              <div
                key={insight.id}
                className="border-b border-border pb-4 last:border-0 last:pb-0"
              >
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
            )) ?? (
              <p className="text-sm text-muted-foreground">No insights</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
