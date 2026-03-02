import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, JOB_STATUS_VARIANT } from "@/lib/utils";
import type { JobWithOrg } from "@/types/database";

export default async function AdminJobsPage() {
  const supabase = createClient();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("*, organizations(name)")
    .order("created_at", { ascending: false }) as { data: JobWithOrg[] | null };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-mono text-lg font-semibold tracking-wider">
          MANAGE JOBS
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          All testing jobs across organizations
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Job
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Organization
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Status
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Pay
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Created
                </th>
              </tr>
            </thead>
            <tbody>
              {jobs?.map((job) => (
                <tr
                  key={job.id}
                  className="border-b border-border last:border-0 hover:bg-white/[0.02]"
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
                  <td className="p-4 font-mono text-sm">
                    £{job.pay_per_session}
                  </td>
                  <td className="p-4 text-sm text-muted-foreground">
                    {formatDate(job.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
