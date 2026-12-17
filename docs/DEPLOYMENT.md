# Deployment Guide — GitHub, Supabase & Vercel

## 1. Push to GitHub

```bash
git remote -v
git push -u origin main
```

If GitHub asks for authentication on Windows, sign in with Git Credential Manager or GitHub CLI (`gh auth login`).

---

## 2. Deploy to Vercel (Instant Demo Mode — Zero Env Keys Needed)

1. Go to [vercel.com/new](https://vercel.com/new) and import `Vithiyasagar06/Medibridge--a-web-app-for-token-booking`.
2. Framework Preset is auto-detected as **Next.js**.
3. Click **Deploy**.
4. Share the live `*.vercel.app` URL directly on LinkedIn and GitHub — Demo Real-Time Mode works immediately out of the box!

---

## 3. Optional: Upgrade Deployment to Supabase Real-Time

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and execute:
   - `supabase/schema.sql`
   - `supabase/seed.sql`
3. In Vercel → **Project Settings → Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase `anon` public key
4. Redeploy on Vercel. The header badge will switch from **Demo Live Sync** to **Supabase Live**.
