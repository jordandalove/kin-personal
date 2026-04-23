# Kin — Learning & Reference Docs

Start here. These docs explain **what we built and why**, tuned for someone who knows React + Tailwind but is new to the rest of the stack. Each file is short on purpose.

## Stack reading order

1. **[architecture.md](./architecture.md)** — the big picture: how a request becomes a page
2. **[nextjs.md](./nextjs.md)** — Next.js App Router, server vs client components, server actions
3. **[database.md](./database.md)** — Postgres in Docker, Prisma ORM, schema & migrations
4. **[auth.md](./auth.md)** — NextAuth: registering a user, logging in, protecting pages
5. **[brand.md](./brand.md)** — Kin's palette, typography, and voice

## What's in the app

A feature tour with pointers to where each lives in the codebase. Think of this as a map you can use to jump into the relevant code when something needs changing.

### Authentication & households

- **Email + password registration, email + password login.** NextAuth v5 in [src/lib/auth.ts](../src/lib/auth.ts); proxy (middleware) in [src/proxy.ts](../src/proxy.ts).
- **Optional TOTP / email OTP 2FA** — user-togglable in Settings. Code lookup in [src/server/actions/otp.ts](../src/server/actions/otp.ts).
- **Households** — one household per user; an owner can invite a partner by email. Members share every transaction, budget, and category. Model: `Household`, `HouseholdMember`, `HouseholdInvite` in [prisma/schema.prisma](../prisma/schema.prisma).
- **Focused vs Full view** — a per-user `showFullApp` toggle. Focused users see just This Week + Transactions + Settings; full users see Dashboard + Insights + Budgets + Categories + Upcoming. Toggle at [src/components/view-mode-toggle.tsx](../src/components/view-mode-toggle.tsx).

### Transactions

Four ways to get a transaction into Kin:

1. **Manual** — the "+" button on the mobile tab bar or any category page. Form in [src/components/transaction-form.tsx](../src/components/transaction-form.tsx).
2. **Plaid bank sync** — [src/server/actions/plaid.ts](../src/server/actions/plaid.ts) + webhook at [src/app/api/plaid-webhook](../src/app/api/plaid-webhook). Linked-account CRUD in Settings → Connected accounts.
3. **Email inbound** — forward bank alert emails to a per-household token address. Parser at [src/lib/inbound-email.ts](../src/lib/inbound-email.ts); webhook at [src/app/api/email-inbound/route.ts](../src/app/api/email-inbound/route.ts).
4. **iOS Shortcut** — per-user bearer token, POST `/api/shortcut-ingest`. Panel at [src/components/shortcut-token-panel.tsx](../src/components/shortcut-token-panel.tsx); route at [src/app/api/shortcut-ingest/route.ts](../src/app/api/shortcut-ingest/route.ts).

**Transaction rules** — auto-categorize / rename based on merchant substring, amount range, or type. [src/server/actions/rules.ts](../src/server/actions/rules.ts) + UI under Settings → All rules.

### Categories & groups

- **Categories** — household-scoped; icon + color per category. [src/app/(app)/categories/](../src/app/(app)/categories/) + [src/components/category-form.tsx](../src/components/category-form.tsx).
- **Category groups** — bundle related categories (e.g. Gas + Car Maintenance → Transport) to roll them up into one tile on the dashboard. Group CRUD at [src/components/category-group-manager.tsx](../src/components/category-group-manager.tsx); per-row assignment pill at [src/components/category-group-selector.tsx](../src/components/category-group-selector.tsx).

### Budgets

- **Monthly + weekly per category.** Budgets page handles both, switchable via range tabs. [src/app/(app)/budgets/](../src/app/(app)/budgets/) + [src/server/queries/budgets.ts](../src/server/queries/budgets.ts).
- **Copy-forward** — when a week/month turns over, last period's budgets are duplicated as a starting point.
- **Savings target** — household-wide monthly target set in Settings. Used by the weekly recap to show progress.

### This Week dashboard

- **Hero view** — single big "left to spend this week" number with progress bar. This is the default.
- **Grouped grid view** — 2-column grid of `CategoryGroup` tiles, each styled like a smaller hero. Categories without a group collect into an "Everything Else" tile so nothing silently disappears. Inline toggle at the top of the page persists per-user.
- **View Transitions API** — the swap crossfades. Custom `view-transition-name` so it doesn't collide with the theme-toggle root reveal. See [src/components/dashboard-view.tsx](../src/components/dashboard-view.tsx) and the `.dashboard-swap` CSS block in [src/app/globals.css](../src/app/globals.css).
- **By-category breakdown** + recent activity below the hero.

Implementation: [src/app/(app)/this-week/page.tsx](../src/app/(app)/this-week/page.tsx), query at [src/server/queries/this-week.ts](../src/server/queries/this-week.ts).

### Notifications

**Web Push (instant):**
- Both partners get a push when the other logs a charge (excluding the actor). [src/lib/push.ts](../src/lib/push.ts) — `sendPushToHousehold` + `sendPushToUsers`.
- Service worker: [public/sw.js](../public/sw.js). Subscription endpoint: [src/app/api/push/subscribe/route.ts](../src/app/api/push/subscribe/route.ts).
- Dashboard permission banner is dismissible (localStorage) and hides once notifications are enabled: [src/components/push-permission-card.tsx](../src/components/push-permission-card.tsx).

**Weekly recap (push + email):**
- Daily Vercel Cron at 13:00 UTC walks every household; delivers to those whose local day-of-week matches their `weekStartDay` and haven't been sent for the current reset.
- Savings-forward email — leads with what's available to save, shows progress against the weekly-prorated target, then per-category highlights.
- Per-user opt-in (default on); per-household timezone.
- Route: [src/app/api/cron/weekly-summary/route.ts](../src/app/api/cron/weekly-summary/route.ts). Query: [src/server/queries/weekly-summary.ts](../src/server/queries/weekly-summary.ts). Template: `weeklySummaryEmail` in [src/lib/email-templates.ts](../src/lib/email-templates.ts). Schedule: [vercel.json](../vercel.json). TZ helpers: [src/lib/timezone.ts](../src/lib/timezone.ts).

### UI & motion

- **Dark / light theme toggle** with a circular clip-path reveal from the click point via the View Transitions API. [src/components/theme-toggle.tsx](../src/components/theme-toggle.tsx).
- **Desktop sidebar nav** — active-state highlight + hover nudge + animated left-edge accent. [src/components/sidebar-nav.tsx](../src/components/sidebar-nav.tsx).
- **Mobile drawer nav** — staggered slide-in + tap feedback. [src/components/mobile-nav.tsx](../src/components/mobile-nav.tsx).
- **Mobile bottom tab bar** — [src/components/mobile-tab-bar.tsx](../src/components/mobile-tab-bar.tsx).
- **Page enter animation** on every in-app route (fade + subtle lift), respects `prefers-reduced-motion`. In [src/app/globals.css](../src/app/globals.css).

### Mobile polish

- `body { overflow-x: clip }` globally — no rogue element can scroll the page horizontally. Uses `clip` (not `hidden`) so sticky children still work.
- Long `<code>` content wraps mid-word via `overflow-wrap: anywhere`.
- Inputs forced to `font-size: 16px` at mobile widths so iOS Safari doesn't zoom on focus.

All three in the first ~70 lines of [src/app/globals.css](../src/app/globals.css).

### Demo mode

A demo account with canned data; in-app banner to switch back to the real session. [src/lib/demo.ts](../src/lib/demo.ts), [src/components/demo-banner.tsx](../src/components/demo-banner.tsx).

### PWA

Web App Manifest + service worker so the app installs to the iOS home screen (required for iOS push). [public/manifest.webmanifest](../public/manifest.webmanifest), [public/sw.js](../public/sw.js), registered by [src/components/service-worker-registrar.tsx](../src/components/service-worker-registrar.tsx).

## The stack, at a glance

| Layer | Tech | What it does |
|---|---|---|
| UI | React 19 + Tailwind v4 | What the user sees — you already know this |
| Framework | Next.js 16 (App Router) | Routing, server rendering, server actions |
| Auth | NextAuth v5 (auth.js) | Registration, login, sessions, route protection |
| ORM | Prisma 6 | Type-safe database client — TS objects ↔ SQL rows |
| Database | PostgreSQL 16 | Users, households, categories, transactions, budgets |
| Container | Docker Compose | Runs Postgres locally without a system install |
| Validation | Zod | Validates form inputs and webhook payloads |
| Push | web-push | VAPID-signed Web Push notifications |
| Email | Resend (or SMTP via Nodemailer) | Outbound email, with dev-console fallback |
| Bank sync | Plaid SDK | Transaction import |
| Hosting | Vercel | Build, deploy, cron jobs |

## Glossary

- **ORM** — "Object-Relational Mapper." A library that lets you work with database rows as typed objects instead of writing raw SQL. Prisma is ours.
- **Server component** — a React component that runs only on the server. Its output is sent as HTML; no JS for it ships to the browser.
- **Client component** — a React component that runs in the browser. Marked with `"use client"` at the top of the file.
- **Server action** — an async function marked `"use server"` that runs on the server but can be called from client code (e.g., a form submit). No REST endpoint needed.
- **Migration** — a versioned SQL file that records a schema change. Prisma generates these from your schema.
- **JWT** — a signed, tamper-proof string that encodes who the user is. NextAuth stores ours in an HttpOnly cookie.
- **Proxy** — Next.js 16's name for what used to be called middleware. Runs before a request reaches a route.
- **VAPID** — "Voluntary Application Server Identification" keys. A public/private keypair your server uses to sign Web Push requests so browsers know the push is legit.
- **View Transitions API** — browser feature that snapshots the DOM before and after a state change and crossfades between them. Used for the theme toggle and the dashboard view swap.
