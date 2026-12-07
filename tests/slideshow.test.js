import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("homepage hero slideshow starts with white truck and includes supplied vehicle photos", async () => {
  const html = await read("../public/index.html");
  const css = await read("../public/styles.css");
  const slides = [...html.matchAll(/class="hero-slide(?: is-active)?" src="([^"]+)"/g)].map(match => match[1]);

  assert.equal(slides[0], "/images/D8D9051B-46A9-4722-A3E4-A476EE8C4D5B.jpeg");
  assert.equal(slides.length, 5);
  assert.ok(slides.includes("/images/IMG_6836.jpeg"), "the blue truck remains in the slideshow");
  for (const src of slides) {
    const imagePath = new URL(`../public${src}`, import.meta.url);
    await readFile(imagePath);
  }
  assert.match(css, /\.image-frame\.hero-slideshow \.hero-slide\{[^}]*opacity:0;[^}]*transition:opacity 1\.8s ease-in-out/);
  assert.match(css, /\.image-frame\.hero-slideshow \.hero-slide\.is-active\{opacity:1\}/);
});

test("hero slideshow rotates slowly and honors reduced-motion preferences", async () => {
  const js = await read("../src/client/main.js");
  assert.match(js, /const heroSlides = \[\.\.\.document\.querySelectorAll\("\.hero-slideshow \.hero-slide"\)\]/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /window\.setInterval\([\s\S]*?\}, 6500\)/);
  assert.match(js, /heroSlides\[activeSlide\]\.classList\.remove\("is-active"\)[\s\S]*?heroSlides\[activeSlide\]\.classList\.add\("is-active"\)/);
});
