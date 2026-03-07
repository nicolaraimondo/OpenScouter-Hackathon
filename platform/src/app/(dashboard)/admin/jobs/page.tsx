import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, JOB_STATUS_VARIANT } from "@/lib/utils";
import type { JobWithOrg } from "@/types/database";
import { AdminJobActions } from "./admin-job-actions";

interface SessionCount {
  job_id: string;
  total: number;
  completed: number;
}

export default async function AdminJobsPage() {
  const supabase = createClient();

  const [{ data: jobs }, { data: sessions }] = await Promise.all([
    supabase
      .from("jobs")
      .select("*, organizations(name)")
      .order("created_at", { ascending: false }) as unknown as Promise<{
      data: JobWithOrg[] | null;
    }>,
    supabase.from("sessions").select("job_id, status"),
  ]);

  // Aggregate session counts per job
  const sessionCounts: Record<string, SessionCount> = {};
  sessions?.forEach((s) => {
    if (!sessionCounts[s.job_id]) {
      sessionCounts[s.job_id] = { job_id: s.job_id, total: 0, completed: 0 };
    }
    sessionCounts[s.job_id].total++;
    if (s.status === "completed") sessionCounts[s.job_id].completed++;
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-b2b-h2">Manage Jobs</h2>
        <p className="text-sm text-muted-foreground mt-1">
          All testing jobs across organizations
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Job
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Organization
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Status
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Tester Progress
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Pay
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Created
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {jobs?.map((job) => {
                const counts = sessionCounts[job.id];
                const completed = counts?.completed ?? 0;
                const total = counts?.total ?? 0;
                const pct =
                  job.max_testers > 0
                    ? Math.round((completed / job.max_testers) * 100)
                    : 0;

                return (
                  <tr
                    key={job.id}
                    className="border-b border-border last:border-0 hover:bg-muted/50"
                  >
                    <td className="p-4">
                      <p className="text-sm font-medium">{job.title}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-[300px]">
                        {job.target_url}
                      </p>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {job.organizations?.name ?? "—"}
                    </td>
                    <td className="p-4">
                      <Badge variant={JOB_STATUS_VARIANT[job.status]}>
                        {job.status}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className={`text-xs whitespace-nowrap ${completed >= job.max_testers && job.max_testers > 0 ? "text-emerald-500 font-medium" : "text-muted-foreground"}`}>
                          {completed >= job.max_testers && job.max_testers > 0 ? "✓ " : ""}{completed}/{job.max_testers}
                        </span>
                      </div>
                      {total > completed && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {total - completed} in progress
                        </p>
                      )}
                    </td>
                    <td className="p-4 text-sm font-medium">
                      £{job.pay_per_session}
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {formatDate(job.created_at)}
                    </td>
                    <td className="p-4">
                      <AdminJobActions
                        jobId={job.id}
                        hasCompletedSessions={completed > 0}
                      />
                    </td>
                  </tr>
                );
              })}
              {(!jobs || jobs.length === 0) && (
                <tr>
                  <td
                    colSpan={7}
                    className="p-8 text-center text-sm text-muted-foreground"
                  >
                    No jobs found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
