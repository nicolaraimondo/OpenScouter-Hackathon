import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { JobWithOrg } from "@/types/database";

export default async function JobDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const [{ data: job }, { data: { user } }] = await Promise.all([
    supabase
      .from("jobs")
      .select("*, organizations(name, website)")
      .eq("id", params.id)
      .single() as unknown as Promise<{ data: JobWithOrg | null }>,
    supabase.auth.getUser(),
  ]);

  if (!job) notFound();

  const { data: existingApplication } = await supabase
    .from("job_applications")
    .select("status")
    .eq("job_id", params.id)
    .eq("tester_id", user!.id)
    .single();

  const tasks = job.tasks ?? [];

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant="success">{job.status}</Badge>
          <span className="text-xs text-muted-foreground">
            Posted {formatDate(job.created_at)}
          </span>
        </div>
        <h2 className="font-mono text-xl font-semibold tracking-wider">
          {job.title}
        </h2>
        <p className="text-sm text-muted-foreground">
          {job.organizations?.name}
        </p>
      </div>

      {/* Key info */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="font-mono text-xl font-bold text-primary">
              £{job.pay_per_session}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Per session
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="font-mono text-xl font-bold">{job.max_testers}</p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Testers needed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="font-mono text-xl font-bold">{tasks.length}</p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Tasks
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Description */}
      <Card>
        <CardHeader>
          <CardTitle>Description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{job.description}</p>
          <a
            href={job.target_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-3 text-sm text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            View target website
          </a>
        </CardContent>
      </Card>

      {/* Tasks */}
      {tasks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Testing Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {tasks.map((task, i) => (
                <li key={task.id || i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-primary/10 font-mono text-xs text-primary">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{task.title}</p>
                    {task.description && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {task.description}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Apply */}
      <div className="flex gap-3">
        {existingApplication ? (
          <Button disabled variant="outline" className="flex-1">
            <CheckCircle className="h-4 w-4 mr-2" />
            Applied — {existingApplication.status}
          </Button>
        ) : (
          <form
            action={async () => {
              "use server";
              const supabase = createClient();
              const {
                data: { user },
              } = await supabase.auth.getUser();
              if (!user) return;
              await supabase.from("job_applications").insert({
                job_id: params.id,
                tester_id: user.id,
              });
            }}
          >
            <Button type="submit" className="flex-1">
              Apply for this job
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
