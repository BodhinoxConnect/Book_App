# Book_App

A private library of my books, filled from cover photos.

## Run it on this computer

1. `npm install`
2. Copy `.env.example` to `.env`.
3. Start a database and leave its window open: `npm run db:local`. If Docker is installed, the `book-app-db` container from the setup guide works too, at the same address. Use one or the other.
4. In a second window: `npx prisma migrate deploy`, then `npm run create-owner`, then `npm run import-books`.
5. `npm run dev`, then open http://localhost:3000

`npm run import-books` is safe to repeat: it never changes or brings back a book.
It also rebuilds the search text after the rules in `lib/search.ts` or `lib/fold.ts` change.

**Scan book** compares a photo with the stored covers on our own server (`lib/match.ts`). An ISBN read from a barcode is sent to Open Library and Google Books.

**Reading a cover** (`lib/read-cover.ts`) sends the photo of a new book to Claude, which returns the title, author and other details. It is off until `ANTHROPIC_API_KEY` is set.

## Check it

`npm run typecheck`, `npm run lint`, `npm run build`, then `npm test`. The tests need the local database and use their own separate copy.

## Railway

- `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
- Pre-deploy command: `npx prisma migrate deploy`
- `ANTHROPIC_API_KEY`: optional, switches on cover reading
- Healthcheck path: `/api/health`

## Android app

`android/` is a small app that shows the live site full screen through Chrome, so design changes need no new app. Build it with `android\build.ps1`.
It needs the signing key in `C:\Dev\android\key` (not in git, keep a backup). `public/.well-known/assetlinks.json` proves that the app and site belong together.
`android\build.ps1` also makes the `.aab` file for Google Play. Google signs that version with its own key, so after the first upload add the fingerprint from Play Console to `assetlinks.json`.
For an update, raise `versionCode` in `android/app/build.gradle.kts` first.
