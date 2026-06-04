# Findit AI - AI Fill Fix Guide

## What was fixed

- `Fill with AI` now supports both OpenRouter and Featherless.
- If your key starts with `sk-or-v1-`, use `OPENROUTER_API_KEY`.
- If your key starts with `rc_`, use `FEATHERLESS_API_KEY`.
- If you accidentally paste an `rc_` key into `OPENROUTER_API_KEY`, the app auto-detects it and sends it to Featherless.
- OpenRouter now tries multiple Gemini vision model IDs automatically.
- Featherless now uses the OpenAI-compatible endpoint `https://api.featherless.ai/v1/chat/completions`.
- AI failure no longer crashes the app; the form stays usable and shows a clear message.
- The zip excludes `.next` and `node_modules`, so stale chunk errors are avoided.

## Fresh run commands

```bash
rm -rf .next node_modules
npm install
npm run dev
```

Open:

```txt
http://localhost:3000
```

## .env.local setup

Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

### If using OpenRouter

```env
OPENROUTER_API_KEY=sk-or-v1-your-real-key
OPENROUTER_MODEL=google/gemini-3.1-flash-lite
```

### If using Featherless

```env
FEATHERLESS_API_KEY=rc_your-real-key
FEATHERLESS_MODEL=Qwen/Qwen2.5-VL-7B-Instruct
```

Then restart:

```bash
Ctrl + C
rm -rf .next
npm run dev
```

## Browser chunk error fix

If you see `ChunkLoadError`:

```bash
Ctrl + C
rm -rf .next
npm run dev
```

Then hard refresh browser:

```txt
Cmd + Shift + R
```

## Important

Do not put real keys in `.env.example`. Put them only in `.env.local`.
