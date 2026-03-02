import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";
import { formatDate, getScoreColor } from "@/lib/utils";
import type { ReportWithRelations } from "@/types/database";

export default async function ReportsPage() {
  const supabase = createClient();

  const { data: reports } = await supabase
    .from("reports")
    .select("*, jobs(title), organizations(name)")
    .order("created_at", { ascending: false }) as { data: ReportWithRelations[] | null };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-mono text-lg font-semibold tracking-wider">
          REPORTS
        </h2>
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
                        <p className="font-mono text-lg font-bold">
                          <span className={getScoreColor(report.accessibility_score)}>
                            {report.accessibility_score}
                          </span>
                          <span className="text-xs text-muted-foreground">/100</span>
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
