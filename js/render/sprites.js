import { CONFIG } from '../config.js';

// うんち1個（デザイン案 A の形）。原点は底の中央。幅36・高さ38を基準に sx, sy で拡大
function drawPoopUnit(ctx, x, bottom, sx, sy) {
  ctx.save();
  ctx.translate(x, bottom - 8 * sy);
  ctx.scale(sx, sy);
  const ellipse = (cx, cy, rx, ry, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  ellipse(0, 0, 18, 8, '#c99a7a');
  ellipse(0, -9, 13, 7, '#d4a888');
  ellipse(0, -17, 8, 5.5, '#ddb596');
  ctx.beginPath();
  ctx.moveTo(-3, -21);
  ctx.quadraticCurveTo(2, -31, 5, -23);
  ctx.closePath();
  ctx.fill();
  // 顔
  ellipse(-5, -3, 1.8, 1.8, '#5a3d33');
  ellipse(5, -3, 1.8, 1.8, '#5a3d33');
  ctx.strokeStyle = '#5a3d33';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, 2);
  ctx.quadraticCurveTo(0, 5, 3, 2);
  ctx.stroke();
  ctx.globalAlpha = 0.8;
  ellipse(-10, 1, 3, 1.6, '#ffb3c7');
  ellipse(10, 1, 3, 1.6, '#ffb3c7');
  ctx.restore();
}

const WALL_STACK = 4;

export function drawPoop(ctx, o, t) {
  const cx = o.x + o.w / 2;
  const bottom = CONFIG.groundY - o.y;
  if (o.type === 'wall') {
    const unitH = o.h / WALL_STACK;
    for (let i = 0; i < WALL_STACK; i++) {
      drawPoopUnit(ctx, cx, bottom - unitH * i, o.w / 36, unitH / 38);
    }
    return;
  }
  if (o.type === 'flying') {
    // 後ろに流れる線（遅いうんちは短く・薄く・少なく）
    ctx.strokeStyle = o.slow ? '#f1dfd3' : '#e8c9b5';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const lines = o.slow
      ? [[-o.h * 0.6, 10], [-o.h * 0.25, 14]]
      : [[-o.h * 0.75, 18], [-o.h * 0.4, 26], [-o.h * 0.1, 14]];
    for (const [dy, len] of lines) {
      ctx.beginPath();
      ctx.moveTo(o.x + o.w + 6, bottom + dy);
      ctx.lineTo(o.x + o.w + 6 + len, bottom + dy);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, bottom - o.h / 2);
    ctx.rotate(-0.14 + Math.sin(t * 10) * 0.06);
    drawPoopUnit(ctx, 0, o.h / 2, o.w / 36, o.h / 38);
    ctx.restore();
    return;
  }
  if (o.type === 'pair') {
    // 2つ並び: 地面のうんちを左右に1つずつ
    for (const ux of [o.x, o.x + o.w - o.unitW]) drawPoop(ctx, { ...o, type: 'ground', x: ux, w: o.unitW }, t);
    return;
  }
  // 地面のうんちは少しだけぷるぷるする
  const wobble = 1 + Math.sin(t * 6 + o.x * 0.05) * 0.03;
  drawPoopUnit(ctx, cx, bottom, (o.w / 36) * wobble, (o.h / 38) / wobble);
}
