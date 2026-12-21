import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('タイトル画面の下にコピーライトを表示する', () => {
  const title = html.match(/<section id="screen-title"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(title, /<footer class="copyright">© 2026 work-furukawa<\/footer>/);
});
