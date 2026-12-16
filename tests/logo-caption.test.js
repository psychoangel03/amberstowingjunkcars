import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('work-truck caption uses supplied Ambers Towing logo sized to fit', async () => {
  const [html, css] = await Promise.all([
    readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../public/styles.css', import.meta.url), 'utf8'),
  ]);
  const caption = html.match(/<div class="image-caption">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(caption, 'hero work-truck caption exists');
  assert.match(caption, /<img class="caption-logo" src="\/images\/97C3F823-24EA-4A9D-B4BA-84263463D9E5\.png" alt="Ambers Towing logo"><span>OUR WORK TRUCKS<br><b>READY TO HELP\.<\/b><\/span>/);
  assert.doesNotMatch(caption, /caption-mark|boxed A/);
  assert.match(css, /\.caption-logo\{display:block;flex:0 0 152px;width:152px;height:60px;max-width:152px;object-fit:contain;object-position:center;/);
  assert.match(css, /\.image-frame\.hero-work-trucks\{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:minmax\(0,1fr\) 72px;/);
  assert.match(css, /\.image-frame\.hero-work-trucks\{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:minmax\(0,1fr\) 56px;/);
  assert.match(css, /\.image-caption\{position:static;[^}]*grid-column:1\/-1;grid-row:2;/);
  assert.match(css, /\.image-frame\.hero-work-trucks:after\{display:none/);
});
