import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDuration, humanize, SEVERITY_VARIANT } from "@/lib/utils";
import type { SessionWithJob } from "@/types/database";

export default async function SessionDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const { data: session } = await supabase
    .from("sessions")
    .select("*, jobs(title, target_url, description)")
    .eq("id", params.id)
    .single() as { data: SessionWithJob | null };

  if (!session) notFound();

  const [{ data: tasks }, { data: notes }, { data: events }] = await Promise.all([
    supabase
      .from("session_tasks")
      .select("*")
      .eq("session_id", params.id)
      .order("task_order"),
    supabase
      .from("session_notes")
      .select("*")
      .eq("session_id", params.id)
      .order("created_at"),
    supabase
      .from("session_events")
      .select("*", { count: "exact", head: true })
      .eq("session_id", params.id),
  ]);

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h2 className="font-mono text-lg font-semibold tracking-wider">
            {session.jobs?.title ?? "Session Details"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {formatDate(session.created_at)}
            {session.duration_seconds &&
              ` — ${formatDuration(session.duration_seconds)}`}
          </p>
        </div>
        <Badge
          variant={
            session.status === "completed"
              ? "success"
              : session.status === "in_progress"
              ? "warning"
              : "default"
          }
        >
          {humanize(session.status)}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Tasks */}
        <Card>
          <CardHeader>
            <CardTitle>Tasks ({tasks?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {tasks?.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 py-2 border-b border-border last:border-0"
                >
                  <span
                    className={`h-2 w-2 shrink-0 ${
                      task.status === "completed"
                        ? "bg-success"
                        : task.status === "in_progress"
                        ? "bg-warning"
                        : "bg-muted-foreground"
                    }`}
                  />
                  <span className="text-sm">{task.title}</span>
                </div>
              )) ?? (
                <p className="text-sm text-muted-foreground">No tasks</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Notes */}
        <Card>
          <CardHeader>
            <CardTitle>Session Notes ({notes?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {notes?.map((note) => (
                <div key={note.id} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={SEVERITY_VARIANT[note.severity ?? "info"]}
                      className="text-[10px]"
                    >
                      {note.author_type}
                    </Badge>
                    {note.wcag_criterion && (
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {note.wcag_criterion}
                      </span>
                    )}
                  </div>
                  <p className="text-sm">{note.content}</p>
                </div>
              )) ?? (
                <p className="text-sm text-muted-foreground">No notes</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="font-mono text-xl font-bold">{events?.length ?? 0}</p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Events captured
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="font-mono text-xl font-bold">{tasks?.length ?? 0}</p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Tasks
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="font-mono text-xl font-bold">{notes?.length ?? 0}</p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Notes
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
