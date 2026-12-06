import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/worker.js";
import { createD1, createTestEnv } from "./support/d1.js";

const send = (env, path, init) => worker.fetch(new Request(new URL(path, "http://app.test"), init), env);
const postJson = (env, path, body) => send(env, path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

function photoForm({ type = "sell_car", fileName = "car.png", contentType = "image/png", bytes = [137, 80, 78, 71] } = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ type, name: "Taylor", contact: "taylor@example.com", year: "2016", make: "Toyota", model: "Corolla", mileage: "84000", condition: "Small dent", preferredContact: "Email", preferredTime: "Mornings" })) form.set(key, value);
  form.set("photos", new File([new Uint8Array(bytes)], fileName, { type: contentType }));
  return form;
}

test("customer reviews can be created and read across worker environments", async () => {
  const db = createD1();
  const created = await postJson(await createTestEnv({ db }), "/api/reviews", { name: "Ana Rivera", rating: 5, text: "Clear communication and helpful follow-up." });
  assert.equal(created.status, 201);
  const { review } = await created.json();
  assert.equal(review.name, "Ana Rivera");
  assert.equal(review.rating, 5);
  assert.ok(review.id);
  const list = await send(await createTestEnv({ db }), "/api/reviews");
  assert.equal(list.status, 200);
  const listedReview = (await list.json()).reviews[0];
  assert.equal(listedReview.id, review.id);
  assert.deepEqual(listedReview.photos, []);
});

test("review photos are stored with reviews and returned to later readers", async () => {
  const db = createD1();
  const env = await createTestEnv({ db });
  const form = new FormData();
  form.set("name", "Riley Park");
  form.set("rating", "5");
  form.set("text", "Helpful and clear communication.");
  form.append("photos", new File([new Uint8Array([137, 80, 78, 71])], "review.png", { type: "image/png" }));
  const created = await send(env, "/api/reviews", { method: "POST", body: form });
  assert.equal(created.status, 201);
  const result = await created.json();
  assert.equal(result.photoCount, 1);
  const persisted = await db.prepare("SELECT review_id, file_name, media_type, image_data FROM review_photos WHERE review_id = ?").bind(result.review.id).first();
  assert.equal(persisted.review_id, result.review.id);
  assert.equal(persisted.file_name, "review.png");
  assert.equal(persisted.media_type, "image/png");
  assert.deepEqual(persisted.image_data, [137, 80, 78, 71]);
  const later = await send(await createTestEnv({ db }), "/api/reviews");
  const review = (await later.json()).reviews[0];
  assert.equal(review.id, result.review.id);
  assert.equal(review.photos.length, 1);
  assert.match(review.photos[0].dataUrl, /^data:image\/png;base64,/);
});

test("review photos reject unsupported formats and oversized uploads", async () => {
  const env = await createTestEnv();
  const unsupported = new FormData();
  unsupported.set("name", "Casey");
  unsupported.set("rating", "4");
  unsupported.set("text", "A sufficiently long review.");
  unsupported.append("photos", new File(["image"], "image.gif", { type: "image/gif" }));
  const invalidType = await send(env, "/api/reviews", { method: "POST", body: unsupported });
  assert.equal(invalidType.status, 400);
  const tooLarge = new FormData();
  tooLarge.set("name", "Casey");
  tooLarge.set("rating", "4");
  tooLarge.set("text", "A sufficiently long review.");
  tooLarge.append("photos", new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.png", { type: "image/png" }));
  const oversized = await send(env, "/api/reviews", { method: "POST", body: tooLarge });
  assert.equal(oversized.status, 400);
  assert.equal(await env.DB.prepare("SELECT COUNT(*) AS count FROM reviews").first("count"), 0);
  assert.equal(await env.DB.prepare("SELECT COUNT(*) AS count FROM review_photos").first("count"), 0);
});

test("invalid reviews return 400 and are not persisted", async () => {
  const env = await createTestEnv();
  for (const body of [
    { name: "", rating: 5, text: "Helpful service" },
    { name: "Casey", rating: 6, text: "Helpful service" },
    { name: "Casey", rating: 2.5, text: "Helpful service" },
    { name: "Casey", rating: 4, text: "short" },
  ]) {
    const response = await postJson(env, "/api/reviews", body);
    assert.equal(response.status, 400);
    assert.ok((await response.json()).error);
  }
  assert.equal(await env.DB.prepare("SELECT COUNT(*) AS count FROM reviews").first("count"), 0);
});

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

test("optional vehicle photo is stored and associated with its car inquiry", async () => {
  const db = createD1();
  const response = await send(await createTestEnv({ db }), "/api/inquiries", { method: "POST", body: photoForm() });
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.equal(result.photoCount, 1);
  assert.equal(result.inquiry.type, "sell_car");
  const photo = await db.prepare("SELECT inquiry_id, file_name, media_type, image_data FROM inquiry_photos WHERE inquiry_id = ?").bind(result.inquiry.id).first();
  assert.equal(photo.inquiry_id, result.inquiry.id);
  assert.equal(photo.file_name, "car.png");
  assert.equal(photo.media_type, "image/png");
  assert.deepEqual(photo.image_data, [137, 80, 78, 71]);
  assert.equal(await db.prepare("SELECT COUNT(*) AS count FROM inquiry_photos").first("count"), 1);
});

test("photo uploads reject unsupported formats and non-car inquiry attachments", async () => {
  const env = await createTestEnv();
  const unsupported = await send(env, "/api/inquiries", { method: "POST", body: photoForm({ contentType: "image/gif", fileName: "car.gif" }) });
  assert.equal(unsupported.status, 400);
  const wrongType = await send(env, "/api/inquiries", { method: "POST", body: photoForm({ type: "tow" }) });
  assert.equal(wrongType.status, 400);
  assert.equal(await env.DB.prepare("SELECT COUNT(*) AS count FROM inquiries").first("count"), 0);
});

test("junk-car callback inquiry persists across worker environments", async () => {
  const db = createD1();
  const response = await postJson(await createTestEnv({ db }), "/api/inquiries", {
    type: "sell_car", name: "Sam Rivera", contact: "555-123-4567", message: "Junk car callback request",
  });
  assert.equal(response.status, 201);
  const { inquiry } = await response.json();
  assert.equal(inquiry.type, "sell_car");
  assert.equal(inquiry.name, "Sam Rivera");
  const persisted = await db.prepare("SELECT type, name, contact, message FROM inquiries WHERE id = ?").bind(inquiry.id).first();
  assert.deepEqual(persisted, { type: "sell_car", name: "Sam Rivera", contact: "555-123-4567", message: "Junk car callback request" });
});

test("invalid inquiries return 400 and create no rows", async () => {
  const env = await createTestEnv();
  const invalidBodies = [
    {},
    { type: "other", name: "Sam", contact: "555-1234" },
    { type: "tow", name: "", contact: "555-1234" },
    { type: "tow", name: "Sam", contact: "" },
    { type: "sell_car", name: "Sam", contact: "12" },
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
