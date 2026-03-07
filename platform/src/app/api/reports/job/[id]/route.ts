import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { runAgent, AGENTS } from "@/lib/ai/agent-runner";
import type { AIMessage } from "@/lib/ai/provider";
import { JOB_REPORT_SYSTEM } from "@/lib/ai/prompts";
import { validateOpenClawToken } from "@/lib/auth/openclaw";

/**
 * POST /api/reports/job/{id} — Generate an aggregated accessibility report for a job.
 *
 * Fetches all completed sessions and their individual reports for this job,
 * then synthesizes findings across all testers into a single job-level report.
 *
 * Auth: Supabase cookies (dashboard) OR Bearer token (OpenClaw agent)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const jobId = params.id;
  const supabase = createClient();

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fallback: OpenClaw agent Bearer token auth
  const isAgentAuth = !user && validateOpenClawToken(request);

  if (!user && !isAgentAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Use admin client for agent auth (no user session / RLS context)
  const db = isAgentAuth ? createAdminClient() : supabase;

  // Fetch job details
  const { data: job } = await db
    .from("jobs")
    .select("id, title, organization_id, target_url, max_testers")
    .eq("id", jobId)
    .single();

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  // Verify user is admin or org member (skip for agent auth — agent has scoped admin access)
  if (!isAgentAuth) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user!.id)
      .single();

    const isAdmin = profile?.role === "admin";

    if (!isAdmin) {
      const { data: membership } = await supabase
        .from("org_members")
        .select("id")
        .eq("organization_id", job.organization_id)
        .eq("user_id", user!.id)
        .single();

      if (!membership) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
  }

  // Fetch all completed sessions for this job
  const { data: sessions } = await db
    .from("sessions")
    .select("id, tester_id, duration_seconds, status, notes_confirmed")
    .eq("job_id", jobId)
    .eq("status", "completed");

  if (!sessions || sessions.length === 0) {
    return NextResponse.json(
      { error: "No completed sessions for this job yet" },
      { status: 400 }
    );
  }

  // Gate: all testers must have confirmed their notes before master aggregation
  const unconfirmed = sessions.filter((s) => !s.notes_confirmed);
  if (unconfirmed.length > 0) {
    return NextResponse.json(
      {
        status: "waiting_confirmation",
        total_sessions: sessions.length,
        confirmed: sessions.length - unconfirmed.length,
        pending: unconfirmed.length,
        message: `Waiting for ${unconfirmed.length} more tester(s) to confirm their notes`,
      },
      { status: 409 }
    );
  }

  const sessionIds = sessions.map((s) => s.id);

  // Fetch all individual reports and their insights for these sessions
  const adminSupabase = createAdminClient();

  const { data: reports } = await adminSupabase
    .from("reports")
    .select("id, session_id, accessibility_score, summary, sentiment_timeline")
    .in("session_id", sessionIds);

  const reportIds = (reports || []).map((r) => r.id);

  const { data: allInsights } = reportIds.length > 0
    ? await adminSupabase
        .from("report_insights")
        .select("*")
        .in("report_id", reportIds)
    : { data: [] };

  // Build aggregation prompt
  const aggregationData = JSON.stringify({
    job: {
      title: job.title,
      target_url: job.target_url,
      max_testers: job.max_testers,
    },
    tester_count: sessions.length,
    sessions: sessions.map((s) => ({
      id: s.id,
      duration_seconds: s.duration_seconds,
    })),
    individual_reports: (reports || []).map((r) => ({
      session_id: r.session_id,
      accessibility_score: r.accessibility_score,
      summary: r.summary,
      sentiment_timeline: r.sentiment_timeline,
      findings: (allInsights || [])
        .filter((i) => i.report_id === r.id)
        .map((i) => ({
          category: i.category,
          title: i.title,
          description: i.description,
          severity: i.severity,
          confidence: i.confidence,
          wcag_criterion: i.wcag_criterion,
          evidence: i.evidence,
          recommendation: i.recommendation,
        })),
    })),
  });

  // Call AI via agent runner (Agent 4: Synthesizer)
  const messages: AIMessage[] = [
    { role: "system", content: JOB_REPORT_SYSTEM },
    {
      role: "user",
      content: `Synthesize these ${sessions.length} tester session reports into one aggregated job report. Individual reports are already analyzed — just synthesize across testers:\n\n${aggregationData}`,
    },
  ];

  const response = await runAgent(AGENTS.synthesizer, messages, { max_tokens: 4096 });

  // Parse AI response
  let parsed: {
    accessibility_score: number;
    summary: string;
    plain_summary?: string;
    sentiment_timeline?: Array<{
      timestamp_bucket: string;
      dominant_emotion: string;
      intensity: number;
    }>;
    findings: Array<{
      category: string;
      title: string;
      description: string;
      plain_description?: string;
      severity: string;
      confidence?: string;
      wcag_criterion: string | null;
      evidence: string;
      recommendation: string;
      plain_recommendation?: string;
      tester_frequency?: number;
    }>;
  };

  try {
    const jsonStr = response.content
      .replace(/```json?\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();
    parsed = JSON.parse(jsonStr);
  } catch {
    parsed = {
      accessibility_score: 65,
      summary: response.content.slice(0, 500),
      findings: [],
    };
  }

  // Insert job report
  const { data: jobReport, error } = await adminSupabase
    .from("job_reports")
    .insert({
      job_id: jobId,
      organization_id: job.organization_id,
      title: `Aggregated Report: ${job.title}`,
      summary: parsed.summary || response.content.slice(0, 500),
      plain_summary: parsed.plain_summary || null,
      accessibility_score: Math.min(100, Math.max(0, parsed.accessibility_score || 65)),
      tester_count: sessions.length,
      sentiment_timeline: parsed.sentiment_timeline || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Insert findings
  if (jobReport && parsed.findings?.length > 0) {
    const findingsToInsert = parsed.findings.map((f) => ({
      job_report_id: jobReport.id,
      category: f.category || "General",
      title: f.title,
      description: f.description,
      plain_description: f.plain_description || null,
      severity: f.severity as "info" | "minor" | "major" | "critical",
      confidence: (["high", "medium", "low"].includes(f.confidence ?? "") ? f.confidence : null) as string | null,
      wcag_criterion: f.wcag_criterion || null,
      evidence: f.evidence ? { summary: f.evidence } : {},
      recommendation: f.recommendation,
      plain_recommendation: f.plain_recommendation || null,
      tester_frequency: f.tester_frequency || 1,
      session_ids: sessionIds,
    }));

    await adminSupabase.from("job_report_findings").insert(findingsToInsert);
  }

  return NextResponse.json({ report: jobReport, usedFallback: response.usedFallback });
}
