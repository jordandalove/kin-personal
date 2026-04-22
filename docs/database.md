# Database: Postgres + Prisma + Docker

Three separate pieces that work together:

```mermaid
flowchart LR
    TS["Your TypeScript code<br/>prisma.user.create(...)"] --> PC[Prisma Client<br/>auto-generated from schema]
    PC -- "SQL" --> PG[(PostgreSQL<br/>running in Docker)]
    Schema["prisma/schema.prisma<br/>the source of truth"] -. "generates" .-> PC
    Schema -. "generates" .-> Migrations["prisma/migrations/<br/>versioned SQL files"]
    Migrations -- "apply" --> PG
```

- **Postgres** = the actual database process that stores data.
- **Docker Compose** = runs Postgres locally without installing it on your Mac.
- **Prisma** = a TypeScript library that turns your schema into a type-safe client. Instead of writing `SELECT * FROM users WHERE id = $1`, you write `prisma.user.findUnique({ where: { id } })` and get back a typed object.

## Docker Compose — what the file does

[docker-compose.yml](../docker-compose.yml):

```yaml
services:
  postgres:
    image: postgres:16-alpine          # Postgres 16, stripped-down Alpine Linux base
    container_name: budget-app-postgres # Friendly name when you run `docker ps`
    restart: unless-stopped             # Restart if it crashes (but not if you `docker stop` it)
    environment:
      POSTGRES_USER: budget             # Creates role "budget"
      POSTGRES_PASSWORD: budget         # Its password
      POSTGRES_DB: budget               # Creates db "budget" on startup
    ports:
      - "5433:5432"                     # host:container — we use 5433 to avoid clashing
    volumes:
      - budget-pgdata:/var/lib/postgresql/data  # persistent storage
    healthcheck:                        # Docker can tell if Postgres is actually ready
      test: ["CMD-SHELL", "pg_isready -U budget -d budget"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  budget-pgdata:                        # named volume, survives `docker compose down`
```

Key commands:

| Command | What it does |
|---|---|
| `docker compose up -d` | Start Postgres in background |
| `docker compose down` | Stop container (data persists in volume) |
| `docker compose down -v` | Stop + **delete all data** |
| `docker compose logs postgres` | View Postgres log output |
| `docker exec -it budget-app-postgres psql -U budget -d budget` | Open interactive SQL shell |

The **volume** (`budget-pgdata`) is important: without it, your data would vanish every time you restart the container.

## The connection string

In [.env](../.env):
```
DATABASE_URL="postgresql://budget:budget@localhost:5433/budget?schema=public"
```

Dissected:
```
postgresql://  budget  :  budget  @  localhost  :  5433  /  budget  ?schema=public
  │              │        │         │            │      │
  protocol      user    password    host         port   database    schema
```

- `localhost:5433` matches the `ports` entry in `docker-compose.yml` (host side).
- `schema=public` — Postgres tables live in schemas; `public` is the default.

## Prisma schema

[prisma/schema.prisma](../prisma/schema.prisma) is the **source of truth** for your database shape. Prisma uses it to:

1. Generate SQL migrations
2. Generate a typed TypeScript client

### Anatomy of a model

```prisma
model Transaction {
  id          String   @id @default(cuid())          // primary key, auto-generated
  userId      String                                 // foreign key column
  categoryId  String
  amount      Decimal  @db.Decimal(12, 2)            // money — NOT float
  type        TxType                                 // enum
  date        DateTime
  description String?                                // optional (nullable)
  createdAt   DateTime @default(now())

  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  category    Category @relation(fields: [categoryId], references: [id])

  @@index([userId, date])                            // composite index for fast querying
}
```

- **`model`** → becomes a table.
- **`@id`** → primary key.
- **`@default(cuid())`** → auto-generate a collision-safe ID (like a UUID, but shorter).
- **`String?`** (trailing `?`) → nullable.
- **`@db.Decimal(12, 2)`** → 12 total digits, 2 after the decimal. Prevents floating-point money bugs.
- **`@relation(...)`** → foreign key + navigation. Lets you write `prisma.transaction.findMany({ include: { category: true } })` to get joined data.
- **`onDelete: Cascade`** → if the User is deleted, their Transactions are too.
- **`@@index([userId, date])`** → database index. Speeds up `WHERE userId = X ORDER BY date` queries.

## Migrations

Migrations are numbered SQL files that describe schema changes over time.

```
prisma/migrations/
└── 20260419050656_init/
    └── migration.sql   ← real SQL: CREATE TABLE "User" (...)
```

Workflow:

```mermaid
flowchart LR
    Edit["Edit schema.prisma"] --> Run["npx prisma migrate dev --name add_foo"]
    Run --> Gen["Generate migration.sql"]
    Gen --> Apply["Apply to dev DB"]
    Apply --> Client["Regenerate Prisma Client"]
```

When you deploy, you run `npx prisma migrate deploy` which applies any pending migrations.

## Prisma Client

After `migrate dev` runs, it regenerates `node_modules/.prisma/client` with types matching your schema. We re-export a singleton at [src/lib/prisma.ts](../src/lib/prisma.ts):

```ts
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
```

The `globalForPrisma` trick prevents creating a new connection pool on every hot-reload in development.

### Common queries you'll use

```ts
// Find one
const user = await prisma.user.findUnique({ where: { email } });

// Find many, with filter + relation
const txs = await prisma.transaction.findMany({
  where: { userId, date: { gte: startOfMonth } },
  include: { category: true },
  orderBy: { date: "desc" },
});

// Create (with nested creates — used in registration)
await prisma.user.create({
  data: {
    email,
    passwordHash,
    categories: { create: DEFAULT_CATEGORIES },  // creates both user + categories atomically
  },
});

// Update
await prisma.budget.update({
  where: { id },
  data: { amount: 500 },
});

// Delete
await prisma.transaction.delete({ where: { id } });

// Aggregate
const total = await prisma.transaction.aggregate({
  where: { userId, type: "EXPENSE" },
  _sum: { amount: true },
});
```

All of these return fully-typed results. If you try to access a field that doesn't exist on the model, TypeScript catches it.

## Prisma Studio

A built-in GUI for browsing and editing data:

```bash
npx prisma studio
```

Opens at `http://localhost:5555`. Useful for inspecting what your app actually wrote.
