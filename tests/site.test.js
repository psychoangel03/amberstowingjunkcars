import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../public/styles.css", import.meta.url), "utf8");
const client = await readFile(new URL("../src/client/main.js", import.meta.url), "utf8");

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const links = [...html.matchAll(/<a\b[^>]*href="#([^"]+)"[^>]*>/g)].map(match => match[1]);

test("homepage explains the four business services and presents primary actions", () => {
  assert.match(html, /Need to sell your\s*<em>junk car\?/);
  assert.match(html, /We pay same day cash—as low as \$250/);
  assert.match(html, /buys cars directly from their owners/);
  assert.match(html, /provides towing and accident assistance/);
  assert.match(html, /Ambers Towing sells cars too/);
  assert.match(html, /Sell Us Your Car/);
  assert.match(html, /Request Emergency Towing/);
  assert.match(html, /Contact Us/);
  assert.match(html, /Owner: add phone number/);
  assert.match(html, /Owner: add email address/);
  assert.match(html, /Owner: add business hours/);
  assert.match(html, /Owner: add service area or address/);
  assert.doesNotMatch(html, /24\/7|free pickup|instant offer/i);
});

test("navigation and service actions point to existing destinations", () => {
  assert.ok(links.length > 15);
  for (const target of links) assert.ok(ids.has(target), `Missing destination #${target}`);
  for (const target of ["sell", "tow", "contact"]) {
    assert.match(html, new RegExp(`href="#${target}"`));
  }
  assert.match(html, /data-inquiry="tow"/);
  assert.match(html, /data-inquiry="accident"/);
  assert.match(html, /data-inquiry="general"/);
});

test("car sale and contact forms collect appropriate details with accessible status", () => {
  for (const field of ["name", "contact", "year", "make", "model", "mileage", "condition", "preferredContact", "preferredTime"]) {
    assert.match(html, new RegExp(`name="${field}"`), `Missing ${field} form field`);
  }
  assert.match(html, /<form class="inquiry-form reveal" data-form-type="sell_car" id="car-form">/);
  assert.match(html, /name="type"/);
  assert.match(html, /name="photos" type="file" accept="image\/jpeg,image\/png,image\/webp" multiple/);
  assert.match(html, /optional, up to 3 images · 2 MB each/);
  assert.match(client, /new FormData\(form\)/);
  assert.match(html, /aria-live="polite"/);
  assert.match(client, /fetch\("\/api\/inquiries"/);
  assert.match(client, /Thanks for reaching out/);
  assert.match(client, /showError\(form/);
});

test("responsive layout and motion preferences are present", () => {
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(max-width:420px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /\.menu-toggle\{display:block/);
  assert.match(css, /min-height:48px/);
});
