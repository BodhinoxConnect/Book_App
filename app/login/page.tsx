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
      <h1 className="mb-6 text-3xl font-bold">My books</h1>
      <ActionForm action={signIn} submit="Sign in">
        <label className="mb-4 block"><span className="label">Email</span>
          <input className="field" name="email" type="email" autoComplete="username" required /></label>
        <PasswordField />
      </ActionForm>
    </main>
  );
}
