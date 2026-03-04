import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAnalysisProvider, type AIMessage } from "@/lib/ai/provider";
import { REPORT_ANALYSIS_SYSTEM } from "@/lib/ai/prompts";

/**
 * POST /api/reports — Generate an accessibility report from session data
 */
export async function POST(request: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await request.json();

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId required" }, { status: 400 });
  }

  // Gather session data
  const [
    { data: session },
    { data: events },
    { data: notes },
    { data: voiceSegments },
    { data: facialData },
    { data: tasks },
  ] = await Promise.all([
    supabase.from("sessions").select("*, jobs(title, organization_id)").eq("id", sessionId).single(),
    supabase.from("session_events").select("event_type").eq("session_id", sessionId),
    supabase.from("session_notes").select("author_type, content, severity, wcag_criterion").eq("session_id", sessionId).order("created_at"),
    supabase.from("voice_segments").select("transcript").eq("session_id", sessionId).order("timestamp_start_ms"),
    supabase.from("facial_snapshots").select("emotion, confidence, timestamp_ms").eq("session_id", sessionId).order("timestamp_ms"),
    supabase.from("session_tasks").select("title, status").eq("session_id", sessionId).order("task_order"),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  // Build analysis prompt
  const analysisData = JSON.stringify({
    session: { duration: session.duration_seconds, target_url: session.target_url },
    events_summary: {
      total: events?.length ?? 0,
      by_type: events?.reduce((acc: Record<string, number>, e) => {
        acc[e.event_type] = (acc[e.event_type] || 0) + 1;
        return acc;
      }, {}),
    },
    notes: notes?.map((n) => ({
      author: n.author_type,
      content: n.content,
      severity: n.severity,
      wcag: n.wcag_criterion,
    })),
    voice_transcript: voiceSegments?.map((v) => v.transcript).join(" "),
    facial_timeline: facialData?.map((f) => ({
      emotion: f.emotion,
      confidence: f.confidence,
      timestamp: f.timestamp_ms,
    })),
    tasks: tasks?.map((t) => ({ title: t.title, status: t.status })),
  });

  const provider = getAnalysisProvider();
  const messages: AIMessage[] = [
    { role: "system", content: REPORT_ANALYSIS_SYSTEM },
    {
      role: "user",
      content: `Analyze this session data and generate an accessibility report:\n\n${analysisData}`,
    },
  ];

  const response = await provider.chat(messages, { max_tokens: 4096 });

  // Parse AI response and create report
  const job = (session as Record<string, unknown> & { jobs?: { title?: string; organization_id?: string } }).jobs;

  const { data: report, error } = await supabase
    .from("reports")
    .insert({
      session_id: sessionId,
      job_id: session.job_id,
      organization_id: job?.organization_id,
      title: `Accessibility Report: ${job?.title ?? "Session"}`,
      summary: response.content.slice(0, 500),
      accessibility_score: 65, // Placeholder — parsed from AI response in production
      wcag_compliance: {},
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ report, ai_analysis: response.content });
}
