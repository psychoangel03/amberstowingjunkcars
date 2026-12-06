import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/worker.js";
import { createD1, createTestEnv } from "./support/d1.js";

// Drive the real Worker in-process. createTestEnv() gives env.DB (SQLite with the D1 API
// and every migration in migrations/ applied) and env.ASSETS (files from public/).
const send = (env, path, init) => worker.fetch(new Request(new URL(path, "http://app.test"), init), env);
const postJson = (env, path, body) => send(env, path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

test("health endpoint responds", async () => {
  const response = await send(await createTestEnv(), "/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test("non-API paths are served from static assets", async () => {
  const response = await send(await createTestEnv(), "/");
  assert.equal(response.status, 200);
  assert.match(await response.text(), /<html/i);
});

// The data-test pattern for every feature that writes: create, read it back through a
// fresh env on the same database (as a later request would), and reject invalid input.
test("a created item is stored in D1 and read back by a later request", async () => {
  const db = createD1();
  const created = await postJson(await createTestEnv({ db }), "/api/items", { text: "  Water the plants " });
  assert.equal(created.status, 201);
  const { item } = await created.json();
  assert.equal(item.text, "Water the plants");
  assert.ok(item.id);

  const listed = await send(await createTestEnv({ db }), "/api/items");
  assert.equal(listed.status, 200);
  assert.deepEqual((await listed.json()).items.map(({ id, text }) => ({ id, text })), [{ id: item.id, text: "Water the plants" }]);
});

test("invalid items are rejected with 400 and nothing is stored", async () => {
  const env = await createTestEnv();
  for (const body of [{}, { text: "   " }, { text: "x".repeat(201) }]) {
    const response = await postJson(env, "/api/items", body);
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.match((await response.json()).error, /text/);
  }
  const malformed = await send(env, "/api/items", { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
  assert.equal(malformed.status, 400);
  assert.deepEqual((await (await send(env, "/api/items")).json()).items, []);
});
