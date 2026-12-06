const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

const readJson = request => request.json().catch(() => null);
const clean = (value, max = 1000) => typeof value === "string" ? value.trim().slice(0, max) : "";
const inquiryTypes = new Set(["sell_car", "tow", "accident", "general"]);

const routes = {
  "GET /api/health": async (request, env) => {
    await env.DB.prepare("SELECT COUNT(*) AS applied FROM _dev404_migrations").first();
    return json({ ok: true });
  },
  "POST /api/inquiries": async (request, env) => {
    const body = await readJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Send a valid inquiry." }, 400);
    const type = clean(body.type, 20);
    const name = clean(body.name, 120);
    const contact = clean(body.contact, 200);
    const message = clean(body.message, 2000);
    if (!inquiryTypes.has(type)) return json({ error: "Choose a valid reason for contacting us." }, 400);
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
    if (type === "sell_car" && (!values[0] || !values[1] || !values[2])) {
      return json({ error: "Please include the vehicle year, make, and model." }, 400);
    }
    const id = crypto.randomUUID();
    const inquiry = await env.DB.prepare(`INSERT INTO inquiries
      (id, type, name, contact, message, vehicle_year, vehicle_make, vehicle_model, vehicle_mileage, vehicle_condition, preferred_contact, preferred_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id, type, name, contact, created_at`)
      .bind(id, type, name, contact, message, ...values, preferredContact, preferredTime).first();
    return json({ ok: true, inquiry }, 201);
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
