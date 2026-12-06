import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";

// Dev404 hosting contract (kairos.fullstack.json): one bundled Worker module
// (dist/worker.js) plus a static assets directory (dist/public).
await rm("dist", { recursive: true, force: true });
await mkdir("dist/public", { recursive: true });
await cp("public", "dist/public", { recursive: true });

const shared = { bundle: true, format: "esm", target: "es2022", logLevel: "warning" };
await build({
  ...shared,
  entryPoints: ["src/worker.js"],
  outfile: "dist/worker.js",
  platform: "neutral",
  conditions: ["workerd", "worker", "browser"],
  mainFields: ["module", "main"],
});
await build({
  ...shared,
  entryPoints: ["src/client/main.js"],
  outfile: "dist/public/app.js",
  platform: "browser",
  minify: true,
});
