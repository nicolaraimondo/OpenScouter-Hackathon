import { createClient } from "@/lib/supabase/server";
import { WebTestSession } from "@/components/session/web-test-session";

/**
 * GET /session/{id}/test?token={token}
 *
 * In-browser testing page. Validates the session token,
 * fetches session details, and renders the WebTestSession
 * orchestrator component.
 *
 * This is the extension-free alternative to the Telegram → extension flow.
 */
export default async function TestSessionPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { token?: string };
}) {
  const sessionId = params.id;
  const token = searchParams.token;

  if (!token) {
    return (
      <div
        style={{
          padding: 40,
          fontFamily: "system-ui",
          color: "#e2e8f0",
          background: "#0a0e1a",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Invalid session link</h1>
          <p style={{ color: "#94a3b8" }}>
            This link is missing a session token. Please check the link you received.
          </p>
        </div>
      </div>
    );
  }

  const supabase = createClient();

  // Validate token
  const { data: tokenRow, error: tokenError } = await supabase
    .from("session_tokens")
    .select("session_id, expires_at, used_at")
    .eq("token", token)
    .eq("session_id", sessionId)
    .single();

  if (tokenError || !tokenRow) {
    return (
      <div
        style={{
          padding: 40,
          fontFamily: "system-ui",
          color: "#e2e8f0",
          background: "#0a0e1a",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Session not found</h1>
          <p style={{ color: "#94a3b8" }}>
            This session link is invalid or has expired.
          </p>
        </div>
      </div>
    );
  }

  // Check expiry
  if (new Date(tokenRow.expires_at) < new Date()) {
    return (
      <div
        style={{
          padding: 40,
          fontFamily: "system-ui",
          color: "#e2e8f0",
          background: "#0a0e1a",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Link expired</h1>
          <p style={{ color: "#94a3b8" }}>
            This session link has expired. Please request a new one.
          </p>
        </div>
      </div>
    );
  }

  // Fetch session details (same query as /api/sessions/{id}/details)
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select(
      `
      id,
      target_url,
      job_id,
      tester_id,
      jobs (
        title,
        description,
        target_url,
        pay_per_session,
        estimated_duration,
        organizations ( name )
      ),
      profiles!sessions_tester_id_fkey ( full_name )
    `
    )
    .eq("id", sessionId)
    .single();

  if (sessionError || !session) {
    return (
      <div
        style={{
          padding: 40,
          fontFamily: "system-ui",
          color: "#e2e8f0",
          background: "#0a0e1a",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Session not found</h1>
          <p style={{ color: "#94a3b8" }}>
            Could not find this testing session.
          </p>
        </div>
      </div>
    );
  }

  const job = session.jobs as unknown as Record<string, unknown> | null;
  const profile = session.profiles as unknown as Record<string, unknown> | null;
  const org = job?.organizations as Record<string, unknown> | null;

  const targetUrl =
    (session.target_url as string) || (job?.target_url as string) || "";

  if (!targetUrl) {
    return (
      <div
        style={{
          padding: 40,
          fontFamily: "system-ui",
          color: "#e2e8f0",
          background: "#0a0e1a",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>No target URL</h1>
          <p style={{ color: "#94a3b8" }}>
            This session has no website to test. Contact the test organiser.
          </p>
        </div>
      </div>
    );
  }

  // Fetch tasks for this job
  const { data: jobTasks } = await supabase
    .from("job_tasks")
    .select("id, title, description, task_order")
    .eq("job_id", session.job_id)
    .order("task_order", { ascending: true });

  const tasks = (jobTasks || []).map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description || undefined,
    order: t.task_order,
  }));

  return (
    <WebTestSession
      sessionId={sessionId}
      token={token}
      targetUrl={targetUrl}
      tasks={tasks}
      jobTitle={(job?.title as string) || "Testing Session"}
      jobDescription={(job?.description as string) || undefined}
      payAmount={(job?.pay_per_session as number) || null}
      estimatedDuration={(job?.estimated_duration as number) || undefined}
      organizationName={(org?.name as string) || undefined}
      testerName={(profile?.full_name as string) || "Tester"}
    />
  );
}
