import { CONFIG } from '../config.js';
import { spawnIntervalAt } from './difficulty.js';
import { airtimes } from './player.js';

const TYPES = ['ground', 'flying', 'wall', 'pair'];

export function createSpawner(rng) {
  return { rng, t: 0, nextSpawnAt: CONFIG.spawn.firstDelaySec, last: null, lastArrival: -Infinity, pending: null, burstLeft: 0 };
}

// 連続の中身を選ぶ（地面か飛ぶうんち。比率はそのときの出現比率に合わせる）
function pickBurstType(T, rng) {
  let weights = CONFIG.typeWeights[0];
  for (const w of CONFIG.typeWeights) if (T >= w.fromT) weights = w;
  const total = weights.ground + weights.flying;
  return rng() * total < weights.ground ? 'ground' : 'flying';
}

// 飛んでくるうんちの高さ（高い=くぐる）と速さ（遅い）を選ぶ
export function pickFlyingVariant(T, rng) {
  const { highFromT, highChance, slowChance } = CONFIG.flyingVariants;
  const high = T >= highFromT && rng() < highChance;
  const slow = rng() < slowChance;
  return { high, slow };
}

// 2つ並びの中心間の距離（px）。人の当たり判定がどちらかと重なっている時間が windowSec になるように、
// 相対速度に合わせて広げる（距離を固定すると、速いほど簡単になってしまう）
export function pairSpacingPx(relSpeed) {
  const s = CONFIG.hitboxShrink;
  const { w, windowSec } = CONFIG.obstacles.pair;
  return windowSec * relSpeed - (CONFIG.player.w + w) * s;
}

// 高いうんちの当たり判定が、人の当たり判定と横に重なっている時間（秒）
export function headPassSec(relSpeed) {
  const s = CONFIG.hitboxShrink;
  return ((CONFIG.player.w + CONFIG.obstacles.flying.w) * s) / relSpeed;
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
// 高いうんちは跳ばずにくぐるので、頭上を通る間（中心が届く前後に半分ずつ）地上にいればよい
function timing(o) {
  const { gravity: g, jumpVelocity: v1, doubleJumpVelocity: v2 } = CONFIG.physics;
  const a = airtimes();
  if (o.high) {
    const half = headPassSec(o.relSpeed) / 2;
    return { lead: half, after: half };
  }
  if (o.type === 'wall') {
    const lead = v1 / g + v2 / g;
    return { lead, after: a.double - lead };
  }
  return { lead: v1 / g, after: a.single - v1 / g };
}

// 前のうんち prev の後に次のうんち next を置くとき、到達時刻の差として必要な最小秒数。
// 引数は { type, high?, relSpeed? }（high のときは relSpeed が必要）
export function requiredGapSec(prev, next) {
  return timing(prev).after + timing(next).lead + CONFIG.fairness.reactionSec;
}

// 時間を進め、新しく出たうんちを返す（出なければ null）
export function stepSpawner(s, T, speed, dt) {
  s.t += dt;
  if (s.t < s.nextSpawnAt) return null;

  // 種類（飛ぶうんちは高さと速さも）は出現のチャンスごとに1回だけ決め、置けるまで保持する
  // （毎ステップ選び直すと、間隔の短い組み合わせばかりが先に通ってしまう）
  if (!s.pending) {
    const type = s.burstLeft > 0 ? pickBurstType(T, s.rng) : pickType(T, s.rng);
    s.pending = { type, ...(type === 'flying' ? pickFlyingVariant(T, s.rng) : { high: false, slow: false }) };
  }
  const { type, high, slow } = s.pending;
  const spec = CONFIG.obstacles[type];
  const extraSpeed = slow ? spec.slowExtraSpeed : (spec.extraSpeed ?? 0);
  const relSpeed = speed + extraSpeed;
  const x = CONFIG.width + 20;
  const w = type === 'pair' ? spec.w + pairSpacingPx(relSpeed) : spec.w;
  // 到達時刻 = うんちの中心が人の中心に届く時刻（2つ並びは並びの中心）
  const arrival = s.t + (x + w / 2 - (CONFIG.playerX + CONFIG.player.w / 2)) / relSpeed;
  const o = { type, x, y: high ? spec.highY : spec.y, w, h: spec.h, extraSpeed, arrival, high, slow, relSpeed };
  if (type === 'pair') o.unitW = spec.w;
  o.burst = s.burstLeft > 0;

  // 間に合わない配置（速いうんちが前のうんちより先に届く配置も含む）は出さず、次のステップで再判定する
  if (s.last && arrival < s.lastArrival + requiredGapSec(s.last, o) * CONFIG.fairness.margin) {
    return null;
  }

  s.last = o;
  s.lastArrival = arrival;
  s.pending = null;
  if (o.burst) {
    s.burstLeft -= 1;
  } else {
    const b = CONFIG.burst;
    if (T >= b.fromT && (type === 'ground' || type === 'flying') && s.rng() < b.chance) {
      s.burstLeft = b.minExtra + Math.floor(s.rng() * (b.maxExtra - b.minExtra + 1));
    }
  }
  if (s.burstLeft > 0) {
    // 連続中は待たずに次を用意し、公平性ルールの最短間隔で置く
    s.nextSpawnAt = s.t;
  } else {
    const { jitter } = CONFIG.spawn;
    s.nextSpawnAt = s.t + spawnIntervalAt(T) * (1 + jitter * (s.rng() * 2 - 1));
  }
  return o;
}
