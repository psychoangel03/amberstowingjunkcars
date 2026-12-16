import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../public/styles.css", import.meta.url), "utf8");
const client = await readFile(new URL("../src/client/main.js", import.meta.url), "utf8");

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const links = [...html.matchAll(/<a\b[^>]*href="#([^"]+)"[^>]*>/g)].map(match => match[1]);

test("homepage is focused on junk-car inquiries and related towing only", () => {
  const requestedHeadline = "Need to Sell your junk car? We pay cash $200+ !";
  assert.match(html, /Need to Sell your junk car\? We pay cash \$200\+ !/);
  assert.ok(client.includes(`headline: '${requestedHeadline}'`), "English language-switcher headline matches homepage");
  assert.match(html, /junk-car inquiries and related towing assistance/);
  assert.match(html, /Sell Your Junk Car/);
  assert.match(html, /Towing Assistance/);
  assert.match(html, /Contact Us/);
  assert.match(html, /Los Angeles/);
  assert.match(html, /San Fernando/);
  assert.match(html, /Lancaster/);
  assert.match(client, /Ambers Towing recibe consultas para vender autos chatarra\. Servicio en Los Ángeles, Lancaster, San Fernando y San Francisco\./);
  assert.match(client, /Ubicaciones de servicio: Los Ángeles, Lancaster, San Fernando y San Francisco/);
  assert.doesNotMatch(client, /Santa Bárbara|Santa Barbara/);
  assert.match(html, /San Francisco/);
  assert.match(html, /hero-work-trucks/);
  assert.match(html, /\/images\/04617C43-3DF0-4D2B-93BB-07E9DBE42B1A\.png/);
  assert.match(html, /\/images\/D8D9051B-46A9-4722-A3E4-A476EE8C4D5B\.jpeg/);
  assert.doesNotMatch(html, /accident assistance|cars for sale|new or used/i);
  assert.match(html, /Need to Sell your junk car\? We pay cash \$200\+ !/);
  assert.doesNotMatch(html, /24\/7|free pickup|instant offer|same day cash|\$250|As low as \$500!/i);
});

test("all in-page links resolve and navigation offers the core actions", () => {
  assert.ok(links.length >= 10);
  for (const target of links) assert.ok(ids.has(target), `Missing destination #${target}`);
  assert.match(html, /href="#contact"[^>]*>Sell Your Junk Car/);
  assert.match(html, /href="#towing"[^>]*>Towing Help/);
  assert.match(html, /href="#contact"[^>]*>Contact/);
});

test("visible social section links TikTok and Facebook icons and labels to supplied destinations", () => {
  assert.match(html, /<section class="social-section section-wrap" id="socials"/);
  const socialLink = className => {
    const start = html.indexOf(`class="social-link ${className}"`);
    assert.notEqual(start, -1, `${className} anchor exists`);
    const end = html.indexOf("</a>", start);
    assert.notEqual(end, -1, `${className} anchor closes`);
    return html.slice(start, end);
  };

  const tiktok = socialLink("social-tiktok");
  assert.match(tiktok, /href="https:\/\/www\.tiktok\.com\/@cubbys\.77\?is_from_webapp=1&amp;sender_device=pc"/);
  assert.match(tiktok, /<svg\b/);
  assert.match(tiktok, /<strong>@cubbys\.77<\/strong>/);
  assert.match(tiktok, /target="_blank"/);
  assert.match(tiktok, /rel="noopener noreferrer"/);

  const facebook = socialLink("social-facebook");
  assert.match(facebook, /href="https:\/\/www\.facebook\.com\/omar\.corona\.9465177"/);
  assert.match(facebook, /<svg\b/);
  assert.match(facebook, /<strong>@omar\.corona\.9465177<\/strong>/);
  assert.match(facebook, /target="_blank"/);
  assert.match(facebook, /rel="noopener noreferrer"/);
});

test("contact form asks only for name and phone and submits a junk-car inquiry", () => {
  const form = html.match(/<form class="inquiry-form contact-form reveal"[\s\S]*?<\/form>/)?.[0];
  assert.ok(form, "contact inquiry form exists");
  assert.match(form, /name="name"/);
  assert.match(form, /name="contact" type="tel"/);
  assert.doesNotMatch(form, /name="(message|type|year|make|model|photos|preferredContact)"/);
  assert.match(form, /aria-live="polite"/);
  assert.match(client, /type: "sell_car"/);
  assert.match(client, /fetch\("\/api\/inquiries"/);
  assert.match(client, /Ambers Towing will follow up using the phone number/);
});

test("customers can submit reviews and choose English or Spanish", () => {
  assert.match(html, /id="review-list"/);
  assert.match(html, /id="review-form"/);
  assert.match(html, /name="rating"/);
  assert.match(html, /name="text"/);
  assert.match(html, /data-language="en"/);
  assert.match(html, /data-language="es"/);
  assert.match(html, /Se Habla Espanol/);
  assert.match(html, /name="photos" accept="image\/\*" multiple/);
  assert.match(html, /name="photos" accept="image\/\*" capture="environment"/);
  assert.match(html, /Choose from files or gallery/);
  assert.match(html, /Take a photo/);
  assert.match(html, /97C3F823-24EA-4A9D-B4BA-84263463D9E5\.png/);
  assert.equal((html.match(/href="tel:\+18184928685"/g) || []).length, 3);
  assert.match(client, /Se Habla Espanol/);
  assert.match(client, /Se Habla Espanol/);
  assert.match(client, /hero:.*Se Habla Espanol/s);
  assert.match(client, /fetch\("\/api\/reviews"\)/);
  assert.match(client, /review\.photos\?\.length/);
  assert.match(client, /fetch\("\/api\/reviews", \{ method: "POST", body:/);
  assert.match(client, /localStorage\.setItem\("ambers-language"/);
  assert.match(client, /¿Necesitas vender tu/);
  assert.match(client, /const spanishCopy = \{/);
  assert.match(client, /const originalText = new WeakMap\(\)/);
  assert.match(client, /const key = original\.trim\(\)/);
  assert.match(client, /selected === "en" \|\| node\.parentElement\.closest/);
  assert.match(client, /document\.querySelectorAll\(`\[\$\{attribute\}\]`\)/);
  for (const phrase of ["Cómo funciona", "Área de servicio", "Vende tu auto chatarra", "Ayuda de remolque", "Hablemos de tu", "Asistencia de remolque", "Los Ángeles", "Número de teléfono", "Solicitar una llamada", "Saltar al contenido"]) {
    assert.ok(client.includes(phrase), `Missing Spanish site translation: ${phrase}`);
  }
  assert.match(client, /document\.title = selected === "es"/);
  assert.match(client, /document\.documentElement\.lang = selected/);
  assert.match(client, /originalText\.get\(node\)/);
});

test("black red white palette and responsive reduced-motion rules are present", () => {
  assert.match(css, /--ink:#111/);
  assert.match(css, /--amber:#df1f26/);
  assert.match(css, /--paper:#fff/);
  assert.match(css, /\.brand-logo\{display:block/);
  assert.match(css, /\.site-header>\.brand\{order:3;margin-left:auto\}/);
  assert.match(css, /\.review-card-photos img/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(max-width:420px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /\.menu-toggle\{display:block/);
  assert.match(css, /min-height:48px/);
});
