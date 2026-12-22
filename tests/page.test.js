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
