#!/usr/bin/env node
/**
 * Creates a fresh test session + token for end-to-end AI pipeline testing.
 * Also clears any existing AI notes so we get a clean test.
 *
 * Usage: node scripts/create-test-session.mjs
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Parse .env.local manually
const envPath = resolve(__dirname, '..', '.env.local');
const envContent = readFileSync(envPath, 'utf-8');
const env = {};
for (const line of envContent.split('\n')) {
  const match = line.match(/^([^#=]+)=(.*)$/);
  if (match) env[match[1].trim()] = match[2].trim();
}

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const headers = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
};

async function query(path) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers });
  return r.json();
}

async function insert(table, data) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  });
  return r.json();
}

async function del(path) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: 'DELETE',
    headers,
  });
  return r.status;
}

async function main() {
  // 1. Get existing data
  const jobs = await query('jobs?select=id,title,target_url,status&order=created_at.desc&limit=5');
  console.log('\n📋 Existing jobs:');
  jobs.forEach(j => console.log(`   ${j.id} | ${j.title} | ${j.status} | ${j.target_url}`));

  const testers = await query('tester_profiles?select=id,display_name,user_id&limit=5');
  console.log('\n👤 Existing testers:');
  (Array.isArray(testers) ? testers : []).forEach(t => console.log(`   ${t.id} | ${t.display_name}`));

  const sessions = await query('sessions?select=id,job_id,tester_id,status,created_at&order=created_at.desc&limit=5');
  console.log('\n🧪 Existing sessions:');
  sessions.forEach(s => console.log(`   ${s.id} | ${s.status} | ${s.created_at}`));

  // Check existing AI notes
  const notes = await query('session_notes?select=id,session_id,author_type,content&author_type=eq.ai&order=created_at.desc&limit=10');
  console.log('\n📝 Existing AI notes:');
  notes.forEach(n => console.log(`   ${n.session_id} | ${n.author_type} | ${(n.content || '').slice(0, 60)}`));

  // 2. Pick the first job and tester, or create if none exist
  let jobId = jobs[0]?.id;
  let testerId = testers[0]?.id;

  if (!jobId) {
    console.log('\n⚠️  No jobs found. Please create a job first via the dashboard.');
    process.exit(1);
  }

  if (!testerId) {
    // Fall back to tester_id from most recent session
    testerId = sessions[0]?.tester_id;
    if (!testerId) {
      console.log('\n⚠️  No testers found. Please create a tester profile first.');
      process.exit(1);
    }
    console.log(`   (Using tester_id from most recent session: ${testerId})`);
  }

  // 3. Create new session
  const job = jobs.find(j => j.id === jobId);
  const targetUrl = job?.target_url || 'https://wikipedia.org';
  const sessionData = {
    job_id: jobId,
    tester_id: testerId,
    target_url: targetUrl,
    status: 'in_progress',
  };

  const sessionResult = await insert('sessions', sessionData);
  const newSession = Array.isArray(sessionResult) ? sessionResult[0] : sessionResult;
  if (!newSession?.id) {
    console.error('\n❌ Failed to create session:', sessionResult);
    process.exit(1);
  }
  console.log(`\n✅ Created session: ${newSession.id}`);

  // 4. Create session token (24h expiry)
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const tokenResult = await insert('session_tokens', {
    session_id: newSession.id,
    token,
    expires_at: expiresAt,
  });
  const tokenRow = Array.isArray(tokenResult) ? tokenResult[0] : tokenResult;

  if (!tokenRow?.id) {
    console.error('\n❌ Failed to create token:', tokenResult);
    process.exit(1);
  }
  console.log(`✅ Created token: ${token.slice(0, 12)}... (expires ${expiresAt})`);

  // 5. Clear any AI notes for old sessions (clean test)
  if (notes.length > 0) {
    const delStatus = await del('session_notes?author_type=eq.ai');
    console.log(`\n🧹 Cleared existing AI notes (HTTP ${delStatus})`);
  }

  // 6. Print the go URL
  const appUrl = env.NEXT_PUBLIC_APP_URL || 'https://www.openscouter.com';

  console.log('\n' + '='.repeat(70));
  console.log('🚀 FRESH TEST SESSION READY');
  console.log('='.repeat(70));
  console.log(`\n  Session ID:  ${newSession.id}`);
  console.log(`  Token:       ${token}`);
  console.log(`  Job:         ${job?.title || jobId}`);
  console.log(`  Target URL:  ${targetUrl}`);
  console.log(`\n  🔗 Go URL (paste in browser with extension installed):`);
  console.log(`  ${targetUrl}?_os_session=${newSession.id}&_os_token=${token}`);
  console.log(`\n  🧪 Test analyze endpoint:`);
  console.log(`  curl -X POST ${appUrl}/api/sessions/${newSession.id}/analyze \\`);
  console.log(`    -H 'Content-Type: application/json' \\`);
  console.log(`    -d '{"token":"${token}"}'`);
  console.log('\n' + '='.repeat(70));

  // 7. Print AI ENV check
  console.log('\n🔧 AI ENV check:');
  console.log(`  FLOCK_API_KEY:        ${env.FLOCK_API_KEY ? '✅ SET' : '⚠️  NOT SET'}`);
  console.log(`  ANTHROPIC_API_KEY:    ${env.ANTHROPIC_API_KEY ? '✅ SET' : '⚠️  NOT SET'}`);
}

main().catch(e => console.error('Fatal:', e));
