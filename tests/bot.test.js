import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, DIFFICULTIES } from '../js/config.js';
import { createRng } from '../js/game/rng.js';
import { effectiveTime, speedAt } from '../js/game/difficulty.js';
import { createGame, stepGame } from '../js/game/game.js';

const DT = CONFIG.fixedDt;
const { gravity: g, jumpVelocity: v1, doubleJumpVelocity: v2 } = CONFIG.physics;
const playerCenter = CONFIG.playerX + CONFIG.player.w / 2;

// 単純なボット: 次のうんちの中心が届く時刻に合わせて頂点が来るように跳ぶ。壁は1段目の頂点で二段ジャンプ。高いうんちでは跳ばない
function botJump(game) {
  const p = game.player;
  const speed = speedAt(effectiveTime(game.difficulty, game.elapsed));
  // 次のうんち = まだ人を通り過ぎていないうんちのうち、人に届くのが一番早いもの（速さが違うので x の順とは限らない）
  const ahead = game.obstacles
    .filter((o) => o.x + o.w > CONFIG.playerX)
    .map((o) => ({ o, t: (o.x + o.w / 2 - playerCenter) / (speed + o.extraSpeed) }))
    .sort((a, b) => a.t - b.t)[0];
  if (!ahead) return false;
  const { o: next, t: tCenter } = ahead;
  if (next.high) return false; // 高いうんちは跳ばずにくぐる
  if (p.jumps === 0) {
    const lead = next.type === 'wall' ? v1 / g + v2 / g : v1 / g;
    return tCenter <= lead;
  }
  // 二段目は、いま越えようとしている壁のためだけに使う
  return next.type === 'wall' && p.jumps === 1 && p.vy <= 0 && tCenter <= v2 / g + 0.05;
}

// ボットが越えた（くぐった）うんちの種類を数える。テストが新しいうんちに本当に出会ったかを確かめるため
const passed = { high: {}, pair: {}, burst: {} };
const counted = new WeakSet();
function countPassed(game) {
  for (const o of game.obstacles) {
    if (counted.has(o) || o.x + o.w >= CONFIG.playerX) continue;
    counted.add(o);
    for (const k of ['high', 'burst']) if (o[k]) passed[k][game.difficulty] = (passed[k][game.difficulty] ?? 0) + 1;
    if (o.type === 'pair') passed.pair[game.difficulty] = (passed.pair[game.difficulty] ?? 0) + 1;
  }
}

test('公平性（通しプレイ）: ボットは全難易度で 300 秒間ノーミスで走れる', () => {
  for (const d of DIFFICULTIES) {
    for (let seed = 1; seed <= 5; seed++) {
      const game = createGame(d, createRng(seed));
      let hits = 0;
      for (let i = 0; i < 300 / DT; i++) {
        if (stepGame(game, DT, botJump(game)).includes('hit')) hits++;
        countPassed(game);
      }
      assert.equal(hits, 0, `${d} seed=${seed} hits=${hits}`);
    }
  }
});

test('ボットは2つ並び・高いうんち・連続に実際に出会っている（テストが新しいうんちを確かめている）', () => {
  for (const d of ['hard', 'super', 'hell']) assert.ok((passed.pair[d] ?? 0) > 0, `pair ${d} ${JSON.stringify(passed.pair)}`);
  for (const d of ['normal', 'hard', 'super', 'hell']) assert.ok((passed.high[d] ?? 0) > 0, `high ${d} ${JSON.stringify(passed.high)}`);
  for (const d of ['super', 'hell']) assert.ok((passed.burst[d] ?? 0) > 0, `burst ${d} ${JSON.stringify(passed.burst)}`);
});
