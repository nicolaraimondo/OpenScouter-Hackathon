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
      <main className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold mb-2">Invalid session link</h1>
          <p className="text-muted-foreground text-sm">This link is missing a session token. Please check the link you received.</p>
        </div>
      </main>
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
      <main className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold mb-2">Session not found</h1>
          <p className="text-muted-foreground text-sm">This session link is invalid or has expired.</p>
        </div>
      </main>
    );
  }

  // Check expiry
  if (new Date(tokenRow.expires_at) < new Date()) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold mb-2">Link expired</h1>
          <p className="text-muted-foreground text-sm">This session link has expired. Please request a new one.</p>
        </div>
      </main>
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
      <main className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold mb-2">Session not found</h1>
          <p className="text-muted-foreground text-sm">Could not find this testing session.</p>
        </div>
      </main>
    );
  }

  // Get target URL from session or its parent job
  const targetUrl =
    session.target_url ||
    (session.jobs as unknown as Record<string, unknown>)?.target_url as string | undefined;

  if (!targetUrl) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold mb-2">No target URL</h1>
          <p className="text-muted-foreground text-sm">This session has no website to test. Contact the test organiser.</p>
        </div>
      </main>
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
    <main className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="max-w-[420px] w-full text-center">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">
            Ready to test
          </p>
          <h1 className="text-xl font-semibold mb-2">
            {jobTitle}
          </h1>
          <p className="text-sm text-muted-foreground">
            Choose how you want to test this website:
          </p>
        </div>

        {/* Option 1: Test in Browser (Recommended) */}
        <Link
          href={browserTestUrl}
          className="block p-5 rounded-xl border-2 border-primary bg-primary/5 mb-3 text-left transition-colors hover:bg-primary/10"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[15px] font-semibold">
              Test in Browser
            </span>
            <span className="text-[10px] font-semibold text-primary bg-primary/15 px-2 py-0.5 rounded-full uppercase tracking-wide">
              Recommended
            </span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            No installation needed. Tests the website directly in your browser
            with webcam, microphone, and interaction tracking.
          </p>
        </Link>

        {/* Option 2: Use Chrome Extension */}
        <a
          href={extensionRedirectUrl.toString()}
          className="block p-5 rounded-xl border border-border bg-card/30 mb-6 text-left transition-colors hover:bg-muted/50"
        >
          <span className="text-[15px] font-semibold">
            Use Chrome Extension
          </span>
          <p className="text-sm text-muted-foreground/70 leading-relaxed mt-2">
            Requires the Latch extension installed. Opens the website directly
            with the extension overlay.
          </p>
        </a>

        {/* Footer */}
        <p className="text-xs text-muted-foreground/60">
          Both options capture the same data and produce identical reports.
        </p>
      </div>
    </main>
  );
}
