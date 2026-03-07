#!/usr/bin/env node
/**
 * Checks all 3 data streams + AI notes for the latest session.
 * Usage: node scripts/check-session-data.mjs [sessionId]
 */
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, '..', '.env.local');
const envContent = readFileSync(envPath, 'utf-8');
const env = {};
for (const line of envContent.split('\n')) {
  const match = line.match(/^([^#=]+)=(.*)$/);
  if (match) env[match[1].trim()] = match[2].trim();
}

const URL = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` };

async function q(path) {
  const r = await fetch(`${URL}/rest/v1/${path}`, { headers });
  return r.json();
}

async function main() {
  const targetId = process.argv[2];

  // Get latest sessions
  const sessions = await q('sessions?select=id,status,duration_seconds,created_at&order=created_at.desc&limit=5');
  console.log('\n=== RECENT SESSIONS ===');
  sessions.forEach(s => console.log(`  ${s.id.slice(0,8)}... | ${s.status} | ${s.duration_seconds || '-'}s | ${s.created_at}`));

  const sessionId = targetId || sessions[0]?.id;
  if (!sessionId) { console.log('No sessions found'); return; }
  console.log(`\nChecking data for: ${sessionId}`);

  // Stream 1: Cursor/interaction events
  const events = await q(`session_events?session_id=eq.${sessionId}&select=id,event_type&limit=200`);
  const eventTypes = {};
  events.forEach(e => { eventTypes[e.event_type] = (eventTypes[e.event_type] || 0) + 1; });
  console.log('\n--- Stream 1: Cursor/Interaction Events ---');
  console.log(`  Total: ${events.length}`);
  Object.entries(eventTypes).forEach(([t, c]) => console.log(`    ${t}: ${c}`));

  // Stream 2: Voice segments
  const voiceRaw = await q(`voice_segments?session_id=eq.${sessionId}&select=*&limit=50`);
  const voice = Array.isArray(voiceRaw) ? voiceRaw : [];
  console.log('\n--- Stream 2: Voice Segments ---');
  if (!Array.isArray(voiceRaw)) console.log(`  (Query error: ${JSON.stringify(voiceRaw).slice(0,200)})`);
  console.log(`  Total: ${voice.length}`);
  voice.slice(0, 3).forEach(v => console.log(`    "${(v.transcript || '').slice(0, 80)}"`));

  // Stream 3: Facial emotion signals
  const faceRaw = await q(`facial_snapshots?session_id=eq.${sessionId}&select=*&limit=50`);
  const face = Array.isArray(faceRaw) ? faceRaw : [];
  console.log('\n--- Stream 3: Facial Signals ---');
  if (!Array.isArray(faceRaw)) console.log(`  (Query error: ${JSON.stringify(faceRaw).slice(0,200)})`);
  else if (face.length > 0) console.log(`  Columns: ${Object.keys(face[0]).join(', ')}`);
  console.log(`  Total: ${face.length}`);
  face.slice(0, 5).forEach(f => console.log(`    t=${f.timestamp_seconds || '?'}s | ${f.dominant_emotion || f.emotion || JSON.stringify(f).slice(0,100)}`));

  // AI Notes
  const notes = await q(`session_notes?session_id=eq.${sessionId}&select=id,author_type,content&limit=20`);
  const aiNotes = notes.filter(n => n.author_type === 'ai');
  console.log('\n--- AI Notes ---');
  console.log(`  Total: ${notes.length} (${aiNotes.length} AI)`);
  aiNotes.slice(0, 3).forEach(n => console.log(`    "${(n.content || '').slice(0, 120)}"`));

  console.log('\n' + '='.repeat(50));
  console.log('  SUMMARY');
  console.log('='.repeat(50));
  console.log(`  Cursor/Events: ${events.length > 0 ? `YES (${events.length})` : 'NONE'}`);
  console.log(`  Voice:         ${voice.length > 0 ? `YES (${voice.length})` : 'NONE'}`);
  console.log(`  Facial:        ${face.length > 0 ? `YES (${face.length})` : 'NONE'}`);
  console.log(`  AI Notes:      ${aiNotes.length > 0 ? `YES (${aiNotes.length})` : 'NONE'}`);
  console.log('='.repeat(50));
}

main().catch(e => console.error('Fatal:', e));
