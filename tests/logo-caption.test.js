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
  assert.match(caption, /<img class="caption-logo" src="\/images\/97C3F823-24EA-4A9D-B4BA-84263463D9E5\.png" alt="Ambers Towing logo">/);
  assert.doesNotMatch(caption, /caption-mark/);
  assert.match(css, /\.caption-logo\{float:left;width:58px;height:36px;object-fit:contain;/);
});
