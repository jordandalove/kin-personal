# Architecture

## How a request becomes a page

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant Proxy as proxy.ts<br/>(auth check)
    participant Page as Server Component<br/>(page.tsx)
    participant Prisma
    participant DB as Postgres

    User->>Browser: Clicks "Dashboard"
    Browser->>Proxy: GET /dashboard (with cookie)
    Proxy->>Proxy: Decode JWT cookie
    alt not signed in
        Proxy-->>Browser: 307 redirect → /login
    else signed in
        Proxy->>Page: allow request
        Page->>Prisma: prisma.transaction.findMany(...)
        Prisma->>DB: SQL SELECT
        DB-->>Prisma: rows
        Prisma-->>Page: typed objects
        Page-->>Browser: HTML (server-rendered)
    end
```

The key idea: **the page is rendered on the server**, talks directly to the database, and sends HTML down. React runs on the server. The browser only gets interactive JS for the parts we explicitly mark `"use client"`.

## The two "sides" of the app

```mermaid
flowchart LR
    subgraph Server[Server - Node.js]
        direction TB
        S1[Server Components]
        S2[Server Actions]
        S3[API Routes]
        S4[proxy.ts]
        S5[Prisma Client]
    end
    subgraph Client[Client - Browser]
        direction TB
        C1[Client Components]
        C2[Forms, inputs, state]
    end
    subgraph External[External]
        DB[(Postgres)]
    end

    C1 -- calls --> S2
    C2 -- submits --> S2
    S1 -- queries --> S5
    S2 -- writes --> S5
    S5 -- SQL --> DB
    S4 -- gatekeeps --> S1
    S4 -- gatekeeps --> S3
```

**You never write `fetch('/api/...')` from a client component to talk to your own backend.** You call a server action directly as if it were a local function. Next.js handles the network boundary.

## File → URL mapping

```
src/app/
├── page.tsx                       → /
├── (auth)/
│   ├── layout.tsx                 → wraps /login and /register
│   ├── login/page.tsx             → /login
│   └── register/page.tsx          → /register
├── (app)/
│   ├── layout.tsx                 → wraps /dashboard, /transactions, etc.
│   ├── dashboard/page.tsx         → /dashboard
│   ├── transactions/page.tsx      → /transactions
│   ├── budgets/page.tsx           → /budgets
│   └── insights/page.tsx          → /insights
└── api/auth/[...nextauth]/route.ts → /api/auth/*
```

- **Folders in parentheses `(auth)`, `(app)`** don't appear in the URL. They're "route groups" — a way to share a layout between sibling routes without nesting the URL.
- **`layout.tsx`** wraps all `page.tsx` files below it. It persists across navigation (no remount). Think: shared sidebar, header.
- **`[...nextauth]`** is a catch-all dynamic segment. Matches `/api/auth/signin`, `/api/auth/callback`, etc.

## Data flow on this project

- **Reading data** (dashboard, transaction list): Server Component calls `prisma.x.findMany(...)` directly in the `page.tsx` function, returns JSX. One round trip.
- **Writing data** (register, login, future: add transaction): a `<form action={serverAction}>` posts to a server action. The action mutates the DB via Prisma, then either `redirect(...)` or returns updated state.
- **Auth check**: `proxy.ts` runs on every request that matches its `matcher` config. It reads the session cookie and redirects if needed.

## Why this matters for you (coming from React)

In a classic React SPA (CRA, Vite-only React), you'd have:
- A React app that ships to the browser
- A separate Express/Flask/whatever backend
- REST endpoints you call with `fetch`
- Loading states everywhere

In our Next.js app:
- Pages are already data-filled HTML when they arrive
- "The backend" lives in the same files (server actions, route handlers)
- No loading spinner needed for initial page data
- You still write React — just with a sharper server/client line
