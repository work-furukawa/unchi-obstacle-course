import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES } from '../js/config.js';
import { createRng } from '../js/game/rng.js';
import { effectiveTime, speedAt } from '../js/game/difficulty.js';
import { createSpawner, stepSpawner, pickType, requiredGapSec } from '../js/game/spawner.js';

const DT = 1 / 120;

// 難易度・シードで seconds 秒ぶん生成し、[{ o, elapsed }] を返す
function simulate(difficulty, seed, seconds) {
  const s = createSpawner(createRng(seed));
  const out = [];
  const steps = Math.round(seconds / DT);
  for (let i = 1; i <= steps; i++) {
    const elapsed = i * DT;
    const T = effectiveTime(difficulty, elapsed);
    const o = stepSpawner(s, T, speedAt(T), DT);
    if (o) out.push({ o, elapsed });
  }
  return out;
}

const countIn = (list, from, to) => list.filter((e) => e.elapsed >= from && e.elapsed < to).length;

test('公平性: 全難易度・600秒で、連続するうんちの到達間隔が必ず避けられる長さ以上', () => {
  for (const d of DIFFICULTIES) {
    for (let seed = 1; seed <= 20; seed++) {
      const list = simulate(d, seed, 600);
      assert.ok(list.length > 10, `${d} seed=${seed} too few`);
      for (let i = 1; i < list.length; i++) {
        const prev = list[i - 1].o;
        const cur = list[i].o;
        const gap = cur.arrival - prev.arrival;
        assert.ok(gap >= requiredGapSec(prev.type, cur.type), `${d} seed=${seed} #${i} ${prev.type}->${cur.type} gap=${gap}`);
      }
    }
  }
});

test('壁の前後は、普通のうんち同士より広い間隔が必要', () => {
  assert.ok(requiredGapSec('ground', 'wall') > requiredGapSec('ground', 'ground'));
  assert.ok(requiredGapSec('wall', 'ground') > requiredGapSec('ground', 'ground'));
  assert.ok(requiredGapSec('wall', 'wall') > requiredGapSec('ground', 'wall'));
});

test('T=0〜19 では地面うんちしか出ない', () => {
  const rng = createRng(7);
  for (let i = 0; i < 2000; i++) {
    assert.equal(pickType((i % 200) / 10.5, rng), 'ground');
  }
});

test('3種類すべてが出現する（後半）', () => {
  const rng = createRng(3);
  const seen = new Set();
  for (let i = 0; i < 2000; i++) seen.add(pickType(200, rng));
  assert.deepEqual([...seen].sort(), ['flying', 'ground', 'wall']);
});

test('生成されるうんちは種類ごとの寸法を持ち、画面右外から出る', () => {
  const list = simulate('hell', 1, 60);
  for (const { o } of list) {
    assert.ok(['ground', 'flying', 'wall'].includes(o.type));
    assert.ok(o.x >= 960);
    assert.ok(o.w > 0 && o.h > 0);
    assert.equal(typeof o.extraSpeed, 'number');
  }
});

test('難易度が高いほど出現数が多い（hell 0〜60秒 > easy 0〜60秒）', () => {
  let easy = 0;
  let hell = 0;
  for (let seed = 1; seed <= 20; seed++) {
    easy += simulate('easy', seed, 60).length;
    hell += simulate('hell', seed, 60).length;
  }
  assert.ok(hell > easy, `hell=${hell} easy=${easy}`);
});

test('スピード上限後も出現数が増える（hell 60〜120秒 > 0〜60秒）', () => {
  let early = 0;
  let late = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const list = simulate('hell', seed, 120);
    early += countIn(list, 0, 60);
    late += countIn(list, 60, 120);
  }
  assert.ok(late > early, `late=${late} early=${early}`);
});

test('終盤（T=500〜600）でも壁と飛んでくるうんちが出続ける（地面うんちだけにならない）', () => {
  const counts = { ground: 0, flying: 0, wall: 0 };
  for (let seed = 1; seed <= 20; seed++) {
    for (const { o, elapsed } of simulate('hell', seed, 360)) {
      if (elapsed >= 260) counts[o.type]++; // T = 240 + elapsed ≥ 500
    }
  }
  const total = counts.ground + counts.flying + counts.wall;
  assert.ok(counts.wall / total >= 0.1, JSON.stringify(counts));
  assert.ok(counts.flying / total >= 0.1, JSON.stringify(counts));
});
