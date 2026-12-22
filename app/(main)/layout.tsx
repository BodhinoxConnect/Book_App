import { Trail } from "@/components/back-link";
import { TabBar } from "@/components/tab-bar";
import { Toaster } from "@/components/toast";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const [review, lent] = await Promise.all([
    db.book.count({ where: { needsReview: true } }),
    db.loan.count({ where: { returnedOn: null } }),
  ]);
  return (
    <>
      <main className="mx-auto max-w-6xl px-4 pb-[calc(env(safe-area-inset-bottom)+7rem)]">{children}</main>
      <Trail />
      <Toaster />
      <TabBar lent={lent} review={review} />
    </>
  );
}
