import { CONFIG } from '../config.js';
import { spawnIntervalAt } from './difficulty.js';
import { airtimes } from './player.js';

const TYPES = ['ground', 'flying', 'wall'];

export function createSpawner(rng) {
  return { rng, t: 0, nextSpawnAt: CONFIG.spawn.firstDelaySec, lastArrival: -Infinity, lastType: null, pendingType: null };
}

// 実効時間 T に応じた重みでうんちの種類を選ぶ
export function pickType(T, rng) {
  let weights = CONFIG.typeWeights[0];
  for (const w of CONFIG.typeWeights) if (T >= w.fromT) weights = w;
  const total = TYPES.reduce((sum, k) => sum + weights[k], 0);
  let r = rng() * total;
  for (const k of TYPES) {
    if (weights[k] <= 0) continue;
    r -= weights[k];
    if (r < 0) return k;
  }
  return 'ground';
}

// うんちの中心が人に届く時刻を基準にした、跳び始め〜着地のタイミング（秒）
// lead: 中心が届く何秒前に跳び始めるか（頂点が中心に来るように跳ぶ）
// after: 中心が届いてから着地するまでの秒数
function timing(type) {
  const { gravity: g, jumpVelocity: v1, doubleJumpVelocity: v2 } = CONFIG.physics;
  const a = airtimes();
  if (type === 'wall') {
    const lead = v1 / g + v2 / g;
    return { lead, after: a.double - lead };
  }
  return { lead: v1 / g, after: a.single - v1 / g };
}

// 前のうんち（prevType）の後に次のうんち（nextType）を置くとき、到達時刻の差として必要な最小秒数
export function requiredGapSec(prevType, nextType) {
  return timing(prevType).after + timing(nextType).lead + CONFIG.fairness.reactionSec;
}

// 時間を進め、新しく出たうんちを返す（出なければ null）
export function stepSpawner(s, T, speed, dt) {
  s.t += dt;
  if (s.t < s.nextSpawnAt) return null;

  // 種類は出現のチャンスごとに1回だけ決め、置けるまで保持する
  // （毎ステップ選び直すと、間隔の短い地面うんちばかりが先に通ってしまう）
  s.pendingType ??= pickType(T, s.rng);
  const type = s.pendingType;
  const spec = CONFIG.obstacles[type];
  const extraSpeed = spec.extraSpeed ?? 0;
  const x = CONFIG.width + 20;
  const arrival = s.t + (x - CONFIG.playerX) / (speed + extraSpeed);

  // 間に合わない配置は出さず、次のステップで再判定する
  if (s.lastType && arrival < s.lastArrival + requiredGapSec(s.lastType, type) * CONFIG.fairness.margin) {
    return null;
  }

  s.lastArrival = arrival;
  s.lastType = type;
  s.pendingType = null;
  const { jitter } = CONFIG.spawn;
  s.nextSpawnAt = s.t + spawnIntervalAt(T) * (1 + jitter * (s.rng() * 2 - 1));
  return { type, x, y: spec.y, w: spec.w, h: spec.h, extraSpeed, arrival };
}
