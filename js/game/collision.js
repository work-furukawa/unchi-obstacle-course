import { CONFIG } from '../config.js';

// Rect = { x, y, w, h }。x は左端、y は下端の地面からの高さ

function shrink(x, y, w, h) {
  const s = CONFIG.hitboxShrink;
  return { x: x + (w * (1 - s)) / 2, y: y + (h * (1 - s)) / 2, w: w * s, h: h * s };
}

export function playerRect(p) {
  return shrink(CONFIG.playerX, p.y, CONFIG.player.w, CONFIG.player.h);
}

export function obstacleRect(o) {
  return shrink(o.x, o.y, o.w, o.h);
}

// うんちの当たり判定（2つ並びは左右2つ。すき間には当たらない）
export function obstacleRects(o) {
  if (o.type === 'pair') {
    return [shrink(o.x, o.y, o.unitW, o.h), shrink(o.x + o.w - o.unitW, o.y, o.unitW, o.h)];
  }
  return [obstacleRect(o)];
}

// 辺が接しているだけなら当たらない
export function intersects(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
