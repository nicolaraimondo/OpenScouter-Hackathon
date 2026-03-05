/**
 * OpenClaw Analysis Trigger
 *
 * Previously sent a webhook to the OpenClaw Gateway. Now the analysis
 * is handled directly by /api/sessions/{id}/analyze using FLock's kimi-k2.5.
 *
 * This module is kept for backward compatibility — any code that calls
 * triggerAnalysis() will simply no-op since the analyze route handles everything.
 */

/** Per-session lock to prevent concurrent triggers */
const inProgressSessions = new Set<string>();

export function triggerAnalysis(sessionId: string) {
  // Analysis is now handled directly by the /api/sessions/{id}/analyze route.
  // This function is a no-op kept for backward compatibility.
  if (inProgressSessions.has(sessionId)) return;

  inProgressSessions.add(sessionId);
  console.log(`[openclaw/trigger] Analysis for session ${sessionId} handled by /api/sessions/{id}/analyze`);

  // 30s cooldown
  setTimeout(() => inProgressSessions.delete(sessionId), 30000);
}
