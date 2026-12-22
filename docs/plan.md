# Book_App: plan

## Context

You want a new app, Book_App, built from the files in `Desktop\Book_App`:

| Input | What it contains |
|---|---|
| `Images\` (32 photos) | About 247 visible covers, mostly Telugu and English, at least one Hindi. Three photos show the same 8 books, and some titles recur in other photos. Some are sideways, upside down, blurred, or cut off at the bottom |
| `system-c\SYSTEM-C-SETUP.md`, Part 5 | How to build it: `C:\Dev\book_app`, Next.js + Prisma + PostgreSQL, private repo `BodhinoxConnect/Book_App`, its own Railway project, pushes to `main` allowed |
| `prompt.txt` | **Empty (0 bytes)**. The guide's "who is it for" and "3 to 5 main things" are also blanks |

**Goal:** a private, phone-friendly website holding your whole collection, already filled from the photos.

### Assumptions to confirm (these are mine, not from your files)

1. It is a **personal library**, not a shop or public lending site.
2. **Only you sign in.** Nothing is public.
3. Main things: find a book, manage books, track reading and notes, track who borrowed a book.
4. Menus are in English first; titles and search work in Telugu, Hindi and English.

If 1 or 2 is wrong, the tables and sign-in change, so correct it before approval.

**Not included:** payments, public sign-up, a Play Store app, adding books by AI photo, and all bodhinox_chat setup (Parts 1, 4 and `make-local-env.cjs`, `pre-push`).

## Screens

| Screen | What it does |
|---|---|
| Sign in | Email and password |
| Library `/` | Cover grid, search, filters (language, category, author, reading status, lent out), sort |
| Book `/books/[id]` | Cover, details, status, rating, notes, lending history |
| Add / edit book | Form with cover upload; delete asks for confirmation |
| Lent out `/loans` | Who has what, since when, overdue first; "Returned" button |
| Needs checking `/review` | Imported books with uncertain title, author or possible duplicate |

## Data (Prisma, PostgreSQL)

- **User**: email, password hash. **Session**: hashed token, expiry.
- **Book**: title (original script), titleEnglish, author, authorEnglish, language, category, publisher, volume, copies, status (to read / reading / finished), rating, notes, searchText, needsReview, reviewNote, sourcePhoto.
- **Cover**: bookId, WebP bytes. Kept in the database because Railway's normal disk is wiped on each deploy; about 250 small covers is only some 10-20 MB, and database backups then include them.
- **Loan**: bookId, borrower, lentOn, dueOn, returnedOn. Open loans can't exceed `copies`.

Reading fields sit on Book because there is one user. Adding family accounts later means moving them to their own table.

## Stages

### Stage 0. Prepare this computer (mostly you)

Checked today: Git is present, Node is v26 (guide wants v24), 15.7 GB memory, 99.7 GB free. Docker, GitHub CLI and Railway CLI were not found; `C:\Dev` doesn't exist.

1. You: install WSL (administrator, then restart), Docker Desktop, GitHub CLI, Node 24 and Railway CLI, following Part 2.
2. You: sign in to GitHub and Railway (Part 3). I never handle passwords. `bodhinoxtech` can change every company repo, so check you want that account on this PC.
3. Me: set the commit name and noreply email **inside the Book_App repo only**.
4. Leave the existing `~\.claude\settings.json` alone; the guide says not to copy over it. It asks for Fable 5.2 to plan and Opus 5.5 to build; this session runs Opus 5.6. Switch models before the build if you want to follow that exactly.

*Done when:* the Part 2 version check works and `gh api user` shows the right account.

### Stage 1. Foundation, running locally

1. Create the private repo, clone to `C:\Dev\book_app`, generate the Next.js starter (Part 5, steps 1-2).
2. Add `CLAUDE.md` and `docs/plan.md` (this plan) to the repo.
3. Start the `book-app-db` container on port 5440, with a local-only `.env` ignored by git.
4. Set up Prisma, with `prisma` in `dependencies`, and the first migration. Read the installed versions' own docs first, as setup differs between major versions.
5. Sign-in: scrypt password hashes, httpOnly session cookie, login attempt limit. `npm run create-owner` lets you type your own password. Every page, action and cover address checks the session.
6. `/api/health` returns 200 only when the database answers.

*Done when:* you can sign in locally, signed-out visitors see only the sign-in page, and build and tests pass.

### Stage 2. Library and import from photos

1. Build the library, book and add/edit screens with search and filters.
2. Read each photo and write `data/books.json`: title, English title, author, language, category, volume, source photo and cover position. Unreadable text stays blank and flagged, never guessed.
3. `scripts/crop-covers.ts` (sharp) rotates and crops each cover to WebP. Original photos stay out of git: they show feet and the room.
4. Merge the three repeat photos. For the same title in different photos (for example *Maranam Madhuram*, *Social Responsibility*), flag "second copy or same book?" for you.
5. `npm run import-books` is safe to repeat: it uses a fixed key per book and never overwrites your edits.
6. You go through `/review` and correct entries.

*Done when:* every visible cover maps to a book or a recorded duplicate, and Telugu and English searches find the right books.

### Stage 3. Put it on Railway

1. You approve, then create a **new** project `book_app` with PostgreSQL. Don't touch `app_bodhinox_connect` or the old "Book Tracking" projects. This adds to your Railway bill.
2. Set `DATABASE_URL`, pre-deploy `npx prisma migrate deploy`, healthcheck `/api/health`, and generate a domain.
3. Push after you say yes, create the owner, then import the books once.
4. Turn on database backups.

*Done when:* the live health page is OK and you can sign in and search on your phone.

### Stage 4. Reading and lending

Status, rating, notes, loans and the overdue list, plus CSV export of everything.

*Done when:* lending and returning a book updates every screen, and a book with no free copy can't be lent.

### Later, only if you want it

Telugu menus, add by cover photo (paid AI key), family accounts, reminders, own web address.

## Main files (all new, in `C:\Dev\book_app`)

- `prisma/schema.prisma`, `prisma/migrations/`
- `src/lib/db.ts`, `auth.ts`, `books.ts`, `loans.ts`, `search.ts`
- `src/app/`: `login`, `page.tsx`, `books/`, `loans/`, `review/`, `covers/[id]/route.ts`, `api/health/route.ts`
- `scripts/`: `create-owner.ts`, `crop-covers.ts`, `import-books.ts`; `data/books.json`

Reused: the commands in Part 5 and the "Always" rules in `system-c\files\CLAUDE.md`. There is no existing app code to reuse.

## Risks

| Risk | Handling |
|---|---|
| Wrong Telugu titles or authors from blurred covers | Flag and send to `/review`; you have the final say |
| Cut-off covers | Import with a partial cover; replace by upload |
| Secrets in git | `.env*` ignored and checked before the first commit |
| Bad deploy | Migration runs first; healthcheck keeps the old release running |

## Verification

1. Automated: tests for search (Telugu, English, mixed case), sign-in and access checks, loan limits, and running the import twice; then typecheck, lint and build.
2. Import report: covers per photo, books created, duplicates merged, entries flagged. Totals must reconcile.
3. In the browser at phone and desktop size: sign in, search తులసీదళం and "Krishnamurti", edit a book, upload a cover, lend and return.
4. Signed out: pages, covers and actions are all refused.
5. After deploy: `/api/health`, sign in, search, and confirm data survives a redeploy.
