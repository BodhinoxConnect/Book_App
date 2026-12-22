import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { after, before, test } from "node:test";
import { db } from "../lib/db";

const cover = new Uint8Array(readFileSync("data/covers/a1-8.webp"));
const full = {
  title: " రహస్య  వాణి ", titleEnglish: "Rahasya Vani", author: "", authorEnglish: "", language: "te", category: "spiritual",
  publisher: "", volume: "Part 2", isbn: "12345", unsure: ["title", "author"],
};
let service: Server, cookie = "", asked: Record<string, never>[] = [];
let answer: { status: number; body: unknown };
const says = (text: string, stop_reason = "end_turn") => ({ status: 200, body: {
  id: "msg_1", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason, stop_sequence: null,
  content: text ? [{ type: "text", text }] : [], usage: { input_tokens: 1, output_tokens: 1 } } });
const read = async (signedIn = true) => {
  const r = await fetch(`${process.env.BASE_URL}/scan/read`, { method: "POST", headers: signedIn ? { cookie } : {}, body: cover, redirect: "manual" });
  return { status: r.status, body: await r.json().catch(() => null) };
};

before(async () => {
  service = createServer(async (request, response) => {
    let text = "";
    for await (const part of request) text += part;
    asked.push(JSON.parse(text));
    response.writeHead(answer.status, { "Content-Type": "application/json" }).end(JSON.stringify(answer.body));
  });
  await new Promise<void>((ready) => service.listen(3998, "127.0.0.1", ready));
  const token = randomBytes(16).toString("hex");
  const user = await db.user.create({ data: { email: "read@example.invalid", passwordHash: "00:00" } });
  await db.session.create({ data: { userId: user.id, expiresAt: new Date(Date.now() + 600_000), tokenHash: createHash("sha256").update(token).digest("hex") } });
  await db.book.create({ data: { title: "Category holder", category: "Spiritual" } });
  cookie = `book_session=${token}`;
});
after(async () => { service.closeAllConnections(); service.close(); await db.$disconnect(); });

test("a cover's details are tidied, and what can't be used is left empty", async () => {
  asked = []; answer = says(JSON.stringify(full));
  const { status, body } = await read();
  assert.equal(status, 200);
  assert.deepEqual(body, { ...full, title: "రహస్య వాణి", category: "Spiritual", isbn: "", unsure: ["title"] });
  const sent = JSON.stringify(asked[0]);
  assert.match(sent, /"media_type":"image\/jpeg"/);
  assert.match(sent, /Spiritual/);
  assert.match(sent, /"model":"claude-haiku-5-5"/);
  assert.doesNotMatch(sent, /fallbacks/); // there is no automatic backup for Haiku
});

test("a refused key, an unfinished answer and a wrong answer all give a clear message", async () => {
  answer = { status: 401, body: { type: "error", error: { type: "authentication_error", message: "invalid" } } };
  assert.match((await read()).body.problem, /key was refused/);
  answer = says("", "refusal");
  assert.match((await read()).body.problem, /couldn't be read/);
  answer = says("not json");
  assert.match((await read()).body.problem, /couldn't be read/);
});

test("signed-out visitors can't use the paid cover reading", async () => {
  asked = []; answer = says(JSON.stringify(full));
  assert.notEqual((await read(false)).status, 200);
  assert.equal(asked.length, 0);
});
