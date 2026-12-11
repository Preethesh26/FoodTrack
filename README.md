# FoodTrack

A React + Vite food and nutrition tracker with Supabase authentication and cloud-backed food diaries.

## Features

- Daily calories, protein, carbohydrates and fat dashboard
- Searchable starter food database
- Breakfast, lunch, snacks and dinner logging
- Automatic nutrition calculation by quantity
- Custom food library with reusable nutrition values
- Food diary with remove-entry support
- Light and dark themes
- Supabase email/password authentication
- Per-account cloud storage with row-level security
- One-time migration of existing browser data after sign-in

## Local setup

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
cp .env.example .env
npm run dev
```

Set the following values in `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

These are browser-safe public project settings. Never put a Supabase service-role key or database password in frontend environment variables.

## Supabase database setup

1. Open your Supabase project SQL Editor.
2. Paste and run the complete contents of `supabase/schema.sql`.
3. Confirm that `food_logs` and `custom_foods` tables exist and that Row Level Security is enabled.

The SQL creates user-scoped policies. Each signed-in user can access only their own rows.

## Production build

```bash
npm run build
npm run preview
```

Deploy to Vercel using the Vite preset. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under the Vercel project's Environment Variables, then redeploy.

## Data behavior

- When Supabase variables are configured, users must sign in to use cloud sync.
- Existing local food logs and custom foods are uploaded once for the first signed-in account on that browser.
- New entries and custom foods are saved locally and sent to Supabase.
- When cloud access fails, the app keeps local data and displays a sync warning.
- When Supabase variables are absent, the app stays in local-only mode.

Nutrition figures are approximate reference values and vary by brand, recipe, serving size and preparation. Custom food values are entered manually.
