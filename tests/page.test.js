import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');

test('コピーライトは表示しない（タイトル画面にもページにもない）', () => {
  assert.doesNotMatch(html, /©|copyright/i);
  assert.doesNotMatch(css, /\.copyright/);
});
