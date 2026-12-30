# PaperTrail

A local document operations desk. Search all orders, combine stage and deadline filters, pick ten cases for today, and advance or pause work with a permanent activity trail. Customers can check a single request on `/track`.

**Local mode.** Staff pages and mutation routes are unauthenticated. Anyone who can reach them can see orders and change them. A typed operator name is attribution by convention. Keep the server on a trusted machine.

## Quick start

Use Node.js 24 LTS with npm (also exercised locally on Node 25.0.0). Installation needs network access for packages and Prisma engines. No API keys, environment file or external database required.

```sh
npm ci
npm run setup
npm run dev
```

Open [Orders](http://localhost:3000) or [Track your document](http://localhost:3000/track). Try **PT-1003** with **mei.tanaka@example.com**.

Setup generates Prisma Client, ensures the SQLite file exists, deploys migrations, imports missing references and runs Vitest. Repeat safely. Startup never seeds. To restore the demo explicitly, stop the server and run `npm run db:reset`. This destroys local orders and history. `npm run db:seed` alone preserves progress.

## Verification

| Command                                                                        | Purpose                                                      |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `npm test`                                                                     | Domain regressions and temporary SQLite integration suite    |
| `npm run test:integration`                                                     | Route validation, race, history, rollback and tracking       |
| `npm run check`                                                                | Strict types, ESLint, Prettier and Vitest                    |
| `npm run build` then `npm start`                                               | Production build and server                                  |
| `npx playwright install chromium` then `npm run build` then `npm run test:e2e` | Browser journeys on port 3281, independent of the dev server |

On Windows with Edge installed, use `$env:PW_CHANNEL="msedge"` in PowerShell to use Edge instead of downloading Chromium. Browser tests start their own production server, so rebuild after changes. Test helpers apply the checked-in SQL to fresh temporary files using Node's built-in SQLite module, which may emit an experimental warning. Playwright leaves its disposable database in the OS temporary directory. Never use real customer data for this demo.

## How it works

Next.js App Router keeps pages and endpoints together. React handles filters and form state. Tailwind utilities, CSS and Lucide provide layout and controls. Native inputs, selects and delivery confirmation keep the interaction surface small. Strict TypeScript checks internal contracts and Zod validates untrusted input. Prisma maps typed queries to local SQLite, so setup stays small and transactions are real.

```mermaid
flowchart LR
  Pages[Server pages] --> Services
  React[Browser forms] --> Routes[POST routes + Zod] --> Services
  Services --> Domain[Pure rules]
  Services --> Prisma --> SQLite
```

- `src/app` contains the staff list, priorities and detail pages, customer tracking and POST routes. `src/components` contains shared displays and interactive controls.
- `src/lib/domain` owns deadlines, transitions and queue order. `src/lib/services` reads and writes through Prisma. Only explicit public fields leave the tracking endpoint. It requires both normalized values on one row, returns a generic mismatch and disables caching.
- `prisma/schema.prisma` defines one unique reference per order and many indexed history events. SQL checks constrain stage, held origin and action. The versioned update and audit insert commit together. A stale write returns 409. History uses event ID order and actual UTC timestamps. Initial stages are labeled as imports without inventing actors.

## Business rules and assumptions

Set `APP_TODAY=2027-01-12` in a local `.env.local` and restart to change the date. The default in `src/lib/config.ts` is **2027-01-11**. Tests pin the assignment date independently. This clock controls risk, priorities and stage dates. Keep it moving forward during a demo. It does not tick at midnight.

- Count Monday to Friday after receipt using ISO dates and UTC arithmetic. Ignore public holidays. Police certificates take 10 working days, apostilles 7, fingerprints 3. PT-1006 starts counting Monday after Saturday receipt. No historical pause durations exist, so holds leave deadlines unchanged.
- Before today is late, today through two working days ahead is at risk, later is on track. Delivered overrides deadline status. Customer dates are a separate expectation, flagged early for PT-1007, PT-1008 and PT-1011.
- Received → Documents checked → Submitted → Issued → Delivered. Any unfinished step may pause with a reason. Resume restores exactly the saved step. Delivery is final.
- Preserve `data/orders.json` as received. Normalize Mei’s email on import and lookup. Keep both Priya orders because references differ. Allow PT-1009 to resume despite its missing legacy reason. No history is inferred before import.
- Initial data yields 12 total, 11 open, 4 late, 4 at risk, 3 on track and 1 delivered. The 2 holds overlap those totals.

## Part 2 · Today’s priorities

Take the first ten open orders by the earlier of service deadline and customer request date. For equal dates prefer active work, then the oldest stage start, then reference. This makes each decision explainable without tuning weights. A held case can still warrant a call. The queue shows the controlling date, stage age and next action.

Urgency alone cannot account for effort, dependencies or likelihood of completion today. Ten overdue cases waiting for an external agency could crowd out a document ready for same-day delivery. I’d ask the operations lead which blockers can be acted on each day and whether to reserve capacity for quick completions.

## Limits and next steps

SQLite serializes writes and the dashboard loads all rows. Add staff authentication, authorization, trusted actor identities, rate limiting and stronger customer verification before public use. Consider pagination and a managed database as concurrency grows. A live service would need a local business calendar and a clock policy.

## AI use and verification

Codex generated the implementation, migrations, tests and documentation from the supplied brief and records. It ran the automated checks and inspected browser screenshots. A first migration failed on a missing SQLite file, so setup now creates it without truncation. A Playwright alert selector matched the framework route announcer too, so the assertion now targets the form. Narrow dashboard screenshots prompted a stacked layout.

## Candidate notes · complete before submission

-New tool and learning experience

Prisma ORM was new to me. I learned it through official documentation and AI-assisted examples. Initially, I was confused about the difference between migrations, seeding and client generation. I also learned how transactions maintain consistency between order updates and activity history.

AI usage and verification

I used Codex for implementation, debugging, testing and documentation. I reviewed the business logic, deadline calculations, stage transitions and test cases.

One issue in the AI-generated implementation was a migration failure caused by a missing SQLite file. This was resolved by creating the database file before applying migrations.

Limitations and future improvements

The application currently lacks authentication and production-level security. Given more time, I would add role-based access, deadline notifications, pagination and PostgreSQL support.

Time spent

Approximately [actual hours] hours, including requirement analysis, learning, development, testing and documentation
## Dependency maintenance

The npm overrides for `@prisma/config` pin patched releases of Effect and deepmerge-ts. Revisit these when upgrading Prisma. Run setup on an empty database and exercise migrations after changing them.

## Public sample demo

[Open PaperTrail](https://papertrail-production-3998cc77.up.railway.app/) directly. No login is required. Only use fictional information. On Railway, or when `PAPERTRAIL_PUBLIC_DEMO=1`, a 24-hour HTTP-only cookie identifies a browser session. The first edit copies the seeded orders into that session's workspace. Tracking and staff pages share the same session. Expired demo copies are cleaned up on a later visitor's first edit. Local orders and earlier private demo history stay separate.

Use one Node 24 instance with a volume mounted at `/data`. Set `PAPERTRAIL_DB=file:/data/papertrail.db`, keep dev dependencies at runtime for Prisma and tsx, build with `npx prisma generate && npm run build`, and run `npm run start:hosted`. Use HTTPS. This public demo has no staff authentication and is unsuitable for real records.
