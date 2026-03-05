"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Clock, Users, MessageCircle } from "lucide-react";
import { formatDate, humanize } from "@/lib/utils";
import { MOCK_TESTS } from "@/lib/mock-data";
import type { TestCommission } from "@/types/database";

export default function JobsPage() {
  const [jobs, setJobs] = useState<TestCommission[]>([]);

  useEffect(() => {
    // Show recruiting/in_progress mock tests as available jobs for testers
    const mockJobs = MOCK_TESTS.filter(
      (t) => t.status === "recruiting" || t.status === "in_progress"
    );

    // Also include any client-created tests from localStorage
    try {
      const stored = localStorage.getItem("os_user_tests");
      if (stored) {
        const userTests = JSON.parse(stored) as TestCommission[];
        setJobs([...userTests, ...mockJobs]);
        return;
      }
    } catch {
      // ignore
    }

    setJobs(mockJobs);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-b2b-h2">Job Board</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Available accessibility testing opportunities
          </p>
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            <MessageCircle className="h-3.5 w-3.5 text-primary" />
            <span>Accept jobs via Telegram, test via Chrome extension</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {jobs.length > 0 ? (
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
                      <p className="text-lg font-bold text-primary">
                        £{(job.pay_per_session / 100).toFixed(0)}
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
