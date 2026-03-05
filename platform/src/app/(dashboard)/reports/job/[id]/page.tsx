import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, getScoreBoxClasses } from "@/lib/utils";
import type { JobReportWithRelations, JobReportFinding } from "@/types/database";
import { JobReportClient } from "./job-report-client";

export default async function JobReportDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const [{ data: report }, { data: findings }] = await Promise.all([
    supabase
      .from("job_reports")
      .select("*, jobs(title, target_url), organizations(name)")
      .eq("id", params.id)
      .single() as unknown as Promise<{ data: JobReportWithRelations | null }>,
    supabase
      .from("job_report_findings")
      .select("*")
      .eq("job_report_id", params.id),
  ]);

  if (!report) notFound();

  const severityOrder = { critical: 0, major: 1, minor: 2, info: 3 };
  const sortedFindings = findings?.sort(
    (a, b) => {
      // Sort by tester frequency (desc) then severity
      if (b.tester_frequency !== a.tester_frequency) {
        return b.tester_frequency - a.tester_frequency;
      }
      return (
        (severityOrder[a.severity as keyof typeof severityOrder] ?? 4) -
        (severityOrder[b.severity as keyof typeof severityOrder] ?? 4)
      );
    }
  ) as JobReportFinding[] | undefined;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{report.organizations?.name}</span>
          <span>/</span>
          <span>{report.jobs?.title}</span>
        </div>
        <h2 className="text-b2b-h2">{report.title}</h2>
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground">
            Generated {formatDate(report.created_at)}
          </p>
          <Badge variant="secondary">
            {report.tester_count} tester{report.tester_count !== 1 ? "s" : ""}
          </Badge>
        </div>
      </div>

      {/* Score + Summary */}
      <Card className="latch-glow">
        <CardContent className="p-6 flex items-center gap-6">
          <div
            className={`flex h-20 w-20 items-center justify-center rounded-lg text-3xl font-bold ${getScoreBoxClasses(report.accessibility_score)}`}
          >
            {report.accessibility_score}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold uppercase tracking-wider">
              Aggregated Accessibility Score
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {report.plain_summary || report.summary}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Client component handles interactive elements */}
      <JobReportClient
        report={report}
        findings={sortedFindings ?? []}
      />
    </div>
  );
}
