import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { rewriteHtml } from "@/lib/proxy/html-rewriter";

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

/**
 * GET /api/proxy?url=<encoded_url>&session_id=<id>&token=<token>
 *
 * Reverse proxy that fetches a target website, rewrites its HTML to route
 * all resources through /api/proxy/asset, strips security headers that would
 * block iframe embedding, and injects the os-tracker.js tracking script.
 *
 * Security:
 * - Requires valid session token
 * - Only proxies URLs matching the session's target_url domain
 * - Max 10MB response size
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const targetUrl = searchParams.get("url");
  const sessionId = searchParams.get("session_id");
  const token = searchParams.get("token");

  if (!targetUrl || !sessionId || !token) {
    return NextResponse.json(
      { error: "Missing required params: url, session_id, token" },
      { status: 400 }
    );
  }

  // Validate session token
  const { data: tokenRow, error: tokenError } = await getSupabaseAdmin()
    .from("session_tokens")
    .select("session_id, expires_at")
    .eq("token", token)
    .eq("session_id", sessionId)
    .single();

  if (tokenError || !tokenRow) {
    return NextResponse.json({ error: "Invalid session token" }, { status: 401 });
  }

  if (new Date(tokenRow.expires_at) < new Date()) {
    return NextResponse.json({ error: "Session token expired" }, { status: 401 });
  }

  // Fetch the session to get the allowed target domain
  const { data: session } = await getSupabaseAdmin()
    .from("sessions")
    .select("target_url, job_id, jobs(target_url)")
    .eq("id", sessionId)
    .single();

  const allowedTargetUrl =
    session?.target_url ||
    (session?.jobs as unknown as Record<string, unknown>)?.target_url;

  if (!allowedTargetUrl) {
    return NextResponse.json({ error: "No target URL for session" }, { status: 400 });
  }

  // Domain restriction: only proxy URLs matching the session's target domain
  let targetDomain: string;
  try {
    targetDomain = new URL(allowedTargetUrl as string).hostname;
    const requestedDomain = new URL(targetUrl).hostname;
    if (
      requestedDomain !== targetDomain &&
      !requestedDomain.endsWith(`.${targetDomain}`)
    ) {
      return NextResponse.json(
        { error: "URL does not match session target domain" },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  // Fetch the target page
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000); // 15s timeout

    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-GB,en;q=0.9",
      },
      redirect: "follow",
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return NextResponse.json(
        { error: `Target site returned ${response.status}` },
        { status: 502 }
      );
    }

    const contentType = response.headers.get("content-type") || "";

    // Only rewrite HTML responses
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      // Non-HTML — pass through as asset
      const body = await response.arrayBuffer();
      return new NextResponse(body, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    // Read HTML (enforce 10MB limit)
    const body = await response.arrayBuffer();
    if (body.byteLength > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Page too large (>10MB)" },
        { status: 413 }
      );
    }

    const html = new TextDecoder("utf-8").decode(body);

    // Rewrite HTML
    const rewritten = rewriteHtml(html, {
      pageUrl: response.url, // Use final URL after redirects
      sessionId,
      token,
      targetDomain,
    });

    // Return rewritten HTML with stripped security headers
    return new NextResponse(rewritten, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        // Explicitly DO NOT set CSP, X-Frame-Options, or X-Content-Type-Options
        // so the page can be embedded in our iframe
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    if (message.includes("abort")) {
      return NextResponse.json({ error: "Target site timed out" }, { status: 504 });
    }
    return NextResponse.json(
      { error: `Failed to fetch target site: ${message}` },
      { status: 502 }
    );
  }
}
