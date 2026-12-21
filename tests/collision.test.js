import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { intersects, playerRect, obstacleRect, obstacleRects } from '../js/game/collision.js';
import { createPlayer } from '../js/game/player.js';

test('重なる矩形は当たる', () => {
  assert.equal(intersects({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }), true);
});

test('離れている矩形は当たらない', () => {
  assert.equal(intersects({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 }), false);
  assert.equal(intersects({ x: 0, y: 0, w: 10, h: 10 }, { x: 0, y: 20, w: 10, h: 10 }), false);
});

test('辺が接するだけなら当たらない', () => {
  assert.equal(intersects({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }), false);
  assert.equal(intersects({ x: 0, y: 0, w: 10, h: 10 }, { x: 0, y: 10, w: 10, h: 10 }), false);
});

test('当たり判定は見た目を中心基準で hitboxShrink 倍に縮める', () => {
  const r = obstacleRect({ x: 100, y: 0, w: 40, h: 40 });
  const s = CONFIG.hitboxShrink;
  assert.equal(r.w, 40 * s);
  assert.equal(r.h, 40 * s);
  assert.equal(r.x + r.w / 2, 120);
  assert.equal(r.y + r.h / 2, 20);
});

const groundPoopAtPlayer = () => ({ type: 'ground', x: CONFIG.playerX, ...CONFIG.obstacles.ground });

test('地上の人と x が重なる地面うんちは当たる', () => {
  const p = createPlayer();
  assert.equal(intersects(playerRect(p), obstacleRect(groundPoopAtPlayer())), true);
});

test('y=150 まで跳んだ人と同じうんちは当たらない', () => {
  const p = { ...createPlayer(), y: 150 };
  assert.equal(intersects(playerRect(p), obstacleRect(groundPoopAtPlayer())), false);
});

const highPoop = () => ({ x: CONFIG.playerX, y: CONFIG.obstacles.flying.highY, w: CONFIG.obstacles.flying.w, h: CONFIG.obstacles.flying.h });

test('高いうんちは、立っている人の頭の上を通る（当たらない）', () => {
  assert.equal(intersects(playerRect(createPlayer()), obstacleRect(highPoop())), false);
});

test('高いうんちは、ジャンプ中の人には当たる', () => {
  for (const y of [30, 60, 100]) { // 跳び始め（y<約20）はまだ頭の上を通る
    assert.equal(intersects(playerRect({ ...createPlayer(), y }), obstacleRect(highPoop())), true, `y=${y}`);
  }
});

test('2つ並びは当たり判定を2つ持ち、すき間には当たらない', () => {
  const pair = { type: 'pair', x: 300, y: 0, w: 40 + 120, h: 36, unitW: 40 }; // 中心間 120px
  const rects = obstacleRects(pair);
  assert.equal(rects.length, 2);
  const s = CONFIG.hitboxShrink;
  assert.ok(Math.abs(rects[0].x - (300 + 40 * (1 - s) / 2)) < 1e-9);
  assert.ok(Math.abs(rects[1].x - (300 + 160 - 40 + 40 * (1 - s) / 2)) < 1e-9);
  // 人をすき間の真ん中に置く
  const gapCenter = 300 + 20 + 60;
  const p = { ...createPlayer() };
  const pr = { ...playerRect(p), x: gapCenter - (CONFIG.player.w * s) / 2 };
  assert.equal(rects.some((r) => intersects(pr, r)), false);
});

test('2つ並び以外の当たり判定は1つで、obstacleRect と同じ', () => {
  const o = groundPoopAtPlayer();
  assert.deepEqual(obstacleRects(o), [obstacleRect(o)]);
});
