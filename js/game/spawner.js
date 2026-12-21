import { CONFIG } from '../config.js';
import { spawnIntervalAt } from './difficulty.js';
import { airtimes } from './player.js';

const TYPES = ['ground', 'flying', 'wall'];

export function createSpawner(rng) {
  return { rng, t: 0, nextSpawnAt: CONFIG.spawn.firstDelaySec, lastArrival: -Infinity, lastType: null };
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

// 前のうんちを越えてから次に備えるまでに必要な時間（秒）
export function requiredGapSec(type) {
  const a = airtimes();
  return (type === 'wall' ? a.double : a.single) + CONFIG.fairness.reactionSec;
}

// 時間を進め、新しく出たうんちを返す（出なければ null）
export function stepSpawner(s, T, speed, dt) {
  s.t += dt;
  if (s.t < s.nextSpawnAt) return null;

  const type = pickType(T, s.rng);
  const spec = CONFIG.obstacles[type];
  const extraSpeed = spec.extraSpeed ?? 0;
  const x = CONFIG.width + 20;
  const arrival = s.t + (x - CONFIG.playerX) / (speed + extraSpeed);

  // 間に合わない配置は出さず、次のステップで再判定する
  if (s.lastType && arrival < s.lastArrival + requiredGapSec(s.lastType) * CONFIG.fairness.margin) {
    return null;
  }

  s.lastArrival = arrival;
  s.lastType = type;
  const { jitter } = CONFIG.spawn;
  s.nextSpawnAt = s.t + spawnIntervalAt(T) * (1 + jitter * (s.rng() * 2 - 1));
  return { type, x, y: spec.y, w: spec.w, h: spec.h, extraSpeed, arrival };
}
