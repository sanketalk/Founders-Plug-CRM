# Founders Plug — Sales Performance & CRM Dashboard

A complete, responsive Sales Performance & CRM web application built with **React**, **TypeScript**, **Tailwind CSS v4**, and **Supabase (PostgreSQL + Auth + Realtime + RLS)**.

## Key Features
- **Role-Based Auth & RLS** — Admin / Owner, Sales Manager, and Sales Executive access enforced in PostgreSQL Row-Level Security.
- **Executive Dashboard** — 12 live KPI cards with targets, achievement %, period deltas, date filters, Smart Insight card, Recharts analytics, priority follow-ups, and leaderboard.
- **Leads & Pipeline CRM** — 11-stage sales pipeline with Table view, Drag-and-Drop Kanban board, duplicate detection, bulk CSV import, and a detailed lead drawer with activity timeline.
- **Sales Activity & Follow-Ups** — Fast logging for calls (7 dispositions), meetings (5 statuses), WhatsApp, email, demos, proposals, and overdue/today/upcoming reminders.
- **Revenue & Deal Tracking** — INR formatting (`₹`), clearly separating booked revenue, collected cash, expected pipeline, and lost deal value.
- **Team Performance & Targets** — Balanced leaderboard rankings, daily/weekly/monthly comparisons, target adjustment modals, and daily sales reports with manager review.
- **Analytics & Exports** — Funnel, revenue trends, calls vs leads, source quality, and real **CSV**, **Excel (`.xlsx`)**, **PDF**, and **JSON backup** exports.
- **6 Free Built-In Integrations** — Public Google Sheets CSV sync, `wa.me` WhatsApp templates, native `tel:` click-to-call, Google Calendar links & `.ics` export, `mailto:` email templates, and a local call-notes sentiment analyzer (no paid API keys required).

## Local Development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set your Supabase credentials:
```env
VITE_SUPABASE_URL=https://lhhhdtqtdzzlfdmtbkka.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
```

## Authentication & Team Onboarding
- The production login screen supports both **Sign In** and **Create Account**.
- New team members who sign up are automatically linked to their pre-added `crm_employees` record (or auto-provisioned as an `executive` employee) and sync in real time with Supabase PostgreSQL.
- Admins can add team members and manage roles in **Team Performance** or **Supabase Table Editor → `crm_employees`**.

## Deploy (Vercel / Netlify)

1. Push this folder to a GitHub repository.
2. Import the repo into **Vercel** or **Netlify** (framework preset: **Vite**).
3. Build command: `npm run build` · Output directory: `dist`
4. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Deploy! `vercel.json` and `public/_redirects` are already included for SPA routing.
6. In Supabase **Authentication → URL Configuration**, add your deployed domain to **Site URL** and **Redirect URLs**.
