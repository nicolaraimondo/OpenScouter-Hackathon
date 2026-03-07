import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { rewriteCss } from "@/lib/proxy/html-rewriter";

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

// Simple in-memory cache for static assets (cleared on server restart)
const assetCache = new Map<string, { body: ArrayBuffer; contentType: string; timestamp: number }>();
const CACHE_MAX_AGE = 60 * 60 * 1000; // 1 hour
const CACHE_MAX_ENTRIES = 500;

/**
 * GET /api/proxy/asset?url=<encoded_url>&session_id=<id>&token=<token>
 *
 * Proxies sub-resources (CSS, JS, images, fonts) for the proxied target site.
 * CSS files have their url() references rewritten to also route through the proxy.
 * Binary assets are passed through with correct Content-Type.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const assetUrl = searchParams.get("url");
  const sessionId = searchParams.get("session_id");
  const token = searchParams.get("token");

  if (!assetUrl || !sessionId || !token) {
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

  // Check in-memory cache
  const cacheKey = assetUrl;
  const cached = assetCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_MAX_AGE) {
    return new NextResponse(cached.body, {
      status: 200,
      headers: {
        "Content-Type": cached.contentType,
        "Cache-Control": "public, max-age=3600",
        "X-Proxy-Cache": "HIT",
      },
    });
  }

  // Fetch the asset
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(assetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "*/*",
        Referer: assetUrl,
      },
      redirect: "follow",
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return new NextResponse(null, { status: response.status });
    }

    const contentType = response.headers.get("content-type") || "application/octet-stream";
    const body = await response.arrayBuffer();

    // Enforce 10MB limit
    if (body.byteLength > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Asset too large" }, { status: 413 });
    }

    let responseBody: ArrayBuffer | string = body;
    let responseContentType = contentType;

    // Rewrite CSS url() references
    if (contentType.includes("text/css") || assetUrl.endsWith(".css")) {
      const css = new TextDecoder("utf-8").decode(body);
      const rewritten = rewriteCss(css, response.url, sessionId, token);
      responseBody = new TextEncoder().encode(rewritten).buffer;
      responseContentType = "text/css; charset=utf-8";
    }

    // Cache the asset (evict oldest if over limit)
    if (assetCache.size >= CACHE_MAX_ENTRIES) {
      const oldest = assetCache.keys().next().value;
      if (oldest) assetCache.delete(oldest);
    }
    assetCache.set(cacheKey, {
      body: responseBody instanceof ArrayBuffer ? responseBody : body,
      contentType: responseContentType,
      timestamp: Date.now(),
    });

    return new NextResponse(responseBody, {
      status: 200,
      headers: {
        "Content-Type": responseContentType,
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
        "X-Proxy-Cache": "MISS",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    if (message.includes("abort")) {
      return new NextResponse(null, { status: 504 });
    }
    return new NextResponse(null, { status: 502 });
  }
}
