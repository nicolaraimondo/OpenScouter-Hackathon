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

/** Per-session lock with 30s cooldown to prevent concurrent triggers */
const inProgressSessions = new Set<string>();

export function triggerAnalysis(sessionId: string) {
  const gatewayUrl =
    process.env.OPENCLAW_GATEWAY_URL ?? "http://127.0.0.1:18789";
  const token = process.env.OPENCLAW_HOOKS_TOKEN;

  // Skip if OpenClaw not configured or this session is already being analyzed
  if (!token || inProgressSessions.has(sessionId)) return;

  inProgressSessions.add(sessionId);

  fetch(`${gatewayUrl}/hooks/agent`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `Analyze the complete accessibility testing session ${sessionId}. Use query-session-events, query-facial-snapshots, and query-voice-segments to fetch ALL data for this session. Correlate by element_selector and timestamp_ms to find accessibility issues. Write 3-8 plain-language notes using insert-session-notes with session_id "${sessionId}".`,
      agentId: "analyst",
      sessionKey: `hook:session:${sessionId}`,
    }),
  })
    .catch(() => {
      // Fire and forget — don't block the API response
    })
    .finally(() => {
      // 30s cooldown before allowing re-trigger for same session
      setTimeout(() => inProgressSessions.delete(sessionId), 30000);
    });
}
