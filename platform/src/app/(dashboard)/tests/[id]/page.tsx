import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, humanize, TEST_STATUS_VARIANT, cn } from "@/lib/utils";
import type { JobWithOrg } from "@/types/database";

const STATUS_STEPS = ["draft", "open", "in_progress", "completed"] as const;
const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  open: "Recruiting",
  in_progress: "In Progress",
  completed: "Complete",
};

function getStatusIndex(status: string): number {
  const idx = STATUS_STEPS.indexOf(status as (typeof STATUS_STEPS)[number]);
  return idx >= 0 ? idx : 0;
}

function getTesterStatusColor(status: string): string {
  switch (status) {
    case "completed":
      return "success";
    case "in_progress":
    case "active":
      return "warning";
    case "scheduled":
      return "default";
    default:
      return "outline";
  }
}

export default async function TestDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const { data: job } = (await supabase
    .from("jobs")
    .select("*, organizations(name)")
    .eq("id", params.id)
    .single()) as { data: JobWithOrg | null };

  if (!job) notFound();

  // Fetch sessions for this job with tester profiles
  const { data: sessions } = await supabase
    .from("sessions")
    .select("id, status, tester_id, created_at, profiles:tester_id(full_name)")
    .eq("job_id", job.id);

  // Fetch tester ND categories
  const testerIds = Array.from(new Set((sessions || []).map((s) => s.tester_id)));
  const { data: testerProfiles } = testerIds.length
    ? await supabase
        .from("tester_profiles")
        .select("user_id, nd_categories")
        .in("user_id", testerIds)
    : { data: [] };

  const ndMap = new Map(
    (testerProfiles || []).map((tp) => [tp.user_id, (tp.nd_categories as string[]) || []])
  );

  const currentStepIndex = getStatusIndex(job.status);
  const testersAssigned = testerIds.length;
  const testersCompleted = (sessions || []).filter(
    (s) => s.status === "completed"
  ).length;
  const allDone = testersCompleted >= job.max_testers && job.max_testers > 0;

  const estCompletion = job.deadline
    ? formatDate(job.deadline)
    : formatDate(
        new Date(
          new Date(job.created_at).getTime() + 7 * 24 * 60 * 60 * 1000
        )
      );

  // Deduplicate testers (one entry per tester, pick latest session status)
  const testerMap = new Map<string, { name: string; ndCategories: string[]; status: string }>();
  for (const session of sessions || []) {
    const existing = testerMap.get(session.tester_id);
    const profileData = session.profiles as { full_name?: string } | null;
    const name = profileData?.full_name || "Anonymous Tester";
    if (!existing) {
      testerMap.set(session.tester_id, {
        name,
        ndCategories: ndMap.get(session.tester_id) || [],
        status: session.status,
      });
    }
  }
  const testers = Array.from(testerMap.values());

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant={TEST_STATUS_VARIANT[job.status]}>
            {humanize(job.status)}
          </Badge>
          <span className="text-xs text-muted-foreground">
            Created {formatDate(job.created_at)}
          </span>
        </div>
        <h2 className="text-b2b-h2">{job.title}</h2>
      </div>

      {/* Status progression bar */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            {STATUS_STEPS.map((step, i) => {
              const isCompleted = i < currentStepIndex;
              const isCurrent = i === currentStepIndex;

              return (
                <div
                  key={step}
                  className="flex items-center flex-1 last:flex-none"
                >
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                        isCompleted && "bg-primary text-primary-foreground",
                        isCurrent &&
                          "bg-primary text-primary-foreground ring-2 ring-primary/30 ring-offset-2 ring-offset-background",
                        !isCompleted &&
                          !isCurrent &&
                          "border border-border text-muted-foreground"
                      )}
                    >
                      {isCompleted ? (
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      ) : (
                        i + 1
                      )}
                    </div>
                    <span
                      className={cn(
                        "text-[11px] font-medium whitespace-nowrap",
                        isCurrent ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {STATUS_LABELS[step]}
                    </span>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div
                      className={cn(
                        "mx-2 h-px flex-1 min-w-[2rem]",
                        isCompleted ? "bg-primary" : "bg-border"
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xl font-bold text-primary">
              {testersAssigned}/{job.max_testers}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Testers Assigned
            </p>
          </CardContent>
        </Card>
        <Card className={allDone ? "border-emerald-500/50" : ""}>
          <CardContent className="p-4 text-center">
            <p className={`text-xl font-bold ${allDone ? "text-emerald-500" : ""}`}>{testersCompleted}</p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Sessions Completed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xl font-bold">{estCompletion}</p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Est. Completion
            </p>
          </CardContent>
        </Card>
      </div>

      {/* All done banner */}
      {allDone && (
        <Card className="border-emerald-500/50 bg-emerald-500/5">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 shrink-0">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-emerald-500">All testing complete</p>
              <p className="text-xs text-muted-foreground">Reports are ready to review</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tester progress section */}
      <Card>
        <CardHeader>
          <CardTitle>Tester Progress</CardTitle>
        </CardHeader>
        <CardContent>
          {testers.length > 0 ? (
            <div className="space-y-3">
              {testers.map((tester, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 border-b border-border last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                      {tester.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{tester.name}</p>
                      {tester.ndCategories.length > 0 && (
                        <div className="flex gap-1 mt-0.5">
                          {tester.ndCategories.map((cat) => (
                            <Badge
                              key={cat}
                              variant="outline"
                              className="text-[10px]"
                            >
                              {humanize(cat)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant={
                      getTesterStatusColor(tester.status) as
                        | "default"
                        | "success"
                        | "warning"
                        | "outline"
                    }
                  >
                    {humanize(tester.status)}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No testers assigned yet
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
