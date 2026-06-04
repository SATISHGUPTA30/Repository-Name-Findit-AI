# Findit AI - Fix Notes

## What I fixed

1. `next.config.ts`
   - Moved `allowedDevOrigins` out of `experimental`.
   - TypeScript was failing because `experimental.allowedDevOrigins` is not valid in this Next.js version.

2. `src/app/items/[id]/page.tsx`
   - Escaped `We'll` as `We&apos;ll` to fix the ESLint JSX error.

3. `src/components/forms/ImageUpload.tsx`
   - Fixed image size display formula.
   - Old expression had operator precedence issue.

## Checks completed

- `tsc --noEmit` passes.
- `npm run lint` has warnings only, no errors.

## Important

- `.env.local` is not included in this fixed zip because it contains secrets.
- Create your own `.env.local` from `.env.example`.
- Never push `.env.local` to GitHub.

## Run locally

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

## If Gemini gives 429

It means quota/rate limit is hit. The app will still save fallback tags like `Other`, but AI categorization may not work until quota resets or you change API key/billing/quota settings.

## Final AI + Firebase patch

- Report form now runs Gemini/OpenRouter immediately after image upload.
- AI fills item name, description, category, item type, color, and search tags.
- Submit uses existing AI tags instead of only manual values.
- API route returns full `analysis` plus tags.
- Firebase mode is active automatically when real Firebase env values are added.
- Added `FIREBASE_SETUP.md`, `firestore.rules`, and `storage.rules`.
