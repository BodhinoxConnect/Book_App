import { after } from "next/server";
import { Scanner } from "@/components/scanner";
import { requireUser } from "@/lib/auth";
import { categoryNames } from "@/lib/find-book";
import { warmUp } from "@/lib/match";

export const metadata = { title: "Scan book" };

export default async function ScanPage() {
  await requireUser();
  after(() => warmUp().catch((e) => console.error("scan warm-up failed", e)));
  return (
    <div className="max-w-3xl">
      <h1 className="mb-2 text-2xl font-bold">Scan a book</h1>
      <p className="mb-5 text-soft">Point the camera at the front cover to see if you already have it. The barcode on the back works too.</p>
      <Scanner categories={await categoryNames()} />
    </div>
  );
}
