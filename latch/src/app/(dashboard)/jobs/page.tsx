import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Clock, Users } from "lucide-react";
import { formatDate, humanize } from "@/lib/utils";
import type { JobWithOrg } from "@/types/database";

export default async function JobsPage() {
  const supabase = createClient();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("*, organizations(name)")
    .eq("status", "open")
    .order("created_at", { ascending: false }) as { data: JobWithOrg[] | null };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-mono text-lg font-semibold tracking-wider">
            JOB BOARD
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Available accessibility testing opportunities
          </p>
        </div>
      </div>

      {/* Job list */}
      <div className="space-y-3">
        {jobs && jobs.length > 0 ? (
          jobs.map((job) => (
            <Link key={job.id} href={`/jobs/${job.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium">{job.title}</h3>
                        <Badge variant="success">Open</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {job.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Briefcase className="h-3 w-3" />
                          {job.organizations?.name ?? "Unknown"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {job.max_testers} testers needed
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(job.created_at)}
                        </span>
                      </div>
                      {job.required_nd_categories && job.required_nd_categories.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {job.required_nd_categories.map((cat: string) => (
                            <Badge key={cat} variant="outline" className="text-[10px]">
                              {humanize(cat)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <p className="font-mono text-lg font-bold text-primary">
                        £{job.pay_per_session}
                      </p>
                      <p className="text-[10px] text-muted-foreground uppercase">
                        per session
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Briefcase className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">
                No open jobs right now. Check back soon!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
