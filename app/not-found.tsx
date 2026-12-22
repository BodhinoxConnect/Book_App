import Link from "next/link";
export default function NotFound() {
  return <main className="mx-auto max-w-xl px-4 py-16"><h1 className="mb-3 text-2xl font-bold">Not found</h1><p>This page or book doesn&apos;t exist. <Link href="/" className="underline">Go to the library</Link>.</p></main>;
}
