import Link from "next/link";
export default function NotFound() {
  return <main className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="mb-3 text-4xl font-bold">Not found</h1><p>This page or book doesn&apos;t exist. <Link href="/" className="font-semibold text-accent">Go to the library</Link>.</p></main>;
}
