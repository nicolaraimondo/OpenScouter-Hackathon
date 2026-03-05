/**
 * OpenClaw Webhook Trigger
 *
 * Sends a fire-and-forget POST to the OpenClaw Gateway's /hooks/agent endpoint
 * to wake the analyst agent after new session data arrives.
 *
 * Env vars:
 *   OPENCLAW_GATEWAY_URL  — Gateway address (e.g. http://192.168.1.50:18789)
 *   OPENCLAW_HOOKS_TOKEN  — Shared secret for webhook auth
 */

let analysisInProgress = false;

export function triggerAnalysis(sessionId: string) {
  const gatewayUrl =
    process.env.OPENCLAW_GATEWAY_URL ?? "http://127.0.0.1:18789";
  const token = process.env.OPENCLAW_HOOKS_TOKEN;

  // Skip if OpenClaw not configured or already analyzing
  if (!token || analysisInProgress) return;

  analysisInProgress = true;

  fetch(`${gatewayUrl}/hooks/agent`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `Analyze the latest accessibility testing data for session ${sessionId}. Use the query tools to fetch the last 60 seconds of session_events, facial_snapshots, and voice_segments. Correlate by element_selector and timestamp. For each accessibility issue found, use insert-session-notes to write a note with content, wcag_criterion, and severity.`,
      agentId: "analyst",
      sessionKey: `hook:session:${sessionId}`,
    }),
  })
    .catch(() => {
      // Fire and forget — don't block the API response
    })
    .finally(() => {
      analysisInProgress = false;
    });
}
