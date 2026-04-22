# Next.js (App Router)

Next.js is a React framework. It gives you routing, bundling, dev server, server rendering, and a pattern for server code — all wired together.

> **Note on versions:** we're on Next.js 16. Older tutorials may mention `pages/` directory, `getServerSideProps`, or `middleware.ts`. Those are legacy. We use the **App Router** (`app/` directory), and middleware is now called **proxy**.

## The mental model

```mermaid
flowchart TB
    subgraph Traditional[Traditional React]
        A1[index.html] --> A2[React app bundle]
        A2 --> A3[Fetch data]
        A3 --> A4[Render]
    end
    subgraph NextApp[Next.js App Router]
        B1[Server: run page.tsx] --> B2[Query DB inline]
        B2 --> B3[Return HTML]
        B3 --> B4[Hydrate interactive parts]
    end
```

Pages are **server-rendered by default**. The browser receives HTML, not a blank `<div id="root">` that later fills in.

## Server components vs client components

This is the single biggest mental shift. Every file in `app/` is a React component, but there are two flavors:

| | Server component (default) | Client component (`"use client"`) |
|---|---|---|
| Where it runs | Server (Node.js) | Browser |
| Can be `async` | Yes | No (use hooks instead) |
| Can `await prisma.x.findMany()` | Yes, directly | No — call a server action |
| Can use `useState`, `useEffect`, `onClick` | No | Yes |
| Ships JS to browser? | No | Yes |
| Good for | Data fetching, static content | Forms, interactivity, browser-only APIs |

### Server component example (our dashboard layout)

[src/app/(app)/layout.tsx](../src/app/(app)/layout.tsx):

```tsx
import { auth } from "@/lib/auth";

export default async function AppLayout({ children }) {
  const session = await auth();  // ← runs on the server
  return <aside>{session?.user?.email}</aside>;
}
```

No `useState`. No `useEffect`. The component is `async`. It calls server-only code directly.

### Client component example (our login form)

[src/app/(auth)/login/page.tsx](../src/app/(auth)/login/page.tsx):

```tsx
"use client";  // ← this file becomes a client component

import { useActionState } from "react";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);
  return <form action={formAction}>...</form>;
}
```

The `"use client"` directive marks this file (and everything it imports, transitively) as browser JS. React hooks work here.

### Rule of thumb

- Default to server components.
- Add `"use client"` only when you need state, effects, or event handlers.
- Keep client components small and push them to the leaves.

## Server actions

A server action is a function that **looks like a normal function call but runs on the server**. It replaces most REST endpoints in an internal app.

```mermaid
sequenceDiagram
    participant Form as Browser form
    participant NextJS as Next.js runtime
    participant Action as registerAction (server)
    participant DB

    Form->>NextJS: POST (auto-generated endpoint)
    NextJS->>Action: invoke with FormData
    Action->>DB: prisma.user.create(...)
    DB-->>Action: new user row
    Action-->>NextJS: return state OR redirect
    NextJS-->>Form: response
```

### Our registration action

[src/server/actions/auth.ts](../src/server/actions/auth.ts):

```ts
"use server";  // ← every export in this file is a server action

export async function registerAction(_prev, formData) {
  const email = formData.get("email");
  // ...validate, hash, insert...
  redirect("/dashboard");
}
```

The client side just does:
```tsx
<form action={registerAction}>...</form>
```

No API route. No `fetch`. Next.js wires the network call for you.

## The `proxy.ts` (formerly middleware)

A file that runs **before** any matching request reaches your pages. Ours lives at [src/proxy.ts](../src/proxy.ts).

```ts
export const proxy = auth((req) => {
  // Check if logged in
  // Redirect if not
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
```

The `matcher` is a regex that decides which paths the proxy handles. Ours covers everything except API routes and Next.js static assets — meaning every page request goes through auth check.

## File conventions

| File | Purpose |
|---|---|
| `page.tsx` | The actual route content |
| `layout.tsx` | Wraps all pages in its folder + subfolders, persists across nav |
| `loading.tsx` | Shown while the page streams in |
| `error.tsx` | Catches render errors in the segment |
| `not-found.tsx` | Custom 404 for the segment |
| `route.ts` | API endpoint (for `/api/*` paths) |
| `proxy.ts` | Pre-request middleware (at project/src root) |

We only use `page.tsx`, `layout.tsx`, `route.ts`, and `proxy.ts` so far.

## How this app differs from plain React

| You'd reach for… | In our app it's… |
|---|---|
| `fetch('/api/foo')` in `useEffect` | Call `await prisma.foo.findMany()` right in a server component |
| `axios.post('/api/register', data)` | `<form action={registerAction}>` |
| React Router | Folder structure in `src/app/` |
| Webpack + Babel config | Built in (Turbopack) |
| CRA's `npm run start` | `npm run dev` |
| `index.html` template | `app/layout.tsx` (the root layout) |
