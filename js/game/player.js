import { CONFIG } from '../config.js';

// y は地面からの高さ（上向きが正）
export function createPlayer() {
  return { y: 0, vy: 0, jumps: 0 };
}

// ジャンプを試みる。地上なら通常ジャンプ、空中で1回だけ二段ジャンプ
export function tryJump(p) {
  const { jumpVelocity, doubleJumpVelocity } = CONFIG.physics;
  if (p.jumps === 0) {
    p.vy = jumpVelocity;
    p.jumps = 1;
    return 'jump';
  }
  if (p.jumps === 1) {
    p.vy = doubleJumpVelocity;
    p.jumps = 2;
    return 'double';
  }
  return null;
}

export function updatePlayer(p, dt) {
  if (p.jumps === 0 && p.y === 0) return;
  // 重力一定なので厳密に積分する（フレームレートで高さが変わらないように）
  const g = CONFIG.physics.gravity;
  p.y += p.vy * dt - 0.5 * g * dt * dt;
  p.vy -= g * dt;
  if (p.y <= 0) {
    p.y = 0;
    p.vy = 0;
    p.jumps = 0;
  }
}

// 最高到達点。double は1段目の頂点で2段目を押した場合
export function maxHeights(physics = CONFIG.physics) {
  const { gravity: g, jumpVelocity: v1, doubleJumpVelocity: v2 } = physics;
  const single = (v1 * v1) / (2 * g);
  return { single, double: single + (v2 * v2) / (2 * g) };
}

// 滞空時間（秒）。double は1段目の頂点で2段目を押した場合
export function airtimes(physics = CONFIG.physics) {
  const { gravity: g, jumpVelocity: v1, doubleJumpVelocity: v2 } = physics;
  const h1 = (v1 * v1) / (2 * g);
  return {
    single: (2 * v1) / g,
    double: v1 / g + (v2 + Math.sqrt(v2 * v2 + 2 * g * h1)) / g,
  };
}
