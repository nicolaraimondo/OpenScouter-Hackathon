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
export {};
