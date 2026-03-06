import { NextRequest } from "next/server";

/**
 * Validates the OpenClaw agent Bearer token from the request.
 * Used as a fallback auth path when Supabase cookie auth fails,
 * allowing the OpenClaw agent to call platform endpoints.
 */
export function validateOpenClawToken(request: NextRequest): boolean {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");
  return !!token && token === process.env.OPENCLAW_API_TOKEN;
}
