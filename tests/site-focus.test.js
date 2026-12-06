import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");

test("site stays focused on junk-car inquiries with secondary related towing", () => {
  assert.match(html, /Junk car pickup inquiries/);
  assert.match(html, /Need to sell your\s*<em>junk car\?/);
  assert.match(html, /RELATED TOWING HELP/);
  assert.match(html, /Towing assistance is available for junk-car inquiries/);
  assert.doesNotMatch(html, /accident assistance/i);
  assert.doesNotMatch(html, /cars for sale|inventory to browse|new or used car/i);
});

test("customer reviews are writable and publicly listed without fabricated endorsements", () => {
  assert.match(html, /id="review-list"/);
  assert.match(html, /id="review-form"/);
  assert.match(html, /name="rating"/);
  assert.match(html, /name="text"/);
  assert.doesNotMatch(html, /Sample review|fictional placeholders|SAMPLE — NOT A REAL REVIEW/);
});
