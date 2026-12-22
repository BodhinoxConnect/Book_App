import { after } from "next/server";
import { AppBar } from "@/components/app-bar";
import { Slide } from "@/components/motion";
import { Scanner } from "@/components/scanner";
import { requireUser } from "@/lib/auth";
import { categoryNames } from "@/lib/find-book";
import { warmUp } from "@/lib/match";
import { canReadCovers } from "@/lib/read-cover";

export const metadata = { title: "Scan book" };

export default async function ScanPage() {
  await requireUser();
  after(() => warmUp().catch((e) => console.error("scan warm-up failed", e)));
  return (
    <Slide><div className="mx-auto max-w-2xl">
      <AppBar title="Scan a book" back="/" />
      <Scanner reads={canReadCovers()} categories={await categoryNames()} />
    </div></Slide>
  );
}
