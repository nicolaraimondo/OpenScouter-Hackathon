"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Briefcase,
  Clock,
  Users,
  Send,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  AlertCircle,
  Search,
} from "lucide-react";
import { formatDate, humanize } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { JobWithOrg, JobTask } from "@/types/database";

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobWithOrg[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const [errorId, setErrorId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    async function fetchJobs() {
      const supabase = createClient();
      const { data } = await supabase
        .from("jobs")
        .select("*, organizations(name)")
        .in("status", ["open", "in_progress"])
        .order("created_at", { ascending: false });

      setJobs((data as JobWithOrg[]) || []);
      setLoading(false);
    }
    fetchJobs();
  }, []);

  async function handleSendToTelegram(jobId: string) {
    setSendingId(jobId);
    setErrorId(null);
    setErrorMsg("");

    try {
      const res = await fetch("/api/telegram/send-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job_id: jobId }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not send. Please try again.");
      }

      setSentIds((prev) => new Set(prev).add(jobId));
    } catch (err) {
      setErrorId(jobId);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSendingId(null);
    }
  }

  const filteredJobs = jobs.filter((job) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      job.title.toLowerCase().includes(q) ||
      job.description?.toLowerCase().includes(q) ||
      job.organizations?.name?.toLowerCase().includes(q) ||
      job.required_nd_categories?.some((cat: string) =>
        humanize(cat).toLowerCase().includes(q)
      )
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-b2b-h2">Job Board</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Accessibility testing jobs that match your profile
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          placeholder="Search by title, company, or category..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          aria-label="Search jobs"
        />
      </div>

      {/* How it works */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-5">
          <p className="text-sm font-medium mb-3">How it works</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                1
              </span>
              <p className="text-sm text-muted-foreground">
                Browse jobs below and tap one to see details
              </p>
            </div>
            <div className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                2
              </span>
              <p className="text-sm text-muted-foreground">
                Tap <strong>&quot;Send to my Telegram&quot;</strong> on a job you like
              </p>
            </div>
            <div className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                3
              </span>
              <p className="text-sm text-muted-foreground">
                Accept the job in Telegram, then test with the Chrome extension
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Job cards */}
      <div className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <p className="text-sm text-muted-foreground">Loading jobs...</p>
            </CardContent>
          </Card>
        ) : filteredJobs.length > 0 ? (
          filteredJobs.map((job) => {
            const isExpanded = expandedId === job.id;
            const isSending = sendingId === job.id;
            const isSent = sentIds.has(job.id);
            const hasError = errorId === job.id;
            const tasks = (job.tasks as JobTask[]) ?? [];

            return (
              <Card
                key={job.id}
                className={`transition-colors ${
                  isExpanded
                    ? "border-primary/50"
                    : "hover:border-primary/30"
                }`}
              >
                <CardContent className="p-0">
                  {/* Clickable header */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : job.id)
                    }
                    aria-expanded={isExpanded}
                    aria-controls={`job-details-${job.id}`}
                    className="w-full p-5 text-left"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-medium">{job.title}</h3>
                          <Badge variant="success">Open</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {job.description}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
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
                        {job.required_nd_categories &&
                          job.required_nd_categories.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {job.required_nd_categories.map(
                                (cat: string) => (
                                  <Badge
                                    key={cat}
                                    variant="outline"
                                    className="text-[10px]"
                                  >
                                    {humanize(cat)}
                                  </Badge>
                                )
                              )}
                            </div>
                          )}
                      </div>
                      <div className="flex items-start gap-3 shrink-0 ml-4">
                        <div className="text-right">
                          <p className="text-lg font-bold text-primary">
                            £{(job.pay_per_session / 100).toFixed(0)}
                          </p>
                          <p className="text-[10px] text-muted-foreground uppercase">
                            per session
                          </p>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="h-5 w-5 text-muted-foreground mt-1" />
                        ) : (
                          <ChevronDown className="h-5 w-5 text-muted-foreground mt-1" />
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div
                      id={`job-details-${job.id}`}
                      role="region"
                      aria-label={`Details for ${job.title}`}
                      className="px-5 pb-5 space-y-4 border-t border-border pt-4"
                    >
                      {/* Full description */}
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">
                          What you&apos;ll be testing
                        </p>
                        <p className="text-sm leading-relaxed">
                          {job.description}
                        </p>
                        {job.target_url && (
                          <a
                            href={job.target_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 mt-2 text-sm text-primary hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            View target website
                          </a>
                        )}
                      </div>

                      {/* Tasks */}
                      {tasks.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-muted-foreground mb-2">
                            Tasks ({tasks.length})
                          </p>
                          <ol className="space-y-2">
                            {tasks.map((task, i) => (
                              <li
                                key={task.id || i}
                                className="flex gap-3"
                              >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs text-primary font-medium">
                                  {i + 1}
                                </span>
                                <div>
                                  <p className="text-sm font-medium">
                                    {task.title}
                                  </p>
                                  {task.description &&
                                    task.description !== task.title && (
                                      <p className="text-xs text-muted-foreground mt-0.5">
                                        {task.description}
                                      </p>
                                    )}
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {/* Send to Telegram button */}
                      <div className="pt-2">
                        {isSent ? (
                          <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3">
                            <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-green-500">
                                Sent to your Telegram!
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Open Telegram to accept and start testing.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <>
                            <Button
                              className="w-full h-12 text-base"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSendToTelegram(job.id);
                              }}
                              disabled={isSending}
                            >
                              {isSending ? (
                                <>Sending...</>
                              ) : (
                                <>
                                  <Send className="h-4 w-4 mr-2" />
                                  Send to my Telegram
                                </>
                              )}
                            </Button>
                            {hasError && (
                              <div className="flex items-start gap-2 mt-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2">
                                <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                                <p className="text-sm text-destructive">
                                  {errorMsg.includes("Connect")
                                    ? <>
                                        Connect your Telegram first.{" "}
                                        <a
                                          href="/settings"
                                          className="underline font-medium"
                                        >
                                          Go to Settings
                                        </a>
                                      </>
                                    : errorMsg}
                                </p>
                              </div>
                            )}
                            <p className="text-xs text-center text-muted-foreground mt-2">
                              You&apos;ll get the full job details and an accept button in Telegram.
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Briefcase className="h-10 w-10 text-muted-foreground mb-3" />
              {searchQuery.trim() ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    No jobs match &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="mt-2 text-sm text-primary hover:underline"
                  >
                    Clear search
                  </button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No open jobs right now. Check back soon!
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
