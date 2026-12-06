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

test("sample reviews show names and star ratings with clear fictional labels", () => {
  assert.match(html, /fictional placeholders for layout preview only/);
  assert.match(html, /Sample review · Jordan M\./);
  assert.match(html, /Sample review · Casey R\./);
  assert.match(html, /★★★★★/);
  assert.match(html, /★★★★☆/);
  assert.match(html, /SAMPLE — NOT A REAL REVIEW/);
});
