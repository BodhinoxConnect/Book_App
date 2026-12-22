export const metadata = { title: "Privacy policy" };

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="card mb-4 space-y-3"><h2 className="text-xl font-bold">{title}</h2>{children}</section>;
}

/** Public on purpose: Google Play needs a privacy policy that anyone can open. Keep it true when the app changes. */
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-2 px-2 text-4xl font-bold">Privacy policy</h1>
      <p className="mb-6 px-2 text-soft">My books, by BodhinoxConnect. Last changed on 22 December 2026.</p>
      <Part title="What the app keeps">
        <ul className="list-disc space-y-2 pl-5">
          <li>Your email address and a scrambled form of your password, so you can sign in. The password itself is never stored.</li>
          <li>Your books: titles, authors, cover pictures, reading status, stars and notes.</li>
          <li>The names of people you lend books to, and the dates.</li>
          <li>After a wrong password, the email address and internet address that were used, to stop people guessing. They are cleared at the next sign-in attempt after 15 minutes.</li>
          <li>One cookie that keeps you signed in for up to 30 days.</li>
        </ul>
        <p>There are no ads and no tracking, and your data is never sold.</p>
      </Part>
      <Part title="Camera and photos">
        <p>The camera opens only on the scan screen, and only if you allow it. While it is open, pictures go to the app&apos;s own server to look for the book, and they are not kept. A photo is saved only when you use it as a book&apos;s cover.</p>
      </Part>
      <Part title="Who else receives something">
        <ul className="list-disc space-y-2 pl-5">
          <li>Railway runs the server and database, and keeps backups.</li>
          <li>Open Library and Google Books receive the number of a barcode that you scan, to find the title.</li>
          <li>Anthropic receives the cover photo of a book you are adding, when automatic reading of covers is switched on. It returns the title and author. Anthropic may keep the photo for a limited time under its own terms.</li>
        </ul>
        <p>All of this is sent over an encrypted connection.</p>
      </Part>
      <Part title="Deleting your data">
        <p>You can delete any book in the app, which also deletes its cover, notes and lending history. Copies in backups disappear when those backups expire. To delete an account and everything in it, contact us.</p>
      </Part>
      <Part title="Contact">
        <p>Write to us on the <a className="font-semibold text-accent underline" href="https://github.com/BodhinoxConnect/Book_App/issues">project page</a>. That page is public, so don&apos;t include private details.</p>
      </Part>
    </main>
  );
}
