const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

const readJson = request => request.json().catch(() => null);

// API routes: "METHOD /path" -> handler(request, env, ctx).
// /api/items is an example D1 resource (table in migrations/0001_init.sql), covered by
// tests/worker.test.js; replace it (and its table and tests) with the app's real resources.
const routes = {
  // Reading the migrations table proves the database is reachable and migrated, so a deploy
  // whose migrations did not apply cannot pass the health check.
  "GET /api/health": async (request, env) => {
    await env.DB.prepare("SELECT COUNT(*) AS applied FROM _dev404_migrations").first();
    return json({ ok: true });
  },
  "GET /api/items": async (request, env) => {
    const { results } = await env.DB.prepare("SELECT id, text, created_at FROM items ORDER BY id").all();
    return json({ items: results });
  },
  "POST /api/items": async (request, env) => {
    const body = await readJson(request);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 200) return json({ error: "text must be 1-200 characters." }, 400);
    const item = await env.DB.prepare("INSERT INTO items (text) VALUES (?) RETURNING id, text, created_at").bind(text).first();
    return json({ item }, 201);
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
