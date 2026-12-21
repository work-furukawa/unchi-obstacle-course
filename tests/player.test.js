import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { createPlayer, tryJump, updatePlayer, maxHeights, airtimes } from '../js/game/player.js';

const DT = 1 / 120;

test('地上でジャンプ、空中で二段ジャンプ、3回目は無視（連打で三段ジャンプにならない）', () => {
  const p = createPlayer();
  assert.deepEqual(p, { y: 0, vy: 0, jumps: 0 });
  assert.equal(tryJump(p), 'jump');
  assert.equal(p.vy, CONFIG.physics.jumpVelocity);
  updatePlayer(p, DT);
  assert.equal(tryJump(p), 'double');
  assert.equal(p.vy, CONFIG.physics.doubleJumpVelocity);
  updatePlayer(p, DT);
  const vy = p.vy;
  assert.equal(tryJump(p), null);
  assert.equal(p.vy, vy);
});

test('着地すると jumps が 0 に戻り、再びジャンプできる', () => {
  const p = createPlayer();
  tryJump(p);
  tryJump(p);
  for (let i = 0; i < 1000 && !(i > 0 && p.y === 0); i++) updatePlayer(p, DT);
  assert.equal(p.y, 0);
  assert.equal(p.vy, 0);
  assert.equal(p.jumps, 0);
  assert.equal(tryJump(p), 'jump');
});

test('シミュレーションの最高到達点が maxHeights().single と一致', () => {
  const p = createPlayer();
  tryJump(p);
  let top = 0;
  do {
    updatePlayer(p, DT);
    top = Math.max(top, p.y);
  } while (p.y > 0);
  assert.ok(Math.abs(top - maxHeights().single) <= 2, `top=${top}`);
});

test('シミュレーションの滞空時間が airtimes().single と一致', () => {
  const p = createPlayer();
  tryJump(p);
  let t = 0;
  do {
    updatePlayer(p, DT);
    t += DT;
  } while (p.y > 0);
  assert.ok(Math.abs(t - airtimes().single) <= 2 * DT, `t=${t}`);
});

test('壁は二段ジャンプでしか越えられない高さ', () => {
  const h = maxHeights();
  assert.ok(h.single < CONFIG.obstacles.wall.h);
  assert.ok(CONFIG.obstacles.wall.h < h.double);
});

test('地面うんち・飛んでくるうんちは通常ジャンプで越えられる高さ', () => {
  const { ground, flying } = CONFIG.obstacles;
  assert.ok(ground.y + ground.h < maxHeights().single);
  assert.ok(flying.y + flying.h < maxHeights().single);
});

test('二段ジャンプの滞空時間は通常ジャンプより長い', () => {
  const a = airtimes();
  assert.ok(a.double > a.single);
});
