// Cloudflare D1 for node --test: an in-memory SQLite database with the D1 binding API
// (prepare().bind().first/all/run/raw, batch, exec, RETURNING, meta.changes/last_row_id),
// so tests drive the real Worker through worker.fetch(new Request(...), env).
//
//   const env = await createTestEnv();            // fresh database with the app's schema
//   const db = createD1();                        // or share one database between env
//   const a = await createTestEnv({ db });        // handles to prove data persists across
//   const b = await createTestEnv({ db });        // requests, like two Worker isolates
//
// The schema is the app's own, applied as Dev404 hosting applies it: a root schema.sql,
// then every migration file in kairos.fullstack.json "migrationsDir" (NNNN_name.sql) in
// order, each once, recorded in _dev404_migrations. A legacy src/db.js ensureSchema(db)
// replaces schema.sql. Pass the schema option (SQL text, an array of statements, or
// async (db) => {}) to use a schema of the test's own instead.
// Test-only: needs Node 22.13+ (node:sqlite); never import it from src/.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";

let sqlite;
try {
  sqlite = await import("node:sqlite");
} catch (error) {
  throw new Error("tests/support/d1.js needs node:sqlite: use Node 22.13 or newer (Node 22.5-22.12: node --experimental-sqlite --test).", { cause: error });
}

const root = new URL("../../", import.meta.url);

function bindValue(value) {
  if (value === undefined) throw new TypeError("D1_TYPE_ERROR: Type 'undefined' not supported for value 'undefined'");
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value === null || typeof value === "number" || typeof value === "bigint" || typeof value === "string") return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  throw new TypeError("D1_TYPE_ERROR: Type '" + typeof value + "' not supported");
}

// D1 returns plain objects, and BLOB columns as arrays of byte values.
function plainRow(row) {
  const result = {};
  for (const [key, value] of Object.entries(row)) result[key] = value instanceof Uint8Array ? Array.from(value) : value;
  return result;
}

function d1Error(error) {
  const message = error instanceof Error ? error.message : String(error);
  return new Error(message.startsWith("D1_") ? message : "D1_ERROR: " + message, { cause: error });
}

class D1PreparedStatement {
  #database;
  #sql;
  #params;

  constructor(database, sql, params = []) {
    this.#database = database;
    this.#sql = sql;
    this.#params = params;
  }

  bind(...values) {
    return new D1PreparedStatement(this.#database, this.#sql, values.map(bindValue));
  }

  execute() {
    const sqlite = this.#database.sqlite;
    let statement;
    try {
      statement = sqlite.prepare(this.#sql);
    } catch (error) {
      throw d1Error(error);
    }
    const returnsRows = typeof statement.columns === "function"
      ? statement.columns().length > 0
      : /^\s*(select|pragma|with|values|explain)\b|\breturning\b/i.test(this.#sql);
    try {
      if (returnsRows) {
        const results = statement.all(...this.#params).map(plainRow);
        const writes = /\breturning\b/i.test(this.#sql) || /^\s*(insert|update|delete|replace)\b/i.test(this.#sql);
        const { changes, id } = sqlite.prepare("SELECT changes() AS changes, last_insert_rowid() AS id").get();
        const changed = writes ? Number(changes) : 0;
        return { success: true, results, meta: { changes: changed, last_row_id: Number(id), changed_db: changed > 0, duration: 0, rows_read: results.length, rows_written: changed } };
      }
      const outcome = statement.run(...this.#params);
      const changed = Number(outcome.changes);
      return { success: true, results: [], meta: { changes: changed, last_row_id: Number(outcome.lastInsertRowid), changed_db: changed > 0, duration: 0, rows_read: 0, rows_written: changed } };
    } catch (error) {
      throw d1Error(error);
    }
  }

  async run() {
    return this.execute();
  }

  async all() {
    return this.execute();
  }

  async first(column) {
    const row = this.execute().results[0];
    if (!row) return null;
    if (column === undefined) return row;
    if (!(column in row)) throw new Error("D1_COLUMN_NOTFOUND: Column not found (" + column + ")");
    return row[column];
  }

  async raw(options = {}) {
    const { results } = this.execute();
    const rows = results.map(row => Object.values(row));
    return options.columnNames ? [Object.keys(results[0] ?? {}), ...rows] : rows;
  }
}

export class D1Database {
  constructor(path = ":memory:") {
    this.sqlite = new sqlite.DatabaseSync(path);
  }

  prepare(sql) {
    return new D1PreparedStatement(this, sql);
  }

  // Runs every statement in one transaction, like D1: all succeed or none apply.
  async batch(statements) {
    this.sqlite.exec("BEGIN");
    try {
      const results = statements.map(statement => statement.execute());
      this.sqlite.exec("COMMIT");
      return results;
    } catch (error) {
      this.sqlite.exec("ROLLBACK");
      throw error;
    }
  }

  async exec(sql) {
    try {
      this.sqlite.exec(sql);
    } catch (error) {
      throw d1Error(error);
    }
    return { count: sql.split(";").filter(part => part.trim()).length, duration: 0 };
  }

  withSession() {
    return Object.assign(Object.create(this), { getBookmark: () => null });
  }

  close() {
    if (this.sqlite.isOpen !== false) this.sqlite.close();
  }
}

export function createD1() {
  return new D1Database();
}

const prepared = new WeakSet();
const MIGRATION_FILE = /^(\d{4,6})_[A-Za-z0-9][A-Za-z0-9_-]{0,79}\.sql$/;

function migrationsDirectory() {
  const manifest = new URL("kairos.fullstack.json", root);
  if (!existsSync(manifest)) return null;
  const dir = JSON.parse(readFileSync(manifest, "utf8")).migrationsDir;
  return typeof dir === "string" && dir ? new URL(dir.replace(/\/*$/, "/"), root) : null;
}

// Applies each migration file not applied to this database yet, in order, atomically
// with its _dev404_migrations record. Returns the names applied.
export async function applyMigrations(db) {
  const directory = migrationsDirectory();
  if (!directory || !existsSync(directory)) return [];
  const numbers = new Map();
  const files = readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith(".sql")).map(entry => entry.name);
  for (const name of files) {
    const match = MIGRATION_FILE.exec(name);
    if (!match) throw new Error("Migration " + name + " needs a name like 0002_add_tags.sql.");
    const number = Number(match[1]);
    if (numbers.has(number)) throw new Error("Migrations " + numbers.get(number) + " and " + name + " share a number.");
    numbers.set(number, name);
  }
  db.sqlite.exec("CREATE TABLE IF NOT EXISTS _dev404_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, checksum TEXT NOT NULL, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
  const done = new Set(db.sqlite.prepare("SELECT name FROM _dev404_migrations").all().map(row => row.name));
  const applied = [];
  for (const [, name] of [...numbers].sort((a, b) => a[0] - b[0])) {
    if (done.has(name)) continue;
    const sql = readFileSync(new URL(name, directory), "utf8");
    db.sqlite.exec("BEGIN");
    try {
      db.sqlite.exec(sql);
      db.sqlite.prepare("INSERT INTO _dev404_migrations (name, checksum) VALUES (?, ?)").run(name, createHash("sha256").update(sql).digest("hex"));
      db.sqlite.exec("COMMIT");
    } catch (error) {
      if (db.sqlite.isTransaction !== false) { try { db.sqlite.exec("ROLLBACK"); } catch {} }
      throw new Error("Migration " + name + " failed: " + (error instanceof Error ? error.message : String(error)), { cause: error });
    }
    applied.push(name);
  }
  return applied;
}

async function applySchema(db, schema) {
  if (prepared.has(db)) return;
  prepared.add(db);
  if (typeof schema === "function") return schema(db);
  if (Array.isArray(schema)) return db.batch(schema.map(sql => db.prepare(sql)));
  if (typeof schema === "string") return db.exec(schema);
  const module = new URL("src/db.js", root);
  const ensureSchema = existsSync(module) ? (await import(module.href)).ensureSchema : undefined;
  const sql = new URL("schema.sql", root);
  if (typeof ensureSchema !== "function" && existsSync(sql)) await db.exec(readFileSync(sql, "utf8"));
  await applyMigrations(db);
  if (typeof ensureSchema === "function") await ensureSchema(db);
}

const contentTypes = { html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", svg: "image/svg+xml", png: "image/png", ico: "image/x-icon" };

// Serves public/ like the hosted ASSETS binding: / is index.html, unknown files are 404.
export function staticAssets(directory = new URL("public/", root)) {
  return {
    async fetch(request) {
      const pathname = decodeURIComponent(new URL(request.url).pathname);
      const file = new URL("." + (pathname.endsWith("/") ? pathname + "index.html" : pathname), directory);
      if (!file.href.startsWith(directory.href) || !existsSync(file)) return new Response("Not found", { status: 404 });
      const extension = file.pathname.split(".").pop();
      return new Response(readFileSync(file), { headers: { "content-type": contentTypes[extension] ?? "application/octet-stream" } });
    },
  };
}

// env for worker.fetch(request, env): DB with the app's schema applied, ASSETS, plus any
// extra bindings or vars passed in (for example { SESSION_SECRET: "test" }).
export async function createTestEnv(options = {}) {
  const { db = createD1(), schema, assets = staticAssets(), ...bindings } = options;
  await applySchema(db, schema);
  return { DB: db, ASSETS: assets, ...bindings };
}
