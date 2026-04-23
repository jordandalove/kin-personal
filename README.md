# Kin

_Money, made for your people._

Kin is a shared household budgeting app. Two people, one budget, no bank app screenshots over text. It's a personal project built to actually use — the core loop is "log a charge on your phone → both partners see what's left this week" — with care taken to make it feel warm and homey rather than cold fintech.

## What's inside

**The daily loop**
- **This Week** — a single big number that answers "how much can I spend?" Optional 2-column grid view that bundles related categories (Gas + Car → Transport) into tiles.
- **Transactions** — log manually, import from Plaid, parse from bank email alerts, or fire off an iOS Shortcut from your phone the moment a charge hits. Auto-categorization rules clean up imports.
- **Budgets** — monthly or weekly per category. Weekly budgets roll forward on your configured reset day (so if payday is Friday, your week can start Saturday).
- **Upcoming** — recurring bills you've scheduled, grouped by due date.
- **Insights** — charts for anyone who wants them; spouse can hide the whole thing via a view-mode toggle.

**Shared household**
- Invite a partner by email; they share the same transactions, budgets, and categories.
- "Focused view" mode for a partner who just wants the This Week page + transactions, no admin surfaces.

**Notifications**
- Web Push (PWA) — both phones buzz when the other logs a charge.
- Weekly recap — push + branded email delivered on your reset day, leading with what's available to save.

**Polish**
- Dark / light modes with a circular clip-path reveal animation on toggle.
- View Transitions API used for the dashboard layout swap.
- Mobile bottom tab bar + desktop sidebar with active-state highlighting.

## Stack

React 19 · Next.js 16 (App Router) · TypeScript · Prisma 6 / PostgreSQL · NextAuth v5 · Tailwind v4 · Zod · web-push · Resend / SMTP · Vercel (hosting + Cron).

Fraunces (display) + Nunito (body) from Google Fonts.

## Running locally

Prerequisites: Node 20+, Docker (for Postgres), and a copy of `.env` with the right secrets.

```bash
# Start Postgres in Docker
docker compose up -d

# Install + migrate + seed
npm install
npx prisma migrate dev

# Start the dev server
npm run dev
```

Open http://localhost:3000 and register with any email + password. The app auto-creates a household for the first user and lets them invite a partner.

### Environment variables

The `.env.example` file lists all of them. The ones you actually need for local dev:

| Var | Purpose |
|---|---|
| `DATABASE_URL` / `DIRECT_DATABASE_URL` | Points at the Docker Postgres |
| `AUTH_SECRET` | NextAuth session signing (any long random string) |
| `AUTH_URL` | `http://localhost:3000` in dev |

Optional (features degrade gracefully if absent):

| Var | Enables |
|---|---|
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | Web Push notifications |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Client-side push subscription |
| `RESEND_API_KEY` or `SMTP_HOST` + `SMTP_USER` + `SMTP_PASS` | Outbound email (OTP, invites, weekly recap). Without either, emails log to stdout. |
| `PLAID_CLIENT_ID` / `PLAID_SECRET` / `PLAID_ENV` | Bank account linking |
| `CRON_SECRET` | Protects `/api/cron/*` endpoints on prod |
| `EMAIL_INBOUND_SIGNING_SECRET` | Verifies inbound email webhooks (receipt parsing) |

## Deployment

Push to `main` → Vercel runs `prisma migrate deploy && next build` → live.

The `vercel.json` registers one daily cron at 13:00 UTC that hits `/api/cron/weekly-summary`; Vercel sends `Authorization: Bearer $CRON_SECRET` so make sure that env var is set in the project settings.

## Docs

- [docs/README.md](./docs/README.md) — start here; features map + stack reading order
- [docs/architecture.md](./docs/architecture.md) — how a request becomes a page
- [docs/nextjs.md](./docs/nextjs.md) — App Router, server vs client components, server actions
- [docs/database.md](./docs/database.md) — Postgres + Prisma
- [docs/auth.md](./docs/auth.md) — NextAuth, sessions, route protection
- [docs/brand.md](./docs/brand.md) — palette, typography, logo, voice

## License

Personal project. The Kin brand and logo are not for redistribution.
