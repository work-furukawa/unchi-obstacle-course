import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, DIFFICULTIES } from '../js/config.js';
import { effectiveTime, speedAt, spawnIntervalAt } from '../js/game/difficulty.js';
import { createRng } from '../js/game/rng.js';

test('ある難易度の1分後は次の難易度の開始と同じ実効時間', () => {
  for (let i = 0; i < DIFFICULTIES.length - 1; i++) {
    assert.equal(effectiveTime(DIFFICULTIES[i], 60), effectiveTime(DIFFICULTIES[i + 1], 0));
  }
});

test('存在しない難易度は例外', () => {
  assert.throws(() => effectiveTime('ultra', 0));
});

test('speedAt は 280 から始まり単調非減少で上限に達する', () => {
  assert.equal(speedAt(0), 280);
  let prev = -Infinity;
  for (let T = 0; T <= 1000; T += 0.5) {
    const v = speedAt(T);
    assert.ok(v >= prev, `T=${T}`);
    prev = v;
  }
  assert.equal(speedAt(10000), CONFIG.speed.max);
});

test('spawnIntervalAt は狭義単調減少で、スピード上限後も頻度が増える', () => {
  for (let T = 0; T < 300; T += 1) {
    assert.ok(spawnIntervalAt(T + 1) < spawnIntervalAt(T), `T=${T}`);
  }
  assert.ok(spawnIntervalAt(300) < spawnIntervalAt(260));
  assert.equal(spawnIntervalAt(10000), CONFIG.spawn.minInterval);
});

test('createRng は同じシードで同じ列を返し、値は [0,1)', () => {
  const a = createRng(1);
  const b = createRng(1);
  for (let i = 0; i < 1000; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});
