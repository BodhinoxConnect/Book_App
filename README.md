# Book_App

A private library of my books, filled from cover photos.

## Run it on this computer

1. `npm install`
2. Copy `.env.example` to `.env`.
3. Start a database and leave its window open: `npm run db:local`. If Docker is installed, the `book-app-db` container from the setup guide works too, at the same address. Use one or the other.
4. In a second window: `npx prisma migrate deploy`, then `npm run create-owner`, then `npm run import-books`.
5. `npm run dev`, then open http://localhost:3000

`npm run import-books` is safe to repeat: it never changes or brings back a book.

## Check it

`npm run typecheck`, `npm run lint`, `npm run build`, then `npm test`. The tests need the local database and use their own separate copy.

## Railway

- `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
- Pre-deploy command: `npx prisma migrate deploy`
- Healthcheck path: `/api/health`
