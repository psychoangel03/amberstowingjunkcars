import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("homepage hero showcases both supplied work truck photos beside the headline", async () => {
  const html = await read("../public/index.html");
  const css = await read("../public/styles.css");
  assert.doesNotMatch(html, /hero-slideshow|hero-slide/, "the old homepage slideshow is removed");
  const hero = html.match(/<div class="image-frame hero-work-trucks">([\s\S]*?)<div class="image-caption">/);
  assert.ok(hero, "work truck photo panel appears in the homepage hero");
  const photos = [...hero[1].matchAll(/<img\b[^>]*src="([^"]+)"[^>]*alt="([^"]+)"/g)];
  assert.deepEqual(photos.map(match => match[1]), [
    "/images/04617C43-3DF0-4D2B-93BB-07E9DBE42B1A.png",
    "/images/D8D9051B-46A9-4722-A3E4-A476EE8C4D5B.jpeg"
  ]);
  assert.match(hero[1], /blue work truck/i);
  assert.match(hero[1], /white work truck/i);
  for (const [, src] of photos) await readFile(new URL(`../public${src}`, import.meta.url));
  assert.match(css, /\.image-frame\.hero-work-trucks\{display:grid;grid-template-columns:1fr 1fr/);
});
