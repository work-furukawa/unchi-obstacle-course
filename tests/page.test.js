import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');

test('コピーライトは表示しない（タイトル画面にもページにもない）', () => {
  assert.doesNotMatch(html, /©|copyright/i);
  assert.doesNotMatch(css, /\.copyright/);
});

test('タイトルの左側にロゴを表示する（ロゴの画像ファイルがある）', () => {
  const title = html.match(/<section id="screen-title"[\s\S]*?<\/section>/)?.[0] ?? '';
  const row = title.match(/<div class="title-row">[\s\S]*?<\/div>/)?.[0] ?? '';
  // ロゴ → タイトル の順に並ぶ
  assert.match(row, /<img class="logo" src="img\/logo\.svg" alt="@艦長"[^>]*>\s*<h1>うんち障害物競争<\/h1>/);
  const svg = readFileSync(new URL('../img/logo.svg', import.meta.url), 'utf8');
  assert.match(svg, /^<svg /);
  assert.doesNotMatch(svg, /<script|on\w+=/i);
});

test('ロゴの線はタイトルと同じ色', () => {
  const titleColor = css.match(/\.screen h1 \{[^}]*color: (#[0-9a-f]{6})/i)?.[1];
  assert.ok(titleColor, 'タイトルの色が見つからない');
  const svg = readFileSync(new URL('../img/logo.svg', import.meta.url), 'utf8');
  assert.match(svg, new RegExp(`<rect [^>]*fill="${titleColor}" mask="url\\(#m\\)"`, 'i'));
});

test('README に PC とスマホのアイコンを表示する（アイコンのファイルがある）', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  assert.match(readme, /\| <img src="img\/icon-pc\.svg" width="72" alt=""> \| <img src="img\/icon-phone\.svg" width="72" alt=""> \|\n\|:---:\|:---:\|\n\| PC \| スマホ（横向き） \|/);
  for (const f of ['icon-pc.svg', 'icon-phone.svg']) {
    const svg = readFileSync(new URL(`../img/${f}`, import.meta.url), 'utf8');
    assert.match(svg, /^<svg /);
    assert.doesNotMatch(svg, /<script|on\w+=/i);
  }
});
