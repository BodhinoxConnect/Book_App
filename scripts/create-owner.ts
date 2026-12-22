// Creates the one owner account, or changes its password. You type the password; it is never shown.
import "dotenv/config";
import { db } from "../lib/db";
import { hashPassword } from "../lib/password";

function ask(question: string, hidden = false): Promise<string> {
  const input = process.stdin;
  process.stdout.write(question);
  return new Promise((resolve) => {
    let text = "";
    input.setRawMode(true);
    input.resume();
    input.setEncoding("utf8");
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\u0003") { process.stdout.write("\n"); process.exit(1); }
        if (ch === "\r" || ch === "\n") {
          input.off("data", onData); input.setRawMode(false); input.pause();
          process.stdout.write("\n");
          return resolve(text);
        }
        if (ch === "\u007f" || ch === "\b") { if (text) { text = text.slice(0, -1); if (!hidden) process.stdout.write("\b \b"); } }
        else { text += ch; if (!hidden) process.stdout.write(ch); }
      }
    };
    input.on("data", onData);
  });
}

async function main() {
  if (!process.stdin.isTTY) throw new Error("Run this in a terminal window, so you can type the password yourself.");
  const email = (await ask("Email: ")).trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That is not an email address.");
  const other = await db.user.findFirst({ where: { email: { not: email } } });
  if (other) throw new Error("Another owner already exists. This app has one owner.");
  const password = await ask("Password (at least 10 characters, hidden while you type): ", true);
  if (password.length < 10) throw new Error("Use at least 10 characters.");
  if ((await ask("Same password again: ", true)) !== password) throw new Error("The passwords don't match.");
  const passwordHash = await hashPassword(password);
  const user = await db.user.upsert({ where: { email }, create: { email, passwordHash }, update: { passwordHash } });
  await db.session.deleteMany({ where: { userId: user.id } });
  console.log("Owner saved. You can sign in now.");
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
