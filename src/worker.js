const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

const readJson = request => request.json().catch(() => null);
const clean = (value, max = 1000) => typeof value === "string" ? value.trim().slice(0, max) : "";
const inquiryTypes = new Set(["sell_car"]);
const cleanReviewName = value => clean(value, 80);
const cleanReviewText = value => clean(value, 1200);
const bytesToBase64 = value => {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value || []);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  return btoa(binary);
};

const routes = {
  "GET /api/health": async (request, env) => {
    await env.DB.prepare("SELECT COUNT(*) AS applied FROM _dev404_migrations").first();
    return json({ ok: true });
  },
  "GET /api/reviews": async (request, env) => {
    const result = await env.DB.prepare("SELECT id, name, rating, review_text AS text, created_at FROM reviews ORDER BY created_at DESC, rowid DESC LIMIT 100").all();
    const reviews = await Promise.all(result.results.map(async review => {
      const photos = await env.DB.prepare("SELECT id, media_type, image_data FROM review_photos WHERE review_id = ? ORDER BY rowid").bind(review.id).all();
      return { ...review, photos: photos.results.map(photo => ({ id: photo.id, dataUrl: `data:${photo.media_type};base64,${bytesToBase64(photo.image_data)}` })) };
    }));
    return json({ reviews });
  },
  "POST /api/reviews": async (request, env) => {
    let body;
    let photos = [];
    if (request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data")) {
      const declaredLength = Number(request.headers.get("content-length") || 0);
      if (declaredLength > 5.5 * 1024 * 1024) return json({ error: "Review and photo uploads must total 5 MB or less." }, 413);
      let form;
      try { form = await request.formData(); } catch { return json({ error: "Send a valid review form." }, 400); }
      body = { name: form.get("name"), rating: form.get("rating"), text: form.get("text") };
      if (Object.values(body).some(value => typeof value !== "string")) return json({ error: "Review fields must be text." }, 400);
      photos = form.getAll("photos").filter(value => typeof value !== "string" && value.size > 0);
    } else {
      body = await readJson(request);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Send a valid review." }, 400);
    const name = cleanReviewName(body.name);
    const text = cleanReviewText(body.text);
    const rating = Number(body.rating);
    if (!name) return json({ error: "Please enter your name." }, 400);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json({ error: "Choose a rating from 1 to 5 stars." }, 400);
    if (text.length < 8) return json({ error: "Please write at least 8 characters." }, 400);
    if (photos.length > 3) return json({ error: "Please attach no more than 3 photos." }, 400);
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    let totalBytes = 0;
    for (const photo of photos) {
      if (!allowedTypes.has(photo.type)) return json({ error: "Photos must be JPEG, PNG, or WebP images." }, 400);
      if (photo.size > 2 * 1024 * 1024) return json({ error: "Each photo must be 2 MB or smaller." }, 400);
      totalBytes += photo.size;
    }
    if (totalBytes > 5 * 1024 * 1024) return json({ error: "Photos must total 5 MB or less." }, 400);
    const id = crypto.randomUUID();
    const statements = [env.DB.prepare("INSERT INTO reviews (id, name, rating, review_text) VALUES (?, ?, ?, ?)").bind(id, name, rating, text)];
    for (const photo of photos) statements.push(env.DB.prepare("INSERT INTO review_photos (id, review_id, file_name, media_type, image_data) VALUES (?, ?, ?, ?, ?)").bind(crypto.randomUUID(), id, clean(photo.name, 160) || "review-photo", photo.type, new Uint8Array(await photo.arrayBuffer())));
    await env.DB.batch(statements);
    const review = await env.DB.prepare("SELECT id, name, rating, review_text AS text, created_at FROM reviews WHERE id = ?").bind(id).first();
    return json({ review: { ...review, photos: [] }, photoCount: photos.length }, 201);
  },
  "POST /api/inquiries": async (request, env) => {
    let body;
    let photos = [];
    if (request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data")) {
      const declaredLength = Number(request.headers.get("content-length") || 0);
      if (declaredLength > 5.5 * 1024 * 1024) return json({ error: "Inquiry and photo uploads must total 5 MB or less." }, 413);
      let form;
      try {
        form = await request.formData();
      } catch {
        return json({ error: "Send a valid inquiry form." }, 400);
      }
      const textFields = ["type", "name", "contact", "message", "preferredContact", "preferredTime", "year", "make", "model", "mileage", "condition"];
      body = Object.fromEntries(textFields.map(key => {
        const value = form.get(key);
        return [key, value === null ? "" : value];
      }));
      body.vehicle = { year: body.year, make: body.make, model: body.model, mileage: body.mileage, condition: body.condition };
      photos = form.getAll("photos").filter(value => typeof value !== "string" && value.size > 0);
      for (const key of ["type", "name", "contact", "message", "preferredContact", "preferredTime", "year", "make", "model", "mileage", "condition"]) {
        const value = form.get(key);
        if (value !== null && typeof value !== "string") return json({ error: "Inquiry fields must be text." }, 400);
      }
      if (photos.length > 3) return json({ error: "Please attach no more than 3 photos." }, 400);
      const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
      let totalBytes = 0;
      for (const photo of photos) {
        if (!allowedTypes.has(photo.type)) return json({ error: "Photos must be JPEG, PNG, or WebP images." }, 400);
        if (photo.size > 2 * 1024 * 1024) return json({ error: "Each photo must be 2 MB or smaller." }, 400);
        totalBytes += photo.size;
      }
      if (totalBytes > 5 * 1024 * 1024) return json({ error: "Photos must total 5 MB or less." }, 400);
    } else {
      body = await readJson(request);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Send a valid inquiry." }, 400);
    const type = clean(body.type, 20);
    const name = clean(body.name, 120);
    const contact = clean(body.contact, 200);
    const message = clean(body.message, 2000);
    if (!inquiryTypes.has(type)) return json({ error: "Please submit a junk-car inquiry." }, 400);
    if (!name) return json({ error: "Please enter your name." }, 400);
    if (!contact || contact.length < 5 || !/[a-zA-Z0-9]/.test(contact)) return json({ error: "Please enter a phone number or email address." }, 400);
    if (body.message !== undefined && typeof body.message !== "string") return json({ error: "Message must be text." }, 400);
    const vehicle = body.vehicle && typeof body.vehicle === "object" && !Array.isArray(body.vehicle) ? body.vehicle : {};
    const preferredContact = clean(body.preferredContact, 40);
    const preferredTime = clean(body.preferredTime, 120);
    if (body.preferredContact !== undefined && typeof body.preferredContact !== "string") return json({ error: "Preferred contact must be text." }, 400);
    if (body.preferredTime !== undefined && typeof body.preferredTime !== "string") return json({ error: "Preferred time must be text." }, 400);
    for (const key of ["year", "make", "model", "mileage", "condition"]) {
      if (vehicle[key] !== undefined && typeof vehicle[key] !== "string" && typeof vehicle[key] !== "number") {
        return json({ error: "Vehicle details must be text." }, 400);
      }
    }
    const values = ["year", "make", "model", "mileage", "condition"].map(key => clean(String(vehicle[key] ?? ""), 120));

    if (photos.length && type !== "sell_car") return json({ error: "Photos can only be attached to a junk-car inquiry." }, 400);
    const id = crypto.randomUUID();
    let inquiry;
    if (photos.length) {
      const statements = [env.DB.prepare(`INSERT INTO inquiries
        (id, type, name, contact, message, vehicle_year, vehicle_make, vehicle_model, vehicle_mileage, vehicle_condition, preferred_contact, preferred_time)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(id, type, name, contact, message, ...values, preferredContact, preferredTime)];
      for (const photo of photos) {
        statements.push(env.DB.prepare(`INSERT INTO inquiry_photos
          (id, inquiry_id, file_name, media_type, image_data) VALUES (?, ?, ?, ?, ?)`)
          .bind(crypto.randomUUID(), id, clean(photo.name, 160) || "vehicle-photo", photo.type, new Uint8Array(await photo.arrayBuffer())));
      }
      await env.DB.batch(statements);
      inquiry = { id, type, name, contact };
    } else {
      inquiry = await env.DB.prepare(`INSERT INTO inquiries
        (id, type, name, contact, message, vehicle_year, vehicle_make, vehicle_model, vehicle_mileage, vehicle_condition, preferred_contact, preferred_time)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id, type, name, contact, created_at`)
        .bind(id, type, name, contact, message, ...values, preferredContact, preferredTime).first();
    }
    return json({ ok: true, inquiry, photoCount: photos.length }, 201);
  },
};

const serveAssets = (request, env) => env.ASSETS.fetch(request);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return serveAssets(request, env);
    const handler = routes[`${request.method} ${url.pathname}`];
    if (!handler) return json({ error: "Not found" }, 404);
    try {
      return await handler(request, env, ctx);
    } catch (error) {
      console.error(error);
      return json({ error: "Something went wrong." }, 500);
    }
  },
};
