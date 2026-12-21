import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, DIFFICULTIES } from '../js/config.js';
import { airtimes } from '../js/game/player.js';
import { createRng } from '../js/game/rng.js';
import { effectiveTime, speedAt } from '../js/game/difficulty.js';
import { createSpawner, stepSpawner, pickType, pickFlyingVariant, requiredGapSec, headPassSec, pairSpacingPx } from '../js/game/spawner.js';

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
        assert.ok(gap >= requiredGapSec(prev, cur), `${d} seed=${seed} #${i} ${JSON.stringify(prev)}->${JSON.stringify(cur)} gap=${gap}`);
      }
    }
  }
});

test('壁の前後は、普通のうんち同士より広い間隔が必要', () => {
  const G = { type: 'ground' };
  const W = { type: 'wall' };
  assert.ok(requiredGapSec(G, W) > requiredGapSec(G, G));
  assert.ok(requiredGapSec(W, G) > requiredGapSec(G, G));
  assert.ok(requiredGapSec(W, W) > requiredGapSec(G, W));
});

test('高いうんちの前後には、頭上を通る時間の半分ずつが入る', () => {
  const { gravity: g, jumpVelocity: v1 } = CONFIG.physics;
  const { reactionSec } = CONFIG.fairness;
  const G = { type: 'ground' };
  const H = { type: 'flying', high: true, relSpeed: 500 };
  const half = headPassSec(500) / 2;
  assert.ok(half > 0);
  assert.ok(Math.abs(requiredGapSec(G, H) - ((airtimes().single - v1 / g) + half + reactionSec)) < 1e-9);
  assert.ok(Math.abs(requiredGapSec(H, G) - (half + v1 / g + reactionSec)) < 1e-9);
});

test('遅い高いうんちは、速い高いうんちより広い間隔が必要', () => {
  const G = { type: 'ground' };
  const slow = { type: 'flying', high: true, relSpeed: 320 };
  const fast = { type: 'flying', high: true, relSpeed: 500 };
  assert.ok(requiredGapSec(G, slow) > requiredGapSec(G, fast));
  assert.ok(requiredGapSec(slow, G) > requiredGapSec(fast, G));
});

test('T<40 では高いうんちが出ない', () => {
  const list = simulate('easy', 1, 39.9);
  assert.equal(list.filter(({ o }) => o.high).length, 0);
  const rng = createRng(5);
  for (let i = 0; i < 2000; i++) assert.equal(pickFlyingVariant(39.99, rng).high, false);
});

test('後半は4通り（低速い・低遅い・高速い・高遅い）すべて出る', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 3; seed++) {
    for (const { o } of simulate('hard', seed, 300)) {
      if (o.type === 'flying') seen.add(`${o.high ? 'high' : 'low'}-${o.slow ? 'slow' : 'fast'}`);
    }
  }
  assert.deepEqual([...seen].sort(), ['high-fast', 'high-slow', 'low-fast', 'low-slow']);
});

test('飛んでくるうんちの速さは、速い=speed+220、遅い=speed+40', () => {
  const s = createSpawner(createRng(2));
  const speed = 400;
  const seen = { slow: false, fast: false };
  for (let i = 0; i < 200000 && !(seen.slow && seen.fast); i++) {
    const o = stepSpawner(s, 300, speed, DT);
    if (!o || o.type !== 'flying') continue;
    assert.equal(o.extraSpeed, o.slow ? CONFIG.obstacles.flying.slowExtraSpeed : CONFIG.obstacles.flying.extraSpeed);
    assert.equal(o.relSpeed, speed + o.extraSpeed);
    seen[o.slow ? 'slow' : 'fast'] = true;
  }
  assert.equal(CONFIG.obstacles.flying.slowExtraSpeed, 40);
  assert.equal(CONFIG.obstacles.flying.extraSpeed, 220);
  assert.deepEqual(seen, { slow: true, fast: true });
});

test('T=0〜19 では地面うんちしか出ない', () => {
  const rng = createRng(7);
  for (let i = 0; i < 2000; i++) {
    assert.equal(pickType((i % 200) / 10.5, rng), 'ground');
  }
});

test('4種類すべてが出現する（後半）', () => {
  const rng = createRng(3);
  const seen = new Set();
  for (let i = 0; i < 2000; i++) seen.add(pickType(200, rng));
  assert.deepEqual([...seen].sort(), ['flying', 'ground', 'pair', 'wall']);
});

test('生成されるうんちは種類ごとの寸法を持ち、画面右外から出る', () => {
  const list = simulate('hell', 1, 60);
  for (const { o } of list) {
    assert.ok(['ground', 'flying', 'wall', 'pair'].includes(o.type));
    if (o.type === 'pair') {
      assert.equal(o.unitW, 40);
      assert.ok(Math.abs(o.w - (40 + pairSpacingPx(o.relSpeed))) < 1e-9);
    }
    assert.ok(o.x >= 960);
    assert.ok(o.w > 0 && o.h > 0);
    assert.equal(typeof o.extraSpeed, 'number');
    assert.equal(typeof o.high, 'boolean');
    assert.equal(typeof o.slow, 'boolean');
    assert.equal(typeof o.relSpeed, 'number');
    if (o.type === 'flying') assert.equal(o.y, o.high ? CONFIG.obstacles.flying.highY : 34);
    else assert.equal(o.high || o.slow, false);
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

test('T<100 では2つ並びが出ない', () => {
  const rng = createRng(11);
  for (let i = 0; i < 2000; i++) assert.notEqual(pickType((i % 1000) / 10.01, rng), 'pair');
});

test('2つ並びの間隔は、スピードが上がると広がる（いつも同じ時間）', () => {
  const s = CONFIG.hitboxShrink;
  const hitW = (CONFIG.player.w + CONFIG.obstacles.pair.w) * s;
  assert.ok(pairSpacingPx(480) < pairSpacingPx(800));
  for (const v of [480, 600, 1020]) {
    assert.ok(Math.abs((pairSpacingPx(v) + hitW) / v - CONFIG.obstacles.pair.windowSec) < 1e-9);
    assert.ok(pairSpacingPx(v) > CONFIG.obstacles.pair.w, `v=${v} うんち同士が重ならない`);
  }
});

test('2つ並びは普通のジャンプで越えられる（頂点を中心に合わせれば、重なっている間ずっと上にいる）', () => {
  const { gravity: g, jumpVelocity: v1 } = CONFIG.physics;
  const s = CONFIG.hitboxShrink;
  const playerBottomOffset = (CONFIG.player.h * (1 - s)) / 2;
  const poopTop = (CONFIG.obstacles.ground.h * (1 + s)) / 2;
  const need = poopTop - playerBottomOffset; // 人の y がこれより上なら当たらない
  // v1 t − g t²/2 = need の2つの解の差 = 上にいられる時間（頂点を中心に対称）
  const above = (2 * Math.sqrt(v1 * v1 - 2 * g * need)) / g;
  assert.ok(above > 0.6, `above=${above}`);
  assert.ok(CONFIG.obstacles.pair.windowSec < above);
  assert.ok(above - CONFIG.obstacles.pair.windowSec > 0.15, '余裕が少なすぎない');
});

test('T<150 では連続が起きない', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const list = simulate('easy', seed, 149.9);
    assert.equal(list.filter(({ o }) => o.burst).length, 0);
  }
});

test('連続は、公平性ルールの最短間隔で並び、中身は地面か飛ぶうんちだけ、1回に後ろ1〜2個', () => {
  const { margin } = CONFIG.fairness;
  let bursts = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const list = simulate('hell', seed, 300);
    let chain = 0;
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1].o;
      const cur = list[i].o;
      if (!cur.burst) {
        if (chain) assert.ok(chain >= CONFIG.burst.minExtra && chain <= CONFIG.burst.maxExtra, `chain=${chain}`);
        chain = 0;
        continue;
      }
      chain++;
      bursts++;
      assert.ok(['ground', 'flying'].includes(cur.type) && ['ground', 'flying'].includes(prev.type), `${prev.type}->${cur.type}`);
      const need = requiredGapSec(prev, cur) * margin;
      const gap = cur.arrival - prev.arrival;
      assert.ok(gap >= need, `seed=${seed} gap=${gap} need=${need}`);
      assert.ok(gap <= need + 0.05, `seed=${seed} ${JSON.stringify(prev)} -> ${JSON.stringify(cur)} gap=${gap} need=${need}`);
    }
  }
  assert.ok(bursts > 20, `bursts=${bursts}`);
});
