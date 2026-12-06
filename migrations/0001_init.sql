-- Dev404 applies each file in migrations/ once, in order, to the app's D1 database in the
-- preview, staging, and production (and tests/support/d1.js applies them in tests).
-- Never edit a migration once it has run: add the next file (0002_add_tags.sql) instead.
CREATE TABLE items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
