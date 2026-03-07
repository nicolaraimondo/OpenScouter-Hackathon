import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

const DEEPFACE_API_URL = process.env.DEEPFACE_API_URL || "http://localhost:5005";

/**
 * POST /api/proxy/deepface
 *
 * Server-side proxy for DeepFace emotion analysis.
 * The extension sends frames to localhost:5005 via the service worker,
 * but the web app cannot reach localhost from the tester's browser.
 * This route proxies frames to the hosted DeepFace service.
 *
 * Body: { img: string (base64 JPEG), session_id: string, token: string }
 * Returns: { emotions: {...}, dominant_emotion: string } or error
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { img, session_id, token } = body;

    if (!img || !session_id || !token) {
      return NextResponse.json(
        { error: "Missing required fields: img, session_id, token" },
        { status: 400 }
      );
    }

    // Validate session token
    const { data: tokenRow, error: tokenError } = await getSupabaseAdmin()
      .from("session_tokens")
      .select("session_id, expires_at")
      .eq("token", token)
      .eq("session_id", session_id)
      .single();

    if (tokenError || !tokenRow) {
      return NextResponse.json({ error: "Invalid session token" }, { status: 401 });
    }

    if (new Date(tokenRow.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session token expired" }, { status: 401 });
    }

    // Forward to DeepFace server
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const deepfaceResponse = await fetch(`${DEEPFACE_API_URL}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        img,
        actions: ["emotion"],
        enforce_detection: false,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!deepfaceResponse.ok) {
      return NextResponse.json(
        { error: `DeepFace returned ${deepfaceResponse.status}` },
        { status: 502 }
      );
    }

    const result = await deepfaceResponse.json();

    // Extract emotion data from DeepFace response
    // DeepFace returns an array; take the first face result
    const faceResult = Array.isArray(result) ? result[0] : result;
    const emotions = faceResult?.emotion || faceResult?.emotions || null;
    const dominantEmotion =
      faceResult?.dominant_emotion ||
      (emotions
        ? Object.entries(emotions).reduce((a, b) =>
            (a[1] as number) > (b[1] as number) ? a : b
          )[0]
        : null);

    return NextResponse.json({
      emotions,
      dominant_emotion: dominantEmotion,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    if (message.includes("abort")) {
      return NextResponse.json(
        { error: "DeepFace server timed out" },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { error: `DeepFace proxy error: ${message}` },
      { status: 502 }
    );
  }
}
