import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ClipboardList, Clock, Users, Plus, ExternalLink } from "lucide-react";
import { formatDate, humanize, TEST_STATUS_VARIANT } from "@/lib/utils";
import type { JobWithOrg } from "@/types/database";

export default async function TestsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Get user's organization
  const { data: membership } = await supabase
    .from("org_members")
    .select("organization_id")
    .eq("user_id", user!.id)
    .single();

  // Fetch jobs for this organization
  const { data: jobs } = (await supabase
    .from("jobs")
    .select("*, organizations(name)")
    .eq("organization_id", membership?.organization_id ?? "")
    .order("created_at", { ascending: false })) as { data: JobWithOrg[] | null };

  // Count sessions per job for testers_assigned / testers_completed
  const jobIds = (jobs || []).map((j) => j.id);
  const { data: sessions } = jobIds.length
    ? await supabase
        .from("sessions")
        .select("job_id, status")
        .in("job_id", jobIds)
    : { data: [] };

  const sessionCounts = (jobs || []).map((job) => {
    const jobSessions = (sessions || []).filter((s) => s.job_id === job.id);
    return {
      assigned: jobSessions.length,
      completed: jobSessions.filter((s) => s.status === "completed").length,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-b2b-h2">Your Tests</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Commission and monitor accessibility tests
          </p>
        </div>
        <Link href="/tests/new?step=1">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Commission New Test
          </Button>
        </Link>
      </div>

      {/* Test list */}
      <div className="space-y-3">
        {jobs && jobs.length > 0 ? (
          jobs.map((job, i) => {
            const allDone = sessionCounts[i].completed >= job.max_testers && job.max_testers > 0;
            return (
            <Link key={job.id} href={`/tests/${job.id}`}>
              <Card className={`hover:border-primary/50 transition-colors cursor-pointer ${allDone ? "border-emerald-500/50" : ""}`}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium">{job.title}</h3>
                        {allDone ? (
                          <Badge variant="success">All Complete</Badge>
                        ) : (
                          <Badge variant={TEST_STATUS_VARIANT[job.status]}>
                            {humanize(job.status)}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {job.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(job.created_at)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {sessionCounts[i].assigned} of {job.max_testers} testers
                        </span>
                        <span className="flex items-center gap-1 truncate max-w-[200px]">
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          {job.target_url}
                        </span>
                      </div>
                      {job.required_nd_categories && job.required_nd_categories.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {job.required_nd_categories.map((cat: string) => (
                            <Badge key={cat} variant="outline" className="text-xs">
                              {humanize(cat)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <p className={`text-lg font-bold ${allDone ? "text-emerald-500" : "text-primary"}`}>
                        {sessionCounts[i].completed}/{job.max_testers}
                      </p>
                      <p className="text-xs text-muted-foreground uppercase">
                        completed
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
            );
          })
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No tests yet"
            description="Commission your first accessibility test to get started."
            action={{ label: "Commission New Test", href: "/tests/new?step=1" }}
          />
        )}
      </div>
    </div>
  );
}
