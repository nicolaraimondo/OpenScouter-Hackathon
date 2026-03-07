import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /go/{sessionId}?token={token}
 *
 * Session entry page sent via Telegram/WhatsApp.
 * Validates the session token, then shows a choice:
 * - "Test in Browser" → /session/{id}/test?token=xxx (no extension needed)
 * - "Use Chrome Extension" → redirects to target URL with extension params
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
    .select("target_url, job_id, jobs(target_url, title)")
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

  const jobTitle =
    (session.jobs as unknown as Record<string, unknown>)?.title as string || "Testing Session";

  // Build extension redirect URL
  const extensionRedirectUrl = new URL(targetUrl);
  extensionRedirectUrl.searchParams.set("_os_session", sessionId);
  extensionRedirectUrl.searchParams.set("_os_token", token);

  // Build browser test URL
  const browserTestUrl = `/session/${sessionId}/test?token=${token}`;

  return (
    <div
      style={{
        fontFamily: "system-ui",
        color: "#e2e8f0",
        background: "#0a0e1a",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.5rem",
      }}
    >
      <div style={{ maxWidth: 420, width: "100%", textAlign: "center" }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <p
            style={{
              fontSize: 11,
              color: "#64748b",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              marginBottom: 8,
            }}
          >
            Ready to test
          </p>
          <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>
            {jobTitle}
          </h1>
          <p style={{ fontSize: 13, color: "#94a3b8" }}>
            Choose how you want to test this website:
          </p>
        </div>

        {/* Option 1: Test in Browser (Recommended) */}
        <Link
          href={browserTestUrl}
          style={{
            display: "block",
            padding: "20px 24px",
            borderRadius: 12,
            border: "2px solid hsl(160 100% 42%)",
            background: "rgba(26, 158, 143, 0.05)",
            marginBottom: 12,
            textDecoration: "none",
            color: "inherit",
            textAlign: "left",
            transition: "background 0.2s",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0" }}>
              Test in Browser
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: "hsl(160 100% 42%)",
                background: "rgba(26, 158, 143, 0.15)",
                padding: "2px 8px",
                borderRadius: 99,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Recommended
            </span>
          </div>
          <p style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.5, margin: 0 }}>
            No installation needed. Tests the website directly in your browser
            with webcam, microphone, and interaction tracking.
          </p>
        </Link>

        {/* Option 2: Use Chrome Extension */}
        <a
          href={extensionRedirectUrl.toString()}
          style={{
            display: "block",
            padding: "20px 24px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.03)",
            marginBottom: 24,
            textDecoration: "none",
            color: "inherit",
            textAlign: "left",
            transition: "background 0.2s",
          }}
        >
          <span style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0" }}>
            Use Chrome Extension
          </span>
          <p
            style={{
              fontSize: 13,
              color: "#64748b",
              lineHeight: 1.5,
              margin: "8px 0 0",
            }}
          >
            Requires the Latch extension installed. Opens the website directly
            with the extension overlay.
          </p>
        </a>

        {/* Footer */}
        <p style={{ fontSize: 11, color: "#475569" }}>
          Both options capture the same data and produce identical reports.
        </p>
      </div>
    </div>
  );
}
