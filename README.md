# PaperTrail

PaperTrail is a document order-tracking application that helps operations teams manage orders, monitor deadlines, prioritize daily work and maintain activity history. Customers can also track their orders.

## Tech Stack

Next.js, React, TypeScript, Tailwind CSS, Prisma ORM, SQLite, Zod, Vitest and Playwright.

## 1. Setup and Run

Requirements: Node.js 24 and npm.

After cloning the repository, run:

```bash
npm ci
npm run setup
npm run dev
```

**Live Application:** [Open PaperTrail](https://papertrail-production-3998cc77.up.railway.app/)

The setup command initializes the database, imports sample data and runs automated Vitest tests.

## 2. Assumptions and Decisions

- Working days exclude weekends but not public holidays.
- Deadline calculation starts after the receipt date.
- Orders placed on hold retain their original deadlines.
- Delivered orders are excluded from the priority queue.
- Duplicate customer names are allowed when order references differ.
- Customer emails are normalized for tracking.
- The default reference date is January 11, 2027.

## 3. Part 2 – Today's Priorities

I implemented a priority queue that selects up to 10 open orders based on the earlier of their service deadline and customer-requested date.

For equal deadlines, preference is given to active orders, followed by the oldest stage start date and order reference.

**Why:** This approach is simple, transparent and helps the operations team identify urgent cases.

**Limitation:** Deadline-based prioritization does not consider task effort or external dependencies.

**What I would validate:** Whether the operations team prefers urgent cases, quick completions or a combination of both.

## 4. New Tool and Learning

Prisma ORM was new to me. I learned it through official documentation and AI-assisted examples.

Initially, I was confused about migrations, seeding and client generation. I also learned how transactions maintain consistency between order updates and activity history.

## 5. AI Usage

I used Codex for implementation, debugging, testing and documentation.

I reviewed the deadline calculations, stage transitions, prioritization logic and test cases.

One issue in the AI-generated implementation was a migration failure caused by a missing SQLite file. This was fixed by creating the database file before applying migrations.

## 6. Limitations and Future Improvements

- Staff authentication and role-based authorization.
- Automated deadline notifications.
- Pagination for larger datasets.
- PostgreSQL for improved scalability.
- Public holiday support and production security.

## 7. Time Spent

Approximately 5 hours, including requirement analysis, learning, implementation, testing and documentation.
