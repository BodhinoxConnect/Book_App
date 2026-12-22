@AGENTS.md

# Book_App

A private library for one owner: Next.js, Prisma 7 and PostgreSQL. Plan: docs/plan.md. How to run it: README.md.

- Every page calls `requireUser()` (or `findBook()`), every action calls `requireUser()`, and route handlers check `currentUser()`. A layout check alone is not enough.
- Change books through `lib/books.ts`, so `searchText` and the lending limit stay correct.
- Covers live in the database, because Railway's disk is wiped on each deploy.
- Never edit an old migration. Add one with `npx prisma migrate dev --name <name>`.
- Stay on Prisma 7 until 8 is a stable release (npm's `latest` tag pointed to an 8.0 release candidate in December 2026).
- `data/books.json` was read from the owner's photos. The original photos show the home, so never add them to git.
- Before a commit: `npm run typecheck`, `npm run lint`, `npm run build`, `npm test`.
- Working on `main` is allowed, but every push deploys: ask the owner before pushing.
- `app/privacy/page.tsx` is public and must stay true: update it when the app stores or sends something new.
- Never commit `.env` files or print secrets. Ask before deleting data, changing Railway variables or spending money.
