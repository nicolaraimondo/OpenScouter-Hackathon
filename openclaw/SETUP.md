# OpenClaw Gateway Setup (Mac Mini)

## Prerequisites
- macOS with Homebrew
- OpenClaw CLI installed: `npm install -g openclaw`
- ngrok account + installed: `brew install ngrok`
- Real FLock API key (from hackathon dashboard)

## Step 1: Install FLock Plugin

```bash
openclaw plugins install @openclawd/flock
openclaw plugins enable flock
openclaw models auth login --provider flock
# Enter your FLOCK_BOT_API_KEY when prompted
```

## Step 2: Load Agent Config

```bash
# From the repo root
openclaw config load openclaw/openclaw.json
```

## Step 3: Enable WhatsApp (Baileys — QR scan)

```bash
openclaw config set channels.whatsapp.enabled true
openclaw config set channels.whatsapp.selfChatMode true
openclaw config set channels.whatsapp.dmPolicy allowlist
```

## Step 4: Configure Gateway

```bash
openclaw config set gateway.mode local
openclaw config set gateway.openai.enabled true
openclaw config set hooks.enabled true
openclaw config set hooks.token "YOUR_HOOKS_TOKEN_HERE"
```

## Step 5: Start Gateway

```bash
openclaw gateway start
# Gateway runs on port 18789 by default
# Scan WhatsApp QR code when prompted
```

## Step 6: Expose via ngrok

In a new terminal:
```bash
ngrok http 18789
# Copy the https://xxxx.ngrok-free.app URL
```

## Step 7: Set Environment Variables on Vercel

Go to Vercel dashboard → OpenScouter → Settings → Environment Variables:

```
OPENCLAW_GATEWAY_URL=https://xxxx.ngrok-free.app
OPENCLAW_HOOKS_TOKEN=YOUR_HOOKS_TOKEN_HERE
FLOCK_API_KEY=YOUR_REAL_FLOCK_KEY
```

Redeploy after setting env vars.

## Step 8: Test

### Test WhatsApp
Send a message to the WhatsApp number linked in Step 5.
The `openscouter-guide` agent should respond.

### Test Analysis via Gateway
```bash
curl -X POST https://xxxx.ngrok-free.app/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_HOOKS_TOKEN_HERE" \
  -d '{
    "model": "openclaw:openscouter-analyst",
    "messages": [
      {"role": "system", "content": "You are a test."},
      {"role": "user", "content": "Say hello"}
    ],
    "max_tokens": 100
  }'
```

### Test End-to-End (Extension → API → OpenClaw → FLock)
1. Start a session on openscouter.com
2. Click some elements, scroll around
3. Click "End" on the toolbar
4. AI notes should appear within ~10 seconds

## Telegram (Optional — If WhatsApp Works)

```bash
openclaw config set channels.telegram.token "$TELEGRAM_BOT_TOKEN"
# Update webhook: Telegram messages → OpenClaw gateway instead of platform
```

## Troubleshooting

- **Gateway won't start:** Check `openclaw logs` for errors
- **WhatsApp QR expired:** Restart gateway, scan again within 60s
- **FLock timeout:** Ensure max_tokens ≤ 2000 for kimi-k2-thinking
- **ngrok disconnects:** Free tier has session limits; use `ngrok http 18789 --log stdout`
