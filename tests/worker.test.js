import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/worker.js";
import { createD1, createTestEnv } from "./support/d1.js";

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

test("car-sale inquiry persists across worker environments", async () => {
  const db = createD1();
  const created = await postJson(await createTestEnv({ db }), "/api/inquiries", {
    type: "sell_car", name: "  Jo Rivera ", contact: "jo@example.com", message: "Scratches on the door",
    vehicle: { year: "2012", make: "Honda", model: "Civic", mileage: "120000", condition: "Runs, cosmetic damage" },
    preferredContact: "Text", preferredTime: "Afternoons",
  });
  assert.equal(created.status, 201);
  const { inquiry } = await created.json();
  assert.equal(inquiry.name, "Jo Rivera");
  assert.equal(inquiry.type, "sell_car");
  assert.ok(inquiry.id);
  const persisted = await db.prepare("SELECT * FROM inquiries WHERE id = ?").bind(inquiry.id).first();
  assert.equal(persisted.vehicle_make, "Honda");
  assert.equal(persisted.vehicle_mileage, "120000");
  assert.equal(persisted.preferred_time, "Afternoons");
  const freshEnvHealth = await send(await createTestEnv({ db }), "/api/health");
  assert.equal(freshEnvHealth.status, 200);
});

test("tow, accident and general inquiries are accepted", async () => {
  const env = await createTestEnv();
  for (const type of ["tow", "accident", "general"]) {
    const response = await postJson(env, "/api/inquiries", { type, name: "Sam", contact: "555-123-4567", message: "Please call" });
    assert.equal(response.status, 201, type);
    assert.equal((await response.json()).inquiry.type, type);
  }
});

test("invalid inquiries return 400 and create no rows", async () => {
  const env = await createTestEnv();
  const invalidBodies = [
    {},
    { type: "other", name: "Sam", contact: "555-1234" },
    { type: "tow", name: "", contact: "555-1234" },
    { type: "tow", name: "Sam", contact: "" },
    { type: "sell_car", name: "Sam", contact: "555-1234", vehicle: { year: "2000", make: "", model: "Car" } },
  ];
  for (const body of invalidBodies) {
    const response = await postJson(env, "/api/inquiries", body);
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.ok((await response.json()).error);
  }
  const malformed = await send(env, "/api/inquiries", { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
  assert.equal(malformed.status, 400);
  assert.equal(await env.DB.prepare("SELECT COUNT(*) AS count FROM inquiries").first("count"), 0);
});
