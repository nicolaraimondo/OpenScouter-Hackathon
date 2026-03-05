/**
 * OpenScouter Supabase MCP Server
 *
 * Gives the OpenClaw analyst agent tools to query live session data
 * and write accessibility notes back to Supabase.
 *
 * Tools:
 *   query-session-events   — recent interaction events
 *   query-facial-snapshots — recent emotion data
 *   query-voice-segments   — recent voice transcripts
 *   insert-session-notes   — write analysis notes
 *
 * Env vars:
 *   SUPABASE_URL         — project URL
 *   SUPABASE_SERVICE_KEY — service role key (bypasses RLS)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

// --- Supabase client (service role — full access) ---

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// --- MCP Server ---

const server = new McpServer({
  name: "openscouter-supabase",
  version: "1.0.0",
});

// Tool 1: Query session events
server.tool(
  "query-session-events",
  "Fetch all interaction events (clicks, scrolls, rage_clicks, keyboard, navigation) for a session. Returns up to 200 most recent events.",
  {
    session_id: z.string().describe("The session UUID"),
  },
  async ({ session_id }) => {
    // Note: timestamp_ms is session-relative (0 to N ms), not epoch time.
    // We query all events for the session with a row limit.
    const { data, error } = await supabase
      .from("session_events")
      .select("event_type, timestamp_ms, data, element_selector, page_url")
      .eq("session_id", session_id)
      .neq("event_type", "cursor_move") // Skip noisy cursor moves
      .order("timestamp_ms", { ascending: true })
      .limit(200);

    if (error) {
      return {
        content: [{ type: "text", text: `Error: ${error.message}` }],
        isError: true,
      };
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data ?? [], null, 2),
        },
      ],
    };
  }
);

// Tool 2: Query facial snapshots
server.tool(
  "query-facial-snapshots",
  "Fetch all facial emotion snapshots for a session. Each snapshot has emotions (angry, disgust, fear, happy, sad, surprise, neutral), dominant_emotion, and element_selector.",
  {
    session_id: z.string().describe("The session UUID"),
  },
  async ({ session_id }) => {
    const { data, error } = await supabase
      .from("facial_snapshots")
      .select(
        "timestamp_ms, emotions, dominant_emotion, element_selector"
      )
      .eq("session_id", session_id)
      .order("timestamp_ms", { ascending: true })
      .limit(100);

    if (error) {
      return {
        content: [{ type: "text", text: `Error: ${error.message}` }],
        isError: true,
      };
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data ?? [], null, 2),
        },
      ],
    };
  }
);

// Tool 3: Query voice segments
server.tool(
  "query-voice-segments",
  "Fetch all voice transcript segments for a session. Each segment has transcript text, confidence, start/end timestamps, and element_selector at start/end.",
  {
    session_id: z.string().describe("The session UUID"),
  },
  async ({ session_id }) => {
    const { data, error } = await supabase
      .from("voice_segments")
      .select(
        "timestamp_start_ms, timestamp_end_ms, transcript, confidence, element_selector_start, element_selector_end, page_url"
      )
      .eq("session_id", session_id)
      .order("timestamp_start_ms", { ascending: true })
      .limit(50);

    if (error) {
      return {
        content: [{ type: "text", text: `Error: ${error.message}` }],
        isError: true,
      };
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data ?? [], null, 2),
        },
      ],
    };
  }
);

// Tool 4: Insert session notes
server.tool(
  "insert-session-notes",
  "Insert one or more accessibility finding notes into the session_notes table. Each note should have content, wcag_criterion, severity, and optionally timestamp_ms.",
  {
    session_id: z.string().describe("The session UUID"),
    notes: z
      .array(
        z.object({
          content: z
            .string()
            .describe(
              "The note text describing the accessibility issue and affected element"
            ),
          wcag_criterion: z
            .string()
            .nullable()
            .describe(
              "WCAG criterion reference, e.g. '2.4.7 Focus Visible'"
            ),
          severity: z
            .enum(["info", "minor", "major", "critical"])
            .describe("Issue severity"),
          timestamp_ms: z
            .number()
            .nullable()
            .optional()
            .describe("Session-relative timestamp in ms"),
        })
      )
      .describe("Array of notes to insert"),
  },
  async ({ session_id, notes }) => {
    // Dedup: fetch existing AI notes to prevent duplicate insertions
    const { data: existing } = await supabase
      .from("session_notes")
      .select("content")
      .eq("session_id", session_id)
      .eq("author_type", "ai");

    const existingContents = new Set(
      (existing || []).map((n: { content: string }) =>
        n.content.toLowerCase().trim()
      )
    );

    // Filter out notes whose content already exists
    const newNotes = notes.filter(
      (note) => !existingContents.has(note.content.toLowerCase().trim())
    );

    if (newNotes.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `No new unique notes to insert (${notes.length} duplicates skipped).`,
          },
        ],
      };
    }

    const rows = newNotes.map((note) => ({
      session_id,
      author_type: "ai" as const,
      content: note.content,
      wcag_criterion: note.wcag_criterion,
      severity: note.severity,
      timestamp_ms: note.timestamp_ms ?? null,
    }));

    const { data, error } = await supabase
      .from("session_notes")
      .insert(rows)
      .select("id, content, severity");

    if (error) {
      return {
        content: [{ type: "text", text: `Error: ${error.message}` }],
        isError: true,
      };
    }

    const skipped = notes.length - newNotes.length;
    return {
      content: [
        {
          type: "text",
          text: `Inserted ${data?.length ?? 0} notes${skipped > 0 ? ` (${skipped} duplicates skipped)` : ""}: ${JSON.stringify(data)}`,
        },
      ],
    };
  }
);

// --- Start ---

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("OpenScouter Supabase MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
