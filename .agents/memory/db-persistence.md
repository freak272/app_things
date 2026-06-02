---
name: DB persistence
description: PostgreSQL via Drizzle ORM — replaced in-memory store.
---

Schema in lib/db/src/schema/: businesses.ts, products.ts, orders.ts.
Async DB adapter: artifacts/api-server/src/lib/dbStore.ts.
store.ts kept but unused — all routes use dbStore.

Startup: seedDatabase() in index.ts — idempotent, seeds only if no businesses exist.

After schema changes: run pnpm --filter @workspace/db run push then pnpm run typecheck:libs.

Why: In-memory store resets on restart. All route files updated to be async.
How to apply: All new features write to DB via dbStore. Never reintroduce in-memory state.
