import { redirect } from "next/navigation";
import { signIn } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { PasswordField } from "@/components/password-field";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon-192.png" alt="" className="mx-auto mb-5 size-20 rounded-[24px] shadow-lift" />
      <h1 className="mb-8 text-center text-[2.5rem] font-bold leading-tight">My books</h1>
      <ActionForm className="card" look="btn w-full" action={signIn} submit="Sign in">
        <label className="mb-4 block"><span className="label">Email</span>
          <input className="field" name="email" type="email" autoComplete="username" required /></label>
        <PasswordField />
      </ActionForm>
      <a href="/privacy" className="mt-6 inline-flex min-h-12 items-center self-center px-4 text-sm font-medium text-soft">Privacy policy</a>
    </main>
  );
}
