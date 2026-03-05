import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { AdminSessionActions } from "./admin-session-actions";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "success" | "destructive" | "warning"> = {
  scheduled: "secondary",
  in_progress: "warning",
  completed: "success",
  cancelled: "destructive",
};

function formatDuration(seconds: number | null): string {
  if (!seconds) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

export default async function AdminSessionsPage() {
  const supabase = createClient();

  const { data: sessions } = await supabase
    .from("sessions")
    .select("*, jobs(title), profiles:tester_id(full_name, email)")
    .order("created_at", { ascending: false })
    .limit(100);

  // Check which sessions have reports
  const sessionIds = (sessions || []).map((s) => s.id);
  const { data: reports } = sessionIds.length > 0
    ? await supabase
        .from("reports")
        .select("session_id")
        .in("session_id", sessionIds)
    : { data: [] };

  const sessionsWithReports = new Set((reports || []).map((r) => r.session_id));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-b2b-h2">All Sessions</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor testing sessions across all jobs
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Tester
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Job
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Status
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Duration
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Report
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
              {sessions?.map((session) => {
                const tester = session.profiles as { full_name?: string; email?: string } | null;
                const job = session.jobs as { title?: string } | null;
                const hasReport = sessionsWithReports.has(session.id);

                return (
                  <tr
                    key={session.id}
                    className="border-b border-border last:border-0 hover:bg-muted/50"
                  >
                    <td className="p-4">
                      <p className="text-sm font-medium">
                        {tester?.full_name ?? "Unknown"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tester?.email ?? ""}
                      </p>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {job?.title ?? "—"}
                    </td>
                    <td className="p-4">
                      <Badge variant={STATUS_VARIANT[session.status] ?? "secondary"}>
                        {session.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {formatDuration(session.duration_seconds)}
                    </td>
                    <td className="p-4">
                      {hasReport ? (
                        <Link
                          href={`/sessions/${session.id}`}
                          className="text-xs text-primary hover:underline"
                        >
                          View
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {session.status === "completed" ? "Pending" : "—"}
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {formatDate(session.created_at)}
                    </td>
                    <td className="p-4">
                      <AdminSessionActions
                        sessionId={session.id}
                        status={session.status}
                        hasReport={hasReport}
                      />
                    </td>
                  </tr>
                );
              })}
              {(!sessions || sessions.length === 0) && (
                <tr>
                  <td
                    colSpan={7}
                    className="p-8 text-center text-sm text-muted-foreground"
                  >
                    No sessions found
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
