import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";
import { formatDate, getScoreColor } from "@/lib/utils";
import type { ReportWithRelations, ReportInsight } from "@/types/database";

function countSeverity(insights: ReportInsight[] | undefined) {
  const counts = { critical: 0, major: 0, minor: 0 };
  if (!insights) return counts;
  for (const i of insights) {
    if (i.severity === "critical") counts.critical++;
    else if (i.severity === "major") counts.major++;
    else if (i.severity === "minor") counts.minor++;
  }
  return counts;
}

export default async function ReportsPage() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user!.id)
    .single();

  const isClient = profile?.role === "client";

  if (isClient) {
    /* ───── Client Reports View ───── */
    const { data: orgMembership } = await supabase
      .from("org_members")
      .select("organization_id")
      .eq("user_id", user!.id)
      .single();

    const { data: rawReports } = (await supabase
      .from("reports")
      .select("*, jobs(title), organizations(name)")
      .eq("organization_id", orgMembership?.organization_id ?? "")
      .order("created_at", { ascending: false })) as {
      data: ReportWithRelations[] | null;
    };

    // Fetch insights for each report to show severity counts
    const reports = await Promise.all(
      (rawReports || []).map(async (report) => {
        const { data: insights } = await supabase
          .from("report_insights")
          .select("*")
          .eq("report_id", report.id);
        return {
          ...report,
          insights: (insights as ReportInsight[]) || [],
          is_read: !!report.sent_at,
        };
      })
    );

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-b2b-h2">Reports</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Accessibility testing reports and insights
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {reports.length > 0 ? (
            reports.map((report) => {
              const severity = countSeverity(report.insights);

              return (
                <Link key={report.id} href={`/reports/${report.id}`}>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer relative h-full">
                    {/* Unread indicator */}
                    {report.is_read === false && (
                      <span className="absolute top-3 right-3 h-2.5 w-2.5 rounded-full bg-blue-500" />
                    )}

                    <CardContent className="p-5">
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <h3 className="font-medium text-sm pr-4">
                            {report.title}
                          </h3>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span>{report.organizations?.name}</span>
                            <span>{formatDate(report.created_at)}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          {/* Severity summary */}
                          <div className="flex items-center gap-1.5">
                            {severity.critical > 0 && (
                              <Badge variant="destructive">
                                {severity.critical} critical
                              </Badge>
                            )}
                            {severity.major > 0 && (
                              <Badge variant="warning">
                                {severity.major} major
                              </Badge>
                            )}
                            {severity.minor > 0 && (
                              <Badge variant="default">
                                {severity.minor} minor
                              </Badge>
                            )}
                            {severity.critical === 0 &&
                              severity.major === 0 &&
                              severity.minor === 0 && (
                                <span className="text-xs text-muted-foreground">
                                  No findings yet
                                </span>
                              )}
                          </div>

                          {/* Score */}
                          <div className="text-right">
                            <p className="text-lg font-bold">
                              <span
                                className={getScoreColor(
                                  report.accessibility_score
                                )}
                              >
                                {report.accessibility_score}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                /100
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })
          ) : (
            <Card className="col-span-full">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileText className="h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-sm text-muted-foreground">
                  No reports generated yet
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  /* ───── Tester Reports View (original) ───── */

  const { data: reports } = (await supabase
    .from("reports")
    .select("*, jobs(title), organizations(name)")
    .order("created_at", { ascending: false })) as {
    data: ReportWithRelations[] | null;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-b2b-h2">Reports</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Accessibility testing reports and insights
        </p>
      </div>

      <div className="space-y-3">
        {reports && reports.length > 0 ? (
          reports.map((report) => (
            <Link key={report.id} href={`/reports/${report.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1.5">
                      <h3 className="font-medium text-sm">{report.title}</h3>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{report.organizations?.name}</span>
                        <span>{formatDate(report.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-lg font-bold">
                          <span
                            className={getScoreColor(
                              report.accessibility_score
                            )}
                          >
                            {report.accessibility_score}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            /100
                          </span>
                        </p>
                      </div>
                      {report.sent_at ? (
                        <Badge variant="success">Sent</Badge>
                      ) : (
                        <Badge variant="outline">Draft</Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">
                No reports generated yet
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
