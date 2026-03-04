import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Video, Clock, ExternalLink } from "lucide-react";
import { formatDate, formatDuration, humanize, SESSION_STATUS_VARIANT } from "@/lib/utils";
import type { SessionWithJob } from "@/types/database";

export default async function SessionsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: sessions } = await supabase
    .from("sessions")
    .select("*, jobs(title, target_url)")
    .eq("tester_id", user!.id)
    .order("created_at", { ascending: false }) as { data: SessionWithJob[] | null };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-b2b-h2">
          My Sessions
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Your testing sessions and recordings
        </p>
      </div>

      <div className="space-y-3">
        {sessions && sessions.length > 0 ? (
          sessions.map((session) => (
            <Card key={session.id} className="hover:border-primary/50 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-sm">
                        {session.jobs?.title ?? "Untitled Session"}
                      </h3>
                      <Badge variant={SESSION_STATUS_VARIANT[session.status]}>
                        {humanize(session.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(session.created_at)}
                      </span>
                      {session.duration_seconds && (
                        <span>
                          Duration: {formatDuration(session.duration_seconds)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {session.status === "scheduled" && (
                      <Link
                        href={`/session/${session.id}/live`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                      >
                        <Video className="h-3 w-3" />
                        Start
                      </Link>
                    )}
                    {session.status === "in_progress" && (
                      <Link
                        href={`/session/${session.id}/live`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-warning text-warning-foreground hover:bg-warning/90 transition-colors"
                      >
                        <Video className="h-3 w-3" />
                        Resume
                      </Link>
                    )}
                    <Link
                      href={`/sessions/${session.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ExternalLink className="h-3 w-3" />
                      View
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Video className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">
                No sessions yet. Apply for a job to get started!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
