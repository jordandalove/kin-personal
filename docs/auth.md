# Authentication: NextAuth v5

NextAuth (now called "Auth.js") handles the whole login cycle: verifying passwords, issuing session tokens, storing them in cookies, and exposing an `auth()` helper for your pages.

## The big picture

```mermaid
flowchart TB
    subgraph Browser
        LF[Login form]
        Cookie[HttpOnly cookie<br/>next-auth.session-token]
    end
    subgraph Server
        Action[loginAction<br/>server action]
        NA[NextAuth config<br/>src/lib/auth.ts]
        Provider[Credentials provider<br/>authorize function]
        JWT[JWT callback<br/>adds user.id]
        Session[session callback<br/>exposes user.id]
    end
    subgraph DB
        Users[User table<br/>email + passwordHash]
    end

    LF -->|submit| Action
    Action -->|signIn credentials| NA
    NA --> Provider
    Provider -->|lookup| Users
    Users -->|user row| Provider
    Provider -->|bcrypt.compare| Provider
    Provider -->|return user object| JWT
    JWT --> Session
    Session -->|sign JWT, set cookie| Cookie
    Cookie -->|sent with every request| Server
```

## What a session looks like

We use the **JWT session strategy**:

1. On login, NextAuth creates a signed JWT containing the user's ID.
2. That JWT is dropped into an HttpOnly cookie (`next-auth.session-token`).
3. On every subsequent request, the browser sends the cookie automatically.
4. Server code calls `await auth()` which verifies the signature and returns the session.

**Nothing is stored server-side** — the cookie IS the session. This is why we don't use Prisma's session table.

Why JWT? Because we use the **Credentials provider** (email/password), and Auth.js doesn't support database sessions with credentials. JWT is the standard choice.

## The files involved

| File | Role |
|---|---|
| [src/lib/auth.ts](../src/lib/auth.ts) | Config + exports `handlers`, `auth`, `signIn`, `signOut` |
| [src/app/api/auth/[...nextauth]/route.ts](../src/app/api/auth/%5B...nextauth%5D/route.ts) | Exposes NextAuth's own endpoints at `/api/auth/*` |
| [src/proxy.ts](../src/proxy.ts) | Redirects unauthenticated users |
| [src/server/actions/auth.ts](../src/server/actions/auth.ts) | Our register + login server actions |
| [src/types/next-auth.d.ts](../src/types/next-auth.d.ts) | TS augmentation to add `user.id` to `Session` |

## Walkthrough: registering a new user

```mermaid
sequenceDiagram
    actor User
    participant Form as Register form<br/>(client)
    participant Action as registerAction<br/>(server)
    participant Zod
    participant Bcrypt
    participant Prisma
    participant NextAuth

    User->>Form: Fill email/password, submit
    Form->>Action: POST formData
    Action->>Zod: validate shape + rules
    Zod-->>Action: parsed or error
    Action->>Prisma: findUnique(email) — exists?
    Prisma-->>Action: null
    Action->>Bcrypt: hash(password, 10)
    Bcrypt-->>Action: passwordHash
    Action->>Prisma: user.create({ email, passwordHash,<br/>categories: { create: DEFAULTS } })
    Prisma-->>Action: new user + 11 categories
    Action->>NextAuth: signIn("credentials", {...})
    NextAuth->>Action: sets session cookie
    Action->>User: redirect /dashboard
```

### What each step protects against

- **Zod validation** — rejects malformed email, short passwords. Trust boundary: form data from the browser is untrusted.
- **bcrypt hashing** — we never store raw passwords. If the DB leaks, attackers get hashes that take years of CPU to crack (per password).
  - `10` is the cost factor: 2^10 = 1024 rounds. Slow on purpose.
- **Unique email check** — prevents a second user from hijacking an existing account.

### Zod — what does it do?

Zod is a schema validator. You declare the shape once, and it gives you runtime checking + TypeScript types for free:

```ts
const registerSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const parsed = registerSchema.safeParse({ email, password });
if (!parsed.success) {
  return { error: parsed.error.issues[0]?.message };
}
// parsed.data is now typed: { email: string; password: string }
```

Without Zod, you'd write a bunch of `if (typeof email !== 'string')` manually, and TypeScript wouldn't narrow the types as nicely.

## Walkthrough: logging in

```mermaid
sequenceDiagram
    actor User
    participant Form as Login form
    participant Action as loginAction
    participant NextAuth
    participant Authorize as authorize()<br/>in providers
    participant Prisma
    participant Bcrypt

    User->>Form: Submit credentials
    Form->>Action: POST formData
    Action->>NextAuth: signIn("credentials", {email, password})
    NextAuth->>Authorize: call authorize(raw)
    Authorize->>Prisma: findUnique({ email })
    Prisma-->>Authorize: user row
    Authorize->>Bcrypt: compare(password, user.passwordHash)
    Bcrypt-->>Authorize: true
    Authorize-->>NextAuth: return { id, email, name }
    NextAuth-->>Action: set session cookie
    Action->>User: redirect /dashboard
```

## Walkthrough: visiting a protected page

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant Proxy as proxy.ts
    participant Auth as auth()
    participant Page
    participant Prisma

    User->>Browser: Navigate to /dashboard
    Browser->>Proxy: GET /dashboard (cookie attached)
    Proxy->>Auth: verify JWT
    alt valid session
        Auth-->>Proxy: { user: { id, email } }
        Proxy->>Page: continue request
        Page->>Prisma: query user's data
        Prisma-->>Page: rows
        Page-->>Browser: HTML
    else invalid / missing
        Auth-->>Proxy: null
        Proxy-->>Browser: 307 redirect → /login
    end
```

The `matcher` in `proxy.ts` is what makes this universal:
```ts
matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"]
```
This regex matches every path **except** `/api/*`, Next.js internals, and the favicon. So any page request goes through auth check.

## Key concepts in our auth config

[src/lib/auth.ts](../src/lib/auth.ts):

```ts
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [Credentials({...})],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;    // stash user.id in JWT on first login
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) session.user.id = token.id as string;
      return session;
    },
  },
});
```

- **`session: { strategy: "jwt" }`** — use JWT-in-cookie instead of DB sessions.
- **`pages: { signIn: "/login" }`** — where to send users when auth is required.
- **`providers: [...]`** — how users can authenticate. We only have Credentials; you could add `Google`, `GitHub`, etc. here later.
- **`callbacks.jwt`** — runs when a JWT is created or updated. We inject `user.id` so we can read it later.
- **`callbacks.session`** — shapes the object returned by `auth()`. We expose `user.id` to server code.

The `authorize` function inside `Credentials({...})` is where actual password verification happens:

```ts
Credentials({
  credentials: { email: {...}, password: {...} },
  async authorize(raw) {
    const parsed = credentialsSchema.safeParse(raw);
    if (!parsed.success) return null;
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user) return null;
    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    return ok ? { id: user.id, email: user.email, name: user.name } : null;
  },
})
```

**Return `null` → login fails. Return an object → login succeeds** and the object is what populates `user` in callbacks.

## How we read the session elsewhere

In any server component:
```tsx
import { auth } from "@/lib/auth";

export default async function Page() {
  const session = await auth();
  return <div>Hi, {session?.user?.email}</div>;
}
```

In a server action:
```ts
"use server";
import { auth } from "@/lib/auth";

export async function doSomething() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  // ...use session.user.id to scope DB queries
}
```

Every server action that touches user data should start with this check. The proxy catches page-level access, but it does **not** protect server actions — those are protected at the action level.

## The AUTH_SECRET

In [.env](../.env):
```
AUTH_SECRET="..."
```

This is the key used to sign the JWT. If it leaks, anyone can forge sessions. If it changes, all existing sessions become invalid (users get logged out). Never commit `.env`.
