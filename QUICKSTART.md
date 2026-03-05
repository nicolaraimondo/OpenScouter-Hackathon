# OpenScouter Quickstart

**Last Updated:** March 5, 2026

This guide gets you up and running with the OpenScouter platform and Latch Chrome extension in ~15 minutes.

## Prerequisites

- Node.js v20+ (installed via nvm)
- Git
- Supabase project (free tier OK)
- Telegram bot token (@BotFather)
- Chrome browser (for extension)

## 1. Setup Environment

### Clone and Install
```bash
cd /Users/nicolaraimondo/OpenScouter\ VS\ Code/OpenScouter
npm install
```

### Platform Setup
```bash
cd platform
cp .env.local.example .env.local
```

Edit `platform/.env.local`:
```
# Supabase (from Supabase dashboard)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Telegram Bot Token (from @BotFather)
TELEGRAM_BOT_TOKEN=123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11

# App URL (for Telegram links)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# AI Provider (choose one for hackathon)
FLOCK_API_KEY=your-flock-api-key
FLOCK_API_URL=https://rag-chat-ml-backend-prod.flock.io

# For production (optional)
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...

# Stripe (optional, for testing payouts)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Extension Setup
```bash
cd ../extension
npm install
npm run dev
```

This builds the extension to `dist/` in watch mode.

## 2. Start Platform

```bash
cd ../platform
npm run dev
```

Platform runs on `http://localhost:3000`

## 3. Install Extension

### Chrome DevTools
1. Open Chrome → Settings → Extensions or go to `chrome://extensions/`
2. Enable "Developer mode" (top-right toggle)
3. Click "Load unpacked"
4. Select `/OpenScouter/extension` folder
5. Extension appears as "Latch" in your extensions list

### Pin Extension
Click the puzzle icon → click pin next to "Latch" for easy access

## 4. Create Test Data

### Register Account
1. Go to `http://localhost:3000`
2. Click "Register"
3. Enter email, password, organization name
4. Complete onboarding (select ND category, upload avatar optional)

### Create a Job
1. Go to `/jobs` → "Create Job"
2. Fill in:
   - Title: "Test Homepage Accessibility"
   - Target URL: "https://example.com"
   - Tasks: "Check buttons are keyboard accessible", "Test screen reader"
   - Pay: £25
   - ND categories: ADHD, Dyslexia
3. Click "Create Job"
4. Job appears on board

### Link Telegram (optional)
To test Telegram notifications:
1. Go to Settings → Telegram
2. Click "Connect Telegram"
3. Opens t.me/OpenScouterBot
4. Tap "Start" in Telegram
5. Bot confirms link

## 5. Run a Test Session

### Via Telegram (if connected)
1. Go to `/jobs` → Find your job → "Send to my Telegram"
2. Check Telegram for job offer
3. Click "Accept" button
4. Opens session link: `http://localhost:3000/go/{sessionId}?token={token}`

### Via Direct Link
1. Go to `/jobs/{jobId}` → "Get Test Link"
2. Copy link
3. Share with a tester (or open in incognito window)

### Start Testing
1. Click "Start Testing"
2. Briefing overlay shows job details + task list
3. Click "I'm Ready" → enters live testing UI
4. Try these actions (captured by Latch):
   - Click buttons
   - Scroll page
   - Type in input fields
   - Use keyboard navigation
5. At bottom: flag issues, pause for breaks, end session
6. On "End" → calculates duration, creates payout record
7. Extension prompts for feedback (emoji rating + comments)

## 6. View Results

### Session Details
1. Go to `/sessions` → Find your test session
2. See:
   - Event timeline (clicks, scrolls, keyboard nav)
   - Facial expression changes (if camera enabled)
   - Flagged issues (with screenshots)
   - Voice transcripts (if mic enabled)
   - Feedback from tester

### Generate Report
1. Click "Generate Report"
2. AI analyzes session data → WCAG issues
3. Creates report with:
   - Summary of findings
   - Severity breakdown
   - Suggested fixes
   - Tester insights (think-aloud analysis)

### Payouts
1. Go to Admin → Payouts
2. See pending payouts (created on session complete)
3. When Stripe account connected:
   - Can trigger payout to tester's bank
   - Webhook updates status → "paid"

## 7. Troubleshooting

### Platform won't start
```bash
# Check Node version
node --version  # Should be v20+

# Clear Next cache
rm -rf .next
npm run build

# Check env vars loaded
grep SUPABASE platform/.env.local
```

### Extension not injecting
1. Go to `chrome://extensions/`
2. Check "Latch" is enabled (toggle on)
3. Check red "X" for errors (click for details)
4. In DevTools (F12) → Application → Background (Latch) → Console for logs

### Telegram bot not responding
1. Check token in `.env.local`: `TELEGRAM_BOT_TOKEN=...`
2. Token format: `123456:ABC-DEF1234...`
3. Go to @BotFather, find your bot → /token to regenerate
4. Restart platform: `npm run dev`

### Supabase connection fails
1. Check URL in `.env.local` is exactly as shown in Supabase dashboard
2. Check anon key and service role key match
3. In Supabase dashboard: Settings → API → verify keys
4. Check project is active (not paused)

## 8. Development Workflows

### Add New API Route
1. Create `platform/src/app/api/[feature]/route.ts`
2. Implement POST/GET/etc handlers
3. Use `createClient()` for DB access
4. Test with curl:
   ```bash
   curl -X POST http://localhost:3000/api/your-route \
     -H "Content-Type: application/json" \
     -d '{"data": "..."}'
   ```

### Add Extension Event Listener
1. Edit `extension/src/background.js` or `content.js`
2. Add case in `chrome.runtime.onMessage.addListener`
3. Rebuild: `npm run build` (in extension dir)
4. Reload extension: `chrome://extensions/` → Latch → reload icon
5. Test from content script:
   ```javascript
   chrome.runtime.sendMessage({ type: 'YOUR_MESSAGE', data: {...} });
   ```

### Update Database Schema
1. Edit `supabase/schema.sql`
2. Create migration:
   ```bash
   supabase migration new add_your_column
   ```
3. Add SQL to migration file
4. Apply: `supabase db push`

## 9. Next Steps

Once basic setup works:

- [ ] Read `platform/docs/API.md` for all API endpoints
- [ ] Read `platform/docs/SECURITY.md` for auth/token details
- [ ] Read `/Users/nicolaraimondo/.claude/projects/.../memory/extension.md` for extension architecture
- [ ] Read `/Users/nicolaraimondo/.claude/projects/.../memory/telegram-integration.md` for Telegram flows
- [ ] Explore `platform/src/app` for page routes
- [ ] Explore `extension/src` for extension modules

## 10. Deployment

When ready to deploy:

```bash
# Build and test
npm run build
npm run test

# Push to GitHub (assumes git remote set)
git add .
git commit -m "Your message"
git push origin main

# Vercel auto-deploys main branch
# Check https://vercel.com/dashboard
```

## Resources

- **Supabase Docs:** https://supabase.com/docs
- **Next.js Docs:** https://nextjs.org/docs
- **Telegram Bot API:** https://core.telegram.org/bots/api
- **Chrome Extensions Docs:** https://developer.chrome.com/docs/extensions/
- **Memory Files:** `/Users/nicolaraimondo/.claude/projects/-Users-nicolaraimondo-OpenScouter-VS-Code/memory/`

---

Need help? Check the memory files or docs in `platform/docs/`.
