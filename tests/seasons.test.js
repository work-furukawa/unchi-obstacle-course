import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { SEASON_IDS } from '../js/game/settings.js';
import { SEASONS, drawScene, particlesAt } from '../js/render/seasons.js';
import { createFakeCtx } from './helpers/fake-ctx.js';

test('4 季節が定義され、表示名が正しい', () => {
  assert.deepEqual(Object.keys(SEASONS), [...SEASON_IDS]);
  assert.deepEqual(SEASON_IDS.map((id) => SEASONS[id].name), ['春', '夏', '秋', '冬']);
});

test('秋の地面と丘は黄緑寄り（うんちと見分けやすい色）', () => {
  const p = SEASONS.autumn.palette;
  assert.equal(p.ground, '#d7e0a2');
  assert.equal(p.groundEdge, '#c3cf86');
  assert.equal(p.hill, '#e6ebc4');
  assert.equal(p.skyTop, '#ffcfae');
  assert.equal(p.skyBottom, '#fdeedd');
});

test('全季節で描画が例外を投げない（未知の ID は春）', () => {
  for (const id of [...SEASON_IDS, 'rainy']) {
    for (const t of [0, 3.3, 100]) {
      for (const scroll of [0, 12345]) {
        const ctx = createFakeCtx();
        drawScene(ctx, id, scroll, t);
        assert.ok(ctx.calls.length > 0, `${id} t=${t}`);
      }
    }
  }
  const a = createFakeCtx();
  const b = createFakeCtx();
  drawScene(a, 'rainy', 10, 1);
  drawScene(b, 'spring', 10, 1);
  assert.deepEqual(a.calls, b.calls);
});

test('4 季節はそれぞれ違う描画をする', () => {
  const seen = new Set();
  for (const id of SEASON_IDS) {
    const ctx = createFakeCtx();
    drawScene(ctx, id, 500, 2);
    const key = JSON.stringify(ctx.calls);
    assert.ok(!seen.has(key), id);
    seen.add(key);
  }
});

test('舞う飾りは時間がたってもうんちの来る高さに降りてこない', () => {
  for (let i = 0; i <= 6000; i++) {
    const t = i / 10;
    for (const p of particlesAt(t, t * 800, 24)) {
      assert.ok(p.x >= 0 && p.x <= CONFIG.width, `t=${t} x=${p.x}`);
      assert.ok(p.y <= CONFIG.groundY - 160, `t=${t} y=${p.y}`);
    }
  }
});

test('夏のひまわりの花は、高く飛んでくるうんちより上に咲く（重なって見分けにくくならない）', async () => {
  const { SUNFLOWERS } = await import('../js/render/seasons.js');
  const { flying } = CONFIG.obstacles;
  const flyingTop = CONFIG.groundY - (flying.highY + flying.h); // 高いうんちの上端（画面の y）
  assert.ok(SUNFLOWERS.length > 0);
  for (const { h, r } of SUNFLOWERS) {
    const headBottom = CONFIG.groundY - h + r;
    assert.ok(headBottom <= flyingTop - 20, `h=${h} r=${r} headBottom=${headBottom} flyingTop=${flyingTop}`);
  }
});

test('春の桜と秋の紅葉の葉は、高く飛んでくるうんちより上にある（重なって見分けにくくならない）', async () => {
  const { BACKDROP_TREES } = await import('../js/render/seasons.js');
  const { flying } = CONFIG.obstacles;
  const highTop = CONFIG.groundY - (flying.highY + flying.h);
  for (const season of ['spring', 'autumn']) {
    assert.ok(BACKDROP_TREES[season].length > 0, season);
    for (const { trunkH, crowns } of BACKDROP_TREES[season]) {
      for (const [, dy, r] of crowns) {
        const crownBottom = CONFIG.groundY - trunkH + dy + r;
        assert.ok(crownBottom <= highTop - 20, `${season} trunkH=${trunkH} dy=${dy} r=${r} bottom=${crownBottom} highTop=${highTop}`);
      }
    }
  }
});
