import { after } from "next/server";
import { AppBar } from "@/components/app-bar";
import { Scanner } from "@/components/scanner";
import { requireUser } from "@/lib/auth";
import { categoryNames } from "@/lib/find-book";
import { warmUp } from "@/lib/match";

export const metadata = { title: "Scan book" };

export default async function ScanPage() {
  await requireUser();
  after(() => warmUp().catch((e) => console.error("scan warm-up failed", e)));
  return (
    <div className="mx-auto max-w-2xl">
      <AppBar title="Scan a book" back="/" />
      <p className="mb-4 px-2 text-soft">Point the camera at the front cover to see if you already have it. The barcode on the back works too.</p>
      <Scanner categories={await categoryNames()} />
    </div>
  );
}
