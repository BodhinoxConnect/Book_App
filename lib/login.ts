import { db } from "./db";
import { hashPassword, verifyPassword } from "./password";

const WINDOW_MS = 15 * 60_000;
const PER_IP = 8;
const PER_EMAIL = 40; // higher, so a stranger can't easily lock the owner out

let dummy: Promise<string> | undefined;

/** Checks a sign-in and counts failures. Returns the user id, or a message to show. */
export async function checkLogin(emailInput: string, password: string, ip: string) {
  const email = emailInput.trim().toLowerCase().slice(0, 200);
  const since = new Date(Date.now() - WINDOW_MS);
  await db.loginAttempt.deleteMany({ where: { at: { lt: since } } });
  const [byIp, byEmail] = await Promise.all([
    db.loginAttempt.count({ where: { ip } }),
    db.loginAttempt.count({ where: { email } }),
  ]);
  if (byIp >= PER_IP || byEmail >= PER_EMAIL)
    return { error: "Too many attempts. Wait 15 minutes and try again." };

  // Counted before the slow check, so parallel guesses can't slip past the limit.
  const attempt = await db.loginAttempt.create({ data: { email, ip } });
  const user = await db.user.findUnique({ where: { email } });
  dummy ??= hashPassword("unused");
  const ok = await verifyPassword(password.slice(0, 500), user?.passwordHash ?? (await dummy));
  if (!user || !ok) return { error: "Wrong email or password." };
  await db.loginAttempt.deleteMany({ where: { id: attempt.id } });
  return { userId: user.id };
}
