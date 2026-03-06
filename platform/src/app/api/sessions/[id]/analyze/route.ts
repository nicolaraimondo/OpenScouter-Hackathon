import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { runAgent, AGENTS } from "@/lib/ai/agent-runner";

/**
 * POST /api/sessions/{id}/analyze
 *
 * Analyzes a completed accessibility testing session.
 * Routes through FLock API (hackathon) or Anthropic Claude (production).
 *
 * Pipeline: fetch data → build element profiles → AI analysis → write notes
 *
 * Idempotent: if AI notes already exist, returns them immediately.
 *
 * Body: { token: string }
 * Returns: 200 { status: "complete", notes: [...] }
 */

const ANALYST_SYSTEM_PROMPT = `You are the OpenScouter Accessibility Analyst (Agent 2). You analyze complete accessibility testing session data from neurodivergent users.

You receive pre-correlated element profiles (interactions + emotions + speech grouped by element), a session timeline, and any live chat notes from Agent 1 (Latch Guide). Agent 1's notes provide real-time observations — use them as additional signal but verify against the element profiles.

Look for:
- Rage clicks or repeated clicks on the same element (interaction frustration)
- Negative emotions (angry, fear, sad, disgust) correlated with specific elements
- Confused or frustrated speech near problematic elements
- Navigation patterns suggesting the user got lost (many scrolls before finding an element)
- Keyboard-only interaction difficulties (excessive tab navigations)
- Missing accessibility attributes (no aria-label, no role) on interactive elements
- Elements that cause combined signals (bad emotion + confused speech + difficult interaction)

Return a JSON array of accessibility notes. Each note must have:
- "content": plain, friendly language — no jargon, address the tester directly. Example: "The navigation menu was hard to find — you scrolled a lot before reaching it"
- "severity": "critical" (big deal), "major" (worth fixing), "minor" (small thing), or "info" (just a thought)
- "wcag_criterion": WCAG criterion when applicable (e.g. "2.4.7 Focus Visible"), or null when not applicable

Rules:
- Return ONLY a JSON array, no markdown fences, no explanation before or after
- Write 3-8 notes, prioritized by impact
- Only flag genuine accessibility issues, not normal behavior
- If the session data is too sparse to identify real issues, return fewer notes or an empty array`;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ElementProfile {
  selector: string;
  tag: string;
  text: string;
  page: string;
  hasAriaLabel: boolean;
  hasRole: boolean;
  clicks: number;
  rageClicks: number;
  rageClickCount: number;
  maxHoverMs: number;
  scrollsBefore: number;
  tabNavigations: number;
  inputFocusWithoutLabel: boolean;
  emotions: Record<string, number>;
  negativeEmotionPct: number;
  speechNearby: string[];
}

type EventRow = Record<string, unknown>;
type FacialRow = Record<string, unknown>;
type VoiceRow = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Route Handler
// ---------------------------------------------------------------------------

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const sessionId = params.id;

  let body: { token?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const token = body.token;
  if (!token) {
    return NextResponse.json({ error: "Token required" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // --- Validate session token ---
  const { data: tokenRow, error: tokenError } = await supabase
    .from("session_tokens")
    .select("id, session_id, expires_at")
    .eq("token", token)
    .eq("session_id", sessionId)
    .single();

  if (tokenError || !tokenRow) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  if (new Date(tokenRow.expires_at) < new Date()) {
    return NextResponse.json({ error: "Token expired" }, { status: 401 });
  }

  // --- Idempotency: if AI notes already exist, return them ---
  const { data: existingAiNotes } = await supabase
    .from("session_notes")
    .select("id, session_id, author_type, content, wcag_criterion, severity, timestamp_ms, created_at")
    .eq("session_id", sessionId)
    .eq("author_type", "ai");

  if (existingAiNotes && existingAiNotes.length > 0) {
    return NextResponse.json({
      status: "complete",
      notes: existingAiNotes,
      already_analyzed: true,
    });
  }

  // --- Fetch session data (3 parallel queries, exclude cursor_move noise) ---
  const [eventsResult, facialResult, voiceResult] = await Promise.all([
    supabase
      .from("session_events")
      .select("event_type, element_selector, data, timestamp_ms, page_url")
      .eq("session_id", sessionId)
      .neq("event_type", "cursor_move")
      .order("timestamp_ms", { ascending: true })
      .limit(200),
    supabase
      .from("facial_snapshots")
      .select("dominant_emotion, emotions, element_selector, timestamp_ms")
      .eq("session_id", sessionId)
      .order("timestamp_ms", { ascending: true })
      .limit(100),
    supabase
      .from("voice_segments")
      .select("transcript, sentiment, confidence, element_selector_start, element_selector_end, timestamp_start_ms, timestamp_end_ms, page_url")
      .eq("session_id", sessionId)
      .order("timestamp_start_ms", { ascending: true })
      .limit(50),
  ]);

  const events = eventsResult.data || [];
  const facial = facialResult.data || [];
  const voice = voiceResult.data || [];

  // If no data at all, skip analysis
  if (events.length === 0 && facial.length === 0 && voice.length === 0) {
    return NextResponse.json({
      status: "skipped",
      reason: "No session data found for this session",
    });
  }

  // --- Build element profiles + timeline + prompt ---
  const profiles = buildElementProfiles(events, facial, voice);
  const timeline = buildTimeline(events, facial, voice);

  // --- Fetch Agent 1 (Chat Guide) notes for inter-agent context ---
  const { data: chatNotes } = await supabase
    .from("session_notes")
    .select("content, severity")
    .eq("session_id", sessionId)
    .eq("author_type", "ai")
    .order("created_at", { ascending: true })
    .limit(10);

  const userMessage = buildPrompt(sessionId, profiles, timeline, {
    events: events.length,
    facial: facial.length,
    voice: voice.length,
  }, chatNotes || []);

  // --- Call AI via agent runner (Gemini 3 Flash → Kimi K2 Thinking fallback) ---
  try {
    const aiResponse = await runAgent(
      AGENTS.analyst,
      [
        { role: "system", content: ANALYST_SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      { temperature: 0.3, max_tokens: 2000 }
    );

    // --- Parse AI response into notes ---
    const parsedNotes = parseAiNotes(aiResponse.content);

    if (parsedNotes.length === 0) {
      return NextResponse.json({
        status: "complete",
        notes: [],
        reason: "AI found no accessibility issues in this session",
        model: aiResponse.model,
        provider: "flock",
        usedFallback: aiResponse.usedFallback,
      });
    }

    // --- Write notes to Supabase ---
    const insertedNotes = [];
    for (const note of parsedNotes) {
      const { data: inserted, error: insertError } = await supabase
        .from("session_notes")
        .insert({
          session_id: sessionId,
          author_type: "ai",
          content: note.content,
          severity: note.severity || "info",
          wcag_criterion: note.wcag_criterion || null,
        })
        .select()
        .single();

      if (!insertError && inserted) {
        insertedNotes.push(inserted);
      } else {
        console.error("Failed to insert note:", insertError?.message);
      }
    }

    return NextResponse.json({
      status: "complete",
      notes: insertedNotes,
      model: aiResponse.model,
      provider: "flock",
      usedFallback: aiResponse.usedFallback,
      data_summary: {
        events: events.length,
        facial_snapshots: facial.length,
        voice_segments: voice.length,
        element_profiles: profiles.length,
      },
    });
  } catch (err) {
    console.error("AI analysis failed:", err);
    return NextResponse.json(
      {
        status: "error",
        error: err instanceof Error ? err.message : "AI analysis failed",
      },
      { status: 502 }
    );
  }
}

// ---------------------------------------------------------------------------
// Element Profile Builder — correlate all 3 data streams by element_selector
// ---------------------------------------------------------------------------

function buildElementProfiles(
  events: EventRow[],
  facial: FacialRow[],
  voice: VoiceRow[]
): ElementProfile[] {
  const profileMap = new Map<string, ElementProfile>();

  function getOrCreateProfile(selector: string): ElementProfile {
    if (!profileMap.has(selector)) {
      profileMap.set(selector, {
        selector,
        tag: "",
        text: "",
        page: "",
        hasAriaLabel: false,
        hasRole: false,
        clicks: 0,
        rageClicks: 0,
        rageClickCount: 0,
        maxHoverMs: 0,
        scrollsBefore: 0,
        tabNavigations: 0,
        inputFocusWithoutLabel: false,
        emotions: {},
        negativeEmotionPct: 0,
        speechNearby: [],
      });
    }
    return profileMap.get(selector)!;
  }

  // Track the first interaction timestamp per element (for scroll-before calculation)
  const firstInteraction = new Map<string, number>();
  let scrollCount = 0;

  // --- Process events ---
  for (const e of events) {
    const selector = e.element_selector as string | null;
    const eventType = String(e.event_type || "unknown");
    const data = (e.data || {}) as Record<string, unknown>;
    const timestampMs = Number(e.timestamp_ms || 0);

    if (eventType === "scroll") {
      scrollCount++;
      continue;
    }

    if (!selector) continue;

    const profile = getOrCreateProfile(selector);

    // Enrich from event data (first event wins for static attributes)
    if (!profile.tag && data.element_tag) profile.tag = String(data.element_tag);
    if (!profile.text && data.element_text) profile.text = String(data.element_text).slice(0, 80);
    if (!profile.page && e.page_url) profile.page = String(e.page_url);
    if (data.has_aria_label) profile.hasAriaLabel = true;
    if (data.has_role) profile.hasRole = true;

    // Track first interaction for this element
    if (!firstInteraction.has(selector)) {
      firstInteraction.set(selector, timestampMs);
      profile.scrollsBefore = scrollCount;
    }

    // Count by event type
    switch (eventType) {
      case "click":
        profile.clicks++;
        break;
      case "rage_click": {
        profile.rageClicks++;
        const clickCount = Number(data.click_count || 0);
        if (clickCount > profile.rageClickCount) profile.rageClickCount = clickCount;
        break;
      }
      case "hover": {
        const duration = Number(data.duration_ms || 0);
        if (duration > profile.maxHoverMs) profile.maxHoverMs = duration;
        break;
      }
      case "navigation":
        if (data.navigation_type === "tab") profile.tabNavigations++;
        break;
      case "input_focus":
        if (!data.has_aria_label && !data.has_role) {
          profile.inputFocusWithoutLabel = true;
        }
        break;
    }
  }

  // --- Process facial snapshots ---
  const NEGATIVE_EMOTIONS = new Set(["angry", "fear", "sad", "disgust"]);

  for (const f of facial) {
    const selector = f.element_selector as string | null;
    if (!selector) continue;

    const profile = getOrCreateProfile(selector);
    const emotion = String(f.dominant_emotion || "neutral");

    profile.emotions[emotion] = (profile.emotions[emotion] || 0) + 1;
  }

  // --- Process voice segments ---
  for (const v of voice) {
    // Voice segments have start/end selectors — associate with both
    const selectors: string[] = [];
    if (v.element_selector_start) selectors.push(String(v.element_selector_start));
    if (v.element_selector_end && v.element_selector_end !== v.element_selector_start) {
      selectors.push(String(v.element_selector_end));
    }

    const transcript = String(v.transcript || "").trim().slice(0, 200);
    if (!transcript) continue;

    const confidence = Number(v.confidence || 0);
    const entry = confidence > 0.5
      ? `"${transcript}" (confidence: ${confidence.toFixed(2)})`
      : `"${transcript}"`;

    for (const sel of selectors) {
      const profile = getOrCreateProfile(sel);
      if (profile.speechNearby.length < 5) {
        profile.speechNearby.push(entry);
      }
    }
  }

  // --- Calculate negative emotion percentage ---
  for (const profile of Array.from(profileMap.values())) {
    const totalEmotions = Object.values(profile.emotions).reduce((a, b) => a + b, 0);
    if (totalEmotions > 0) {
      const negativeCount = Object.entries(profile.emotions)
        .filter(([emotion]) => NEGATIVE_EMOTIONS.has(emotion))
        .reduce((sum, [, count]) => sum + count, 0);
      profile.negativeEmotionPct = Math.round((negativeCount / totalEmotions) * 100);
    }
  }

  // --- Sort by issue signal strength (most problematic first) ---
  return Array.from(profileMap.values()).sort((a, b) => {
    const scoreA = a.rageClicks * 10 + a.negativeEmotionPct + a.speechNearby.length * 5 +
      (a.inputFocusWithoutLabel ? 8 : 0) + (!a.hasAriaLabel ? 3 : 0) + (!a.hasRole ? 2 : 0);
    const scoreB = b.rageClicks * 10 + b.negativeEmotionPct + b.speechNearby.length * 5 +
      (b.inputFocusWithoutLabel ? 8 : 0) + (!b.hasAriaLabel ? 3 : 0) + (!b.hasRole ? 2 : 0);
    return scoreB - scoreA;
  });
}

// ---------------------------------------------------------------------------
// Timeline Builder — chronological overview in 30-second buckets
// ---------------------------------------------------------------------------

function buildTimeline(
  events: EventRow[],
  facial: FacialRow[],
  voice: VoiceRow[]
): string {
  const BUCKET_MS = 30_000;

  // Find overall time range
  let minTs = Infinity;
  let maxTs = 0;
  for (const e of events) {
    const ts = Number(e.timestamp_ms || 0);
    if (ts < minTs) minTs = ts;
    if (ts > maxTs) maxTs = ts;
  }
  for (const f of facial) {
    const ts = Number(f.timestamp_ms || 0);
    if (ts < minTs) minTs = ts;
    if (ts > maxTs) maxTs = ts;
  }
  for (const v of voice) {
    const ts = Number(v.timestamp_start_ms || 0);
    if (ts < minTs) minTs = ts;
    if (ts > maxTs) maxTs = ts;
  }

  if (minTs === Infinity) return "No timeline data.";

  const lines: string[] = [];
  const bucketCount = Math.ceil((maxTs - minTs + 1) / BUCKET_MS);
  const maxBuckets = Math.min(bucketCount, 20); // Cap at 20 buckets (10 minutes)

  for (let i = 0; i < maxBuckets; i++) {
    const start = minTs + i * BUCKET_MS;
    const end = start + BUCKET_MS;
    const startSec = Math.round((start - minTs) / 1000);
    const endSec = Math.round((end - minTs) / 1000);

    // Summarize events in this bucket
    const bucketEvents = events.filter(
      (e) => Number(e.timestamp_ms) >= start && Number(e.timestamp_ms) < end
    );
    const eventTypes: Record<string, number> = {};
    let page = "";
    for (const e of bucketEvents) {
      const type = String(e.event_type || "unknown");
      eventTypes[type] = (eventTypes[type] || 0) + 1;
      if (e.page_url && !page) page = String(e.page_url);
    }

    // Dominant emotion in this bucket
    const bucketFacial = facial.filter(
      (f) => Number(f.timestamp_ms) >= start && Number(f.timestamp_ms) < end
    );
    const emotionCounts: Record<string, number> = {};
    for (const f of bucketFacial) {
      const em = String(f.dominant_emotion || "neutral");
      emotionCounts[em] = (emotionCounts[em] || 0) + 1;
    }
    const dominantEmotion = Object.entries(emotionCounts)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || "";

    // Voice in this bucket
    const bucketVoice = voice.filter(
      (v) => Number(v.timestamp_start_ms) >= start && Number(v.timestamp_start_ms) < end
    );
    const speechSnippet = bucketVoice[0]
      ? `"${String(bucketVoice[0].transcript).slice(0, 60)}"`
      : "";

    if (bucketEvents.length === 0 && bucketFacial.length === 0 && bucketVoice.length === 0) continue;

    const parts = [`[${startSec}s-${endSec}s]`];
    if (page) parts.push(page);
    if (Object.keys(eventTypes).length > 0) {
      const eventStr = Object.entries(eventTypes).map(([t, c]) => `${c} ${t}`).join(", ");
      parts.push(eventStr);
    }
    if (dominantEmotion) parts.push(dominantEmotion);
    if (speechSnippet) parts.push(speechSnippet);

    lines.push(`- ${parts.join(" — ")}`);
  }

  return lines.length > 0 ? lines.join("\n") : "No timeline data.";
}

// ---------------------------------------------------------------------------
// Prompt Builder — compose element profiles + timeline + stats
// ---------------------------------------------------------------------------

function buildPrompt(
  sessionId: string,
  profiles: ElementProfile[],
  timeline: string,
  stats: { events: number; facial: number; voice: number },
  chatNotes: Array<{ content: string; severity: string | null }>
): string {
  const lines: string[] = [];

  lines.push(`Analyze accessibility testing session ${sessionId}.`);
  lines.push("");

  // --- Agent 1 Chat Notes (inter-agent context) ---
  if (chatNotes.length > 0) {
    lines.push(`## Agent 1 (Latch Guide) Live Chat Notes`);
    lines.push("These are real-time observations from the chat guide during the session:");
    for (const note of chatNotes) {
      lines.push(`- [${note.severity || "info"}] ${note.content}`);
    }
    lines.push("");
  }

  // --- Element Profiles (top 10 most problematic — token saving) ---
  lines.push(`## Element Accessibility Profiles (sorted by issue signals)`);
  lines.push("");

  const topProfiles = profiles.slice(0, 10);
  for (let i = 0; i < topProfiles.length; i++) {
    const p = topProfiles[i];
    const heading = `### ${i + 1}. ${p.selector}${p.tag ? ` (${p.tag}` : ""}${p.text ? `: "${p.text}"` : ""}${p.tag ? ")" : ""} — ${p.page || "unknown page"}`;
    lines.push(heading);

    // Accessibility attributes
    const ariaStatus = p.hasAriaLabel ? "✅ has aria-label" : "❌ no aria-label";
    const roleStatus = p.hasRole ? "✅ has role" : "❌ no role";
    lines.push(`- Accessibility: ${ariaStatus}, ${roleStatus}`);

    // Interactions
    const interactions: string[] = [];
    if (p.rageClicks > 0) interactions.push(`${p.rageClicks} rage clicks (click_count: ${p.rageClickCount})`);
    if (p.clicks > 0) interactions.push(`${p.clicks} normal clicks`);
    if (p.scrollsBefore > 0) interactions.push(`${p.scrollsBefore} scrolls before reaching`);
    if (p.tabNavigations > 0) interactions.push(`${p.tabNavigations} tab navigations`);
    if (p.maxHoverMs > 0) interactions.push(`${Math.round(p.maxHoverMs / 1000)}s max hover`);
    if (p.inputFocusWithoutLabel) interactions.push("⚠ input focus without label/role");
    if (interactions.length > 0) {
      lines.push(`- Interactions: ${interactions.join(", ")}`);
    }

    // Emotions
    if (Object.keys(p.emotions).length > 0) {
      const totalEmotions = Object.values(p.emotions).reduce((a, b) => a + b, 0);
      const emotionStr = Object.entries(p.emotions)
        .sort((a, b) => b[1] - a[1])
        .map(([e, c]) => `${e} (${Math.round((c / totalEmotions) * 100)}%)`)
        .join(", ");
      lines.push(`- Emotions when near: ${emotionStr}`);
    }

    // Speech
    if (p.speechNearby.length > 0) {
      lines.push(`- Speech when near: ${p.speechNearby.join("; ")}`);
    }

    lines.push("");
  }

  // --- Timeline ---
  lines.push(`## Session Timeline`);
  lines.push(timeline);
  lines.push("");

  // --- Stats ---
  lines.push(`## Session Stats`);
  lines.push(`- Total events: ${stats.events} (excluding cursor_move)`);
  lines.push(`- Facial snapshots: ${stats.facial}`);
  lines.push(`- Voice segments: ${stats.voice}`);
  lines.push(`- Unique elements profiled: ${profiles.length}`);

  const rageElements = profiles.filter((p) => p.rageClicks > 0).length;
  if (rageElements > 0) lines.push(`- Elements with rage clicks: ${rageElements}`);

  const negativeElements = profiles.filter((p) => p.negativeEmotionPct > 30).length;
  if (negativeElements > 0) lines.push(`- Elements with >30% negative emotions: ${negativeElements}`);

  lines.push("");
  lines.push("Based on this data, identify accessibility issues and return a JSON array of notes.");

  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// AI Response Parser
// ---------------------------------------------------------------------------

function parseAiNotes(
  content: string
): Array<{ content: string; severity: string; wcag_criterion: string | null }> {
  try {
    // Strip markdown fences if present
    let cleaned = content.trim();
    if (cleaned.startsWith("```")) {
      cleaned = cleaned.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const parsed = JSON.parse(cleaned);
    const notes = Array.isArray(parsed) ? parsed : [];

    // Validate and normalize each note
    return notes
      .filter((n: Record<string, unknown>) => n && typeof n.content === "string" && n.content.length > 0)
      .slice(0, 8) // Max 8 notes
      .map((n: Record<string, unknown>) => ({
        content: String(n.content),
        severity: ["critical", "major", "minor", "info"].includes(String(n.severity))
          ? String(n.severity)
          : "info",
        wcag_criterion: typeof n.wcag_criterion === "string" ? n.wcag_criterion : null,
      }));
  } catch (err) {
    console.error("Failed to parse AI notes:", err, "\nRaw content:", content.slice(0, 500));
    return [];
  }
}
