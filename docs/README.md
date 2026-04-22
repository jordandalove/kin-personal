# Budget App — Learning Docs

Start here. These docs explain what we built and why, tuned for someone who knows React + Tailwind but is new to the rest of the stack.

## Reading order

1. **[architecture.md](./architecture.md)** — the big picture: how a request becomes a page
2. **[nextjs.md](./nextjs.md)** — Next.js App Router, server vs client components, server actions
3. **[database.md](./database.md)** — Postgres in Docker, Prisma ORM, schema & migrations
4. **[auth.md](./auth.md)** — NextAuth: registering a user, logging in, protecting pages

## The stack, at a glance

| Layer | Tech | What it does |
|---|---|---|
| UI | React 19 + Tailwind v4 | What the user sees — you already know this |
| Framework | Next.js 16 (App Router) | Routing, server rendering, bundling, server actions |
| Auth | NextAuth v5 (auth.js) | Registration, login, sessions, route protection |
| ORM | Prisma 6 | Type-safe database client — translates TS objects ↔ SQL rows |
| Database | PostgreSQL 16 | Stores users, categories, transactions, budgets |
| Container | Docker Compose | Runs Postgres locally without a system install |
| Validation | Zod | Validates form inputs before they hit the database |
| Charts | Recharts | For phase 4 — not used yet |

## Glossary

- **ORM** — "Object-Relational Mapper." A library that lets you work with database rows as typed objects instead of writing raw SQL. Prisma is ours.
- **Server component** — a React component that runs only on the server. Its output is sent as HTML; no JS for it ships to the browser.
- **Client component** — a React component that runs in the browser. Marked with `"use client"` at the top of the file. This is the kind you're used to.
- **Server action** — an async function marked `"use server"` that runs on the server but can be called from client code (e.g., a form submit). No REST endpoint needed.
- **Migration** — a versioned SQL file that records a schema change. Prisma generates these from your schema.
- **JWT (JSON Web Token)** — a signed, tamper-proof string that encodes who the user is. NextAuth stores ours in an HttpOnly cookie.
- **Proxy** — Next.js 16's name for what used to be called middleware. Runs before a request reaches a route.
