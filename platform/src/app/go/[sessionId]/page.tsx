import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /go/{sessionId}?token={token}
 *
 * Lightweight redirect page for session links sent via Telegram/WhatsApp.
 * Validates the session token, then redirects to the target URL with
 * extension-readable params: {target_url}?_os_session={id}&_os_token={token}
 *
 * The Chrome extension detects these params, strips them, and shows
 * the briefing overlay.
 */
export default async function SessionRedirectPage({
  params,
  searchParams,
}: {
  params: { sessionId: string };
  searchParams: { token?: string };
}) {
  const { sessionId } = params;
  const token = searchParams.token;

  if (!token) {
    return (
      <div style={{ padding: 40, fontFamily: "system-ui", color: "#e2e8f0", background: "#0a0e1a", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Invalid session link</h1>
          <p style={{ color: "#94a3b8" }}>This link is missing a session token. Please check the link you received.</p>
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
      <div style={{ padding: 40, fontFamily: "system-ui", color: "#e2e8f0", background: "#0a0e1a", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Session not found</h1>
          <p style={{ color: "#94a3b8" }}>This session link is invalid or has expired.</p>
        </div>
      </div>
    );
  }

  // Check expiry
  if (new Date(tokenRow.expires_at) < new Date()) {
    return (
      <div style={{ padding: 40, fontFamily: "system-ui", color: "#e2e8f0", background: "#0a0e1a", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Link expired</h1>
          <p style={{ color: "#94a3b8" }}>This session link has expired. Please request a new one.</p>
        </div>
      </div>
    );
  }

  // Fetch session to get target_url
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("target_url, job_id, jobs(target_url)")
    .eq("id", sessionId)
    .single();

  if (sessionError || !session) {
    return (
      <div style={{ padding: 40, fontFamily: "system-ui", color: "#e2e8f0", background: "#0a0e1a", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>Session not found</h1>
          <p style={{ color: "#94a3b8" }}>Could not find this testing session.</p>
        </div>
      </div>
    );
  }

  // Get target URL from session or its parent job
  const targetUrl =
    session.target_url ||
    (session.jobs as unknown as Record<string, unknown>)?.target_url as string | undefined;

  if (!targetUrl) {
    return (
      <div style={{ padding: 40, fontFamily: "system-ui", color: "#e2e8f0", background: "#0a0e1a", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>No target URL</h1>
          <p style={{ color: "#94a3b8" }}>This session has no website to test. Contact the test organiser.</p>
        </div>
      </div>
    );
  }

  // Build redirect URL with extension-readable params
  const redirectUrl = new URL(targetUrl);
  redirectUrl.searchParams.set("_os_session", sessionId);
  redirectUrl.searchParams.set("_os_token", token);

  redirect(redirectUrl.toString());
}
