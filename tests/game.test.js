import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { createRng } from '../js/game/rng.js';
import { createGame, stepGame, distanceMeters, isBlinking } from '../js/game/game.js';

const DT = 1 / 120;
const atPlayer = (type) => ({ type, x: CONFIG.playerX, ...CONFIG.obstacles[type], extraSpeed: 0, arrival: 0 });

test('初期状態', () => {
  const g = createGame('easy', createRng(1));
  assert.equal(g.lives, 3);
  assert.equal(g.over, false);
  assert.equal(distanceMeters(g), 0);
  assert.equal(isBlinking(g), false);
});

test('うんちに当たるとライフが1減り、無敵になる', () => {
  const g = createGame('easy', createRng(1));
  g.obstacles.push(atPlayer('ground'));
  const ev = stepGame(g, DT, false);
  assert.ok(ev.includes('hit'));
  assert.equal(g.lives, 2);
  assert.equal(isBlinking(g), true);
  assert.equal(g.lastHitAt, g.elapsed);
});

test('壁に重なり続けても無敵中は1回分しか減らず、無敵が切れると再び当たる', () => {
  const g = createGame('easy', createRng(1));
  const wall = atPlayer('wall');
  g.obstacles.push(wall);
  let hits = 0;
  const steps = Math.round(1.4 / DT);
  for (let i = 0; i < steps; i++) {
    wall.x = CONFIG.playerX; // 重なったままにする
    if (stepGame(g, DT, false).includes('hit')) hits++;
  }
  assert.equal(hits, 1);
  assert.equal(g.lives, 2);
  for (let i = 0; i < Math.round(0.2 / DT); i++) {
    wall.x = CONFIG.playerX;
    if (stepGame(g, DT, false).includes('hit')) hits++;
  }
  assert.equal(hits, 2);
  assert.equal(g.lives, 1);
});

test('3回当たるとゲームオーバーになり、その後は何も起きない', () => {
  const g = createGame('easy', createRng(1));
  let events = [];
  for (let n = 0; n < 3; n++) {
    g.invincibleUntil = -Infinity;
    g.obstacles = [atPlayer('ground')];
    events = stepGame(g, DT, false);
  }
  assert.ok(events.includes('hit'));
  assert.ok(events.includes('gameover'));
  assert.equal(g.over, true);
  assert.equal(g.lives, 0);
  const elapsed = g.elapsed;
  assert.deepEqual(stepGame(g, DT, true), []);
  assert.equal(g.elapsed, elapsed);
});

test('大きな dt は maxDt に切り詰める（タブ復帰・処理落ち対策）', () => {
  const g = createGame('easy', createRng(1));
  stepGame(g, 5, false);
  assert.equal(g.elapsed, CONFIG.maxDt);
});

test('ジャンプ入力でジャンプ・二段ジャンプのイベントが出る', () => {
  const g = createGame('easy', createRng(1));
  assert.deepEqual(stepGame(g, DT, true), ['jump']);
  assert.deepEqual(stepGame(g, DT, true), ['double']);
  assert.deepEqual(stepGame(g, DT, true), []);
});

test('easy を1秒走ると距離はスピードの積分（≒281px）', () => {
  const g = createGame('easy', createRng(1));
  for (let i = 0; i < 120; i++) stepGame(g, DT, false);
  assert.ok(g.distance >= 280 && g.distance <= 282, `distance=${g.distance}`);
  assert.equal(distanceMeters(g), Math.floor(g.distance / CONFIG.pxPerMeter));
});

test('うんちは左へ流れ、画面左端より外に出たら消える', () => {
  const g = createGame('easy', createRng(1));
  const o = { ...atPlayer('ground'), x: 500, extraSpeed: 100 };
  g.obstacles.push(o);
  stepGame(g, DT, false);
  assert.ok(Math.abs(o.x - (500 - (280 + 100) * DT)) < 0.01);
  o.x = -o.w - 1;
  stepGame(g, DT, false);
  assert.ok(!g.obstacles.includes(o));
});

test('2つ並びの片方に当たるとライフが1減り、無敵中にもう片方へ重なっても減らない', () => {
  const g = createGame('easy', createRng(1));
  const pair = { type: 'pair', x: CONFIG.playerX, y: 0, w: 160, h: 36, unitW: 40, extraSpeed: 0, arrival: 0, high: false, slow: false, relSpeed: 300 };
  g.obstacles.push(pair);
  assert.ok(stepGame(g, DT, false).includes('hit'));
  assert.equal(g.lives, 2);
  // 右のうんちを人に重ねる（まだ無敵中）
  pair.x = CONFIG.playerX - 120;
  assert.equal(stepGame(g, DT, false).includes('hit'), false);
  assert.equal(g.lives, 2);
});
